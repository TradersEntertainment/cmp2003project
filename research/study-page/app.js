(() => {
const { SCENES, H, B, esc } = window.FF;
const $ = id => document.getElementById(id);
const LAST = FIRST + CODE.length - 1;
const KW = /\b(struct|class|public|static|const|return|if|else|while|for|void|bool|size_t|override|final|delete|namespace|nullptr|true|false|char|throw)\b/g;

/* ================= code viewer ================= */
function hl(line) {
  const k = line.indexOf("//");
  const code = k < 0 ? line : line.slice(0, k), cm = k < 0 ? "" : line.slice(k);
  return esc(code).replace(KW, '<span class="kw">$1</span>') + (cm ? `<span class="cm">${esc(cm)}</span>` : "");
}
$("code").innerHTML = CODE.map((t, i) => `<div class="cl" role="option" tabindex="-1" data-n="${FIRST + i}"><span class="no">${FIRST + i}</span><span class="tx">${hl(t) || " "}</span></div>`).join("");
const lineEl = n => $("code").querySelector(`.cl[data-n="${n}"]`);
function markLines(cls, lines) {
  $("code").querySelectorAll("." + cls).forEach(e => e.classList.remove(cls));
  (lines || []).forEach(n => { const e = lineEl(n); if (e) e.classList.add(cls); });
}
function scrollToLine(n) {
  const e = lineEl(n), box = $("code"); if (!e) return;
  const top = e.offsetTop - box.offsetTop, h = box.clientHeight;
  if (top < box.scrollTop + 20 || top > box.scrollTop + h - 40) box.scrollTop = Math.max(0, top - h / 3);
}

/* ================= line info (explicit or derived) ================= */
function sceneForLine(n) {
  for (let m = n; m >= FIRST; m--) if (window.LINES[m] && window.LINES[m].sc) return window.LINES[m].sc;
  return "overview";
}
function info(n) {
  const L = window.LINES[n]; if (L) return L;
  const t = CODE[n - FIRST].trim();
  if (!t) return { t: "Boş satır: sadece okunabilirlik için.", sc: sceneForLine(n), trivial: true };
  if (t.startsWith("//")) return { t: "Yorum satırı: derleyici okumaz, kodu okuyan için açıklama.", sc: sceneForLine(n), trivial: true };
  if (/^[}\s;)]+$/.test(t)) return { t: "Kapanış parantezi: yukarıda açılan bloğu (döngü, if ya da fonksiyon) bitirir.", sc: sceneForLine(n), trivial: true };
  return { t: "", sc: sceneForLine(n) };
}

/* ================= diagrams for non-table scenes ================= */
const box = (title, inner, cls = "") => `<div class="box ${cls}"><span class="bt">${title}</span><div class="in">${inner}</div></div>`;
const arw = '<span class="arrow">→</span>';
function diagram(id) {
  switch (id) {
    case "class": return `<div class="diag">${box("şablon (değiştirilemez)", "<b>class Index</b> &nbsp;put · find · erase · size · clear (sanal)")}${arw}${box("bizim kodumuz", "<b>class StudentIndex final : public Index</b>", "on")}</div>`;
    case "class2": return `<div class="diag">${box("private (dışarıdan görünmez)", "Node · buckets_ · bucket_count_ · count_ · hash · find_node · grow", "on")}${box("public: (197. satırdan sonra)", "kurucu · put · find · erase · size · clear · yıkıcı")}</div>`;
    case "node0": return `<div class="diag">${box("Node (32 bayt)", box("Record record", "?", "on") + box("Node* next", "?"))}</div>`;
    case "node1": return `<div class="diag">${box("Node", box("Record record", box("Key word", "işaretçi → <b>\"data\"</b> (ayrı blok, 4 bayt)", "on") + box("ListId list", "9"), "on") + box("Node* next", "?"))}</div>`;
    case "node2": return `<div class="diag">${box("Node", box("Record", "\"data\" · 9") + box("Node* next", "●", "on"))}${arw}${box("Node", box("Record", "\"archive\" · 8") + box("next", "nullptr"))}</div>`;
    case "node3": return `<div class="diag">${box("memory::make&lt;Node&gt;(\"data\", 9, buckets_[2])", box("record(word, list)", "Key harfleri <b>kopyalar</b>", "on") + box("next(next_node)", "→ \"archive\"", "on"))}</div>`;
    case "node4": return `<div class="diag">${box("Node = 32 bayt", "Key: işaretçi 8 + uzunluk 8 · ListId 4 · dolgu 4 · next 8")}${box("harfler (Key ayırır)", "L bayt", "on")}</div>`;
    case "d0": return `<div class="diag">${box("memory::destroy(node)", "1) yıkıcıyı çalıştır &nbsp; 2) belleği geri ver", "on")}</div>`;
    case "d1": return `<div class="diag">${box("~Node", "")}${arw}${box("~Record", "")}${arw}${box("~Key", "memory::deallocate(harfler)", "on")}</div>`;
    case "d2": return `<div class="diag">${box("harfler", "geri verildi", "ok")}${box("Node (32 bayt)", "geri verildi", "ok")}</div>`;
    case "ctor": return `<div class="diag">${box("StudentIndex nesnesi (32 bayt)", "buckets_ = nullptr · bucket_count_ = 0 · count_ = 0", "on")}${box("dinamik bellek", "yok")}</div>`;
    case "c0": return `<div class="diag">${box("a", "buckets_ ●")}${box("b (kopya)", "buckets_ ●")}${arw}${box("aynı kova dizisi ve düğümler", "\"data\" · \"archive\" · …", "on")}</div>`;
    case "c1": return `<div class="diag">${box("~a", "düğümleri siler", "ok")}${box("~b", "<b>aynı düğümleri tekrar siler</b> → double free", "bad")}</div>`;
    case "c2": return `<div class="diag">${box("StudentIndex(const StudentIndex&amp;) = delete", "kopyalama → derleme hatası", "on")}${box("operator=(...) = delete", "atama → derleme hatası", "on")}</div>`;
    case "mk": return `<div class="diag">${box("make_index(\"student\")", "memory::make&lt;StudentIndex&gt;()", "on")}${arw}${box("IndexPtr", "silerken memory::destroy")}${box("not", "şablondan, değiştirmek yasak", "dim")}</div>`;
  }
  return "";
}

/* ================= frame renderer ================= */
function rows(arr, f, which) {
  const hb = which === "new" ? f.nhb : f.hb;
  return arr.map((ch, i) => {
    let h = "";
    ch.forEach((n, j) => {
      const hot = which === "old" && f.hot && f.hot.b === i && f.hot.pos === j;
      const tags = (f.tags[n.w] || []).map(t => `<span class="tag">${esc(t)}</span>`).join("");
      h += `<span class="ar ${hot ? "hot" : ""}">→</span><span class="chip ${f.hl[n.w] || ""}">${tags}<b>${esc(n.w)}</b><i>${n.l}</i></span>`;
    });
    const hotEnd = which === "old" && f.hot && f.hot.b === i && f.hot.pos === ch.length;
    h += (which === "new" && f.garbage) ? `<span class="ar">→</span><span class="garb">? (rastgele)</span>` : `<span class="ar ${hotEnd ? "hot" : ""}">→</span><span class="nil">nullptr</span>`;
    return `<div class="row ${hb === i ? "hb" : ""}"><div class="bidx">[${i}]</div><div class="chain">${h}</div></div>`;
  }).join("");
}
function renderFrame(f) {
  let h = "";
  if (!f.diag || f.arr) {
    const own = f.vars || {}, FIELDS = ["buckets_", "bucket_count_", "count_"];
    const obj = f.hash ? "" : [["buckets_", f.arr ? "dizi (" + f.arr.length + ")" : "nullptr"], ["bucket_count_", f.arr ? f.arr.length : 0], ["count_", f.count]]
      .map(([k, v]) => `<span class="var obj">${k} = <b>${k in own ? esc(own[k]) : v}</b></span>`).join("");
    const vars = Object.entries(own).filter(([k]) => f.hash || !FIELDS.includes(k)).map(([k, v]) => `<span class="var">${esc(k)} = <b>${esc(v)}</b></span>`).join("");
    if (obj || vars) h += `<div class="vars">${obj}${vars}</div>`;
  }
  if (f.hash) {
    const w = f.hash.w; let acc = 0n, lt = "";
    for (let i = 0; i < w.length; i++) { acc = (acc * 31n + BigInt(w.charCodeAt(i))) & ((1n << 64n) - 1n); lt += `<div class="lt ${i < f.hash.k ? "on" : ""}"><b>${esc(w[i])}</b><i>${w.charCodeAt(i)}</i><i>${i < f.hash.k ? acc : "·"}</i></div>`; }
    let extra = "";
    if (f.hash.cmp) { const c = f.hash.cmp; extra = `<div class="hline">hash("${w}") = <b>${H(w)}</b> &nbsp; vs &nbsp; hash("${c}") = <b>${H(c)}</b> &nbsp;·&nbsp; sadece toplasaydık: ${[...w].reduce((a, ch) => a + ch.charCodeAt(0), 0)} = ${[...c].reduce((a, ch) => a + ch.charCodeAt(0), 0)}</div>`; }
    else if (f.hashMod) extra = `<div class="hline">${H(w)} % ${f.hashMod} = <b>${B(w, f.hashMod)}</b> → ${B(w, f.hashMod)}. kova</div>`;
    h += `<div class="hashbox"><div class="letters">${lt}</div>${extra}</div>`;
  }
  if (f.diag) h += diagram(f.diag);
  if (f.pending) h += `<div class="diag">${box("memory::make&lt;Node&gt; ile yeni düğüm", `<span class="chip new"><b>${esc(f.pending.w)}</b><i>${f.pending.l}</i></span> next → “archive”`, "on")}</div>`;
  const dense = n => (n > 8 ? " dense" : "");
  if (f.arr) h += `<div><div class="arrlab">buckets_ (${f.arr.length})</div><div class="rows${dense(f.arr.length)}">${rows(f.arr, f, "old")}</div></div>`;
  if (f.narr) h += `<div><div class="arrlab">new_buckets (${f.narr.length})</div><div class="rows${dense(f.narr.length)}">${rows(f.narr, f, "new")}</div></div>`;
  else if (!f.arr && !f.diag && !f.hash) h += `<div class="hidden-answer">Kova dizisi yok (buckets_ = nullptr).</div>`;
  return h;
}

/* ================= player ================= */
let frames = [], fi = 0, timer = null, sceneId = null;
function loadScene(id, startLine) {
  stop();
  sceneId = id; frames = SCENES[id].make();
  $("scene-title").textContent = SCENES[id].title;
  fi = 0;
  if (startLine) { const k = frames.findIndex(f => f.lines.includes(startLine)); if (k >= 0) fi = k; }
  show();
}
function show() {
  const f = frames[fi];
  $("cap").innerHTML = f.cap;
  $("view").innerHTML = renderFrame(f);
  $("p-cnt").textContent = `${fi + 1}/${frames.length}`;
  $("p-prev").disabled = fi === 0; $("p-first").disabled = fi === 0; $("p-next").disabled = fi === frames.length - 1;
  markLines("run", f.lines);
  if (f.lines.length) scrollToLine(f.lines[0]);
}
function stop() { clearInterval(timer); timer = null; $("p-play").textContent = "Oynat"; }
$("p-first").onclick = () => { stop(); fi = 0; show(); };
$("p-prev").onclick = () => { stop(); if (fi > 0) { fi--; show(); } };
$("p-next").onclick = () => { stop(); if (fi < frames.length - 1) { fi++; show(); } };
$("p-play").onclick = () => {
  if (timer) return stop();
  if (fi >= frames.length - 1) fi = 0, show();
  $("p-play").textContent = "Durdur";
  timer = setInterval(() => { if (fi < frames.length - 1) { fi++; show(); } else stop(); }, 1900);
};

/* ================= modes ================= */
let mode = "line", current = 202, qIndex = 1, examLine = null, examShown = false, fnIndex = 7;
const SECS = window.SECTIONS || [];
const sectionOf = n => SECS.findIndex(s => n >= s.from && n <= s.to);
function sectionBox(n) {
  const k = sectionOf(n); if (k < 0) return "";
  const s = SECS[k];
  return `<div class="secbox"><span class="sechead">Bu satır <b>${s.name}</b> bölümünde (${s.from}${s.to !== s.from ? "–" + s.to : ""}). Kısaca:</span><span>${s.s}</span><button type="button" class="linkbtn" data-fn="${k}">Bölümün tamamı →</button></div>`;
}
const QS = window.QUESTIONS;
function explainLine(n) {
  const I = info(n), raw = CODE[n - FIRST];
  let h = `<div class="ttl"><span class="chipno">Satır ${n}</span><h2>${I.trivial ? "Yardımcı satır" : "Bu satır ne yapıyor?"}</h2></div>`;
  h += `<div class="ln">${esc(raw.trim()) || "(boş)"}</div>`;
  if (I.t) h += `<div class="blk"><h3>Ne yapar</h3><p>${I.t}</p></div>`;
  if (I.y) h += `<div class="blk"><h3>Neden</h3><p>${I.y}</p></div>`;
  if (I.k) h += `<div class="ask"><b>Hoca sorarsa: ${I.k[0]}</b><span>${I.k[1]}</span></div>`;
  if (I.k2) h += `<div class="ask"><b>Hoca sorarsa: ${I.k2[0]}</b><span>${I.k2[1]}</span></div>`;
  return h;
}
function navRow(extra = "") {
  return `<div class="navrow"><button type="button" id="ln-prev">◀ Önceki satır</button><button type="button" id="ln-next">Sonraki satır ▶</button><span class="sp"></span>${extra}</div>`;
}
function selectLine(n, { scene = true } = {}) {
  n = Math.max(FIRST, Math.min(LAST, n)); current = n;
  markLines("sel", [n]); markLines("q", []);
  if (mode === "exam") return renderExam();
  if (mode !== "line") setMode("line", false);
  $("explain").innerHTML = sectionBox(n) + explainLine(n) + navRow();
  wireNav();
  const fb = $("explain").querySelector(".linkbtn"); if (fb) fb.onclick = () => { fnIndex = +fb.dataset.fn; setMode("fn"); };
  if (scene) loadScene(info(n).sc, n);
  scrollToLine(n);
}
function wireNav() {
  const p = $("ln-prev"), x = $("ln-next");
  if (p) p.onclick = () => selectLine(nextMeaningful(current, -1));
  if (x) x.onclick = () => selectLine(nextMeaningful(current, +1));
}
function nextMeaningful(n, d) {
  let m = n + d;
  while (m >= FIRST && m <= LAST && info(m).trivial && !window.LINES[m]) m += d;
  return Math.max(FIRST, Math.min(LAST, m));
}
function renderQuestions() {
  let list = "", num = 0;
  QS.forEach((x, i) => {
    if (x.g) { list += `<div class="qgroup">${x.g}</div>`; return; }
    num++;
    list += `<button type="button" class="qbtn" data-i="${i}" aria-pressed="${i === qIndex}"><span class="qn">${num}</span><span>${esc(x.q)}${x.must ? '<span class="must">kesin sorulur</span>' : ""}</span></button>`;
  });
  const x = QS[qIndex];
  $("explain").innerHTML = `<div class="ttl"><h2>${esc(x.q)}</h2></div><div class="ask"><b>Cevap</b><span>${esc(x.a)}</span></div>${x.l.length ? `<p class="fine">İlgili satırlar kodda sarı: ${x.l.join(", ")}. Animasyonu oynatıp anlatırken hangi satırın çalıştığını göster.</p>` : ""}<div class="qlist" id="qlist">${list}</div>`;
  $("qlist").querySelectorAll(".qbtn").forEach(b => b.onclick = () => { qIndex = +b.dataset.i; renderQuestions(); });
  markLines("q", x.l); markLines("sel", []);
  if (x.l.length) scrollToLine(x.l[0]);
  loadScene(x.sc, x.l[0]);
  const sel = $("qlist").querySelector('[aria-pressed="true"]'); if (sel) sel.scrollIntoView({ block: "nearest" });
}
function renderSections() {
  const s = SECS[fnIndex];
  let list = "";
  SECS.forEach((x, i) => {
    list += `<button type="button" class="qbtn fnbtn" data-i="${i}" aria-pressed="${i === fnIndex}"><span class="qn">${x.from}</span><span><b>${x.name}</b><br><span class="fnshort">${x.s}</span></span></button>`;
  });
  $("explain").innerHTML = `<div class="ttl"><span class="chipno">${s.from}${s.to !== s.from ? "–" + s.to : ""}</span><h2>${s.name}</h2></div>
    <div class="ask"><b>Kısaca söyle:</b><span>${s.s}</span></div>
    <div class="blk"><h3>Adım adım</h3><ul class="steps">${s.st.map(x => `<li>${x}</li>`).join("")}</ul></div>
    ${s.cx ? `<div class="blk"><h3>Karmaşıklık / bellek</h3><p>${s.cx}</p></div>` : ""}
    <p class="fine">Bölümün satırları kodda sarı. Aşağıdaki listede her bölümün tek cümlelik özeti var; sunumdan önce hepsini sesli oku.</p>
    <div class="qlist fnlist" id="fnlist">${list}</div>`;
  $("fnlist").querySelectorAll(".fnbtn").forEach(b => b.onclick = () => { fnIndex = +b.dataset.i; renderSections(); });
  const lines = []; for (let n = s.from; n <= s.to; n++) lines.push(n);
  markLines("q", lines); markLines("sel", []); scrollToLine(s.from);
  loadScene(s.sc, null);
  const sel = $("fnlist").querySelector('[aria-pressed="true"]'); if (sel) sel.scrollIntoView({ block: "nearest" });
}
const EXAM_POOL = Object.keys(window.LINES).map(Number).filter(n => window.LINES[n].y || window.LINES[n].k);
function pickExam() { examLine = EXAM_POOL[Math.floor(Math.random() * EXAM_POOL.length)]; examShown = false; renderExam(); }
function renderExam() {
  if (examLine == null) { examLine = EXAM_POOL[0]; }
  markLines("sel", [examLine]); markLines("q", []); scrollToLine(examLine);
  let h = `<div class="ttl"><span class="chipno">Satır ${examLine}</span><h2>Hoca bu satırı soruyor</h2></div><div class="ln">${esc(CODE[examLine - FIRST].trim())}</div>`;
  h += examShown ? explainLine(examLine).replace(/^.*?<\/div><div class="ln">.*?<\/div>/s, "") : `<div class="hidden-answer">Önce kendi cümlelerinle yüksek sesle anlat: ne yapıyor, neden böyle? Sonra cevabı aç.</div>`;
  h += `<div class="navrow">${examShown ? "" : '<button type="button" class="primary" id="ex-show">Cevabı göster</button>'}<button type="button" id="ex-next">Başka satır sor</button></div>`;
  $("explain").innerHTML = h;
  const s = $("ex-show"); if (s) s.onclick = () => { examShown = true; renderExam(); };
  $("ex-next").onclick = pickExam;
  if (examShown) loadScene(info(examLine).sc, examLine);
  else { stop(); frames = [{ lines: [], cap: "Cevabı açınca bu satırın animasyonu burada oynar.", vars: {}, hl: {}, tags: {}, diag: "ctor" }]; fi = 0; $("scene-title").textContent = "Animasyon"; $("cap").innerHTML = frames[0].cap; $("view").innerHTML = ""; $("p-cnt").textContent = "–"; markLines("run", []); }
}
function setMode(m, render = true) {
  mode = m;
  [["line", "tab-line"], ["fn", "tab-fn"], ["q", "tab-q"], ["exam", "tab-exam"]].forEach(([k, id]) => $(id).setAttribute("aria-selected", String(k === m)));
  if (!render) return;
  if (m === "line") selectLine(current);
  else if (m === "q") renderQuestions();
  else if (m === "fn") renderSections();
  else pickExam();
}
$("tab-line").onclick = () => setMode("line");
$("tab-q").onclick = () => setMode("q");
$("tab-fn").onclick = () => setMode("fn");
$("tab-exam").onclick = () => setMode("exam");
$("code").addEventListener("click", e => {
  const el = e.target.closest(".cl"); if (!el) return;
  const n = +el.dataset.n;
  if (mode === "exam") { examLine = n; examShown = false; renderExam(); return; }
  if (mode === "q" || mode === "fn") setMode("line", false);
  selectLine(n);
});
document.addEventListener("keydown", e => {
  if (e.target.closest && e.target.closest("input,textarea")) return;
  if (mode === "line" && (e.key === "ArrowDown" || e.key === "j")) { e.preventDefault(); selectLine(nextMeaningful(current, 1)); }
  if (mode === "line" && (e.key === "ArrowUp" || e.key === "k")) { e.preventDefault(); selectLine(nextMeaningful(current, -1)); }
  if (e.key === "ArrowRight") $("p-next").click();
  if (e.key === "ArrowLeft") $("p-prev").click();
});
document.documentElement.lang = "tr";
selectLine(202);
window.__ss = { SCENES, info, selectLine, setMode, loadScene, renderFrame, framesOf: id => SCENES[id].make() };
})();
