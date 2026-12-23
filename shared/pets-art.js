/* Pets, drawn from parts. petSVG({ species, color, acc, mood }) returns an
   SVG string. Used by the pet game, the Bridge and the newspaper, so a pet
   looks the same everywhere. */
(function () {
  const COATS = {
    honey: ['#f0b254', '#c9852b', '#ffe3ad'], snow: ['#f4f1ea', '#cfc8ba', '#ffffff'], cocoa: ['#9a6442', '#6f4329', '#d9ab87'],
    slate: ['#8b97a8', '#5f6b7d', '#cdd6e2'], rust: ['#e5793a', '#b4521b', '#fff0df'], rose: ['#f7a8b8', '#d97890', '#ffe0e7'],
    mint: ['#8fdcb8', '#55b08a', '#dcfaec'], sky: ['#86c5f4', '#4f93cc', '#dff1ff'], plum: ['#b594ec', '#8361c0', '#eadfff'],
    sun: ['#ffd84a', '#e0a915', '#fff4bf'], night: ['#454b66', '#2b3048', '#868db0'], gold: ['#ffcf4d', '#d99a0b', '#fff3c9'],
  };
  const SPECIES = {
    dog:      { label: 'Puppy',     rare: 0, coats: ['honey', 'cocoa', 'snow', 'slate'] },
    cat:      { label: 'Kitten',    rare: 0, coats: ['slate', 'rust', 'night', 'snow'] },
    bunny:    { label: 'Bunny',     rare: 0, coats: ['snow', 'cocoa', 'rose', 'slate'] },
    duck:     { label: 'Duckling',  rare: 0, coats: ['sun', 'snow', 'sky'] },
    goat:     { label: 'Goat',      rare: 0, coats: ['snow', 'cocoa', 'night', 'honey'] },
    pig:      { label: 'Piglet',    rare: 0, coats: ['rose', 'cocoa', 'snow'] },
    fox:      { label: 'Fox',       rare: 1, coats: ['rust', 'slate', 'snow'] },
    penguin:  { label: 'Penguin',   rare: 1, coats: ['night', 'sky', 'plum'] },
    llama:    { label: 'Llama',     rare: 1, coats: ['snow', 'honey', 'rose'] },
    axolotl:  { label: 'Axolotl',   rare: 1, coats: ['rose', 'mint', 'gold'] },
    jackalope:{ label: 'Jackalope', rare: 2, coats: ['honey', 'cocoa', 'sky'] },
    dragon:   { label: 'Dragon',    rare: 2, coats: ['mint', 'rust', 'plum', 'night'] },
    unicorn:  { label: 'Unicorn',   rare: 2, coats: ['snow', 'plum', 'gold'] },
  };
  const ACC = {
    // hat
    cap: { slot: 'hat', label: 'Ball cap', cost: 60, icon: '🧢', svg: `<path d="M62 52q38-40 76 0z" fill="#2f7de1"/><path d="M120 50q34-2 44 10-24 4-46-2z" fill="#1c5cb0"/><circle cx="100" cy="31" r="4" fill="#ffd34d"/>` },
    party: { slot: 'hat', label: 'Party hat', cost: 60, icon: '🥳', svg: `<path d="M78 52 100 2l22 50q-22 9-44 0z" fill="#ff6b9a"/><path d="m88 32 24 8M83 43l33 9" stroke="#ffe066" stroke-width="5"/><circle cx="100" cy="4" r="7" fill="#ffe066"/>` },
    tophat: { slot: 'hat', label: 'Top hat', cost: 120, icon: '🎩', svg: `<ellipse cx="100" cy="50" rx="44" ry="8" fill="#20222e"/><path d="M74 50V8h52v42z" fill="#2c2f40"/><path d="M74 40h52v9H74z" fill="#c8324b"/>` },
    cowboy: { slot: 'hat', label: 'Cowboy hat', cost: 120, icon: '🤠', svg: `<path d="M44 48q56 22 112 0-6 18-56 18T44 48z" fill="#8a5a2f"/><path d="M72 53q-2-36 14-38 14 9 28 0 16 2 14 38-28 9-56 0z" fill="#a56e3c"/><path d="M71 47q29 9 58 0v7q-29 9-58 0z" fill="#4d2f16"/>` },
    crown: { slot: 'hat', label: 'Crown', cost: 300, icon: '👑', svg: `<path d="m68 54-6-36 20 16 18-26 18 26 20-16-6 36q-32 9-64 0z" fill="#ffc93c" stroke="#c98f00" stroke-width="2"/><circle cx="100" cy="42" r="5" fill="#e23a5f"/><circle cx="80" cy="45" r="3.5" fill="#3aa0e2"/><circle cx="120" cy="45" r="3.5" fill="#3aa0e2"/>` },
    flower: { slot: 'hat', label: 'Flower crown', cost: 90, icon: '🌸', svg: `<g fill="#ff9ec4">${[62, 81, 100, 119, 138].map((x, i) => `<g transform="translate(${x} ${[56, 47, 44, 47, 56][i]})">${[0, 72, 144, 216, 288].map(a => `<circle cx="${(6 * Math.cos(a * Math.PI / 180)).toFixed(1)}" cy="${(6 * Math.sin(a * Math.PI / 180)).toFixed(1)}" r="5" fill="${i % 2 ? '#ffd8f0' : '#ff8fbd'}"/>`).join('')}<circle r="4" fill="#ffd34d"/></g>`).join('')}</g>` },
    wizard: { slot: 'hat', label: 'Wizard hat', cost: 240, icon: '🧙', svg: `<path d="M52 54q48 18 96 0-20-8-28-22Q114 14 122-2 90 6 80 32q-8 14-28 22z" fill="#5a3fc0"/><path d="m96 20 3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1zM112 42l2 4 4 0-3 3 1 4-4-2-4 2 1-4-3-3 4 0z" fill="#ffe066"/>` },
    space: { slot: 'hat', label: 'Space helmet', cost: 260, icon: '🧑‍🚀', svg: `<circle cx="100" cy="86" r="66" fill="rgba(160,215,255,.22)" stroke="#e8f2ff" stroke-width="6"/><path d="M58 52q14-22 38-26" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".8"/>` },
    // face
    shades: { slot: 'face', label: 'Sunglasses', cost: 80, icon: '😎', svg: `<path d="M60 80h80v4q-2 16-18 16-15 0-18-14h-8q-3 14-18 14-16 0-18-16z" fill="#181a24"/><path d="m68 86 8-3M112 86l8-3" stroke="#6b7390" stroke-width="3"/>` },
    glasses: { slot: 'face', label: 'Round glasses', cost: 80, icon: '👓', svg: `<g fill="rgba(255,255,255,.18)" stroke="#8a4b20" stroke-width="4"><circle cx="79" cy="88" r="15"/><circle cx="121" cy="88" r="15"/><path d="M94 86q6-4 12 0" fill="none"/></g>` },
    stache: { slot: 'face', label: 'Fancy mustache', cost: 100, icon: '🥸', svg: `<path d="M100 104q-10-8-20 0-10 8-20 0 2 14 18 13 14 0 22-9 8 9 22 9 16 1 18-13-10 8-20 0-10-8-20 0z" fill="#3b2314"/>` },
    // neck
    bowtie: { slot: 'neck', label: 'Bow tie', cost: 50, icon: '🎀', svg: `<path d="m100 134-22-11v22zM100 134l22-11v22z" fill="#e23a5f"/><circle cx="100" cy="134" r="6" fill="#a81f3f"/>` },
    scarf: { slot: 'neck', label: 'Cozy scarf', cost: 90, icon: '🧣', svg: `<path d="M64 126q36 18 72 0l2 12q-38 18-76 0z" fill="#2fae87"/><path d="m116 138 6 34 15-3-7-34z" fill="#23916f"/><path d="M76 131l-1 10M92 135v10M108 135v10M124 131l1 10" stroke="#eafff7" stroke-width="3"/>` },
    medal: { slot: 'neck', label: 'Gold medal', cost: 200, icon: '🏅', svg: `<path d="m76 124 24 30 24-30" fill="none" stroke="#2f7de1" stroke-width="7"/><circle cx="100" cy="158" r="13" fill="#ffc93c" stroke="#c98f00" stroke-width="3"/><path d="m100 150 2.6 5 5.4.6-4 3.8 1 5.6-5-2.7-5 2.7 1-5.6-4-3.8 5.4-.6z" fill="#fff6d8"/>` },
    // back
    cape: { slot: 'back', label: 'Hero cape', cost: 180, icon: '🦸', svg: `<path d="M66 124q34 14 68 0l26 62q-60 18-120 0z" fill="#d6304f"/><path d="M80 132 66 186M120 132l14 54" stroke="#a81f3f" stroke-width="4"/>` },
    wings: { slot: 'back', label: 'Fairy wings', cost: 260, icon: '🧚', svg: `<g fill="#bfeaff" stroke="#7cc4ec" stroke-width="3" opacity=".92"><path d="M74 140Q20 86 12 120q-2 28 56 30zM126 140q54-54 62-20 2 28-56 30z"/><path d="M72 150q-44 4-40 26 12 16 46-14zM128 150q44 4 40 26-12 16-46-14z"/></g>` },
    jet: { slot: 'back', label: 'Jet pack', cost: 320, icon: '🚀', svg: `<g><rect x="44" y="122" width="24" height="46" rx="12" fill="#cfd8e6"/><rect x="132" y="122" width="24" height="46" rx="12" fill="#cfd8e6"/><path d="M48 168h16l-8 24zM136 168h16l-8 24z" fill="#ff8a2a"/><path d="M52 168h8l-4 14zM140 168h8l-4 14z" fill="#ffe066"/><path d="M44 134h24M132 134h24" stroke="#e23a5f" stroke-width="6"/></g>` },
  };

  function parts(sp, [c, d, l]) {
    const tri = (x1, y1, x2, y2, x3, y3, f) => `<path d="M${x1} ${y1} ${x2} ${y2} ${x3} ${y3}z" fill="${f}" stroke="${f}" stroke-width="7" stroke-linejoin="round"/>`;
    const nose = f => `<path d="M93 100q7-5 14 0-1 8-7 9-6-1-7-9z" fill="${f}"/>`;
    const mouth = `<path d="M100 109v4q-7 8-14 2M100 113q7 8 14 2" fill="none" stroke="#3a2a22" stroke-width="3" stroke-linecap="round"/>`;
    const P = { ears: '', tail: '', face: nose('#3a2a22') + mouth, top: '', marks: '', feet: d, muzzle: `<ellipse cx="100" cy="106" rx="24" ry="17" fill="${l}"/>` };
    if (sp === 'dog') {
      P.ears = `<path d="M58 62q-28 0-24 40 4 20 20 12 10-10 14-40z" fill="${d}"/><path d="M142 62q28 0 24 40-4 20-20 12-10-10-14-40z" fill="${d}"/>`;
      P.tail = `<path d="M132 160q34-6 32-34" fill="none" stroke="${c}" stroke-width="14" stroke-linecap="round"/>`; P.marks = `<ellipse cx="121" cy="84" rx="19" ry="20" fill="${d}" opacity=".45"/>`;
    }
    if (sp === 'cat') {
      P.ears = tri(56, 66, 56, 28, 84, 48, c) + tri(144, 66, 144, 28, 116, 48, c) + tri(62, 58, 61, 38, 77, 49, '#ffb3c1') + tri(138, 58, 139, 38, 123, 49, '#ffb3c1');
      P.tail = `<path d="M130 166q44 6 34-38-4-14-14-8" fill="none" stroke="${c}" stroke-width="12" stroke-linecap="round"/>`;
      P.face = nose('#e87b92') + mouth + `<path d="M66 100 44 95M66 107l-22 3M134 100l22-5M134 107l22 3" stroke="${d}" stroke-width="2.5" stroke-linecap="round"/>`;
      P.marks = `<path d="M90 46v14M100 43v18M110 46v14" stroke="${d}" stroke-width="5" stroke-linecap="round"/>`;
    }
    if (sp === 'bunny' || sp === 'jackalope') {
      P.ears = `<ellipse cx="78" cy="26" rx="13" ry="36" fill="${c}" transform="rotate(-10 78 26)"/><ellipse cx="122" cy="26" rx="13" ry="36" fill="${c}" transform="rotate(10 122 26)"/><ellipse cx="78" cy="28" rx="6" ry="26" fill="#ffb9c6" transform="rotate(-10 78 28)"/><ellipse cx="122" cy="28" rx="6" ry="26" fill="#ffb9c6" transform="rotate(10 122 28)"/>`;
      P.tail = `<circle cx="140" cy="164" r="13" fill="${l}"/>`; P.face = nose('#e87b92') + mouth + `<path d="M95 115h10v9q-5 3-10 0z" fill="#fff" stroke="#cbbfae" stroke-width="1.5"/>`;
      if (sp === 'jackalope') { P.top = `<g fill="none" stroke="#8a5a2f" stroke-width="6" stroke-linecap="round"><path d="M92 46Q86 20 66 10M84 26Q72 26 62 32M108 46q6-26 26-36M116 26q12 0 22 6"/></g>`;
        P.ears = P.ears.replace(/cx="78" cy="2([68])"/g, 'cx="60" cy="4$1"').replace(/rotate\(-10 78 2([68])\)/g, 'rotate(-38 60 4$1)').replace(/cx="122" cy="2([68])"/g, 'cx="140" cy="4$1"').replace(/rotate\(10 122 2([68])\)/g, 'rotate(38 140 4$1)'); }
    }
    if (sp === 'duck') {
      P.ears = ''; P.top = `<path d="M100 44q-12-20 2-26 2 10 12 8-4 8-6 18z" fill="${c}"/>`; P.tail = `<path d="M130 156q26-4 32-22 8 26-18 38z" fill="${d}"/>`;
      P.muzzle = ''; P.feet = '#ff9f2e'; P.face = `<path d="M76 100q24-14 48 0-4 17-24 17t-24-17z" fill="#ff9f2e"/><path d="M78 103q22 7 44 0" stroke="#c96f0a" stroke-width="3" fill="none"/><circle cx="92" cy="98" r="1.8" fill="#c96f0a"/><circle cx="108" cy="98" r="1.8" fill="#c96f0a"/>`;
    }
    if (sp === 'goat') {
      P.ears = `<path d="M54 76q-30-6-36 12 20 14 40 2zM146 76q30-6 36 12-20 14-40 2z" fill="${c}"/><path d="M50 80q-18-2-24 7 14 6 26 0zM150 80q18-2 24 7-14 6-26 0z" fill="#ffb9c6"/>`;
      P.top = `<path d="M80 48Q70 24 78 8q14 14 14 38zM120 48q10-24 2-40-14 14-14 38z" fill="#d8c39a" stroke="#a98f60" stroke-width="2.5"/>`;
      P.tail = `<path d="M134 152q18-8 16-22" stroke="${c}" stroke-width="11" fill="none" stroke-linecap="round"/>`; P.face = nose('#7b5a4a') + mouth + `<path d="M92 122q8 6 16 0-2 18-8 20-6-2-8-20z" fill="${l}" stroke="${d}" stroke-width="1.5"/>`;
    }
    if (sp === 'pig') {
      P.ears = tri(58, 66, 52, 38, 80, 48, d) + tri(142, 66, 148, 38, 120, 48, d); P.muzzle = ''; P.tail = `<path d="M136 158q14-14 20 0-2 12-12 6-4-10 12-16" fill="none" stroke="${d}" stroke-width="6" stroke-linecap="round"/>`;
      P.face = `<ellipse cx="100" cy="104" rx="19" ry="13" fill="${d}"/><ellipse cx="93" cy="104" rx="3.6" ry="5.4" fill="#7c3a48"/><ellipse cx="107" cy="104" rx="3.6" ry="5.4" fill="#7c3a48"/><path d="M90 121q10 6 20 0" fill="none" stroke="#7c3a48" stroke-width="3" stroke-linecap="round"/>`;
    }
    if (sp === 'fox') {
      P.ears = tri(54, 68, 48, 24, 84, 48, c) + tri(146, 68, 152, 24, 116, 48, c) + tri(58, 56, 54, 36, 72, 48, '#2f2320') + tri(142, 56, 146, 36, 128, 48, '#2f2320');
      P.tail = `<path d="M128 166q52 10 50-48-30 0-46 26z" fill="${c}"/><path d="M178 118q2 24-10 38-12-10-16-28 12-9 26-10z" fill="#fff"/>`; P.feet = '#2f2320';
      P.muzzle = `<path d="M50 96q22 2 34-6 10 14 16 14t16-14q12 8 34 6-12 36-50 38-38-2-50-38z" fill="${l}"/>`;
    }
    if (sp === 'penguin') {
      P.tail = ''; P.feet = '#ff9f2e'; P.muzzle = `<path d="M100 66q30-20 38 12 0 44-38 48-38-4-38-48 8-32 38-12z" fill="#fff"/>`;
      P.face = `<path d="M88 99q12-7 24 0-4 12-12 14-8-2-12-14z" fill="#ff9f2e"/>`; P.top = `<path d="M96 44q-6-14 4-20 0 8 8 8-4 4-4 12z" fill="${c}"/>`;
    }
    if (sp === 'llama') {
      P.ears = `<path d="M68 52Q56 26 66 8q18 10 20 38zM132 52q12-26 2-44-18 10-20 38z" fill="${c}"/><path d="M71 44Q66 28 69 19q8 8 9 23zM129 44q5-16 2-25-8 8-9 23z" fill="#ffb9c6"/>`;
      P.top = `<g fill="${l}">${[78, 90, 102, 114, 124].map((x, i) => `<circle cx="${x}" cy="${[48, 42, 40, 42, 49][i]}" r="11"/>`).join('')}</g>`; P.tail = `<circle cx="138" cy="150" r="14" fill="${l}"/>`;
      P.marks = `<g fill="${l}">${[70, 84, 100, 116, 130].map((x, i) => `<circle cx="${x}" cy="${[134, 140, 142, 140, 134][i]}" r="11"/>`).join('')}</g>`; P.marksBody = true;
    }
    if (sp === 'axolotl') {
      P.ears = `<g stroke="${d}" stroke-width="8" stroke-linecap="round" fill="none"><path d="M54 70Q34 58 26 40M50 84Q28 80 14 70M52 98q-20 6-36 2M146 70q20-12 28-30M150 84q22-4 36-14M148 98q20 6 36 2"/></g>`;
      P.muzzle = ''; P.tail = `<path d="M128 168q44 4 50-34 4 48-46 48z" fill="${d}"/>`; P.face = `<path d="M80 105q20 14 40 0" fill="none" stroke="#5b2b3a" stroke-width="3.5" stroke-linecap="round"/>`; P.marks = `<g fill="${d}" opacity=".5"><circle cx="86" cy="58" r="4"/><circle cx="112" cy="54" r="3.4"/><circle cx="100" cy="64" r="2.8"/></g>`;
    }
    if (sp === 'dragon') {
      P.ears = tri(56, 70, 34, 58, 58, 86, d) + tri(144, 70, 166, 58, 142, 86, d); P.top = `<path d="M78 48Q66 34 68 14q16 8 22 30zM122 48q12-14 10-34-16 8-22 30z" fill="#fff0c2" stroke="#c9ac62" stroke-width="2"/>` + tri(94, 46, 100, 28, 106, 46, d);
      P.back = `<path d="M70 142Q22 100 14 136q14-4 18 8 10-6 16 6 10-4 22 6zM130 142q48-42 56-6-14-4-18 8-10-6-16 6-10-4-22 6z" fill="${d}"/>`; P.tail = `<path d="M126 168q44 14 54-26" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/>` + tri(172, 142, 184, 122, 190, 146, d);
      P.face = `<circle cx="93" cy="100" r="2.8" fill="#3a2a22"/><circle cx="107" cy="100" r="2.8" fill="#3a2a22"/><path d="M84 110q16 11 32 0" fill="none" stroke="#3a2a22" stroke-width="3" stroke-linecap="round"/><path d="m90 113 3 7 4-6zM110 113l-3 7-4-6z" fill="#fff"/>`;
    }
    if (sp === 'unicorn') {
      P.ears = tri(62, 60, 58, 32, 82, 46, c) + tri(138, 60, 142, 32, 118, 46, c); P.top = `<path d="M91 46 100-4l9 50z" fill="#ffd34d" stroke="#d99a0b" stroke-width="2"/><path d="m93 32 13 5M95 18l9 4" stroke="#d99a0b" stroke-width="2.5"/>`;
      P.mane = `<g fill="none" stroke-width="12" stroke-linecap="round"><path d="M118 47q30 6 32 44" stroke="#8fd3ff"/><path d="M110 50q26 6 30 30" stroke="#ff8fbd"/><path d="M90 47q-20 2-29 20" stroke="#c7a6ff"/></g>`;
      P.tail = `<g fill="none" stroke-width="9" stroke-linecap="round"><path d="M132 160q36-4 34 24" stroke="#ff8fbd"/><path d="M132 154q46-8 46 24" stroke="#8fd3ff"/><path d="M132 166q24 0 22 20" stroke="#c7a6ff"/></g>`;
    }
    return P;
  }

  function petSVG(pet) {
    const spec = SPECIES[pet?.species] ? pet.species : 'dog';
    const coat = COATS[pet.color] || COATS[SPECIES[spec].coats[0]];
    const [c, d, l] = coat, P = parts(spec, coat), acc = pet.acc || {};
    const on = slot => (ACC[acc[slot]]?.slot === slot ? `<g class="p-acc">${ACC[acc[slot]].svg}</g>` : '');
    const eye = { happy: x => `<circle cx="${x}" cy="88" r="8" fill="#241a18"/><circle cx="${x + 2.6}" cy="85" r="3" fill="#fff"/><circle cx="${x - 3}" cy="91" r="1.5" fill="#fff"/>`,
      joy: x => `<path d="M${x - 8} 90q8-11 16 0" fill="none" stroke="#241a18" stroke-width="4.5" stroke-linecap="round"/>`,
      wow: x => `<circle cx="${x}" cy="87" r="10.5" fill="#fff" stroke="#241a18" stroke-width="2.5"/><circle cx="${x}" cy="88" r="5" fill="#241a18"/>`,
      dizzy: x => `<circle cx="${x}" cy="88" r="11" fill="#fff"/><path d="M${x} 88q3-3 4 1t-4 4-7-4 4-8 9 3-1 10" fill="none" stroke="#241a18" stroke-width="2.6" stroke-linecap="round"/>`,
      sleep: x => `<path d="M${x - 8} 87q8 8 16 0" fill="none" stroke="#241a18" stroke-width="4" stroke-linecap="round"/>` }[pet.mood] || null;
    const E = eye || (x => `<circle cx="${x}" cy="88" r="8" fill="#241a18"/><circle cx="${x + 2.6}" cy="85" r="3" fill="#fff"/><circle cx="${x - 3}" cy="91" r="1.5" fill="#fff"/>`);
    return `<svg class="pet" viewBox="0 -14 200 214" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${SPECIES[spec].label}">
      <ellipse class="p-shadow" cx="100" cy="190" rx="50" ry="7" fill="#000" opacity=".22"/>
      <g class="p-all"><g class="p-back">${P.back || ''}${on('back')}</g><g class="p-tail">${P.tail}</g>
      <ellipse class="p-footL" cx="81" cy="183" rx="17" ry="9" fill="${P.feet}"/><ellipse class="p-footR" cx="119" cy="183" rx="17" ry="9" fill="${P.feet}"/>
      <g class="p-body"><ellipse cx="100" cy="152" rx="40" ry="34" fill="${c}"/><ellipse cx="100" cy="158" rx="25" ry="24" fill="${l}"/>${P.marksBody ? P.marks : ''}</g>
      <g transform="rotate(22 66 150)"><ellipse class="p-armL" cx="66" cy="150" rx="11" ry="20" fill="${d}"/></g><g transform="rotate(-22 134 150)"><ellipse class="p-armR" cx="134" cy="150" rx="11" ry="20" fill="${d}"/></g>
      ${on('neck')}
      <g class="p-head">${P.ears}<ellipse cx="100" cy="86" rx="53" ry="46" fill="${c}"/>${P.marksBody ? '' : P.marks}${P.muzzle}
        <g class="p-eyes">${E(79)}${E(121)}</g><ellipse cx="64" cy="103" rx="8" ry="5" fill="#ff7f97" opacity=".45"/><ellipse cx="136" cy="103" rx="8" ry="5" fill="#ff7f97" opacity=".45"/>
        ${P.face}${P.mane || ''}${P.top}${on('face')}${on('hat')}</g></g></svg>`;
  }
  Object.assign(window, { petSVG, PET_SPECIES: SPECIES, PET_ACC: ACC, PET_COATS: COATS });
})();
