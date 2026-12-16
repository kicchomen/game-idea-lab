'use strict';
// Run from the repo root. No network or testing hooks are required by the shipped game.
// Playwright is optional tooling for this test, never loaded from the game itself.
const { chromium } = require('playwright');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const dir = path.resolve(process.env.GAME_DIR || 'games/press-deadline');
const out = path.resolve(process.env.OUTPUT_DIR || 'assets/press-deadline');
const sizes = [[320,568],[360,640],[390,844],[1280,720]];
const mime = {'index.html':'text/html', 'engine.mjs':'text/javascript', 'game.mjs':'text/javascript',
  'grain.svg':'image/svg+xml', 'style.css':'text/css'};
const local = http.createServer((req, res) => {
  const filename = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  if (!Object.hasOwn(mime, filename)) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', mime[filename] + '; charset=utf-8');
  res.end(fs.readFileSync(path.join(dir, filename)));
});

const metrics = async q => q.locator('#desk').evaluate(main => {
  const rect = e => e.getBoundingClientRect();
  const inFrame = el => {
    const {top, bottom, left, right} = rect(el);
    return top >= -.5 && bottom <= innerHeight+.5 && left >= -.5 && right <= innerWidth+.5;
  };
  const buttons = [...main.querySelectorAll('button')].filter(el => el.offsetHeight > 0);
  const clipped = [...main.querySelectorAll('button, .cut, .ribbon, .hint, .checks, #sheet, #result, #verdict')]
    .filter(el => el.offsetHeight > 0 && !inFrame(el)).map(el => el.id || el.className);
  const truncated = [...main.querySelectorAll('.queue button, .cut, #flash, #undo, #print, #message, #clock, .checks, .masthead, #help, h1')]
    .filter(el => el.offsetHeight > 0 && (el.scrollWidth > el.clientWidth+1 || el.scrollHeight > el.clientHeight+1))
    .map(el => el.id || el.className || el.textContent);
  return {
    phase:main.dataset.phase, viewport:[innerWidth,innerHeight],
    game:[Math.round(rect(main).width), Math.round(rect(main).height)],
    scrollX:document.documentElement.scrollWidth>innerWidth, scrollY:document.documentElement.scrollHeight>innerHeight,
    clipped, truncated, minCell:Math.floor(Math.min(rect(document.querySelector('.cell')).width,rect(document.querySelector('.cell')).height)),
    minKey:Math.floor(Math.min(...buttons.filter(b=>b.closest('.queue,.actions')||['retry','clock','help','flash'].includes(b.id)).map(b=>rect(b).height))),
  };
});

// Render a side-by-side proof from actual frames, without rearranging anything in the game.
async function compare(browser, reference, shots, filename, embedded) {
  const page = await browser.newPage({viewport:{width:1832,height:750}, deviceScaleFactor:1, locale:'ja-JP'});
  try {
    const parts = [
      {label:'実装前の画面デザイン', data:'data:image/jpeg;base64,'+reference.toString('base64')},
      ...shots.map(shot => ({label:shot.label, data:'data:image/png;base64,'+shot.image.toString('base64')})),
    ];
    await page.setContent('<!doctype html><html lang="ja"><meta charset="utf-8"><style>' +
      '*{box-sizing:border-box}body{margin:0;padding:22px 20px;background:#e9dfcc;color:#192535;' +
      'font:700 18px/1.4 "Hiragino Kaku Gothic ProN","Noto Sans CJK JP",sans-serif}' +
      'h1{font-size:25px;margin:0;border-bottom:2px solid;padding:0 0 12px}' +
      'div{display:grid;gap:13px;grid-template-columns:repeat(5,1fr)}figure{margin:0;min-width:0;text-align:center}' +
      'figcaption{margin:14px 0 8px}img{height:auto;width:auto;max-height:616px;max-width:100%;vertical-align:top}</style>' +
      '<h1>締切前の一面　／　' + (embedded ? '記事を想定した埋め込み・速報掲載後（枠の幅 × 高さ）' : '単独試遊・最初の紙面（画面の幅 × 高さ）') +
      '</h1><div>' + parts.map(({label,data})=>'<figure><figcaption>'+label+'</figcaption><img src="'+data+'"></figure>').join('') + '</div></html>');
    await page.evaluate(() => Promise.all([...document.images].map(img=>img.decode())));
    await page.screenshot({path:path.join(out,filename),type:'jpeg',quality:92,fullPage:true});
  } finally { await page.close(); }
}

(async () => {
  fs.mkdirSync(out, {recursive:true});
  await new Promise(resolve => local.listen(0,'127.0.0.1',resolve));
  const url = process.env.GAME_URL || 'http://127.0.0.1:' + local.address().port + '/';
  const chrome = process.env.CHROME_BIN || (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : '/usr/bin/chromium');
  const browser = await chromium.launch({executablePath:chrome, args:['--no-sandbox']});
  const results = [], standaloneShots = [], embeddedShots = [];
  try {
    for (const [width,height] of sizes) for (const embedded of [false,true]) {
      const mobile = width < 600, warnings = [], states = {};
      const page = await browser.newPage({viewport:{width,height}, isMobile: mobile, hasTouch:mobile,
        deviceScaleFactor: 1, reducedMotion:'reduce', locale:'ja-JP'});
      page.setDefaultTimeout(5000);
      page.on('pageerror', err => warnings.push(err.message));
      await page.clock.install();
      await page.clock.pauseAt(new Date(Date.now() + 3000));
      if (embedded) {
        await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe src="' + url + '" title="締切前の一面を試遊" style="display:block;border:0;width:calc(100% - 32px);height:550px;margin:0 auto"></iframe></body>');
      } else await page.goto(url);
      const q = embedded ? page.frameLocator('iframe') : page;
      const tap = async sel => mobile ? q.locator(sel).tap() : q.locator(sel).click();
      const cell = n => tap('.cell[data-cell="' + n + '"]');
      const text = id => q.locator('#'+id).textContent();
      const check = async (name, phase) => {
        const m = states[name] = await metrics(q);
        if (!process.env.GAME_URL) {
          const proof = embedded ? name === 'playing' : name === 'ready';
          const gameplay = !embedded && width === 390 && name === 'playing';
          if (proof || gameplay || process.env.DEBUG_SHOTS) {
            const image = await q.locator('main').screenshot({animations:'disabled'});
            if (proof) (embedded ? embeddedShots : standaloneShots).push({image, label:m.viewport.join(' × ')+' px'});
            if (gameplay) {
              fs.writeFileSync(path.join(out,'in-play.png'),image);
              await q.locator('main').screenshot({path:path.join(out,'gameplay.jpg'),type:'jpeg',quality:94,animations:'disabled'});
            }
            if ((!embedded && name === 'ready') || process.env.DEBUG_SHOTS) {
              fs.writeFileSync(path.join(out,name+'-'+width+(embedded?'-embed':'')+'.png'),image);
            }
          }
        }
        if (m.scrollX || m.scrollY || m.clipped.length || m.truncated.length || m.minCell < 44 || m.minKey < 44) {
          console.error('Fit issue', width, embedded, name, JSON.stringify(m));
          throw new Error('Fit failed');
        }
        assert.equal(m.phase, phase);
      };
      await q.locator('.cell').first().waitFor();
      await check('ready','ready');
      await tap('#print'); assert.match(await text('message'),/まだ刷れません/);
      await cell(1); await cell(8);
      await tap('.queue [data-id="port"]'); await cell(3);
      await tap('.queue [data-id="market"]'); await cell(6);
      await tap('#undo'); assert.equal(await q.locator('.cut[data-id="market"]').count(),0);
      await tap('#clock'); await page.clock.runFor(17000);
      assert.equal(await text('seconds'),'60');
      assert.ok(await q.locator('dialog').isVisible());
      await tap('#resume'); await page.clock.runFor(50);
      await check('editing','editing');
      await page.clock.runFor(15900);
      assert.ok(await q.locator('#flash').isHidden());
      await page.clock.runFor(100);
      assert.ok(await q.locator('#flash').isVisible());
      await tap('#flash'); await cell(12); assert.match(await text('message'),/折り目/);
      await cell(3); assert.match(await text('message'),/はみ出し/);
      await cell(2); assert.match(await text('message'),/重なり/);
      await cell(0); await check('playing','editing');
      await tap('#print'); await check('win','printed');
      assert.match(await text('verdict'),/刷り上がり/);
      await tap('#retry'); await check('retry','ready');
      assert.equal(await text('seconds'),'60');
      await cell(1); await cell(1);
      await page.clock.runFor(16100);
      await tap('#flash'); await cell(0); await check('blocked','editing');
      assert.equal(await q.locator('.cell.free').count(),0);
      assert.match(await text('message'), /解除。花火特集を移動/);
      await tap('#flash'); await cell(1); await cell(2);
      await tap('#flash'); await cell(0); await tap('#print');
      await check('rejected','rejected');
      assert.match(await text('summary'),/地域/);
      await tap('#retry'); await tap('.queue [data-id="sky"]'); await page.clock.runFor(60200);
      await check('deadline','late'); assert.equal(await text('seconds'),'0');
      await tap('#retry'); await check('again','ready');
      if (!mobile) {
        await q.locator('.cell[data-cell="0"]').focus();
        for (const key of ['ArrowRight','Enter','ArrowRight','Enter']) await page.keyboard.press(key);
        assert.match(await q.locator('.cell[data-cell="1"]').getAttribute('aria-label'),/空き/);
      } else { await cell(1); await cell(2); }
      for (const [name,n] of [['market',4],['sky',8],['port',10]]) {
        await tap('.queue [data-id="' + name + '"]'); await cell(n);
      }
      await page.clock.runFor(16500); await tap('#flash'); await cell(0);
      await tap('#print'); await check('perfect','printed');
      assert.match(await text('verdict'),/号外級/);
      assert.deepEqual(warnings,[]);
      results.push({width,height, embedded, controls:mobile?'touch':'mouse and keyboard', states, warnings});
      console.log('Pass', width, height, embedded ? 'iframe' : 'standalone');
      await page.close();
    }
    if (!process.env.GAME_URL) {
      const reference = fs.readFileSync('assets/press-deadline/generated-ui-reference.jpg');
      await compare(browser,reference,standaloneShots,'comparison.jpg',false);
      await compare(browser,reference,embeddedShots,'embedded-comparison.jpg',true);
    }
    const report = {browser:'Chromium '+browser.version(), results};
    fs.writeFileSync(path.join(out, process.env.GAME_URL ? 'public-browser-results.json' : 'browser-results.json'), JSON.stringify(report,null,2)+'\n');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => local.close());
