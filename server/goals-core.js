/* ============================================================
   Goal rules — pure functions, no database and no clock.

   The rules, as the family set them:
   - Each learner has daily minutes per subject, Monday to Friday.
   - Only actual work counts (the caller passes work seconds).
   - Extra minutes fill short days in the SAME subject and the SAME
     Monday-Saturday week, whichever came first. Saturday work is
     all extra, so it is makeup time. Sunday never counts.
   - A day off (holiday, sick day) is nobody's miss.
   - A family day needs every learner finished or excused. Missing
     one pauses the trail; it never sets it back.
   - A perfect week is every school day of the week finished.

   Dates are 'YYYY-MM-DD' strings in the family's own time zone.
============================================================ */

export const TOLERANCE_SECONDS = 5;       // a beat landing a moment early still counts
export const MIN_DAYS_FOR_PERFECT = 3;    // a one-day holiday week is not a perfect week

export function addDays(d, n) {
  const t = new Date(d + 'T12:00:00Z');
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
export function weekday(d) {               // 1 = Monday … 7 = Sunday
  return new Date(d + 'T12:00:00Z').getUTCDay() || 7;
}
export function mondayOf(d) { return addDays(d, 1 - weekday(d)); }

// The school days in the week starting `monday` for one learner.
function schoolDays(monday, start, isOff) {
  const out = [];
  for (let i = 0; i < 5; i++) {
    const d = addDays(monday, i);
    if (d >= start && !isOff(d)) out.push(d);
  }
  return out;
}

/* One learner, one week. `seconds[slug][date]` is work time.
   Returns filled[date][slug] in seconds, plus what is still owed. */
export function fillWeek({ monday, start, targets, seconds, isOff }) {
  const days = schoolDays(monday, start, isOff);
  const filled = Object.fromEntries(days.map(d => [d, {}]));
  const banked = {};
  for (const [slug, minutes] of Object.entries(targets)) {
    const need = minutes * 60;
    const by = seconds[slug] || {};
    let pool = 0;
    for (let i = 0; i < 6; i++) {                       // Monday..Saturday
      const d = addDays(monday, i);
      const s = d >= start ? Number(by[d] || 0) : 0;
      if (filled[d]) {
        filled[d][slug] = Math.min(s, need);
        pool += Math.max(0, s - need);
      } else {
        pool += s;                                       // Saturday, or a day off
      }
    }
    for (const d of days) {                              // earliest short day first
      const gap = need - filled[d][slug];
      const take = Math.min(gap, pool);
      filled[d][slug] += take;
      pool -= take;
    }
    banked[slug] = pool;
  }
  return { days, filled, banked };
}

export function dayIsFull(filledDay, targets) {
  const slugs = Object.keys(targets);
  return slugs.length > 0 && slugs.every(s =>
    (filledDay?.[s] || 0) >= targets[s] * 60 - TOLERANCE_SECONDS);
}

/* The whole board.
   input = {
     today, start,
     learners: [{ id, targets: {slug: minutes}, seconds: {slug: {date: secs}}, off: Set, recorded: Set }],
     offAll: Set, familyRecorded: Set
   }
   `recorded` holds days already banked as finished. Once a day is
   finished it stays finished, whatever changes later. Only this week
   and last week are ever recomputed. */
export function computeBoard(input) {
  const { today, start, offAll, familyRecorded } = input;
  const thisMonday = mondayOf(today);
  const lastMonday = addDays(thisMonday, -7);
  const weekOpen = weekday(today) <= 6;                  // makeup ends Saturday night
  const learners = [];

  for (const l of input.learners) {
    const isOff = d => offAll.has(d) || l.off.has(d);
    const hasTargets = Object.keys(l.targets).length > 0;
    const complete = new Set(l.recorded);
    const newDays = [];
    const weeks = {};
    for (const monday of [lastMonday, thisMonday]) {
      const w = fillWeek({ monday, start, targets: l.targets, seconds: l.seconds, isOff });
      weeks[monday] = w;
      for (const d of w.days) {
        if (d <= today && !complete.has(d) && dayIsFull(w.filled[d], l.targets)) {
          complete.add(d);
          newDays.push(d);
        }
      }
    }

    // Perfect weeks, judged once the week's last school day has arrived.
    const perfectWeeks = [];
    for (const monday of [lastMonday, thisMonday]) {
      const days = weeks[monday].days;
      if (days.length >= MIN_DAYS_FOR_PERFECT && days[days.length - 1] <= today
          && days.every(d => complete.has(d))) perfectWeeks.push(monday);
    }

    // Streak: back from today. Today unfinished, or a short day that can
    // still be made up this week, neither counts nor breaks it.
    let streak = 0;
    if (hasTargets) {
      for (let d = today; d >= start; d = addDays(d, -1)) {
        if (weekday(d) > 5 || isOff(d)) continue;
        if (complete.has(d)) { streak++; continue; }
        if (d === today) continue;
        if (weekOpen && d >= thisMonday) continue;
        break;
      }
    }

    const cur = weeks[thisMonday];
    const week = [];
    for (let i = 0; i < 5; i++) {
      const d = addDays(thisMonday, i);
      let status;
      if (d < start) status = 'before';
      else if (isOff(d)) status = 'off';
      else if (complete.has(d) || (d > today && dayIsFull(cur.filled[d], l.targets))) status = 'done';
      else if (d > today) status = 'future';
      else if (d === today) status = 'today';
      else status = weekOpen ? 'short' : 'missed';
      week.push({ d, status });
    }

    // What is still owed for earlier days this week, by subject.
    const owed = {};
    if (weekOpen) {
      for (const d of cur.days) {
        if (d >= today || complete.has(d)) continue;
        for (const [slug, min] of Object.entries(l.targets)) {
          const gap = min * 60 - cur.filled[d][slug];
          if (gap > TOLERANCE_SECONDS) owed[slug] = (owed[slug] || 0) + gap;
        }
      }
    }

    // Today's bars. On a weekend or day off there is no bar to fill.
    const isSchoolDay = cur.days.includes(today);
    const subjects = Object.entries(l.targets).map(([slug, min]) => {
      const need = min * 60;
      const worked = Number(l.seconds[slug]?.[today] || 0);
      const have = isSchoolDay ? (complete.has(today) ? need : cur.filled[today][slug]) : 0;
      return { slug, target: need, filled: Math.round(have), worked: Math.round(worked),
               full: isSchoolDay && have >= need - TOLERANCE_SECONDS,
               owed: Math.round(owed[slug] || 0) };
    });

    learners.push({
      id: l.id, hasTargets, isSchoolDay, subjects, week, streak, newDays, perfectWeeks,
      dayComplete: isSchoolDay && complete.has(today),
      off: weekday(today) <= 5 && today >= start && isOff(today),
      owedSeconds: Math.round(Object.values(owed).reduce((a, b) => a + b, 0)),
      complete, isOff,
    });
  }

  // Family days: everyone with targets finished or excused.
  const players = learners.filter(l => l.hasTargets);
  const newFamilyDays = [];
  const familyDays = new Set(familyRecorded);
  for (let d = lastMonday < start ? start : lastMonday; d <= today; d = addDays(d, 1)) {
    if (weekday(d) > 5 || offAll.has(d) || familyDays.has(d)) continue;
    const active = players.filter(l => !l.isOff(d));
    if (active.length && active.every(l => l.complete.has(d))) {
      familyDays.add(d);
      newFamilyDays.push(d);
    }
  }

  return {
    learners: learners.map(({ complete, isOff, ...rest }) => rest),
    familyDays: familyDays.size, newFamilyDays,
    familyDoneToday: familyDays.has(today),
  };
}
