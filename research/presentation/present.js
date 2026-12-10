/* ================= presentation: steps ================= */
const CHAPTERS = ["Giriş", "Ana fikir", "Düğüm ve alanlar", "hash", "find_node", "put", "grow", "find ve erase", "clear ve yıkıcı", "Karmaşıklık", "Özet"];
// c: chapter, slide or sc+f (scene + frame index), opt: detail step skipped in the short presentation
const STEPS = [
  { c: 0, slide: "title", say: "Merhaba. FindFast projesinde bizden istenen <b>StudentIndex</b> sınıfını yazdık. Kodu adım adım, ekrandaki animasyonla anlatacağım." },
  { c: 0, slide: "task", say: "Belgeleri okuyan ve aramayı yapan motor şablonda hazır. Motorun bir sözlüğe ihtiyacı var: her kelimeyi bir liste numarasına eşleyen, örneğin network → 17. Bu sözlüğü, yani <b>StudentIndex</b>'i biz yazdık; beş işlemi var: put, find, erase, size ve clear." },
  { c: 1, slide: "cabinet", say: "Bunu çekmeceli bir dolap gibi düşünün. Bir formül, yani hash, kelimeden büyük bir sayı üretiyor; bu sayı kelimenin çekmecesini, yani kovasını seçiyor. Aynı kovaya düşen kelimeler bir bağlı listede art arda duruyor. Ararken sadece o çekmeceyi açıyoruz; hızın sırrı bu." },
  { c: 1, sc: "overview", f: 0, lines: [152], say: "Kodda dolap <b>buckets_</b> dizisi: 8 kova, her kova bir bağlı listenin başını gösteriyor. data ile archive aynı 2. kovaya düştü; buna çakışma denir ve normaldir, ikisi aynı listede duruyor." },
  { c: 2, sc: "node", f: 1, say: "Her kelime bir düğümde duruyor. Düğümün ilk parçası şablonun hazır <b>Record</b> yapısı: kelime ve numarası. Kelimenin kopyasını Record içindeki <b>Key</b> kendisi alıyor; dışarıdaki metin sonradan değişse de bizim kopyamız güvende." },
  { c: 2, sc: "node", f: 2, opt: true, say: "Düğümün ikinci parçası <b>next</b>: aynı listedeki bir sonraki düğümün adresi. Listenin son düğümünde nullptr var." },
  { c: 2, sc: "fields", f: 0, say: "Sınıfın üç alanı var: kova dizisi <b>buckets_</b>, kova sayısı <b>bucket_count_</b> ve kelime sayısı <b>count_</b>. Başta dizi yok; ilk put 8 kovalık diziyi oluşturuyor." },
  { c: 3, sc: "hash", f: 5, say: "<b>hash</b> kelimeyi bir sayıya çeviriyor: h sıfırdan başlıyor, her karakterde <b>h = h · 31 + karakter kodu</b>. data için sonuç 3.076.010." },
  { c: 3, sc: "hash", f: 6, say: "Kova numarası bu sayının kova sayısına bölümünden kalan: 3.076.010 % 8 = 2, yani data 2. kovaya gidiyor. Kovayı aramıyoruz, hesaplıyoruz: put de find de aynı hesabı yaptığı için kelime hep aynı kovada bulunuyor." },
  { c: 3, sc: "hash", f: 7, opt: true, say: "Neden 31? Çarpma harf sırasını önemli yapıyor: ab 3105, ba 3135 veriyor; sadece toplasaydık ikisi de 195 olurdu. 31 tek sayı olduğu için kova sayısı 2'nin kuvveti olduğunda da bütün harfler kovayı etkiliyor." },
  { c: 4, sc: "find_node", f: 2, say: "<b>find_node</b> ortak arama fonksiyonumuz. Önce kelimenin kovasını hesaplıyor: archive için 2. kova; node o kovanın ilk düğümünü, data'yı gösteriyor." },
  { c: 4, sc: "find_node", f: 4, opt: true, say: "Listeyi baştan itibaren geziyor ve kelimeyi bulana kadar tek tek karşılaştırıyor: data, archive değil; bir sonraki düğüme geçiyor." },
  { c: 4, sc: "find_node", f: 6, say: "archive bulundu, düğüm döndürülüyor; bulamasaydı nullptr dönerdi. Fonksiyon <b>const</b>: derleyici bu fonksiyonun sınıfın alanlarını değiştirmesine izin vermiyor. put ve find bu fonksiyonu ortak kullanıyor." },
  { c: 5, sc: "put_existing", f: 3, say: "<b>put</b> önce find_node ile bakıyor. Kelime zaten varsa sadece numarası değişiyor, burada 17'den 5'e; ikinci bir kayıt açılmıyor." },
  { c: 5, sc: "put_new", f: 4, say: "Kelime yeniyse önce gerekirse tablo büyütülüyor, sonra kelimenin kovası hesaplanıyor: data için 2. Kova büyümeden sonra hesaplanıyor, çünkü büyüme kova sayısını değiştirebilir." },
  { c: 5, sc: "put_new", f: 6, lines: [210, 211], say: "Yeni düğüm listenin <b>başına</b> ekleniyor: sabit süre, listenin sonuna yürümüyoruz. Sonra kelime sayacı bir artıyor." },
  { c: 6, sc: "put_grow", f: 1, say: "Tablo ne zaman büyüyor? Yeni bir kelime gelince, kelime sayısı kova sayısına zaten ulaşmışsa. Burada 8 kovada 8 kelime var; 9. kelime eklenmeden hemen önce <b>grow</b> çağrılıyor ve tablo 16 kovaya çıkıyor." },
  { c: 6, sc: "grow", f: 10, opt: true, say: "grow iki kat büyük yeni bir dizi açıyor ve eski listelerdeki düğümleri tek tek taşıyor. Taşımadan önce next'i saklıyor; saklamasa eski listenin geri kalanını kaybederdi." },
  { c: 6, sc: "grow", f: 12, say: "Her düğümün kovası yeni kova sayısına göre yeniden hesaplanıyor ve düğüm yeni kovadaki listenin başına bağlanıyor. Kelimeler kopyalanmıyor, sadece işaretçiler değişiyor." },
  { c: 6, sc: "grow", f: 29, opt: true, lines: [192, 193, 194], say: "En sonda eski dizi geri veriliyor ve yeni dizi tablonun dizisi oluyor. Büyüme pahalı ama dizi her seferinde iki katına çıktığı için seyrek; bu yüzden put amortize O(L)." },
  { c: 7, sc: "find", f: 3, say: "<b>find</b> kelimeyi bulursa numarasını result değişkenine yazıyor ve true döndürüyor: network için 17." },
  { c: 7, sc: "find", f: 6, opt: true, say: "Bulamazsa false döndürüyor ve result değişkenine hiç dokunmuyor; içindeki eski değer aynen kalıyor." },
  { c: 7, sc: "erase_middle", f: 6, say: "<b>erase</b> listeyi gezerken bir önceki düğümü <b>prev</b> değişkeninde tutuyor, çünkü tek yönlü bir listede geri gidemiyoruz." },
  { c: 7, sc: "erase_middle", f: 9, say: "Silinecek düğüm bulununca önceki düğüm onu atlayıp bir sonrakini gösteriyor. Silinen düğüm listenin ilkiyse kovanın kendisi bir sonrakini gösteriyor." },
  { c: 7, sc: "erase_middle", f: 10, lines: [230, 231, 232], say: "Sonra düğüm ve kelimenin kopyası bellekten siliniyor, kelime sayacı bir azalıyor ve true dönüyor. Kelime yoksa erase false döndürüyor." },
  { c: 8, sc: "clear", f: 3, say: "<b>clear</b> her listenin her düğümünü siliyor. Bir düğümü silmeden önce sonrakinin adresini okuyor; silindikten sonra o bellek artık bizim değil. Kova hücrelerini tek tek nullptr yapmıyoruz; dizi zaten en sonda geri veriliyor." },
  { c: 8, sc: "clear", f: 12, lines: [251, 252, 253, 254], say: "Sonra diziyi geri veriyor ve alanları sıfırlıyor; nesne yeni oluşturulmuş gibi oluyor. Bu yüzden clear iki kez çağrılsa da sorun olmuyor." },
  { c: 8, sc: "dtor", f: 0, say: "Yıkıcı, yani destructor, sadece clear'ı çağırıyor: nesne yok edilirken bütün bellek geri veriliyor. Kopyalama da kapalı, iki nesne aynı düğümleri iki kez silmesin diye." },
  { c: 9, slide: "complexity", say: "put, find ve erase ortalamada O(L), yani kelime uzunluğu kadar; L'yi sabit sayarsak O(1). En kötü durumda, bütün kelimeler aynı kovaya düşerse O(n·L). size O(1), clear O(n + kova sayısı). n log n değil: L'yi sabit sayarsak ağaçta her işlem O(log n), n işlem O(n log n) olurdu; bizde n işlem ortalamada O(n), çünkü kovayı karşılaştırarak aramıyoruz, doğrudan hesaplıyoruz." },
  { c: 10, slide: "summary", say: "Özetle: kelimeyi formülle sayıya çevirip o sayının gösterdiği kovadaki kısa listeye koyuyoruz; yeni kelime gelince kelime sayısı kova sayısına ulaşmışsa diziyi iki katına çıkarıyoruz. Kodumuz 20 resmî testin hepsini geçiyor. Teşekkürler, sorularınızı alabilirim." },
];

/* long lines wrap with a hanging indent, so a whole line is always visible */
document.querySelectorAll("#code .cl").forEach(el => { const n = (CODE[+el.dataset.n - FIRST].match(/^ */) || [""])[0].length + 4; el.querySelector(".tx").style.cssText = `padding-left:${n}ch;text-indent:-${n}ch`; });

/* ================= presentation: state ================= */
const KEY = "ff-sunum-v1";
const st = { i: 0, short: true, notes: true, cfs: 15, line: null, lf: 0, lframes: [] };
try { const s = JSON.parse(sessionStorage.getItem(KEY) || "{}"); ["short", "notes", "cfs"].forEach(k => { if (k in s) st[k] = s[k]; }); } catch (e) {}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ short: st.short, notes: st.notes, cfs: st.cfs })); } catch (e) {} };
const vis = () => STEPS.map((s, i) => i).filter(i => !st.short || !STEPS[i].opt);
const PKEY = "ff-sunum-pos";   // the current step survives a reload (F5) in the same tab, a new tab starts at 1
try { const p = JSON.parse(sessionStorage.getItem(PKEY) || "null"); if (p && STEPS[p.i]) st.i = p.i; } catch (e) {}
if (!vis().includes(st.i)) st.i = vis().find(i => i >= st.i) ?? 0;
const cache = {};
const framesOf = id => cache[id] || (cache[id] = SCENES[id].make());
const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

function centerRun(lines) {
  const els = lines.map(lineEl).filter(Boolean), box = $("code"); if (!els.length) return;
  const a = els[0].offsetTop - box.offsetTop, last = els[els.length - 1], b = last.offsetTop + last.offsetHeight - box.offsetTop;
  const row = parseFloat(getComputedStyle(els[0]).lineHeight) || 22, H = box.clientHeight;
  // centred; the whole run stays inside the panel with up to two rows of margin; a run taller than the panel shows its start
  const m = Math.max(0, Math.min(2 * row, (H - (b - a)) / 2));
  const top = b - a + 2 * m <= H ? Math.min(Math.max((a + b) / 2 - H / 2, b + m - H), a - m) : a - row;
  box.scrollTo({ top: Math.max(0, top), left: 0, behavior: reduce ? "auto" : "smooth" });
}
function fitView() {
  const v = $("view"), inn = $("viewin");
  inn.style.transform = ""; inn.style.width = "";
  if (getComputedStyle(v).overflow === "visible") return;      // narrow layout: let it grow
  const W = v.clientWidth, H = v.clientHeight; if (W < 40 || H < 40) return;
  const fits = k => { inn.style.width = W / k + "px"; return inn.scrollHeight * k <= H && inn.scrollWidth <= W / k + 1; };
  let k = 1;
  if (fits(1)) { for (const c of [1.4, 1.3, 1.2, 1.1]) if (fits(c)) { k = c; break; } }
  else { k = Math.max(0.45, H / inn.scrollHeight); while (k > 0.45 && !fits(k)) k = Math.max(0.45, k - 0.03); }
  inn.style.width = k === 1 ? "" : W / k + "px";
  inn.style.transform = k === 1 ? "" : `scale(${k})`;
}
function fitDeck() {
  const box = $("deckbox"), d = $("deck");
  const W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
  const k = Math.min(W / 1920, H / 1080);
  d.style.transform = `translate(${(W - 1920 * k) / 2}px,${(H - 1080 * k) / 2}px) scale(${k})`;
}
function showFrame(id, f, lines) {
  $("scene-title").textContent = SCENES[id].title;
  $("cap").innerHTML = f.cap;
  $("viewin").innerHTML = renderFrame(f);
  $("viewin").classList.toggle("two", !!f.narr);
  markLines("run", lines || f.lines);
  requestAnimationFrame(fitView);
}

/* ================= presentation: render ================= */
function render() {
  const s = STEPS[st.i], v = vis(), pos = v.indexOf(st.i);
  try { sessionStorage.setItem(PKEY, JSON.stringify({ i: st.i })); } catch (e) {}
  document.body.classList.toggle("line-mode", st.line != null);
  document.body.classList.toggle("notes-off", !st.notes);
  const lsec = st.line != null ? SECS.find(x => st.line >= x.from && st.line <= x.to) : null;
  $("chap").textContent = st.line != null ? "Satır " + st.line + (lsec ? " · " + lsec.name : "") : CHAPTERS[s.c];
  $("count").textContent = `${pos + 1} / ${v.length}`;
  $("b-prev").disabled = pos <= 0 && st.line == null; $("b-next").disabled = pos >= v.length - 1 && st.line == null;
  $("b-short").setAttribute("aria-pressed", String(st.short));
  $("b-notes").setAttribute("aria-pressed", String(st.notes));
  document.documentElement.style.setProperty("--cfs", st.cfs + "px");
  renderProg(s.c);
  const slide = st.line == null && s.slide;
  $("main").classList.toggle("slide-mode", !!slide);
  document.querySelectorAll(".sl").forEach(e => e.classList.toggle("on", slide && e.id === "sl-" + s.slide));
  if (st.line != null) return renderLine();
  markLines("sel", []);
  $("say-lab").textContent = "Söyle";
  $("say-text").innerHTML = s.say + (pos === 0 ? '<span class="hint">İleri: → , boşluk ya da kumanda · bir kod satırına tıkla: açıklaması açılır · F tam ekran · kısayollar “Bölümler”de</span>' : "");
  if (slide) { markLines("run", []); requestAnimationFrame(fitDeck); return; }
  const f = framesOf(s.sc)[s.f];
  showFrame(s.sc, f, s.lines);
  centerRun(s.lines || f.lines);
}
function renderProg(c) {
  const counts = CHAPTERS.map((_, k) => vis().filter(i => STEPS[i].c === k).length);
  $("prog").innerHTML = CHAPTERS.map((t, k) => `<button type="button" style="--n:${counts[k]}" class="${k < c ? "done" : k === c ? "cur" : ""}" data-c="${k}" title="${esc(t)}" aria-label="${esc(t)}"></button>`).join("");
}
function go(i) { st.line = null; st.i = i; closeMenu(); render(); }
function step(d) {
  if (st.line != null) { st.line = null; render(); return; }
  const v = vis(), pos = v.indexOf(st.i), n = pos + d;
  if (n >= 0 && n < v.length) go(v[n]);
}
function gotoChapter(c) { const i = vis().find(k => STEPS[k].c === c); if (i != null) go(i); }

/* ================= line mode: the teacher asks about a line ================= */
const SECS = window.SECTIONS || [];
const SUMMARY = /tek düğüm var|Aynı adımlar/;   // summary frames: show the detailed frame of that line first
const PREF = { 183: 10, 184: 10 };              // grow: a node whose next is not nullptr
function enterLine(n, o = {}) {
  n = Math.max(FIRST, Math.min(LAST, n));
  const sc = o.sc && SCENES[o.sc] ? o.sc : info(n).sc;
  st.line = n; st.q = o.q || null; st.lframes = framesOf(sc); st.lsc = sc;
  const fs = st.lframes, has = i => i >= 0 && fs[i] && fs[i].lines.includes(n);
  let k = has(PREF[n]) ? PREF[n] : fs.findIndex(f => f.lines.includes(n) && !SUMMARY.test(f.cap));
  if (k < 0) k = fs.findIndex(f => f.lines.includes(n));
  st.lf = k >= 0 ? k : 0;
  closeMenu(); render();
  if (getComputedStyle($("view")).overflow === "visible") $("linecard").scrollIntoView({ block: "start" });   // narrow layout: the card is above
}
function renderLine() {
  const n = st.line, I = info(n), raw = CODE[n - FIRST];
  const k = SECS.findIndex(s => n >= s.from && n <= s.to);
  let h = `<div class="ttl"><span class="chipno">Satır ${n}</span><h2>${I.trivial ? "Yardımcı satır" : "Bu satır ne yapıyor?"}</h2><button type="button" id="lm-close">Sunuma dön (Esc)</button></div>`;
  if (st.q) h += `<div class="ask"><b>Soru: ${st.q.q}</b><span>${st.q.a}</span></div>`;
  if (!raw.trim()) h += `<p class="muted">Boş satır.</p>`;
  if (I.t) h += `<div class="blk"><h3>Ne yapar</h3><p>${I.t}</p></div>`;
  if (I.y) h += `<div class="blk"><h3>Neden</h3><p>${I.y}</p></div>`;
  if (I.k) h += `<div class="ask"><b>Olası soru: ${I.k[0]}</b><span>${I.k[1]}</span></div>`;
  if (I.k2) h += `<div class="ask"><b>Olası soru: ${I.k2[0]}</b><span>${I.k2[1]}</span></div>`;
  if (k >= 0) h += `<div class="secbox"><span class="sechead"><b>${SECS[k].name}</b> bölümü (${SECS[k].from}–${SECS[k].to}):</span><span>${SECS[k].s}</span>${SECS[k].cx ? `<span><b>Karmaşıklık / bellek:</b> ${SECS[k].cx}</span>` : ""}</div>`;
  $("linecard").innerHTML = h; $("linecard").scrollTop = 0;
  markLines("sel", [n]);
  $("say-lab").textContent = "Satır modu";
  $("say-text").innerHTML = "Satır açıklaması. → ← ya da kumanda animasyonu oynatır, başka bir satıra tıklanabilir; <b>Esc</b> sunuma döner.";
  renderLineFrame();
  centerRun([n]);
}
function renderLineFrame() {
  const fs = st.lframes; st.lf = Math.max(0, Math.min(fs.length - 1, st.lf));
  showFrame(st.lsc, fs[st.lf]);
  $("l-cnt").textContent = `${st.lf + 1}/${fs.length}`;
  $("l-prev").disabled = st.lf === 0; $("l-next").disabled = st.lf === fs.length - 1;
}
$("code").addEventListener("click", e => { const el = e.target.closest(".cl"); if (el) enterLine(+el.dataset.n); });
$("linecard").addEventListener("click", e => { if (e.target.id === "lm-close") { st.line = null; render(); } });
$("l-prev").onclick = () => { st.lf--; renderLineFrame(); };
$("l-next").onclick = () => { st.lf++; renderLineFrame(); };

/* ================= menu, buttons, keys ================= */
const QS = window.QUESTIONS || [];
function openMenu(toQuestions) {
  const s = STEPS[st.i];
  let h = `<h2>Bölümler</h2>`;
  CHAPTERS.forEach((t, c) => {
    const n = vis().filter(i => STEPS[i].c === c).length;
    h += `<button type="button" class="mch ${c === s.c ? "cur" : ""}" data-c="${c}">${c + 1}. ${esc(t)}<span>${n} adım</span></button>`;
  });
  h += `<div class="keys"><kbd>→</kbd> <kbd>boşluk</kbd> <kbd>PageDown</kbd> ileri · <kbd>←</kbd> <kbd>PageUp</kbd> geri · <kbd>Home</kbd> başa<br>
    <kbd>N</kbd> not · <kbd>K</kbd> kısa/tam · <kbd>C</kbd> kod · <kbd>S</kbd> sorular · <kbd>F</kbd> tam ekran · <kbd>B</kbd> ekranı karart · <kbd>+</kbd> <kbd>−</kbd> kod yazısı<br>
    Bir kod satırına tıkla: açıklaması açılır, <kbd>←</kbd> <kbd>→</kbd> o satırın animasyonunu oynatır, <kbd>Esc</kbd> sunuma döner.<br>
    Kısa sunum ayrıntı adımlarını atlar (${STEPS.filter(x => x.opt).length} adım).</div>`;
  if (QS.length) {
    h += `<h2 id="m-q">Olası sorular <span class="muted">· tıkla: cevap ve ilgili satır açılır</span></h2>`;
    QS.forEach((x, i) => { h += x.g ? `<div class="mg">${esc(x.g)}</div>` : `<button type="button" class="mq" data-q="${i}">${x.q}</button>`; });
  }
  $("menu").innerHTML = h; $("menu").hidden = false; $("b-menu").setAttribute("aria-expanded", "true");
  $("menu").querySelectorAll(".mch").forEach(b => b.onclick = () => gotoChapter(+b.dataset.c));
  $("menu").querySelectorAll(".mq").forEach(b => b.onclick = () => { const x = QS[+b.dataset.q]; enterLine((x.l && x.l[0]) || 202, { sc: x.sc, q: x }); });
  $("menu").scrollTop = 0;
  if (toQuestions && $("m-q")) $("menu").scrollTop = $("m-q").offsetTop - 8;
}
function closeMenu() { $("menu").hidden = true; $("b-menu").setAttribute("aria-expanded", "false"); }
function toast(msg) {
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}
function toggleShort() {
  st.short = !st.short; save();
  if (st.short && STEPS[st.i].opt) { const v = vis(); st.i = v.find(i => i > st.i) ?? v[v.length - 1]; }
  render();
}
function toggleNotes() { st.notes = !st.notes; save(); render(); requestAnimationFrame(() => { fitView(); fitDeck(); }); }
function font(d) { st.cfs = Math.max(11, Math.min(22, st.cfs + d)); save(); render(); }
function full() {
  const d = document;
  try {
    if (d.fullscreenElement) d.exitFullscreen();
    else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => toast("Tam ekrana izin verilmedi; tarayıcıda F11 kullan."));
    else toast("Tam ekrana izin verilmedi; tarayıcıda F11 kullan.");
  } catch (e) { toast("Tam ekrana izin verilmedi; tarayıcıda F11 kullan."); }
}
$("b-prev").onclick = () => step(-1);
$("b-next").onclick = () => step(+1);
$("b-menu").onclick = e => { e.stopPropagation(); if (e.detail > 0) e.currentTarget.blur(); $("menu").hidden ? openMenu() : closeMenu(); };
$("b-code").onclick = () => { const s = STEPS[st.i]; enterLine(s.sc ? framesOf(s.sc)[s.f].lines[0] || 202 : 202); };
$("b-short").onclick = toggleShort;
$("b-notes").onclick = toggleNotes;
$("b-small").onclick = () => font(-1);
$("b-big").onclick = () => font(+1);
$("b-full").onclick = full;
$("prog").addEventListener("click", e => { const b = e.target.closest("button"); if (b) gotoChapter(+b.dataset.c); });
document.addEventListener("pointerdown", e => { if (document.body.classList.contains("blank")) { e.preventDefault(); e.stopPropagation(); document.body.classList.remove("blank"); } }, true);
document.addEventListener("click", e => {
  if (e.detail > 0) { const b = e.target.closest("button"); if (b) b.blur(); }   // after a mouse click, Enter/space go to the deck, not to that button
  if (!$("menu").hidden && !e.target.closest("#menu") && !e.target.closest("#b-menu")) closeMenu();
});
document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key, line = st.line != null;
  if (document.body.classList.contains("blank")) { e.preventDefault(); document.body.classList.remove("blank"); return; }   // any key brings the screen back
  if (k === "b" || k === "B" || k === ".") { document.body.classList.add("blank"); return; }       // clicker "blank screen" button
  if (k === "F5") { e.preventDefault(); full(); return; }                                          // clicker "start slideshow" button
  if (k === "Escape") { if (!$("menu").hidden) closeMenu(); else if (line) { st.line = null; render(); } return; }
  if (k === "Enter" && e.target.closest("button")) return;
  if (line && ["ArrowRight", "PageDown", " ", "Enter"].includes(k)) { e.preventDefault(); st.lf++; renderLineFrame(); return; }
  if (line && ["ArrowLeft", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); st.lf--; renderLineFrame(); return; }
  if (["ArrowRight", "PageDown", " ", "Enter"].includes(k)) { e.preventDefault(); step(+1); }
  else if (["ArrowLeft", "PageUp", "Backspace"].includes(k)) { e.preventDefault(); step(-1); }
  else if (k === "Home") { e.preventDefault(); go(vis()[0]); }
  else if (k === "End") { e.preventDefault(); const v = vis(); go(v[v.length - 1]); }
  else if (k === "n" || k === "N") toggleNotes();
  else if (k === "k" || k === "K") toggleShort();
  else if (k === "c" || k === "C") $("b-code").onclick();
  else if (k === "f" || k === "F") full();
  else if (k === "m" || k === "M") { $("menu").hidden ? openMenu() : closeMenu(); }
  else if (k === "s" || k === "S") openMenu(true);
  else if (k === "+" || k === "=") font(+1);
  else if (k === "-" || k === "−") font(-1);
});
let rz = null;
window.addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { fitView(); fitDeck(); }); });
document.addEventListener("fullscreenchange", () => requestAnimationFrame(() => { fitView(); fitDeck(); }));

document.documentElement.lang = "tr";
render();
window.__sunum = { STEPS, CHAPTERS, st, go, step, enterLine, render, vis, openMenu, renderFrame };
})();
