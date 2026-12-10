const { chromium } = require('playwright'); const fs = require('fs');
const [,, file, outdir] = process.argv;
const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body style="margin:0">' + fs.readFileSync(file, 'utf8') + '</body></html>';
const wrapped = outdir + '/wrapped.html'; fs.writeFileSync(wrapped, html);
(async () => {
  const b = await chromium.launch(); const report = {};
  async function page(vp, scheme) {
    const p = await b.newPage({ viewport: vp, colorScheme: scheme || 'light' });
    const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('file://' + wrapped); await p.waitForTimeout(700); return [p, errs];
  }
  // laptop: every step in full mode
  const [p, errs] = await page({ width: 1366, height: 768 });
  await p.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await p.keyboard.press('k'); // full mode
  const n = await p.evaluate(() => window.__sunum.vis().length);
  const rows = [];
  for (let i = 0; i < n; i++) {
    const r = await p.evaluate(() => { const s = window.__sunum; const inn = document.getElementById('viewin'); const sx = document.documentElement.scrollWidth > innerWidth;
      return { i: s.st.i, count: document.getElementById('count').textContent, chap: document.getElementById('chap').textContent, scale: inn.style.transform || '-', hscroll: sx,
        sayH: document.getElementById('say').offsetHeight, run: [...document.querySelectorAll('.cl.run')].map(e => +e.dataset.n).join(','),
        runVisible: (() => { const e = document.querySelector('.cl.run'); if (!e) return null; const c = document.getElementById('code').getBoundingClientRect(), r = e.getBoundingClientRect(); return r.top >= c.top && r.bottom <= c.bottom; })() }; });
    rows.push(r);
    if ([0, 3, 8, 16, 18, 19, 23, 28].includes(i)) await p.screenshot({ path: `${outdir}/l_${String(i).padStart(2, '0')}.png` });
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(450);
  }
  report.steps = rows;
  // line mode
  await p.keyboard.press('Home'); await p.waitForTimeout(200); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(400);
  await p.click('.cl[data-n="229"]'); await p.waitForTimeout(500);
  await p.screenshot({ path: `${outdir}/l_line229.png` });
  await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
  report.line = await p.evaluate(() => ({ mode: document.body.className, cnt: document.getElementById('l-cnt').textContent, chap: document.getElementById('chap').textContent }));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  report.afterEsc = await p.evaluate(() => ({ mode: document.body.className, count: document.getElementById('count').textContent }));
  await p.click('#b-menu'); await p.waitForTimeout(200); await p.screenshot({ path: `${outdir}/l_menu.png` });
  report.errs1366 = errs;
  // 1920
  const [q, e2] = await page({ width: 1920, height: 1080 });
  await q.evaluate(() => window.__sunum.go(18)); await q.waitForTimeout(500); await q.screenshot({ path: `${outdir}/w_18.png` });
  await q.evaluate(() => window.__sunum.go(28)); await q.waitForTimeout(500); await q.screenshot({ path: `${outdir}/w_28.png` });
  report.errs1920 = e2;
  // phone
  const [m, e3] = await page({ width: 390, height: 844 });
  await m.evaluate(() => window.__sunum.go(3)); await m.waitForTimeout(500); await m.screenshot({ path: `${outdir}/m_03.png`, fullPage: false });
  report.phone = await m.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  await m.evaluate(() => window.__sunum.go(2)); await m.waitForTimeout(500); await m.screenshot({ path: `${outdir}/m_02.png` });
  report.errsPhone = e3;
  // dark
  const [dk, e4] = await page({ width: 1366, height: 768 }, 'dark');
  await dk.evaluate(() => window.__sunum.go(16)); await dk.waitForTimeout(500); await dk.screenshot({ path: `${outdir}/d_16.png` });
  report.errsDark = e4;
  fs.writeFileSync(`${outdir}/report.json`, JSON.stringify(report, null, 1));
  await b.close();
})();
