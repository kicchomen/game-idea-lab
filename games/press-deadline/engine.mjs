// One edition, one clock. Coordinates are zero-based [column, row] on the unfolded sheet.
export const SIZE = 4;
export const FOLD = 2;
export const DEADLINE = 60_000;
export const ARRIVAL = 16_000;
export const STORIES = Object.freeze({
  feature: { title: '花火特集', theme: '文化', w: 2, h: 2, icon: 'firework' },
  market:  { title: '朝市再開', theme: '地域', w: 2, h: 1, icon: 'fish' },
  port:    { title: '港だより', theme: '地域', w: 1, h: 1, icon: 'ship' },
  sky:     { title: '星空観測', theme: '文化', w: 1, h: 2, icon: 'scope' },
  flash:   { title: '停電速報', theme: '速報', w: 2, h: 1, icon: 'bolt' },
});
Object.values(STORIES).forEach(Object.freeze);

function inPaper(x, y) {
  return Number.isInteger(x) && Number.isInteger(y) &&
    x >= 0 && y >= 0 && x < SIZE && y < SIZE;
}

export function occupant(layout, x, y, ignore) {
  for (const [id, [left, top]] of Object.entries(layout)) {
    const { w, h } = STORIES[id];
    if (id !== ignore && x >= left && y >= top && x < left + w && y < top + h) return id;
  }
  return null;
}

export function obstruction(layout, id, x, y) {
  if (!Object.hasOwn(STORIES, id)) return 'unknown';
  const { w, h } = STORIES[id];
  if (!inPaper(x, y) || x + w > SIZE || y + h > SIZE) return 'edge';
  if (id === 'flash' && y + h > FOLD) return 'fold';
  for (let i = x; i < x + w; i++) {
    for (let j = y; j < y + h; j++) {
      // The item's old footprint is vacated as part of the same move.
      if (occupant(layout, i, j, id)) return 'overlap';
    }
  }
  return null;
}

export function assess(layout) {
  const ids = Object.keys(layout);
  const themes = new Set(ids.filter(id => id !== 'flash').map(id => STORIES[id].theme));
  const flash = Boolean(layout.flash && layout.flash[1] + STORIES.flash.h <= FOLD);
  const upper = ids.reduce((count, id) => {
    const { w, h } = STORIES[id];
    return count + w * Math.max(0, Math.min(h, FOLD - layout[id][1]));
  }, 0);
  const complete = ids.length === Object.keys(STORIES).length;
  const ready = flash && themes.size >= 2 && ids.length >= 3;
  return {
    flash, count: ids.length, culture: themes.has('文化'), local: themes.has('地域'),
    upper, ready, complete, perfect: complete && upper === FOLD * SIZE && ready,
  };
}

export class Edition {
  constructor() {
    this.phase = 'ready';
    this.elapsed = 0;
    this.selected = null;
    this.layout = { feature: [1, 0] };
    this.history = [];
    this.notice = '';
  }

  get seconds() { return Math.ceil((DEADLINE - this.elapsed) / 1000); }
  get incoming() { return Math.max(0, Math.ceil((ARRIVAL - this.elapsed) / 1000)); }
  get editable() { return this.phase === 'ready' || this.phase === 'editing'; }
  get ended() { return !this.editable && this.phase !== 'paused'; }
  get report() { return assess(this.layout); }

  // Only the controller supplies elapsed time. A paused or unstarted edition cannot expire.
  advance(ms) {
    if (this.phase !== 'editing' || !Number.isFinite(ms) || ms <= 0) return;
    const pending = this.incoming > 0;
    this.elapsed = Math.min(DEADLINE, this.elapsed + ms);
    if (this.seconds === 0) {
      this.phase = 'late';
      this.notice = 'deadline';
      this.selected = null;
    } else if (pending && this.incoming === 0) {
      // An incoming flash never steals an in-progress placement.
      this.notice = 'arrived';
    }
  }

  pause() {
    if (!this.editable) return;
    this.beforePause = this.phase;
    this.phase = 'paused';
  }

  resume() {
    if (this.phase === 'paused') this.phase = this.beforePause;
  }

  select(id) {
    if (!this.editable || !Object.hasOwn(STORIES, id)) return;
    if (id === 'flash' && this.incoming) {
      this.notice = 'waiting';
      return;
    }
    this.phase = 'editing';
    this.selected = this.selected === id ? null : id;
    this.notice = '';
  }

  tap(x, y) {
    if (!this.editable || !inPaper(x, y)) return;
    const id = this.selected;
    if (!id) {
      const hit = occupant(this.layout, x, y);
      if (hit) this.select(hit);
      else this.notice = 'pick';
      return;
    }
    const previous = this.layout[id];
    if (previous && previous[0] === x && previous[1] === y) {
      this.selected = null;
      this.notice = '';
      return;
    }
    const blocked = obstruction(this.layout, id, x, y);
    if (blocked) {
      this.notice = blocked;
      return;
    }
    // Immutable snapshots keep a move atomic, even if the old/new rectangles overlap.
    this.history.push(this.layout);
    this.layout = { ...this.layout, [id]: [x, y] };
    this.selected = null;
    this.notice = this.report.ready ? 'ready' : previous ? 'moved' : 'placed';
  }

  undo() {
    if (this.phase !== 'editing' || !this.history.length) return;
    this.layout = this.history.pop();
    this.selected = null;
    this.notice = 'undone';
  }

  print() {
    if (!this.editable) return;
    if (this.incoming) {
      this.notice = 'waiting';
      return;
    }
    const { ready, flash, local, culture } = this.report;
    this.phase = ready ? 'printed' : 'rejected';
    this.selected = null;
    this.notice = ready ? 'printed' : !flash ? 'noFlash' : !local ? 'noLocal' : !culture ? 'noCulture' : 'tooFew';
  }
}
