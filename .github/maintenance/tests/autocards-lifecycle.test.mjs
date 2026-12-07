import test from 'node:test';
import assert from 'node:assert/strict';
import { Adventure } from './harness.mjs';

const title = 'Rowan Thistledown';
const announced = 'Auto-Cards:\nGenerating card for "Rowan Thistledown"';
const added = 'Auto-Cards:\n"Rowan Thistledown" was successfully added to your story cards!';
const progress = percent => '>>> please select "continue" (' + percent + '%) <<<\n\n';
const action = 'I close the shutters.';
const narrative = 'Rain taps against the shutters.';
const fragment = 'Rowan Thistledown keeps a ledger of the village harvest.';
const remainder = [
  'Rowan Thistledown oversees a network of isolated farms scattered throughout the valley.',
  'The grain from the northern fields goes to the mill before traveling downriver on barges.',
  'During the winter, each household receives a share of the remaining supply from the old stone granary.',
  'A brass seal on the storeroom door keeps the village council accountable for each distribution.',
  'Invoices for the spring seed shipments are held at the courthouse until the merchants settle their accounts.',
  'Members of the council inspect the floodgates after heavy rains to keep the millpond from overflowing.'
].join(' ');

function adventure({ standalone = false } = {}) {
  const a = new Adventure('src', {
    setup: 'MainSettings.InnerSelf.IS_AC_ENABLED_BY_DEFAULT = true;',
    ...(standalone && {
      source: (file, source) => file === '1-Library.js'
        ? source.split('// SAL — STORY ARC LIGHT — AI DUNGEON LIBRARY')[0]
        : 'InnerSelf(' + JSON.stringify({
            '2-Input.js': 'input', '3-Context.js': 'context', '4-Output.js': 'output'
          }[file]) + '); ({ text, stop: globalThis.stop === true });'
    })
  });
  a.history = [{ type: 'start', text: 'You stand at the village gate.' }];
  for (let i = 1; i <= 14; i++) {
    a.history.push({ type: 'continue', text: 'You spot Rowan Thistledown near the mill on market day ' + i + '.' });
  }
  a.count = a.history.length;
  // Initialize control cards before making a candidate eligible.
  play(a, { output: 'The mill falls quiet.' });
  a.state.AutoCards.generation.cooldown = 0;
  return a;
}

function play(a, { input, type = 'story', output, contextPrefix = '' } = {}) {
  if (input !== undefined) {
    a.count++;
    const result = a.run('input', input);
    a.history.push({ type, text: result.text });
  }
  const base = contextPrefix + 'Recent Story:\n' + a.history.slice(-8).map(h => h.text).join('\n');
  const context = a.run('context', base);
  const messageQueue = [...a.state.AutoCards.message.pending];
  if (output === undefined) return { context, messageQueue };
  const result = a.run('output', output);
  a.history.push({ type: 'continue', text: result.text });
  a.count++;
  return { context, messageQueue, text: result.text, message: a.state.message };
}

test('typed action scans an eligible title without queueing or announcing it', () => {
  const a = adventure();
  const beforeMessage = a.state.message;
  const lastParsed = a.state.AutoCards.database.titles.lastActionParsed;
  const typed = play(a, { input: action, output: narrative });
  assert.equal(typed.context.stop, false);
  assert.ok(typed.context.text.endsWith(action));
  assert.equal(typed.text, " " + narrative);
  assert.deepEqual(typed.messageQueue, []);
  assert.equal(typed.message, beforeMessage);
  assert.deepEqual(a.state.AutoCards.generation.pending, []);
  assert.deepEqual(a.state.AutoCards.generation.workpiece, {});
  assert.ok(a.state.AutoCards.database.titles.lastActionParsed > lastParsed);
  assert.ok(a.state.AutoCards.database.titles.candidates.some(candidate => candidate[0] === title));

  const first = play(a, { output: fragment });
  assert.match(first.context.text, /informational entry for Rowan Thistledown/);
  assert.deepEqual(first.messageQueue, ['Generating card for "Rowan Thistledown"']);
  assert.equal(first.message, announced);
  assert.equal(first.text, '\n\n' + progress(20));
  assert.equal(a.cards.some(card => card.title === title), false);

  const next = play(a, { output: remainder });
  assert.equal(next.text, progress(100));
  assert.equal(next.message, added);
  assert.equal(a.cards.filter(card => card.title === title).length, 1);
  assert.equal(a.state.SAL.turn, 2);
});

test('standalone Inner Self starts Auto-Cards during typed play and reports upstream progress', () => {
  const a = adventure({ standalone: true });
  const first = play(a, { input: action, output: fragment });
  assert.match(first.context.text, /informational entry for Rowan Thistledown/);
  assert.equal(first.message, announced);
  assert.equal(first.text, '\n\n' + progress(20));
  const next = play(a, { output: remainder });
  assert.equal(next.text, progress(100));
  assert.equal(next.message, added);
});

test('an interrupted private call and a typed turn do not advance an in-flight card', () => {
  const a = adventure();
  const first = play(a, { output: fragment });
  assert.equal(first.text, '\n\n' + progress(20));
  assert.equal(first.message, announced);
  const work = structuredClone(a.state.AutoCards.generation);

  const interrupted = play(a);
  assert.match(interrupted.context.text, /informational entry for Rowan Thistledown/);
  assert.deepEqual(interrupted.messageQueue, []);

  const typed = play(a, { input: action, output: narrative });
  assert.equal(typed.context.stop, false);
  assert.ok(typed.context.text.endsWith(action));
  assert.equal(typed.text, ' ' + narrative);
  assert.equal(typed.message, announced);
  assert.deepEqual(typed.messageQueue, []);
  assert.deepEqual(a.state.AutoCards.generation, work);

  const resumed = play(a, { output: remainder });
  assert.equal(resumed.text, '\n\n' + progress(100));
  assert.equal(resumed.message, added);
  const card = a.cards.find(card => card.title === title);
  assert.match(card.entry, /keeps a ledger of the village harvest/i);
  assert.ok(!card.entry.includes(narrative));
});

test('typed turns ingest memories and defer compression until Continue', () => {
  const a = adventure();
  const memory = 'Rowan Thistledown repaired the sluice gates before the flood.';
  const summary = 'Summary: Rowan Thistledown remembered the warning: open the sluice at dawn.';
  const header = '{updates: true, limit: 1750}';
  const contextPrefix = 'World Lore:\n{title: Rowan Thistledown}\nA mill steward.\nMemories:\n>>> please select "continue" (20%) <<<\n' + memory + '\n';
  a.cards.push({
    id: 100, title, keys: title, type: 'character', entry: '{title: Rowan Thistledown}\nA mill steward.',
    description: header
  });

  const typed = play(a, { input: action, output: narrative, contextPrefix });
  const card = () => a.cards.find(card => card.title === title);
  assert.ok(!typed.context.text.includes('>>>'));
  assert.equal(typed.text, ' ' + narrative);
  assert.equal(card().description, header + '\n- ' + memory);

  const longMemory = 'Rowan Thistledown recorded the village harvest and the water level of the millpond. '.repeat(24).trim();
  card().description += '\n- ' + longMemory;
  const description = card().description;
  const secondTyped = play(a, { input: action, output: narrative, contextPrefix });
  assert.equal(secondTyped.text, ' ' + narrative);
  assert.ok(!secondTyped.context.text.includes('Summarize and condense'));
  assert.equal(a.state.AutoCards.compression.titleKey, '');
  assert.deepEqual(secondTyped.messageQueue, []);
  assert.equal(card().description, description);

  const compressed = play(a, { contextPrefix, output: summary });
  assert.match(compressed.context.text, /Summarize and condense/);
  assert.equal(compressed.text, '\n\n' + progress(100));
  assert.equal(compressed.message, 'Auto-Cards:\nMemories for "Rowan Thistledown" were successfully summarized!');
  assert.equal(card().description, header + '\n- Rowan Thistledown remembered the warning: open the sluice at dawn.');
});

test('an explicit /AC request still uses its typed turn for private generation', () => {
  const a = adventure();
  const cmd = play(a, { input: '/AC {Mira Bellweather}', output: fragment });
  assert.match(cmd.context.text, /informational entry for Mira Bellweather/);
  assert.deepEqual(cmd.messageQueue, ['Generating card for "Mira Bellweather"']);
  assert.equal(cmd.message, 'Auto-Cards:\nGenerating card for "Mira Bellweather"');
  assert.equal(cmd.text, progress(20));
  assert.equal(a.state.AutoCards.generation.workpiece.title, 'Mira Bellweather');
});

test('SAL utility and planning calls leave Auto-Cards private work untouched', () => {
  const a = adventure();
  assert.equal(play(a, { output: fragment }).text, '\n\n' + progress(20));
  const stateBefore = structuredClone(a.state.AutoCards);

  const status = play(a, { input: '/sal status', output: 'OK' });
  assert.equal(status.context.text, 'SAL utility command. Reply with OK only.');
  assert.match(status.text, /Story Arc Light 1\.3\.14/);
  assert.deepEqual(a.state.AutoCards, stateBefore);
  assert.equal(a.state.SAL.turn, 1);

  const planning = play(a, { input: '/sal redo', output: 'A model response that is not a valid list.' });
  assert.match(planning.context.text, /Story Arc Light possibilities:/);
  assert.deepEqual(a.state.AutoCards, stateBefore);
  assert.equal(a.state.SAL.turn, 1);

  const resumed = play(a, { output: remainder });
  assert.equal(resumed.text, '\n\n' + progress(100));
  assert.equal(resumed.message, added);
});
