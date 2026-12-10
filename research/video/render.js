const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const V = process.argv[2], STUDY = process.argv[3];
const script = JSON.parse(fs.readFileSync(path.join(V, 'script.json'), 'utf8'));
const only = process.argv[4] || null;
(async () => {
  fs.mkdirSync(path.join(V, 'frames'), { recursive: true });
  const b = await chromium.launch();
  const errs = [];
  const slides = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  slides.on('pageerror', e => errs.push('slides: ' + e.message));
  await slides.goto('file://' + path.join(V, 'slides.html')); await slides.waitForTimeout(800);
  const study = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.2 });
  study.on('pageerror', e => errs.push('study: ' + e.message));
  await study.setContent('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0">' + fs.readFileSync(STUDY, 'utf8') + '</body></html>');
  await study.addStyleTag({ content: `
    header, #logic, .tabs, .wrap > .fine, #explain, .legend { display:none !important }
    .wrap { max-width:none !important; padding:14px 18px !important; gap:10px !important }
    .bench { grid-template-columns: minmax(0,1fr) minmax(0,1.08fr) !important; gap:14px !important }
    .codebox { max-height: calc(100vh - 28px) !important; position: static !important }
    .code { font-size:13.5px !important }
    .stage { min-height: calc(100vh - 28px) }
    .cap { font-size:18px !important }
    .player { display:none !important }
  ` });
  await study.waitForTimeout(800);
  for (const seg of script.segments) {
    if (only && seg.id !== only) continue;
    for (let k = 0; k < seg.visuals.length; k++) {
      const v = seg.visuals[k], out = path.join(V, 'frames', `${seg.id}_${k}.png`);
      if (v.slide) { await slides.evaluate(id => window.show(id), v.slide); await slides.waitForTimeout(150); await slides.screenshot({ path: out }); continue; }
      await study.evaluate(({ line, scene, frame, cap }) => {
        window.__ss.selectLine(line);
        window.__ss.loadScene(scene);
        for (let i = 0; i < frame; i++) document.getElementById('p-next').click();
        document.querySelectorAll('.cl.sel').forEach(e => e.classList.remove('sel'));
        document.querySelectorAll('.cap').forEach(c => { c.innerHTML = cap ? cap : c.innerHTML.replace(/\s*\(T\d+[^)]*\)/g, ''); });
      }, v);
      await study.waitForTimeout(450);
      await study.screenshot({ path: out });
    }
    console.log('rendered', seg.id, seg.visuals.length);
  }
  console.log('errors', JSON.stringify(errs));
  await b.close();
})();