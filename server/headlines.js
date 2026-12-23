/* Turns something a kid did into a newspaper headline. Only good news
   has a template, so only good news can be printed. */

const clean = s => String(s ?? '').trim();
function pick(list, seed) {
  let h = 7;
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}
const poss = n => /s$/i.test(n) ? `${n}'` : `${n}'s`;
const a = w => /^[aeiou]/i.test(w) ? `an ${w}` : `a ${w}`;

const T = {
  perfect_week: (n) => [
    [`${n} Has a Perfect Week!`, `Every goal, every school day. ${n} earned a 30-minute screen time ticket.`],
    [`Five for Five: ${n} Finishes Every Goal`, `That is a perfect week, and a 30-minute screen time ticket to go with it.`],
    [`Perfect! ${n} Runs the Table`, `Not one goal left undone all week. A 30-minute ticket is on its way.`],
  ],
  streak: (n, d) => [
    [`${n} on a ${d.days}-Day Streak`, `That is ${d.days} school days in a row with every goal finished.`],
    [`Unstoppable: ${n} Hits Day ${d.days}`, `Witnesses say there is no sign of slowing down.`],
  ],
  trail: (n, d) => [
    [`Movie Night Watch: ${d.at} of ${d.goal} Days`, `The whole crew has finished ${d.at} days together. ${d.goal - d.at} to go!`],
  ],
  reward_reached: (n, d) => [
    [`They Did It! Movie Reward Unlocked`, `All ${d.days} days are done. The kids now vote: theater, or party at home?`],
  ],
  reward_chosen: (n, d) => [[`The Votes Are In: ${clean(d.choice)}`, `The kids have spoken.`]],
  paper_named: (n, d) => [[`This Paper Has a Name: ${clean(d.name)}`, `Chosen by a vote of its own reporters.`]],
  essay_published: (n, d) => [
    [`New Story by ${n}: "${clean(d.title)}"`, `Read it in this edition.`],
    [`${n} Publishes "${clean(d.title)}"`, `Drafted, revised, and ready to read.`],
  ],
  spanish_mission: (n, d) => [
    [`¡Misión Cumplida! ${n} Completes "${clean(d.title)}"`, `All three jobs done, and all of it in Spanish.`],
    [`${n} Talks Through "${clean(d.title)}"`, `Three jobs, zero English required. ¡Bravo!`],
  ],
  pet_hatched: (n, d) => [
    [`It's ${a(clean(d.species))}! ${poss(n)} Egg Hatches`, `Everyone, meet ${clean(d.name)}.`],
    [`Welcome, ${clean(d.name)}!`, `${n} is the proud owner of ${a(clean(d.species))}, hatched one correct word at a time.`],
  ],
  pet_trick: (n, d) => [
    [`${poss(n)} ${clean(d.species)} Masters the ${clean(d.trick)}!`, `${clean(d.name)} only fell over a few times on the way.`],
    [`Local ${clean(d.species)} Learns the ${clean(d.trick)}`, `${n} says ${clean(d.name)} was a natural. Almost.`],
  ],
  pet_show: (n, d) => [
    [`${clean(d.name)} Wins ${clean(d.ribbon)} at the Talent Show`, `Trained by ${n}. The crowd went wild.`],
    [`Standing Ovation for ${clean(d.name)}`, `${poss(n)} ${clean(d.species)} took home ${clean(d.ribbon)}.`],
  ],
  pet_photo: (n, d) => [[`Picture Day: ${clean(d.name)}`, `Photo by ${n}.`]],
  food_venue: (n, d) => [
    [`Grand Opening: ${clean(d.name)} Is Now ${a(clean(d.venue))}`, `Owner ${n} cut the ribbon this week.`],
    [`${n} Opens ${a(clean(d.venue))}`, `${clean(d.name)} has outgrown its old kitchen.`],
  ],
  food_recipe: (n, d) => [
    [`On the Menu at ${clean(d.name)}: ${clean(d.recipe)}`, `Chef ${n} calls it the best one yet.`],
    [`Chef ${n} Unveils ${clean(d.recipe)}`, `Tables at ${clean(d.name)} are filling up.`],
  ],
  food_critic: (n, d) => [
    [`Critic Raves About ${clean(d.name)}`, `"${clean(d.quote)}" Chef ${n} is all smiles.`],
  ],
  math_world: (n, d) => [
    [`${n} Reaches ${clean(d.world)}`, `One world down, and the facts keep turning gold.`],
    [`Explorer ${n} Lands on ${clean(d.world)}`, `Fast facts made the trip possible.`],
  ],
  math_boss: (n, d) => [[`${n} Outraces ${clean(d.boss)}!`, `It was close. ${clean(d.boss)} would like a rematch.`]],
  math_gold: (n, d) => [[`${d.count} Gold Facts for ${n}`, `Fast and right, again and again.`]],
  math_record: (n, d) => [[`New Record: ${n} Scores ${d.score} in Chase Mode`, `The monster has filed a complaint.`]],
  typing_boss: (n, d) => [
    [`${n} Defeats ${clean(d.foe)}!`, `It took quick fingers and a steady blade.`],
    [`Victory! ${clean(d.foe).replace(/^t/, 'T')} Falls to ${n}`, `Typed one clean strike at a time.`],
  ],
  typing_lantern: (n, d) => [
    [`${n} Lights the ${clean(d.lantern)}`, d.lit >= 9 ? `All nine lanterns are burning. The story is complete!` : `That makes ${d.lit} of nine in Quill and Blade.`],
  ],
  typing_speed: (n, d) => [
    [`${n} Passes ${d.wpm} Words a Minute`, `The keyboard has asked for a short rest.`],
    [`Speed Record: ${n} Types ${d.wpm} Words a Minute`, `Witnesses saw only a blur.`],
  ],
  invaders_level: (n, d) => [
    [`${n} Reaches Level ${d.level} in Spell Invaders`, `Earth is safe for another week.`],
  ],
};

export function headlineFor(kind, name, data = {}) {
  const make = T[kind];
  if (!make) return null;
  const who = clean(name).split(/\s+/)[0] || 'Someone';
  const [headline, body] = pick(make(who, data), kind + who + JSON.stringify(data).slice(0, 200));
  return { headline, body };
}
