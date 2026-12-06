import test from 'node:test';
import assert from 'node:assert/strict';
import { RULEBOOK, RULESET_VERSION } from './rules/rulebook.js';
import { GAME_NAMES } from './games.js';
import { ArenaStore } from './store.js';

test('published rulebook covers every game with explicit mode differences and limits', () => {
  assert.deepEqual(RULEBOOK.map(r=>r.id).sort(), Object.keys(GAME_NAMES).sort());
  for (const rule of RULEBOOK) { assert.ok(rule.variant && rule.play.length && rule.finish && rule.online && rule.offline && rule.limits.length); }
  assert.match(RULEBOOK.find(r=>r.id==='go').limits.join(' '),/Chưa có bước/);
  assert.match(RULEBOOK.find(r=>r.id==='xiangqi').limits.join(' '),/trường chiếu/);
});
test('new room pins its published rulebook without changing stake or state', t => {
  const store=new ArenaStore(':memory:');t.after(()=>store.close());
  const user=store.register('rules_player','password123').user;
  const m=store.create(user.id,{name:'Rules',game:'xiangqi',stake:0});
  assert.equal(m.rules.version,RULESET_VERSION);assert.equal(m.rules.entry.id,'xiangqi');
  assert.deepEqual(store.match(m.id).rules,m.rules);assert.equal(store.ledger(user.id).length,0);
});
