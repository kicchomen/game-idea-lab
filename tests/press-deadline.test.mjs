import test from 'node:test';
import assert from 'node:assert/strict';
import { Edition, STORIES, SIZE, FOLD, ARRIVAL, DEADLINE, occupant, obstruction, assess } from '../games/press-deadline/engine.mjs';

function place(game, id, x, y) {
  game.select(id);
  game.tap(x, y);
  assert.equal(game.selected, null);
  assert.deepEqual(game.layout[id], [x, y]);
}

function occupiedCells(layout) {
  const seen = new Set();
  for (const [id, [x, y]] of Object.entries(layout)) {
    const { w, h } = STORIES[id];
    for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) {
      assert.ok(i >= 0 && j >= 0 && i < SIZE && j < SIZE);
      assert.ok(id !== 'flash' || j < FOLD);
      assert.ok(!seen.has(i + ':' + j));
      seen.add(i + ':' + j);
      assert.equal(occupant(layout, i, j), id);
    }
  }
  return seen;
}

test('The clock begins on picking an article, not load, empty paper, help or early print', () => {
  const g = new Edition();
  assert.deepEqual([g.seconds, g.incoming], [60,16]);
  g.advance(999_000);
  g.tap(0, 2);
  g.print();
  g.select('flash');
  assert.equal(g.notice, 'waiting');
  g.pause(); g.resume(); g.advance(100_000);
  assert.equal(g.elapsed, 0);
  assert.equal(g.phase, 'ready');
  g.select('market');
  g.advance(1001);
  assert.deepEqual([g.seconds, g.incoming], [59,15]);
});

test('All six upper flash anchors blocked until the initial centre feature moves', () => {
  const g = new Edition();
  for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) {
    assert.equal(obstruction(g.layout, 'flash', x, y), 'overlap');
  }
  g.tap(2, 1); // Any of its four cells can pick it up.
  assert.equal(g.selected, 'feature');
  g.tap(2, 0); // Shift one column, overlapping the old footprint.
  assert.deepEqual(g.layout.feature, [2, 0]);
  assert.equal(obstruction(g.layout, 'flash', 0, 0), null);
  assert.equal(g.history.length, 1);
  occupiedCells(g.layout);
});

test('No wrapping, no overlapping, cancelled selections do not edit or add history', () => {
  const g = new Edition();
  g.select('market');
  g.tap(3, 3);
  assert.equal(g.notice, 'edge');
  g.tap(0, 1); // Cell itself free, second square occupied.
  assert.equal(g.notice, 'overlap');
  assert.equal(g.selected, 'market');
  assert.equal(g.history.length, 0);
  g.select('market');
  assert.equal(g.selected, null);
  g.tap(1, 0); g.tap(1, 0);
  assert.equal(g.selected, null);
  assert.equal(g.history.length, 0);
  g.select('sky'); g.tap(3, 3);
  assert.equal(g.notice, 'edge');
  g.tap(3, 1);
  assert.deepEqual(g.layout.sky, [3,1]); // Feature stories can cross the fold.
  assert.equal(g.report.upper, 5);
});

test('Flash lands after exact elapsed time without stealing a picked-up card', () => {
  const g = new Edition();
  g.tap(1, 0);
  g.advance(ARRIVAL-1);
  g.print();
  assert.equal(g.phase, 'editing');
  assert.equal(g.notice, 'waiting');
  assert.equal(g.incoming, 1);
  g.advance(1);
  assert.equal(g.incoming, 0);
  assert.equal(g.seconds, 44);
  assert.equal(g.notice, 'arrived');
  assert.equal(g.selected, 'feature');
  g.tap(0, 2);
  g.select('flash'); g.tap(2, 2);
  assert.equal(g.notice, 'fold');
  assert.equal(g.layout.flash, undefined);
  g.tap(3, 1);
  assert.equal(g.notice, 'edge');
  g.tap(1, 1);
  assert.equal(g.report.flash, true);
});

test('Undo is atomic across arrival: never undoes time or hides the new article', () => {
  const g = new Edition();
  place(g, 'market', 2, 3);
  g.advance(ARRIVAL);
  place(g, 'feature', 0, 2);
  place(g, 'flash', 2, 1);
  g.undo(); g.undo();
  assert.deepEqual(g.layout, {feature:[1,0],market:[2,3]});
  g.undo(); g.undo();
  assert.deepEqual(g.layout, {feature:[1,0]});
  assert.equal(g.seconds, 44);
  assert.equal(g.incoming, 0);
  g.select('flash');
  assert.equal(g.selected, 'flash');
});

test('Pause/resume freezes countdown, selection, undo, and print', () => {
  const g = new Edition();
  place(g, 'market', 0, 2);
  g.tap(1, 0);
  g.advance(10_000); g.pause(); g.pause();
  const before = JSON.stringify(g);
  g.advance(100_000); g.undo(); g.tap(3,3); g.select('port'); g.print();
  assert.equal(JSON.stringify(g), before);
  g.resume(); g.advance(6000);
  assert.equal(g.phase, 'editing');
  assert.equal(g.incoming, 0);
});

test('Minimal win after initial premature print: a new red headline plus two distinct desks', () => {
  const g = new Edition();
  place(g, 'feature', 0, 2);
  place(g, 'port', 3, 0);
  g.print();
  assert.equal(g.notice, 'waiting');
  g.advance(ARRIVAL);
  place(g, 'flash', 0, 0);
  assert.deepEqual(g.report, {
    flash: true, count: 3, local: true, culture: true,
    upper: 3, ready: true, complete: false, perfect: false,
  });
  g.print();
  assert.equal(g.phase, 'printed');
});

test('A distinct five-story edition can fill all eight squares above the fold', () => {
  const g = new Edition();
  place(g, 'feature', 2, 0);
  place(g, 'market', 0, 1);
  place(g, 'port', 2, 2);
  place(g, 'sky', 0, 2);
  g.advance(DEADLINE - 1);
  place(g, 'flash', 0, 0);
  assert.equal(g.seconds, 1);
  assert.equal(occupiedCells(g.layout).size, 11);
  assert.ok(g.report.perfect);
  g.print();
  assert.equal(g.phase, 'printed');
  g.advance(1);
  assert.equal(g.phase, 'printed');
});

test('A high story count alone cannot qualify: a missing flash or missing desk is a rejection', () => {
  const g = new Edition();
  place(g, 'feature', 0, 2);
  place(g, 'sky', 3, 0);
  g.advance(ARRIVAL);
  place(g, 'flash', 0, 0);
  assert.equal(g.report.count, 3);
  g.print();
  assert.equal(g.phase, 'rejected');
  assert.equal(g.notice, 'noLocal');
  const second = new Edition();
  place(second, 'market', 0, 2);
  place(second, 'port', 3, 3);
  second.advance(ARRIVAL);
  second.print();
  assert.equal(second.phase, 'rejected');
  assert.equal(second.notice, 'noFlash');
  assert.equal(assess({ port: [0,2],market:[2,3], flash:[0,0] }).ready, false);
  assert.equal(assess({ feature:[0,2], port:[2,3], flash:[2,2] }).ready, false);
});

test('Deadline beats a valid but unprinted layout and locks all actions; retry is clean', () => {
  const g = new Edition();
  place(g, 'feature', 0, 2);
  place(g, 'port', 3, 0);
  g.advance(ARRIVAL);
  place(g, 'flash', 0, 0);
  assert.ok(g.report.ready);
  g.advance(DEADLINE-ARRIVAL);
  assert.equal(g.phase, 'late');
  const before = JSON.stringify(g);
  g.select('market'); g.tap(1,3); g.undo(); g.print(); g.pause(); g.resume(); g.advance(100);
  assert.equal(JSON.stringify(g), before);
  const retry = new Edition();
  assert.deepEqual(retry.layout, { feature: [1,0] });
  assert.deepEqual([retry.seconds, retry.incoming, retry.history.length], [60,16,0]);
});

test('Every story anchor is checked against an independent cell-set oracle', () => {
  const layout = {feature: [2,0],market:[0,1],port:[2,2],sky:[0,2],flash:[0,0]};
  for (const [id, {w,h}] of Object.entries(STORIES)) {
    const others = Object.fromEntries(Object.entries(layout).filter(([key]) => key !== id));
    const blocked = occupiedCells(others);
    for (let y = -1; y < 5; y++) for (let x = -1; x < 5; x++) {
      let allowed = true;
      for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) {
        if (i < 0 || j < 0 || i > 3 || j > (id === 'flash' ? 1 : 3) || blocked.has(i + ':' + j)) allowed = false;
      }
      assert.equal(obstruction(layout,id,x,y) === null, allowed, [id,x,y].join(','));
    }
  }
});


test('Enumerate reachable layouts with both the mandatory feature and flash in place', () => {
  // Independent 16-bit board: no engine placement helper in the enumeration.
  const layout = {};
  const ids = ['feature', 'flash', 'market', 'port', 'sky'];
  let legal = 0, wins = 0, perfect = 0;
  function visit(index, mask) {
    if (index === ids.length) {
      legal++;
      const result = assess(layout);
      const expectedWin = Boolean(layout.market || layout.port);
      const expectedPerfect = Boolean(layout.market && layout.port && layout.sky && (mask & 255) === 255);
      assert.equal(result.ready, expectedWin);
      assert.equal(result.perfect, expectedPerfect);
      if (result.ready) wins++;
      if (result.perfect) perfect++;
      return;
    }
    const id = ids[index];
    if (index > 1) visit(index + 1, mask);
    const {w, h} = STORIES[id];
    for (let y = 0; y + h <= (id === 'flash' ? 2 : 4); y++) for (let x = 0; x + w <= 4; x++) {
      let bits = 0;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) bits |= 1 << ((y+j)*4 + x+i);
      if (mask & bits) continue;
      layout[id] = [x,y];
      visit(index + 1, mask | bits);
      delete layout[id];
    }
  }
  visit(0, 0);
  assert.deepEqual({legal,wins,perfect}, {legal:7588,wins:7385,perfect:126});
});
