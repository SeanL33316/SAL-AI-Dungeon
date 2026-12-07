import test from 'node:test';
import assert from 'node:assert/strict';
import { Adventure, beats } from './harness.mjs';

const acSetup = 'MainSettings.InnerSelf.IS_AC_ENABLED_BY_DEFAULT = true;';
const names = ['Rowan Thistledown', 'Elspeth Marrow', 'Corvin Ashgrove', 'Talia Brightwater'];
const storyFor = i => {
  const n = names[i % 4], m = names[(i + 1) % 4];
  return `${n} meets ${m} near the old mill. ${n} speaks quietly with ${m} about the harvest. Later ${n} walks home.`;
};

test('combined: Auto-Cards keeps reading the story during typed-only play', () => {
  const a = new Adventure('src', { setup: acSetup });
  for (let i = 0; i < 40; i++) {
    a.turn(`I greet ${names[i % 4]}.`, storyFor(i), 'Recent Story:\n' + a.history.slice(-6).map(h => h.text).join('\n'));
  }
  assert.ok(a.state.AutoCards.database.titles.lastActionParsed >= 0, 'Auto-Cards never scanned the story');
});

test('combined: Auto-Cards still never replaces a typed action', () => {
  const a = new Adventure('src', { setup: acSetup });
  for (let i = 0; i < 60; i++) {
    const action = `I greet ${names[i % 4]}.`;
    const r = a.turn(action, storyFor(i), 'Recent Story:\n' + a.history.slice(-6).map(h => h.text).join('\n') + '\n' + action);
    assert.doesNotMatch(r.context.text, /informational entry for/);
    assert.match(r.context.text, new RegExp(action.replace('.', '\\.')));
  }
});

test('combined: /sal status does not put arc possibilities into story history', () => {
  const a = new Adventure('src', { setup: 'MainSettings.InnerSelf.IMPORTANT_SCENARIO_CHARACTERS = "Mira, Tobin";' });
  a.turn('I look around the empty square.', 'The square is quiet.', 'Recent Story:\nThe square is quiet.');
  a.evaluate('SAL_state().arc = "1. Tobin returns from the northern war\\n2. Tobin confronts the magistrate\\n3. A storm floods the mill\\n4. The harvest festival begins\\n5. A stranger arrives at dusk"; SAL_saveArc()');
  const status = a.turn('/sal status').output.text;
  assert.doesNotMatch(status, /Tobin/);
  assert.match(status, /Story Arc possibilities: 5/);
  const next = a.turn('I sit down on a bench.', 'You rest.', 'Recent Story:\nThe square is quiet.\nI sit down on a bench.');
  const withoutGuidance = next.context.text.replace(/<<STORY ARC LIGHT[\s\S]*?<<END STORY ARC LIGHT>>/, '');
  assert.doesNotMatch(withoutGuidance, /Tobin/, 'Inner Self was triggered by an arc-only NPC');
});

test('SAL-only: /sal status still lists the arc', () => {
  const a = new Adventure('SAL-only');
  a.turn('/sal redo', beats);
  assert.match(a.turn('/sal status').output.text, /familiar neighbor/);
});

for (const pkg of ['SAL-only', 'src']) {
  test(`${pkg}: beat removal keeps notes a player wrote in the arc card`, () => {
    const a = new Adventure(pkg);
    a.turn('I look around.');
    const manual = 'Player notes: the duke is secretly the heir.\nKeep Mira loyal.\n1. Mira finds the hidden letter\n2. The duke hosts a banquet';
    a.cards.find(c => c.keys === 'Current Story Arc').entry = manual;
    for (let i = 0; i < 12; i++) a.turn('I wait.');
    const card = a.cards.find(c => c.keys === 'Current Story Arc').entry;
    assert.match(card, /duke is secretly the heir/);
    assert.match(card, /Keep Mira loyal/);
    assert.doesNotMatch(card, /hidden letter|banquet/);
    assert.equal(card, a.state.SAL.arc);
  });

  test(`${pkg}: beat removal renumbers remaining items and clears a finished generated arc`, () => {
    const a = new Adventure(pkg);
    a.turn('/sal redo', beats);
    a.evaluate('SAL_removeFirstArcItem()');
    assert.match(a.state.SAL.arc, /^1\. A familiar neighbor discovers a missing map$/m);
    assert.equal((a.state.SAL.arc.match(/OPTIONAL STORY ARC LIGHT POSSIBILITIES:/g) || []).length, 1);
    for (let i = 0; i < 7; i++) a.evaluate('SAL_removeFirstArcItem()');
    assert.equal(a.state.SAL.arc, '');
    assert.equal(a.cards.find(c => c.keys === 'Current Story Arc').entry, '');
  });

  test(`${pkg}: status reports AI Dungeon's Optimized Context setting`, () => {
    const off = new Adventure(pkg);
    assert.match(off.turn('/sal status').output.text, /Optimized Context setting: unknown/);
    const on = new Adventure(pkg, { info: { useCacheEfficient: true } });
    on.turn('I look around.');
    assert.match(on.turn('/sal status').output.text, /Optimized Context setting: on \(SAL guidance may not reach the AI/);
  });
}


test('combined: failed planning preview stays out of story history', () => {
  const a = new Adventure('src');
  a.turn('I walk into town.');
  a.evaluate('SAL_state().lastArcGenerationStatus = "failed"; SAL_state().lastPlanningOutputPreview = "Hypothetical NPC Zorvan appears";');
  const status = a.turn('/sal status').output.text;
  assert.doesNotMatch(status, /Zorvan/);
  assert.match(status, /hidden to protect story history/);
});

for (const pkg of ['SAL-only', 'src']) {
  test(pkg + ': explicit numbered notes survive beat expiration', () => {
    const a = new Adventure(pkg);
    a.turn('I look around.');
    const manual = 'SAL PLAYER NOTES:\n1. Keep Mira loyal\nSAL POSSIBILITIES:\n1. A new letter arrives\n2. A storm approaches';
    a.evaluate('SAL_state().arc = ' + JSON.stringify(manual) + '; SAL_saveArc(); SAL_removeFirstArcItem();');
    assert.equal(a.state.SAL.arc, 'SAL PLAYER NOTES:\n1. Keep Mira loyal\nSAL POSSIBILITIES:\n1. A storm approaches');
    assert.equal(a.cards.find(c => c.keys === 'Current Story Arc').entry, a.state.SAL.arc);
  });
  test(pkg + ': ambiguous numbered blocks are not silently edited', () => {
    const a = new Adventure(pkg);
    a.turn('I look around.');
    const manual = '1. Keep Mira loyal\n\n1. A new letter arrives\n2. A storm approaches';
    a.evaluate('SAL_state().arc = ' + JSON.stringify(manual) + '; SAL_saveArc(); SAL_removeFirstArcItem();');
    assert.equal(a.state.SAL.arc, manual);
  });
  test(pkg + ': Optimized Context reports transitions and missing flag', () => {
    const a = new Adventure(pkg, { info: { useCacheEfficient: true } });
    a.turn('I look around.');
    assert.match(a.turn('/sal status').output.text, /Optimized Context setting: on/);
    a.options.info = { useCacheEfficient: false };
    a.turn('I look around.');
    assert.match(a.turn('/sal status').output.text, /Optimized Context setting: off/);
    a.options.info = {};
    a.turn('I look around.');
    assert.match(a.turn('/sal status').output.text, /Optimized Context setting: unknown/);
  });
}

test('combined: Auto-Cards scan progresses across 100 typed actions', () => {
  const a = new Adventure('src', { setup: acSetup });
  let early;
  for (let i = 0; i < 100; i++) {
    const action = 'I greet ' + names[i % 4] + ' and ask about market day ' + i + '.';
    const r = a.turn(action, storyFor(i) + ' The market day number is ' + i + '.', 'Recent Story:\n' + a.history.slice(-6).map(h => h.text).join('\n'));
    assert.ok(r.context.text.includes(action), 'Typed input missing at turn ' + i);
    assert.doesNotMatch(r.context.text, /informational entry for/);
    if (i === 19) early = a.state.AutoCards.database.titles.lastActionParsed;
  }
  const late = a.state.AutoCards.database.titles.lastActionParsed;
  assert.ok(Number.isInteger(early) && early >= 0 && late > early, 'Auto-Cards scan did not advance: ' + early + ' -> ' + late);
});
