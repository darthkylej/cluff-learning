import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanMisspellings, replaceWord, sameSpelling, hintFor, settleEdited, publicWords, appears, couldBeName } from '../server/essay-core.js';

const text = "Chickins are great. The chickins lay alot of eggs and I dont mind. My chickinsfoot is a plant.";
test('marks only what is really there', () => {
  const w = cleanMisspellings([
    { wrong: 'chickins', correct: 'chickens' }, { wrong: 'Chickins', correct: 'chickens' }, { wrong: 'alot', correct: 'a lot' },
    { wrong: 'dont', correct: "don't" }, { wrong: 'eggs', correct: 'eggs' }, { wrong: 'zebra', correct: 'zebras' }], text);
  assert.deepEqual(w.map(x => x.wrong), ['chickins', 'alot', 'dont']);
});
test('replaces every copy, keeps capitals, leaves other words alone', () => {
  const t = replaceWord(text, 'chickins', 'chickens');
  assert.match(t, /^Chickens are great\. The chickens lay/); assert.match(t, /chickinsfoot/);
  assert.match(replaceWord(t, 'dont', "don't"), /I don't mind/);
});
test("does not match inside a contraction", () => { assert.equal(appears("I can't go", 'can'), false); assert.equal(appears('the dogs’ bed', 'dogs'), true); });
test('forgives curly quotes and accents', () => { assert.ok(sameSpelling('Don’t', "don't")); assert.ok(sameSpelling('pinata', 'piñata')); assert.ok(!sameSpelling('definately', 'definitely')); });
test('hints show half', () => { assert.equal(hintFor('money'), 'm o n _ _'); assert.equal(hintFor('a lot'), 'a   l _ _'); });
test('settled words never come back', () => {
  assert.equal(cleanMisspellings([{ wrong: 'Zorblax', correct: 'Zorro' }], 'Zorblax ran', [{ wrong: 'Zorblax', correct: 'Zorro' }]).length, 0);
});
test('answers stay hidden until earned', () => {
  const w = cleanMisspellings([{ wrong: 'mony', correct: 'money' }], 'mony');
  assert.equal(JSON.stringify(publicWords(w)).includes('money'), false);
  w[0].tries = 4; assert.equal(publicWords(w)[0].answer, 'money');
  assert.equal(settleEdited(w, 'cash')[0].status, 'fixed');
});

test('only real-looking names can be kept as names', () => {
  assert.equal(couldBeName('My rooster Zorblax is brave.', 'Zorblax', 'zoo'), true);
  assert.equal(couldBeName('Definately the best. I agree.', 'Definately', 'definitely'), false);
  assert.equal(couldBeName('Yes! Definately the best.', 'Definately', 'definitely'), false);
  assert.equal(couldBeName('Chickins are fun. I like chickins.', 'Chickins', 'chickens'), false);
  assert.equal(couldBeName('Zorblax is brave.', 'Zorblax', 'Zorbax'), true);
});
