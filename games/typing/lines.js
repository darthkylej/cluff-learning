/* ============================================================
   Quill and Blade: extra lines for fights and chases, used when
   a scene has run out of its own. Every line is a whole sentence
   that makes sense by itself, whatever came before it.

   @ is the hero, # is the foe, {e} {m} {s} are the hero's pronouns.
   Foes turn up in many places, so do not mention rocks, trees,
   walls or floors here. Lines about a place belong in the story
   files, under +a, +d and +r.
============================================================ */

// Any hero, any foe, any place.
export const STRIKE = `
@ stepped in close and struck.
@ swung hard and did not miss.
One clean cut, and # reeled back.
@ faked left and struck right.
@ struck first and struck fast.
@ held steady, and then swung.
@ ducked low and swept the blade in a wide arc.
@ swung with both hands and drove # back a step.
@ waited for the right moment and thrust straight ahead.
@ took one deep breath and brought the blade down hard.
@ spun on one heel and cut upward in a silver arc.
@ struck once, stepped back, and struck again.
@ charged in with a shout and caught # by surprise.
@ slipped past the guard and struck from the side.
@ raised the blade high and let it fall like a hammer.
The quill hummed in {s} hand as {e} swung it.
There was a flash of silver light, and # stumbled back.
@ tapped left, tapped right, and then struck down the middle.
@ wrote one sharp line in the air, and # felt every word of it.
@ moved in fast and jumped clear before # could answer.
@ leaned into the swing and put {s} whole weight behind it.
@ looked high and struck low, and # fell for it completely.
@ turned {s} wrist, and the silver blade sang through the air.
@ watched for the smallest mistake, and when it came {e} did not waste it.
The blade blazed white in {s} hands, and @ drove it forward with all {s} strength.
@ gave ground, one step and then two, until # came too close and left an opening.
`;
// Once Pip has turned up, and once Bram has.
export const STRIKE_PIP = `
"Now!" yelled Pip, and @ swung.
Pip cheered from the hood as the blade struck home.
Pip covered his eyes, and @ struck without closing {s} own.
`;
export const STRIKE_BRAM = `
"Feet apart!" called Bram, and @ struck.
@ remembered to keep {s} feet apart, and the blow landed true.
Good words make a strong blade, @ thought, and {e} swung with everything {e} had.
@ used the first move that Bram ever taught {m}, and it still worked.
`;

// Any attack that has already been dodged every other way.
export const DEFENSE = `
@ saw it coming and moved.
@ stepped back just in time.
@ blocked it and held {s} ground.
@ ducked, turned, and came up ready.
That was close, and @ knew it.
@ felt the wind of it on {s} cheek.
# attacked again, and @ was ready.
It missed {m} by the width of a button.
@ kept {s} feet moving and {s} eyes open.
@ moved left, then right, and # hit nothing but air.
`;

// Any chase, on foot, on a boat, on a camel or on a dragon.
export const RUN = `
@ did not look back.
@ found a little more speed.
# was close, but @ was quicker.
Every second counted, and @ used them all.
There was no time to think, only time to move.
@ could feel # getting closer.
Just a little farther, @ thought. Just a little farther.
@ risked one look back and wished {e} had not.
{S} heart pounded like a drum, but @ kept going.
@ held on to the book with one hand and did not slow down.
For a moment # fell behind, and then the gap began to close again.
@ gritted {s} teeth and kept {s} eyes on the way ahead.
`;
// When the hero is the one doing the chasing.
export const PURSUE = `
@ was catching up.
# looked back and went faster.
@ would not let # out of {s} sight.
Little by little, the gap got smaller.
# turned sharply, and so did @.
@ found one more burst of speed.
@ was almost close enough to reach out a hand.
{S} side ached, but @ was not about to give up now.
# tried a clever trick, and @ did not fall for it.
For a moment @ lost sight of #, but only for a moment.
`;

/* Each foe. First its attacks, which the hero has to dodge, then a few
   strikes that only make sense against it. */
const FOE = {
inkling: [`
@ hopped back before the ink could touch {m}.
Cold ink splashed past {s} ear.
@ jumped as # slid under {s} boots.
# grew two long arms, and @ ducked under both of them.
@ held the silver blade low, and # shrank away from the glow.
# flattened itself and shot forward, but @ was already somewhere else.
`, `
@ sliced # in half, and both halves looked confused.
@ hit # with the flat of the blade, and it went splat.
`],
wolf: [`
@ jumped back from the snapping jaws.
# sprang, and @ was not there.
@ raised the blade, and # thought twice.
@ rolled to one side as # leaped over {m}.
# growled and circled, and @ turned to keep facing it.
@ felt hot breath on {s} hand and pulled it away just in time.
`, `
@ swung wide, and # skidded to a stop.
@ rapped # on the nose, and it yelped in surprise.
`],
thief: [`
@ ducked under the wooden club.
# swung too hard and spun in a circle.
@ blocked the club with the flat of the blade.
# reached for the book, and @ slapped his hand away.
@ leaned back as the club whistled past {s} chin.
# tried to sneak around behind, but his boots squeaked and gave him away.
`, `
@ knocked the club right out of his hands.
@ poked # in the belt, and his trousers slipped down to his knees.
`],
mosstooth: [`
@ jumped over the swinging oar.
The oar came down with a crash, and @ rolled clear.
Old Mosstooth stomped, and @ bounced into the air.
@ darted between the great mossy legs and out the other side.
Old Mosstooth made a grab for {m} and caught a handful of air.
`, `
@ whacked the troll on his big mossy toe.
@ tickled the troll with the tip of the blade, and he hopped backward.
`],
rat: [`
@ snatched {s} fingers away from the sharp teeth.
# squeaked and jumped, and @ sidestepped.
@ shook # off the end of {s} sleeve.
# went for {s} ankles, so @ hopped from foot to foot.
A wet tail cracked like a whip, and @ ducked under it.
# lunged for the lunch in {s} pocket, and @ turned away just in time.
`, `
@ stepped on its tail, and # squealed.
@ swatted # with the flat of the blade, and it tumbled over twice.
`],
bandit: [`
@ dropped flat as an arrow hummed by.
@ knocked the arrow out of the air.
An arrow went through {s} hat and out the other side.
@ rolled to the side to avoid the incoming arrow.
# let the string go, and @ twisted out of the way.
Two arrows flew at once, and @ slipped between them.
@ heard the bowstring creak and dove before the arrow left the bow.
`, `
@ closed the gap before # could reach for another arrow.
One quick cut, and the bowstring went twang.
`],
lurker: [`
@ jumped back as the long jaws clapped shut.
The great tail swept past, and @ leaped over it.
@ counted the teeth and backed away.
# snapped and caught only the edge of {s} coat.
@ held still, and # looked right past {m}.
# slid closer with only its eyes showing, and @ moved first.
`, `
@ thumped # on the end of its long snout.
@ jumped onto its bumpy back and struck before it could roll over.
`],
croak: [`
The long tongue shot out, and @ ducked.
@ rolled clear as the Baron came down like a falling house.
The Baron puffed out his cheeks, and @ held on to {s} hat.
A sticky tongue wrapped around the blade, and @ pulled it free.
The Baron hopped, and @ hopped the other way.
`, `
@ poked the big round belly, and it boomed like a drum.
@ stepped on the end of the long tongue, and the Baron said something rude.
`],
bat: [`
@ ducked as # swooped.
Wings beat the air, and @ covered {s} head.
@ waved the blade, and # veered away.
# dove straight at the light, and @ stepped aside.
@ dropped to one knee as leathery wings brushed {s} hair.
# squeaked so high that {s} teeth hurt, but @ held {s} ground.
`, `
@ jumped and caught # on the wing.
@ listened for the flapping, waited, and swung at just the right time.
`],
golem: [`
@ rolled clear of the stone fist.
# stomped, and @ jumped.
@ ducked, and the stone arm swung over {m}.
# was strong but slow, and @ was neither.
@ slipped between the heavy legs and came up behind #.
Two stone hands clapped together, and @ was not between them.
`, `
@ struck the crack in its side, and pebbles rattled down.
@ hit # behind the knee, and it sat down with a thud.
`],
spider: [`
@ cut the sticky thread before it could tighten.
A sharp glass leg stabbed down, and @ hopped aside.
@ ducked as # spat a line of silk.
@ counted eight legs and dodged every one of them.
# dropped down on a thread, and @ backed out from under it.
Silk caught {s} sleeve, and @ tore free before # could reach {m}.
`, `
@ struck one crystal leg, and it rang like a bell.
@ tangled # in its own thread and struck while it was busy.
`],
warden: [`
The iron fist came down, and @ dove aside.
@ jumped over the sweeping metal arm.
Red light swept over {m}, and @ kept moving.
Steam blasted out of the Warden, and @ covered {s} face.
The Warden turned with a groan of old metal, and @ turned with it.
`, `
@ struck a rusty joint, and sparks flew.
@ jammed the blade between two plates, and something inside went clunk.
`],
mask: [`
# threw his striped cloak, and @ ducked.
@ caught his wrist before he could take the book.
# aimed a kick, and @ stepped around it.
@ leaned away as # lunged at {m}.
# pointed behind {m} and gasped, but @ knew that trick.
# tossed his bag at {s} head, and @ let it sail past.
`, `
@ knocked the mask sideways so that # could not see.
@ stood on the end of the striped cloak, and # ran out of cloak.
`],
duelist: [`
@ blocked high and then blocked low.
@ turned the point aside.
Steel rang on steel, and @ held on.
# lunged, and @ leaned out of the way.
@ met the blade halfway and pushed it back.
# tried the same move twice, and @ was ready the second time.
Three quick thrusts came one after another, and @ blocked all three.
`, `
@ copied # move for move and then added one more.
@ stepped inside the lunge and tapped # on the shoulder.
@ traded cut for cut with # and landed the last one.
`],
clockguard: [`
@ ducked under the brass fist.
# ticked twice and swung, and @ jumped back on the tick.
@ heard the gears turn and moved before the punch came.
# marched straight at {m}, and @ stepped aside like a gate.
A spring shot out of its elbow, and @ dodged that too.
The clock on its chest struck one, and so did #, but it missed.
`, `
@ jammed the blade into the gears, and # began to run backward.
@ bent the minute hand on its chest, and # stopped to check the time.
`],
silvermask: [`
The thin sword hissed past {s} cheek.
@ blocked the thin blade an inch from {s} nose.
Lord Vale smiled and lunged, and @ knocked the point down.
@ gave one step, blocked twice, and took the step back.
Lord Vale never hurried, so @ watched his shoulder and moved when it moved.
`, `
@ cut a silver button off the long black coat.
@ beat the thin sword aside and struck before Lord Vale could bow.
`],
pirate: [`
@ ducked the cutlass, and it stuck fast.
# roared and charged, and @ stepped aside.
@ blocked the cutlass and pushed it away.
Porridge flew off his hat, and @ dodged that as well.
# swung in a wide circle, and @ waited for him to get dizzy.
@ leaned back, and the cutlass trimmed one hair off {s} head.
`, `
@ pulled the hat down over his eyes and struck.
@ sliced through his belt, and # had to fight with one hand.
`],
crab: [`
@ hopped back from the snapping claw.
One claw snapped high, and @ went low.
@ ran sideways, which confused #.
@ jammed the blade in the claw and twisted free.
# scuttled left, then right, and @ kept up with it.
Both claws came at once, and @ dropped straight down between them.
`, `
@ struck the shell, and a barnacle flew off.
@ tipped # onto its back, and all of its legs waved in the air.
`],
serpent: [`
@ ducked as the long neck whipped over {m}.
# struck like lightning, and @ was quicker.
@ jumped over the silver coils.
The great tail slapped down, and @ dodged the spray.
@ slipped out of the loop before it could tighten.
# rose up, up, and up, and @ dove when it came down.
`, `
@ struck between two silver scales.
@ raced along its back and struck behind the fin.
`],
kraken: [`
A long arm slammed down, and @ leaped away.
@ cut free of the arm around {s} waist.
Two arms came from two sides, and @ dropped flat.
@ hopped over one arm, ducked the next, and lost count.
The Kraken opened its beak and roared, and @ held on tight.
`, `
@ slashed the nearest arm, and it curled up like a spring.
@ pulled two of the long arms into a knot.
`],
scorpion: [`
@ dodged the glass stinger.
The tail stabbed down, and @ jumped aside.
@ blocked one claw and kicked away the other.
# turned to glass and light, and @ watched its shadow instead.
@ backed up as # raised its shining tail.
The stinger stuck in the ground, and @ got out of reach.
`, `
@ struck the clear shell, and a long crack ran across it.
@ got behind the tail and struck where it could not reach {m}.
`],
raider: [`
An arrow hissed past, and @ kept {s} head down.
@ dodged the arrow and heard the next one coming.
# fired from the saddle, and @ dropped flat.
@ knocked the arrow aside with the silver blade.
# aimed for the book, and @ turned {s} back just in time.
Dust and arrows filled the air, and @ rolled out of the way of both.
`, `
@ struck through the dust, and # lost his bow.
@ cut the saddle strap, and # slid slowly out of sight.
`],
mirage: [`
@ blocked the pale sword.
# shimmered and struck, and @ felt the heat of it.
@ blinked, and # was suddenly on the other side.
One knight became three, and @ blocked the only one with a shadow.
@ trusted {s} ears and ducked.
# faded out and in again, and @ stepped back before the blow came.
`, `
@ struck the shimmer, and it rippled like water.
@ swung at the empty air, because that was where # really was.
`],
wyrm: [`
@ dodged the great ring of teeth.
The Wyrm dove under, and @ got out of the way before it came up.
Sand poured down like rain, and @ covered {s} eyes.
The whole desert shook, and @ held on with both hands.
The Wyrm bit down, and the sun jumped backward, and @ dodged a second time.
`, `
@ struck between two rings of its long armor.
@ waited for the Wyrm to rear up and struck its pale belly.
`],
snowwolf: [`
White teeth snapped, and @ pulled away.
@ sidestepped, and # slid right past.
# came without a sound, and @ ducked just in time.
@ swung the blade in a circle to keep # back.
@ lost sight of it in all that white, then saw two eyes and jumped.
# caught {s} scarf and pulled, and @ pulled harder.
`, `
@ struck, and # tumbled away in a cloud of snow.
@ kicked snow at # and swung while it was shaking its head.
`],
wraith: [`
Freezing breath rolled over {m}, and @ dropped low.
@ blocked the icy hand, and frost ran up the blade.
# passed like a cold wind, and @ spun to face it.
@ jumped back as the air itself turned to ice.
A spear of ice flew past and burst into powder.
# reached for {s} heart with one white hand, and @ knocked it aside.
`, `
@ struck, and # cracked like a frozen pond.
@ chipped an icicle from its crown, and # howled.
`],
giant: [`
A boot as big as a boat came down, and @ ran out from under it.
@ dove between the giant legs.
# swung, and the wind of it knocked {s} hat off.
@ dropped flat, and a huge blue hand passed over {m}.
# stomped, and @ bounced like a pea on a drum.
# looked left, so @ went right.
`, `
@ whacked # on the ankle, which was as high as {e} could reach.
@ jabbed a giant toe, and # hopped in a circle.
`],
vorrn: [`
White fire roared past, and @ felt {s} eyebrows freeze.
@ ducked beneath the sweep of a great white wing.
The long tail lashed out, and @ leaped over it.
The dragon snapped, and @ slipped between two teeth.
@ saw her take a breath and got out of the way before she let it go.
`, `
@ cut away a thread of grey, and the dragon shivered.
@ was careful to strike the grey and never the dragon.
`],
papersoldier: [`
The paper sword sliced past {s} sleeve.
@ blocked, and the paper blade bent.
@ turned sideways, and so did #, and it nearly vanished.
Five of them stepped forward as one, and @ stepped back.
# folded itself in half to get under {s} guard, and @ hopped over it.
A paper spear came at {m} like a dart, and @ let it glide by.
`, `
@ struck, and # tore right down the middle.
@ flicked a drop of ink at #, and it went soft and folded up.
`],
blot: [`
The dark reached for {m}, and @ pulled away.
@ held the quill up high, and # flinched.
# poured itself forward, and @ would not be moved.
Something cold brushed {s} arm, and @ shook it off.
@ said {s} own name out loud, and # lost its grip.
# spread out wide and tried to swallow the light, and @ stepped back into it.
`, `
@ cut a line of silver light right through the middle of #.
@ thought of one good thing and struck, and # got smaller.
`],
forgotten: [`
@ caught the heavy sword on {s} own.
The empty helmet turned, and @ moved.
Old armor creaked, and that was all the warning @ got.
@ ducked, and the great sword passed over {m}.
# never made a sound, so @ watched his shield instead.
# struck again and again, as if he had been told to and never told to stop.
`, `
@ struck the old shield, and dust poured out of the armor.
@ knocked the empty helmet around backward.
`],
shadow: [`
The black blade met the silver one.
@ blocked {s} own best move.
The shadow stepped left, and @ stepped right.
It struck where @ would have struck, so @ was ready for it.
The shadow whispered something cruel, and @ blocked that too.
`, `
@ struck, and a piece of the dark fell away.
@ looked {s} shadow in the eye and did not blink.
`],
inkknight: [`
A black sword came down, and @ caught it.
Ink dripped from the blade as it swung past.
@ stepped inside the swing and out again.
# was as tall as a door, so @ ducked and went under.
The black shield slammed forward, and @ slid around it.
@ blocked so hard that ink splashed across {s} sleeve.
`, `
@ struck the breastplate, and it splashed.
@ cut the black sword in two, and it turned back into ink.
`],
hound: [`
All at once there was no sound, and @ jumped.
Silent jaws closed on nothing.
# leaped, and @ felt the quiet rush past {m}.
@ shouted, and # flinched from the noise.
@ could not hear it coming, so {e} watched for the stillness instead.
# circled without a sound, and @ turned with it.
`, `
@ struck, and the sound came back with a pop.
@ sang as loud as {e} could and swung on the last note.
`],
page: [`
@ ducked under a flock of flying pages.
A paper edge nicked {s} sleeve.
@ covered {s} face as the pages whirled by.
The storm spun left, and @ leaned right.
@ batted one page away, and then nine more.
Pages came from everywhere at once, and @ curled up small until they passed.
`, `
@ slashed, and scraps fluttered down like snow.
@ caught a page out of the air and sliced the next one with it.
`],
hush: [`
Grey fingers reached for {m}, and @ stepped back.
@ felt one of {s} own words slip away and grabbed it back.
Everything went quiet, so @ hummed.
The grey closed in, and @ pushed it back with one word.
For a moment @ could not remember {s} own name, and then {e} could.
`, `
@ struck, and a little color leaked back into the world.
@ wrote one true word in the air, and the Hush pulled back.
`],
};

const lines = s => s.trim().split('\n');
export const DEFEND = {}, SPECIAL = {};
for (const [k, [d, a]] of Object.entries(FOE)) { DEFEND[k] = lines(d); SPECIAL[k] = lines(a); }
export const SETS = { strike: lines(STRIKE), defend: lines(DEFENSE), pip: lines(STRIKE_PIP), bram: lines(STRIKE_BRAM), run: lines(RUN), pursue: lines(PURSUE) };
