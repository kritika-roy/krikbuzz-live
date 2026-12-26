import test from 'node:test';
import assert from 'node:assert/strict';
import { nextBall } from '../src/sim.js';
import { answer, REFUSAL } from '../src/answer.js';

const start = { game: 1, innings: 1, target: null, runs: 0, wickets: 0, legal: 0, striker: 0, nonStriker: 1, next: 2 };

test('wide adds a run but not a legal ball', () => {
  const { event } = nextBall(start, { extra: 'wide' });
  assert.equal(event.score.runs, 1);
  assert.equal(event.score.overs, '0.0');
});

test('six legal balls complete an over and rotate strike', () => {
  let state = start;
  for (let i = 0; i < 6; i++) state = nextBall(state, { runs: 0 }).state;
  assert.equal(state.legal, 6);
  assert.equal(state.striker, 1);
});

test('chase ends when the target is reached', () => {
  const { event, state } = nextBall({ ...start, innings: 2, target: 4 }, { runs: 4 });
  assert.equal(event.inningsOver, true);
  assert.equal(state.game, 2);
});

test('ask answers from data and refuses the rest', () => {
  const balls = [nextBall(start, { runs: 4 }).event];
  assert.match(answer('What is the score?', balls), /4\/0/);
  assert.equal(answer('Who will win?', balls), REFUSAL);
});
