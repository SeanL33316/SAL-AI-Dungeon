import test from 'node:test';
import assert from 'node:assert/strict';
import { Adventure, beats } from './harness.mjs';

for (const pkg of ['SAL-only', 'src']) {
  const ideas = beats.split('\n').map(line => line.replace(/^\d+\.\s+/, ''));
  const parse = (a, value) => a.evaluate('SAL_extractArcResult(' + JSON.stringify(value) + ')');
  test(pkg + ': duplicates do not count as usable possibilities', () => {
    const a = new Adventure(pkg);
    for (const format of [
      JSON.stringify(Array(5).fill(ideas[0])),
      Array.from({length:5}, (_,i) => (i+1) + '. ' + ideas[0]).join('\n'),
      Array(5).fill('- ' + ideas[0]).join('\n'),
      Array(5).fill(ideas[0]).join('\n')
    ]) {
      const r = parse(a, format);
      assert.equal(r.count, 1);
      assert.equal(r.numbered, '');
    }
    const valid = parse(a, JSON.stringify([ideas[0], ideas[0].toUpperCase()+'!', ...ideas.slice(1,5)]));
    assert.equal(valid.count, 5);
    assert.ok(valid.numbered);
  });
  test(pkg + ': times and decimals within numbered lines are preserved', () => {
    const a = new Adventure(pkg);
    const list = ['The clock strikes 2:30 near the bridge', 'Mira finds a 3.5 meter rope', ...ideas.slice(2,5)];
    const r = parse(a, list.map((item,i) => (i+1)+'. '+item).join('\n')+'\n\nHope this helps!');
    assert.equal(r.count, 5);
    assert.equal(r.numbered, list.map((item,i) => (i+1)+'. '+item).join('\n'));
    const inline = parse(a, list.map((item,i) => (i+1)+') '+item).join(' ')+' Hope this helps!');
    assert.equal(inline.numbered, r.numbered);
  });
  test(pkg + ': filler cannot form an arc and failure preserves previous pacing', () => {
    const a = new Adventure(pkg);
    a.turn('/sal redo', beats);
    const old = a.state.SAL.arc;
    const pacing = [a.state.SAL.arcSavedTurn,a.state.SAL.arcStartItems,a.state.SAL.arcBeatsRemoved];
    const r = a.turn('/sal redo', JSON.stringify(['yes','no','maybe','okay','sure']));
    assert.match(r.output.text, /old arc kept/);
    assert.equal(a.state.SAL.arc, old);
    assert.deepEqual([a.state.SAL.arcSavedTurn,a.state.SAL.arcStartItems,a.state.SAL.arcBeatsRemoved], pacing);
    assert.equal(parse(a, '1. A letter arrives\n2. A friend returns\n3. A storm approaches\n4. A door opens\n5. Hope this helps!').count, 4);
  });
  test(pkg + ': manual edits retain canonical player-first rules without card mutation', () => {
    const a = new Adventure(pkg);
    a.turn('/sal redo', beats);
    const manual = '1. The player accepts the quest.';
    a.cards.find(c => c.keys === 'Current Story Arc').entry = manual;
    const r = a.turn('I refuse the quest.', 'The quest giver nods.');
    assert.match(r.context.text, /newest explicit input has absolute priority/);
    assert.match(r.context.text, /Never force, assume, or manufacture a player decision/);
    assert.match(r.context.text, /possible futures, not completed events or NPC memories/);
    assert.ok(r.context.text.trimEnd().endsWith('I refuse the quest.'));
    assert.equal(a.cards.find(c => c.keys === 'Current Story Arc').entry, manual);
    a.turn('/sal redo', beats);
    const generated = a.turn('I walk away.').context.text;
    assert.equal((generated.match(/OPTIONAL STORY ARC LIGHT POSSIBILITIES:/g)||[]).length, 1);
  });
}
