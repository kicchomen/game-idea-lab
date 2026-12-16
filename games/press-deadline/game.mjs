import { Edition, STORIES, SIZE, obstruction, occupant } from './engine.mjs';

const byId = id => document.getElementById(id);
const grid = byId('grid');
const ink = byId('ink');
const tray = [...document.querySelectorAll('.tray button[data-id]')];
const dialog = byId('rules');
let game = new Edition();
let lastTick = performance.now();
let timer;
let cursor = 0;
let hover = -1;

function sizeOf(story) { return story.w + '×' + story.h; }
function cutIcon(icon) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#' + icon);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

function tag(name, text) {
  const el = document.createElement(name);
  el.textContent = text;
  return el;
}

function rectangle(el, x, y, w, h) {
  el.style.gridColumn = (x + 1) + ' / span ' + w;
  el.style.gridRow = (y + 1) + ' / span ' + h;
}

// Each physical cell keeps the same DOM identity even while headlines move.
const cells = Array.from({ length: SIZE * SIZE }, (_, n) => {
  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'cell';
  cell.dataset.cell = n;
  cell.tabIndex = n === cursor ? 0 : -1;
  const x = n % SIZE, y = Math.floor(n / SIZE);
  cell.addEventListener('click', () => {
    setCursor(n);
    const picked = game.selected;
    const before = game.layout;
    act(() => game.tap(x, y), () => game.layout !== before ? picked : null);
  });
  cell.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') {
      hover = n;
      showTarget();
    }
  });
  cell.addEventListener('focus', () => { setCursor(n); showTarget(); });
  cell.addEventListener('blur', () => showTarget());
  grid.append(cell);
  return cell;
});

function setCursor(n) {
  cells[cursor].tabIndex = -1;
  cursor = n;
  cells[cursor].tabIndex = 0;
}

grid.addEventListener('pointerleave', () => { hover = -1; showTarget(); });
grid.addEventListener('keydown', event => {
  const x = cursor % SIZE, y = Math.floor(cursor / SIZE);
  const steps = {
    ArrowRight: x === SIZE - 1 ? 0 : 1, ArrowLeft: x === 0 ? 0 : -1,
    ArrowUp: y === 0 ? 0 : -SIZE, ArrowDown: y === SIZE - 1 ? 0 : SIZE,
    Home: -x, End: SIZE - 1 - x,
  };
  if (!Object.hasOwn(steps, event.key)) return;
  event.preventDefault();
  hover = -1;
  cells[cursor + steps[event.key]].focus({ preventScroll: true });
});

function showTarget() {
  ink.querySelector('.mark')?.remove();
  if (!game.editable) return;
  const keyboard = cells[cursor].matches(':focus-visible');
  const n = keyboard ? cursor : hover;
  if (n < 0 || (!keyboard && !game.selected)) return;
  const x = n % SIZE, y = Math.floor(n / SIZE);
  const target = document.createElement('div');
  const story = STORIES[game.selected];
  const invalid = story && obstruction(game.layout, game.selected, x, y);
  target.className = 'mark' + (invalid ? ' bad' : story ? ' target' : '');
  rectangle(target, x, y, invalid || !story ? 1 : story.w, invalid || !story ? 1 : story.h);
  ink.append(target);
}

function paint(fresh) {
  ink.replaceChildren();
  for (const [id, [x, y]] of Object.entries(game.layout)) {
    const story = STORIES[id];
    const shape = id === 'feature' ? 'feature' : story.w === 2 ? 'wide' : story.h === 2 ? 'tall' : 'small';
    const piece = document.createElement('div');
    piece.className = 'cut ' + shape;
    piece.classList.toggle('chosen', id === game.selected);
    piece.classList.toggle('fresh', id === fresh);
    piece.dataset.id = id;
    rectangle(piece, x, y, story.w, story.h);
    piece.append(cutIcon(story.icon), tag('span', story.title));
    if (shape === 'feature') piece.append(tag('i', '文化  2×2'));
    ink.append(piece);
  }
  cells.forEach((cell, n) => {
    const x = n % SIZE, y = Math.floor(n / SIZE);
    const id = occupant(game.layout, x, y);
    const story = STORIES[id];
    const free = game.selected && !obstruction(game.layout, game.selected, x, y);
    const text = story ? [story.title, story.theme, sizeOf(story)].join('、') : '空き';
    cell.setAttribute('aria-label', (y + 1) + '段' + (x + 1) + '列、' + text + (free ? '、配置可' : ''));
    cell.classList.toggle('free', Boolean(free));
    cell.disabled = game.ended;
  });
  showTarget();
}

for (const button of tray) {
  const id = button.dataset.id;
  const story = STORIES[id];
  if (id !== 'flash') {
    const detail = tag('small', story.theme);
    detail.append(tag('em', sizeOf(story)));
    button.append(cutIcon(story.icon), tag('b', story.title), detail);
  }
  button.addEventListener('click', event => {
    act(() => game.select(id));
    if (event.detail === 0 && game.selected) {
      const [x, y] = game.layout[id] ?? [0, 0];
      cells[y * SIZE + x].focus({ preventScroll: true });
    }
  });
}

function refreshTray() {
  byId('forecast').hidden = !game.incoming;
  byId('flash').hidden = Boolean(game.incoming);
  for (const item of tray) {
    const id = item.dataset.id;
    const { title, theme } = STORIES[id];
    const placed = Boolean(game.layout[id]);
    item.setAttribute('aria-pressed', id === game.selected);
    item.setAttribute('aria-label', [title, theme, sizeOf(STORIES[id]), placed ? '掲載済み、移動する' : '紙面に置く'].join('、'));
    item.classList.toggle('placed', placed);
    if (id !== 'flash') item.querySelector('em').textContent = placed ? '掲載' : sizeOf(STORIES[id]);
    else item.querySelector('small').textContent = placed ? '掲載' : '2×1';
  }
}

const hints = {
  pick: '記事を先に選んで、置きたいマスをタップ。',
  waiting: 'まだ刷れません。速報が届くまで紙面を編集できます。',
  overlap: '記事が重なります。緑の印が置ける場所です。',
  edge: '紙面からはみ出します。緑の印を選んでください。',
  fold: '速報は赤い折り目より上の2段だけに載せられます。',
  arrived: '速報が届きました！ 赤い記事を選んで上の2段へ。',
  undone: '戻しました。紙面の記事も移動できます。',
  moved: '移動しました。何度でも動かせます。',
  placed: '紙面の記事も、選んで別のマスへ移動。',
  ready: '印刷できます！ 余裕があれば全5本を載せよう。',
};

function message() {
  const el = byId('message');
  const selected = STORIES[game.selected];
  const { ready, perfect, complete, local } = game.report;
  const warning = ['overlap', 'edge', 'fold', 'waiting'].includes(game.notice);
  let text;
  const blocked = selected && !cells.some(cell => cell.classList.contains('free'));
  if (blocked && game.notice !== 'waiting') {
    const center = game.layout.feature[0] === 1 && game.layout.feature[1] === 0;
    text = selected.title + 'をもう一度押して解除。' +
      (center && game.selected === 'flash' ? '花火特集を移動。' : 'ほかの記事を移動。');
  } else if (warning) text = hints[game.notice];
  else if (selected) {
    text = selected.title + '（' + sizeOf(selected) + '）の左上をタップ。';
  } else if (game.phase === 'ready' && game.notice !== 'pick') {
    text = '記事を選んで開始。紙面の記事も移動OK。';
  } else if (ready) {
    text = perfect ? '上8マスと全5本が揃いました。印刷へ！'
      : complete ? '全5本掲載！ 上8マスを埋めると最高評価。' : hints.ready;
  } else if (game.layout.flash && !local) {
    text = '地域の記事をあと1本。朝市か港を選んでください。';
  } else if (game.layout.feature[0] === 1 && game.layout.feature[1] === 0 && game.notice !== 'pick') {
    text = game.incoming ? '花火特集を動かして、上に横2マスを確保しよう。'
      : '速報到着！ 花火特集を動かして上に横2マスを。';
  } else text = hints[game.notice] || '記事を選び、紙面をタップ。';
  el.className = warning ? 'warn' : ready ? 'go' : '';
  if (el.textContent !== text) el.textContent = text;
}

function finish() {
  const { count, upper, complete, perfect } = game.report;
  const status = byId('verdict');
  const summary = byId('summary');
  const detail = byId('detail');
  if (game.phase === 'printed') {
    status.textContent = perfect ? '号外級の一面！' : '一面、刷り上がり！';
    summary.textContent = '全' + count + '本掲載　折り目の上 ' + upper + ' / 8マス';
    detail.textContent = perfect ? '5本を載せ、上の2段も隙間なく完成。'
      : complete ? '次は上の8マスをぴったり埋めよう。' : '次は5本すべて掲載してみよう。';
  } else if (game.phase === 'late') {
    status.textContent = '時間切れ';
    summary.textContent = '印刷機が止まりました。';
    detail.textContent = '60秒以内に「印刷する」を押してください。';
  } else {
    status.textContent = '差し戻し';
    summary.textContent = {
      noFlash: '停電速報が紙面にありません。', noLocal: '地域の記事がありません。',
      noCulture: '文化の記事がありません。', tooFew: '記事が3本に足りません。',
    }[game.notice];
    detail.textContent = game.notice === 'noFlash' ? '赤い記事を折り目より上に載せよう。' : '地域・文化・速報を各1本以上載せよう。';
  }
  byId('retry').focus({ preventScroll: true });
}

function displayTime() {
  byId('seconds').textContent = game.seconds;
  byId('clock').setAttribute('aria-label', '残り' + game.seconds + '秒、遊び方と一時停止');
  byId('clock').classList.toggle('urgent', game.seconds <= 10);
  if (game.incoming) byId('forecast').textContent = '速報 2×1 ・ ' + game.incoming + '秒後';
}

function render(fresh = null) {
  byId('desk').dataset.phase = game.phase;
  displayTime();
  const { local, culture, flash, count } = game.report;
  byId('count').textContent = count > 3 ? '計' + count + '本' : '計' + count + '/3本';
  for (const [id, met] of Object.entries({ local, culture, upper: flash, count: count >= 3 })) {
    const item = byId(id);
    item.classList.toggle('met', met);
    item.setAttribute('aria-label', item.textContent + (met ? '、達成' : '、未達成'));
  }
  paint(fresh);
  refreshTray();
  byId('editing').hidden = game.ended;
  byId('result').hidden = !game.ended;
  byId('undo').disabled = !game.history.length;
  byId('clock').disabled = game.ended;
  if (game.ended) finish();
  else message();
}

function tick() {
  const now = performance.now();
  const pending = game.incoming > 0;
  game.advance(now - lastTick);
  lastTick = now;
  if (pending && game.incoming === 0) byId('flash').classList.add('arrival');
  return pending && !game.incoming;
}

function schedule() {
  clearTimeout(timer);
  if (game.phase !== 'editing') return;
  timer = setTimeout(() => {
    const arrived = tick();
    if (arrived || game.ended) render();
    else displayTime();
    schedule();
  }, Math.ceil(1000 - game.elapsed % 1000));
}

function act(action, changed) {
  if (!game.editable) return;
  tick(); // never let a throttled timer give a late print an extra second
  if (!game.ended) action();
  render(changed?.());
  schedule();
}

function pause() {
  if (dialog.open) return;
  if (!game.ended) {
    act(() => game.pause());
    if (game.ended) return;
  }
  byId('rules-title').textContent = game.phase === 'paused' && game.beforePause === 'editing' ? '一時停止中' : '一面のつくり方';
  dialog.showModal();
}

byId('clock').addEventListener('click', pause);
byId('help').addEventListener('click', pause);
function resume() {
  if (dialog.open) dialog.close();
  if (game.phase !== 'paused') return;
  game.resume();
  lastTick = performance.now();
  render();
  schedule();
}
byId('resume').addEventListener('click', resume);
dialog.addEventListener('cancel', event => { event.preventDefault(); resume(); });

byId('undo').addEventListener('click', () => act(() => game.undo()));
byId('print').addEventListener('click', () => act(() => game.print()));
byId('retry').addEventListener('click', () => {
  if (!game.ended) return;
  game = new Edition();
  byId('flash').classList.remove('arrival');
  hover = -1;
  setCursor(0);
  render();
  tray[1].focus({ preventScroll: true });
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'editing') pause();
});
document.addEventListener('keydown', event => {
  if (dialog.open || game.ended || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'Escape') {
    if (game.selected) act(() => game.select(game.selected));
    else pause();
  }
});
render();
