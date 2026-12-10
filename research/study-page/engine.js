(() => {
/* ================= real hash, as in findfast.cpp ================= */
const M64 = (1n << 64n) - 1n;
function H(w) { let h = 0n; for (const ch of w) h = (h * 31n + BigInt(ch.charCodeAt(0))) & M64; return h; }
const B = (w, n) => Number(H(w) % BigInt(n));
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const q = w => "“" + w + "”";

/* ================= scene builder =================
   A scene is an imperative script that changes a small model of the index and
   records a frame (snapshot + the code lines it corresponds to + a caption). */
function table(words, n) {          // insert in this order, at the front, like put()
  const arr = Array.from({ length: n }, () => []);
  for (const [w, l] of words) arr[B(w, n)].unshift({ w, l });
  return arr;
}
const BASE5 = [["security", 3], ["catalog", 4], ["archive", 8], ["report", 2], ["network", 17]];
const BASE6 = [...BASE5, ["data", 9]];
const FULL8 = [["security", 3], ["catalog", 4], ["archive", 8], ["data", 9], ["report", 2], ["network", 17], ["book", 1], ["notes", 6]];

function build(setup, script) {
  const frames = [];
  const s = Object.assign({ arr: null, narr: null, count: 0, vars: {}, hl: {}, tags: {}, hb: -1, nhb: -1, diag: null, hash: null, garbage: false, hot: null }, setup);
  if (s.arr) s.bc = s.arr.length; else s.bc = 0;
  const step = (lines, cap, o = {}) => {
    const snap = JSON.parse(JSON.stringify(Object.assign({}, s, o)));
    snap.lines = [].concat(lines); snap.cap = cap; frames.push(snap);
    s.hl = {}; s.tags = {}; s.hot = null;
  };
  script(s, step);
  return frames;
}
const find = (arr, w) => { for (let b = 0; b < arr.length; b++) { const j = arr[b].findIndex(n => n.w === w); if (j >= 0) return [b, j]; } return [-1, -1]; };
const tag = (s, w, t) => { (s.tags[w] = s.tags[w] || []).push(t); };

/* ---------- scene definitions ---------- */
const SCENES = {};
function def(id, title, setup, script) { SCENES[id] = { title, make: () => build(setup(), script) }; }

def("overview", "Genel resim: 8 kovalı zincirli hash tablosu", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  step([136, 137, 138, 139, 140, 141, 142, 143], "Zincirli hash tablosu: <code>buckets_</code> 8 kovalık bir dizi, her kova bir bağlı liste. Bir kelime <code>hash(kelime) % 8</code> numaralı kovaya gider. “data” ile “archive” aynı 2. kovaya düştü: buna <b>çakışma</b> denir ve normaldir.");
  s.hb = 2; tag(s, "data", "buckets_[2]");
  step([140, 141], "Bir kovanın gösterdiği şey listenin ilk düğümü. 2. kovada önce “data”, onun <code>next</code>'inde “archive”, en sonda <code>nullptr</code> var.");
});

def("class", "Sınıf: StudentIndex, şablondaki Index'ten türüyor", () => ({ diag: "class" }), (s, step) => {
  step([143], "<code>StudentIndex</code>, şablondaki <code>Index</code> arayüzünden türüyor. Arama motoru indekse <code>Index*</code> olarak erişir ve <code>put</code>, <code>find</code>, <code>erase</code>, <code>size</code>, <code>clear</code> çağırır. Bunların içini biz yazdık.");
  s.diag = "class2";
  step([143, 197], "<code>class</code> içinde varsayılan erişim <code>private</code>'tır. 197. satırdaki <code>public:</code>'a kadar olan her şey (Node, alanlar, hash, find_node, grow) dışarıdan görünmez; sadece bizim fonksiyonlarımız kullanır.");
});

def("node", "Düğüm: Record + next", () => ({ diag: "node0" }), (s, step) => {
  step([144], "Bir düğüm (Node) iki parçadan oluşur: bir <code>Record</code> ve bir <code>next</code> işaretçisi.");
  s.diag = "node1"; step([145], "<code>Record</code> şablondan geliyor: içinde bir <code>Key word</code> ve bir <code>ListId list</code> var. <code>Key</code>, kelimenin harflerini kendi ayırdığı <b>takipli belleğe kopyalar</b>. Bu yüzden çağıran kendi metnini silse de bizim kopyamız durur (T08).");
  s.diag = "node2"; step([146], "<code>next</code>, aynı kovadaki bir sonraki düğümün adresi. Listenin son düğümünde <code>nullptr</code>.");
  s.diag = "node3"; step([148, 149], "Kurucu: <code>memory::make&lt;Node&gt;(\"data\", 9, buckets_[2])</code> çağrılınca <code>record(word, list)</code> Record'u kurar (kopya burada yapılır), <code>next(next_node)</code> da eski ilk düğümü (“archive”) bağlar.");
  s.diag = "node4"; step([150], "Düğüm 32 bayt: Record 24 (Key'in işaretçisi 8 + uzunluğu 8, ListId 4, dolgu 4) + next 8. Harfler ayrıca L bayt.");
});

def("fields", "Alanlar: buckets_, bucket_count_, count_", () => ({ arr: null, count: 0 }), (s, step) => {
  step([152, 153, 154], "Yeni bir indekste dizi yok: <code>buckets_ = nullptr</code>, <code>bucket_count_ = 0</code>, <code>count_ = 0</code>. Boş indeks kova dizisi için hiç bellek ayırmaz; takipli bellekte sadece nesnenin kendi 32 baytı var (T13).");
  s.arr = table(BASE6, 8); s.bc = 8; s.count = 6;
  step([152], "Birkaç <code>put</code>'tan sonra: <code>buckets_</code> 8 elemanlı bir <code>Node*</code> dizisini gösteriyor. Her eleman bir listenin ilk düğümü ya da <code>nullptr</code>. <code>Node**</code> = \"Node işaretçilerinden oluşan dizinin adresi\".");
  step([153], "<code>bucket_count_ = 8</code>: dizinin uzunluğu. Kova numarası <code>% bucket_count_</code> ile bulunur.");
  step([154], "<code>count_ = 6</code>: saklanan farklı kelime sayısı. <code>size()</code> bunu döndürür, O(1).");
});

def("hash", "hash(\"data\"): h = h * 31 + harf kodu", () => ({ hash: { w: "data", k: 0 } }), (s, step) => {
  step([156, 157], "<code>hash</code> kelimeden büyük bir sayı üretir. <code>static</code>: nesneye ihtiyacı yok. <code>string_view</code>: kelimeyi kopyalamadan okur (işaretçi + uzunluk).");
  step([158], "Başlangıç: <code>h = 0</code>.", { vars: { h: "0" } });
  const w = "data"; let h = 0n;
  for (let k = 0; k < w.length; k++) {
    const c = w.charCodeAt(k); const prev = h; h = (h * 31n + BigInt(c)) & M64;
    s.hash = { w, k: k + 1 };
    step([159], `'${w[k]}' harfinin kodu ${c}: h = ${prev}·31 + ${c} = <b>${h}</b>.`, { vars: { c: `'${w[k]}' (${c})`, h: String(h) } });
  }
  step([160], `Sonuç: <code>return h</code> → <b>${h}</b>. Kova numarasını çağıran yer hesaplar: ${h} % 8 = <b>${B(w, 8)}</b>.`, { vars: { h: String(h) }, hashMod: 8 });
  s.hash = { w: "ab", k: 2, cmp: "ba" };
  step([159], "Neden 31? Harf sırası önemli olsun diye: hash(\"ab\") = 97·31 + 98 = <b>3105</b>, hash(\"ba\") = 98·31 + 97 = <b>3135</b>. Kodları sadece toplasaydık ikisi de 195 olurdu. Sayı taşarsa <code>size_t</code> işaretsiz olduğu için başa sarar; bu tanımlı bir davranış.");
});

def("find_node", "find_node(\"archive\"): ortak arama", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  step([164], "<code>find_node(\"archive\")</code> çağrıldı. <code>const</code>: sadece okur; bulunan düğümü öne taşımaz, önbellek tutmaz.", { vars: { word: q("archive") } });
  step([165], "<code>bucket_count_</code> 8, yani 0 değil; devam. (0 olsaydı dizi yok demektir, hemen <code>nullptr</code> döner; ayrıca <b>% 0</b> hatasını da bu satır önler.)", { vars: { bucket_count_: "8" } });
  s.hb = 2; tag(s, "data", "node"); s.hl.data = "cur";
  step([166], `hash("archive") % 8 = <b>${B("archive", 8)}</b> → <code>node</code> = 2. kovanın ilk düğümü, “data”.`, { vars: { node: q("data") } });
  tag(s, "data", "node"); s.hl.data = "cur";
  step([167], "<code>node != nullptr</code>: döngüye gir.", { vars: { node: q("data") } });
  tag(s, "data", "node"); s.hl.data = "miss";
  step([168], "“data” == “archive”? Hayır. (Karşılaştırma uzunluğa ve harflere bakar: O(L).)", { vars: { node: q("data") } });
  tag(s, "archive", "node"); s.hl.archive = "cur";
  step([169], "<code>node = node->next</code> → “archive”.", { vars: { node: q("archive") } });
  tag(s, "archive", "node"); s.hl.archive = "hit";
  step([168], "“archive” == “archive”? Evet → bu düğümü döndür.", { vars: { node: q("archive") } });
  const miss = "kernel", mb = B(miss, 8);
  s.hb = mb; const first = s.arr[mb][0];
  if (first) { tag(s, first.w, "node"); s.hl[first.w] = "cur"; }
  step([166], `Olmayan bir kelime: <code>find_node("kernel")</code>. hash % 8 = <b>${mb}</b> → <code>node</code> = ${first ? q(first.w) : "<code>nullptr</code>"}.`, { vars: { word: q(miss), node: first ? q(first.w) : "nullptr" } });
  for (const n of s.arr[mb]) { s.hl[n.w] = "miss"; tag(s, n.w, "node"); step([168, 169], `${q(n.w)} ≠ “kernel” → sonraki.`, { vars: { node: q(n.w) } }); }
  step([167, 170, 171], "Liste bitti (<code>node == nullptr</code>) → <code>return nullptr</code>: kelime yok.", { vars: { node: "nullptr" } });
});

def("put_existing", "put(\"network\", 5): kelime zaten var", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  const [b] = find(s.arr, "network"); s.hb = b;
  step([202], "<code>put(\"network\", 5)</code>. <code>override</code>: Index'teki sanal fonksiyonun yerini alıyor; imza yanlış olsaydı derleyici hata verirdi.", { vars: { word: q("network"), list: "5" } });
  s.hl.network = "hit"; tag(s, "network", "node");
  step([203], `<code>find_node</code> “network”'ü ${b}. kovada buldu.`, { vars: { node: q("network") } });
  s.hl.network = "hit"; tag(s, "network", "node");
  step([204], "<code>node != nullptr</code>: kelime zaten var.", { vars: { node: q("network") } });
  s.arr[b][0].l = 5; s.hl.network = "new"; tag(s, "network", "node");
  step([205], "Sadece numarası değişiyor: 17 → <b>5</b>. İkinci bir kayıt açılmıyor (T04).", { vars: { node: q("network") } });
  step([206], "<code>return</code>: <code>count_</code> değişmedi (hâlâ 6).");
});

def("put_new", "put(\"data\", 9): yeni kelime", () => ({ arr: table(BASE5, 8), count: 5 }), (s, step) => {
  step([202], "<code>put(\"data\", 9)</code>. Tabloda 5 kelime, 8 kova var.", { vars: { word: q("data"), list: "9" } });
  s.hb = 2; s.hl.archive = "miss";
  step([203], "<code>find_node(\"data\")</code>: 2. kovada sadece “archive” var, eşleşmedi → <code>nullptr</code>.", { vars: { node: "nullptr" } });
  step([204], "<code>node == nullptr</code>: kelime yeni, if'e girmiyoruz.", { vars: { node: "nullptr" } });
  step([208], "<code>count_</code> 5, <code>bucket_count_</code> 8: 5 &lt; 8 → <code>grow()</code> çağrılmaz.", { vars: { count_: "5", bucket_count_: "8" } });
  s.hb = 2;
  step([209], `<code>i = hash("data") % 8</code> = 3076010 % 8 = <b>2</b>. (Hash burada ikinci kez hesaplanıyor; grow kova sayısını değiştirmiş olabileceği için bu satır gerekli. O(L), karmaşıklığı değiştirmez.)`, { vars: { i: "2" } });
  s.pending = { w: "data", l: 9 }; tag(s, "archive", "next");
  step([210], "<code>memory::make&lt;Node&gt;(\"data\", 9, buckets_[2])</code>: takipli bellekte yeni düğüm kuruluyor; Record harfleri kopyalıyor, <code>next</code> = eski ilk düğüm “archive”.", { vars: { i: "2" } });
  s.pending = null; s.arr[2].unshift({ w: "data", l: 9 }); s.hl.data = "new";
  step([210], "<code>buckets_[2] = </code> yeni düğüm: kova artık onu gösteriyor. Listenin <b>başına</b> ekledik, O(1); sona yürümedik.");
  s.count = 6; s.hl.data = "new";
  step([211], "<code>++count_</code> → 6.");
});

def("put_first", "İlk put: dizi henüz yok", () => ({ arr: null, count: 0 }), (s, step) => {
  step([202, 203], "Boş indekse <code>put(\"data\", 9)</code>. <code>find_node</code>: <code>bucket_count_ == 0</code> → hemen <code>nullptr</code>.", { vars: { word: q("data") } });
  step([208], "<code>count_ >= bucket_count_</code> → 0 >= 0 <b>doğru</b> → <code>grow()</code>. İlk büyüme 8 kovalık diziyi oluşturur.", { vars: { count_: "0", bucket_count_: "0" } });
  s.arr = Array.from({ length: 8 }, () => []); s.bc = 8;
  step([208], "Artık 8 boş kova var.");
  s.hb = 2; step([209], "<code>i</code> = 3076010 % 8 = 2.", { vars: { i: "2" } });
  s.arr[2].unshift({ w: "data", l: 9 }); s.hl.data = "new"; step([210], "Yeni düğüm 2. kovanın başına.");
  s.count = 1; step([211], "<code>count_</code> = 1.");
});

def("put_grow", "Büyüyerek put: 9. kelime", () => ({ arr: table(FULL8, 8), count: 8 }), (s, step) => {
  step([202, 203], "8 kovada 8 kelime var. <code>put(\"kernel\", 7)</code>: <code>find_node</code> bulamadı.", { vars: { word: q("kernel"), node: "nullptr" } });
  step([208], "<code>count_ >= bucket_count_</code> → 8 >= 8 <b>doğru</b> → önce <code>grow()</code>. (8 kelime 8 kovaya sığdı; büyüme 9. kelimeyi eklemeden önce oluyor.) Yük faktörü böylece hep ≤ 1.", { vars: { count_: "8", bucket_count_: "8" } });
  { const na = Array.from({ length: 16 }, () => []); for (const ch of s.arr) for (const n of ch) na[B(n.w, 16)].unshift(n); s.arr = na; } s.bc = 16;
  step([208], "<code>grow()</code> bitti: 16 kova, her düğüm yeni kovasında (ayrıntısı <code>grow</code> sahnesinde).");
  const k = B("kernel", 16); s.hb = k;
  step([209], `<code>i = hash("kernel") % 16</code> = <b>${k}</b>. Bu satır grow'dan <b>sonra</b>: önce hesaplasaydık % 8 = ${B("kernel", 8)} olurdu, yani yanlış kova.`, { vars: { i: String(k) } });
  s.arr[k].unshift({ w: "kernel", l: 7 }); s.hl.kernel = "new"; step([210], "Yeni düğüm listenin başına.");
  s.count = 9; step([211], "<code>count_</code> = 9.");
});

def("grow", "grow(): diziyi iki katına çıkar", () => ({ arr: table(FULL8, 8), count: 8 }), (s, step) => {
  step([174, 175, 176], "<code>grow()</code> çağrıldı: yeni kelime eklenecek ve <code>count_</code> (8) = <code>bucket_count_</code> (8).");
  step([177], "<code>new_count = (bucket_count_ == 0) ? 8 : bucket_count_ * 2</code> → 16. İlk seferde 8 olurdu. <code>?:</code> kısa bir if-else.", { vars: { new_count: "16" } });
  s.narr = Array.from({ length: 16 }, () => []); s.garbage = true;
  step([178], "<code>memory::allocate</code> ile 16 işaretçilik takipli bellek. <code>new</code> kullanmıyoruz çünkü takip dışı bellek yasak. Bu bellek henüz rastgele değerlerle dolu (?).", { vars: { new_count: "16" } });
  s.garbage = false; step([179], "Bütün yeni kovalar <code>nullptr</code> yapılıyor. Şu an <b>iki dizi birden</b> bellekte (8·8 + 16·8 bayt).");
  // detailed: bucket 0 and bucket 1 (a chain), then summary of the rest
  const detail = new Set([0, 1]);
  for (let i = 0; i < 8; i++) {
    while (s.arr[i].length) {
      const n = s.arr[i][0], j = B(n.w, 16), nx = s.arr[i][1];
      if (detail.has(i)) {
        s.hb = i; tag(s, n.w, "node"); s.hl[n.w] = "cur";
        if (table(FULL8, 8)[i][0].w === n.w) step([181, 182], `i = ${i}: <code>node = buckets_[${i}]</code> → ${q(n.w)}. Bu atama her kova için sadece <b>bir kez</b> yapılır.`, { vars: { i: String(i), node: q(n.w) } });
        else step([183], `Döngünün başına döndük: <code>node</code> = ${q(n.w)}, <code>nullptr</code> değil → döngü sürüyor. (182. satır tekrar çalışmaz; <code>node</code> bu değeri 188. satırdaki <code>node = next</code>'ten aldı.)`, { vars: { i: String(i), node: q(n.w) } });
        tag(s, n.w, "node"); s.hl[n.w] = "cur"; if (nx) { tag(s, nx.w, "next"); s.hl[nx.w] = "prev"; }
        step([183, 184], `<code>next = node->next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>"}. <b>Önce saklıyoruz</b>, çünkü 186. satır <code>node->next</code>'i değiştirecek; saklamasak eski listenin geri kalanını kaybederdik.`, { vars: { node: q(n.w), next: nx ? q(nx.w) : "nullptr" } });
        s.nhb = j; tag(s, n.w, "node"); s.hl[n.w] = "cur";
        step([185], `<code>j = hash(${q(n.w)}) % 16</code> = <b>${j}</b> (8 kovada ${B(n.w, 8)}'ydi: kova değişebilir).`, { vars: { node: q(n.w), j: String(j) } });
        s.arr[i].shift(); s.narr[j].unshift(n); s.hl[n.w] = "new"; s.nhb = j;
        step([186, 187], `<code>node->next = new_buckets[${j}]</code> ve <code>new_buckets[${j}] = node</code>: düğüm yeni listenin başına bağlandı. Kelime kopyalanmadı, sadece işaretçiler değişti.`, { vars: { j: String(j) } });
        if (nx) { tag(s, nx.w, "node"); s.hl[nx.w] = "cur"; }
        step([188], `<code>node = next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>, bu kova bitti"}.`, { vars: { node: nx ? q(nx.w) : "nullptr" } });
      } else {
        s.arr[i].shift(); s.narr[j].unshift(n); s.hl[n.w] = "new"; s.hb = i; s.nhb = j;
        step(table(FULL8, 8)[i][0].w === n.w ? [181, 182, 183, 184, 185, 186, 187, 188] : [183, 184, 185, 186, 187, 188], `Aynı adımlar: ${q(n.w)}, ${i}. kovadan yeni ${j}. kovaya.`, { vars: { i: String(i), node: q(n.w), j: String(j) } });
      }
    }
  }
  s.hb = -1; s.nhb = -1;
  step([189, 190, 192], "Bütün düğümler yeni diziye taşındı; eski dizi artık hiçbir şey için kullanılmıyor (hücrelerinde eski adresler kalsa da onları kimse okumuyor). <code>memory::deallocate(buckets_)</code> onu geri veriyor. Düğümler <b>silinmiyor</b>, yeni dizideler. (İlk seferde <code>buckets_</code> nullptr'dır ve deallocate hiçbir şey yapmaz.)");
  s.arr = s.narr; s.narr = null; s.bc = 16;
  step([193, 194], "<code>buckets_ = new_buckets</code>, <code>bucket_count_ = 16</code>. Bir büyüme O(n·L) (her düğümün hash'i yeniden hesaplanıyor) ama sadece tabloda 8, 16, 32… kelime varken yeni kelime gelince oluyor: ekleme başına ortalama sabit sayıda taşıma, yani <code>put</code> amortize O(L).");
});

def("find", "find: bulursa yaz, bulamazsa dokunma", () => ({ arr: table(BASE6, 8), count: 6, vars: { result: "987654321" } }), (s, step) => {
  step([214], "<code>find(\"network\", result)</code>. <code>result</code> referans: cevabı çağıranın değişkenine yazacağız. Şu an 987654321.", { vars: { result: "987654321" } });
  const [b] = find(s.arr, "network"); s.hb = b; s.hl.network = "hit"; tag(s, "network", "node");
  step([215], `<code>find_node</code> “network”'ü ${b}. kovada buldu.`, { vars: { result: "987654321", node: q("network") } });
  step([216], "<code>node != nullptr</code>, devam.", { vars: { result: "987654321" } });
  s.hl.network = "hit";
  step([217], "<code>result = node->record.list</code> → 17.", { vars: { result: "17" } });
  step([218], "<code>return true</code>.", { vars: { result: "17" } });
  const mb = B("kernel", 8); s.hb = mb;
  step([215], "Şimdi <code>find(\"kernel\", result)</code>, <code>result</code> yine 987654321: <code>find_node</code> → <code>nullptr</code>.", { vars: { result: "987654321", node: "nullptr" } });
  step([216], "<code>return false</code>. <code>result</code>'a <b>hiç yazılmadı</b>, hâlâ 987654321 (T05 tam olarak bunu kontrol eder).", { vars: { result: "987654321" } });
});

function eraseScene(target) {
  return (s, step) => {
    step([221], `<code>erase(${q(target)})</code>.`, { vars: { word: q(target) } });
    step([222], "<code>bucket_count_</code> 8, 0 değil. (0 olsaydı silinecek bir şey yoktur; % 0 da önlenir.)");
    const b = B(target, 8); s.hb = b;
    step([223], `<code>i = hash(${q(target)}) % 8</code> = <b>${b}</b>.`, { vars: { i: String(b) } });
    step([224], "<code>prev = nullptr</code>: henüz önceki düğüm yok.", { vars: { i: String(b), prev: "nullptr" } });
    const chain = s.arr[b]; let prev = null;
    if (!chain.length) { step([225, 226], "<code>node = buckets_[i]</code> → <code>nullptr</code>: liste boş.", { vars: { node: "nullptr" } }); step([237], "<code>return false</code>: kelime yoktu, hiçbir şey değişmedi (T10)."); return; }
    tag(s, chain[0].w, "node"); s.hl[chain[0].w] = "cur";
    step([225], `<code>node = buckets_[${b}]</code> → ${q(chain[0].w)}.`, { vars: { prev: "nullptr", node: q(chain[0].w) } });
    for (let j = 0; j < chain.length; j++) {
      const n = chain[j];
      tag(s, n.w, "node"); s.hl[n.w] = "cur"; if (prev) { tag(s, prev.w, "prev"); s.hl[prev.w] = "prev"; }
      step([226, 227], `${q(n.w)} == ${q(target)}? ${n.w === target ? "<b>Evet.</b>" : "Hayır."}`, { vars: { prev: prev ? q(prev.w) : "nullptr", node: q(n.w) } });
      if (n.w === target) {
        s.hl[n.w] = "gone"; tag(s, n.w, "node"); if (prev) { tag(s, prev.w, "prev"); s.hl[prev.w] = "prev"; }
        if (!prev) { s.hot = { b, pos: 0 }; step([228], `<code>prev == nullptr</code>: ilk düğüm. <code>buckets_[${b}] = node->next</code> → kova artık ${chain[1] ? q(chain[1].w) : "<code>nullptr</code>"}'ı gösteriyor.`, { vars: { prev: "nullptr", node: q(n.w) } }); }
        else { s.hot = { b, pos: j }; step([229], `<code>prev->next = node->next</code>: ${q(prev.w)} artık ${chain[j + 1] ? q(chain[j + 1].w) : "<code>nullptr</code>"}'ı gösteriyor, ${q(n.w)} atlandı.`, { vars: { prev: q(prev.w), node: q(n.w) } }); }
        chain.splice(j, 1);
        step([230], `<code>memory::destroy(node)</code>: ${q(n.w)} düğümü ve harf kopyası geri verildi (~Node → ~Record → ~Key).`);
        s.count--; step([231, 232], `<code>--count_</code> → ${s.count}, <code>return true</code>.`);
        return;
      }
      prev = n; tag(s, n.w, "prev"); s.hl[n.w] = "prev";
      step([234], `<code>prev = node</code> → ${q(n.w)}. Tek yönlü listede geri gidemeyiz; bu yüzden önceki düğümü hatırlıyoruz.`, { vars: { prev: q(n.w), node: q(n.w) } });
      const nx = chain[j + 1]; if (nx) { tag(s, nx.w, "node"); s.hl[nx.w] = "cur"; } tag(s, n.w, "prev"); s.hl[n.w] = "prev";
      step([235], `<code>node = node->next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>"}.`, { vars: { prev: q(n.w), node: nx ? q(nx.w) : "nullptr" } });
    }
    step([226, 236, 237], "Liste bitti → <code>return false</code>: kelime yoktu, <code>count_</code> değişmedi (T10).");
  };
}
def("erase_head", "erase(\"data\"): listenin ilk düğümü", () => ({ arr: table(BASE6, 8), count: 6 }), eraseScene("data"));
def("erase_middle", "erase(\"archive\"): listenin ilk düğümü değil", () => ({ arr: table(BASE6, 8), count: 6 }), eraseScene("archive"));
def("erase_missing", "erase(\"catalogs\"): olmayan kelime", () => ({ arr: table(BASE6, 8), count: 6 }), eraseScene("catalogs"));

def("destroy", "memory::destroy(node): ne geri veriliyor?", () => ({ diag: "d0" }), (s, step) => {
  step([230, 247], "<code>memory::destroy(node)</code> iki iş yapar: önce nesnenin yıkıcısını çalıştırır, sonra belleğini geri verir.");
  s.diag = "d1"; step([230, 247], "Yıkıcı zinciri: <code>~Node</code> → içindeki <code>~Record</code> → içindeki <code>~Key</code>. <code>~Key</code>, kelimenin harflerini tuttuğu belleği <code>memory::deallocate</code> ile geri verir.");
  s.diag = "d2"; step([230, 247], "Sonra düğümün kendi 32 baytı geri verilir. Tek çağrı hem düğümü hem kelime kopyasını temizler; sızıntı yok (testlerin sonundaki bellek kontrolü bunu doğrular).");
});

def("clear", "clear(): her şeyi sil, alanları sıfırla", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  // clear never writes buckets_[i]: a deleted node stays drawn (struck through) in its row until the array is freed
  const dead = [], raw = step;
  step = (l, c, o) => { dead.forEach(w => { s.hl[w] = s.hl[w] || "gone"; }); raw(l, c, o); };
  step([242], "<code>clear()</code>: bütün düğümler silinecek, dizi geri verilecek.");
  for (let i = 0; i < 8; i++) {
    const ch = s.arr[i]; if (!ch.length) continue;
    const detail = ch.length > 1;
    for (let j = 0; j < ch.length; j++) {
      const n = ch[j], nx = ch[j + 1]; s.hb = i;
      if (detail) {
        tag(s, n.w, "node"); s.hl[n.w] = "cur"; if (nx) { tag(s, nx.w, "next"); s.hl[nx.w] = "prev"; }
        step(table(BASE6, 8)[i][0].w === n.w ? [243, 244, 245, 246] : [245, 246], `${table(BASE6, 8)[i][0].w === n.w ? `i = ${i}: ` : `Döngünün başına döndük (<code>node</code> = ${q(n.w)}, nullptr değil; 244. satır tekrar çalışmaz). `}<code>next = node->next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>"}. <b>Önce</b> okuyoruz: <code>destroy</code>'dan sonra o bellek artık bizim değil, okumak use-after-free olur.`, { vars: { i: String(i), node: q(n.w), next: nx ? q(nx.w) : "nullptr" } });
        s.hl[n.w] = "gone"; tag(s, n.w, "node"); step([247], `<code>memory::destroy(node)</code> → ${q(n.w)} silindi.`, { vars: { node: q(n.w) } });
        dead.push(n.w); if (nx) { tag(s, nx.w, "node"); s.hl[nx.w] = "cur"; }
        step([248], `<code>node = next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>"}.`, { vars: { node: nx ? q(nx.w) : "nullptr" } });
      } else {
        s.hl[n.w] = "gone"; step([243, 244, 245, 246, 247, 248], `i = ${i}: listede tek düğüm var, ${q(n.w)}. Önce <code>next</code> okunuyor (<code>nullptr</code>), sonra düğüm siliniyor.`, { vars: { i: String(i) } }); dead.push(n.w);
      }
    }
  }
  s.hb = -1;
  step([249, 250, 251], "Bütün düğümler silindi (üstü çizili). Kova hücrelerinde hâlâ eski adresler var, ama artık kimse onları okumuyor. <code>memory::deallocate(buckets_)</code>: dizi geri verildi.");
  s.arr = null; s.bc = 0; s.count = 0;
  step([252, 253, 254], "<code>buckets_ = nullptr</code>, <code>bucket_count_ = 0</code>, <code>count_ = 0</code>. Nesne yeni oluşturulmuş gibi: tekrar <code>put</code> edilebilir (T13).");
  step([243], "İkinci kez <code>clear()</code>: <code>bucket_count_</code> 0 olduğu için döngü <b>hiç dönmez</b>.");
  step([251], "<code>memory::deallocate(nullptr)</code> hiçbir şey yapmaz. Hiçbir şey iki kez silinmedi: iki kez clear güvenli (T14).");
});

def("size", "size(): sayacı döndür", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  step([240], "<code>size()</code> sadece <code>count_</code>'u döndürür → 6. Listeleri saymaz, O(1). <code>const</code>: hiçbir şeyi değiştirmez.", { vars: { "return": "6" } });
});

def("ctor", "Kurucu: boş nesne", () => ({ arr: null, count: 0, diag: "ctor" }), (s, step) => {
  step([198], "<code>StudentIndex() {}</code>: gövde boş. Alanların başlangıç değerleri 152–154. satırlarda verilmiş: <code>nullptr</code>, 0, 0. Bellek ayrılmıyor; diziyi ilk <code>put</code> oluşturuyor. Böylece <code>clear()</code> tam bu duruma dönebilir (T13).");
});

def("copy", "Kopyalama neden yasak?", () => ({ diag: "c0" }), (s, step) => {
  step([199, 200], "Kopyalamaya izin verilseydi: <code>b = a</code> sadece <code>buckets_</code> işaretçisini kopyalardı, iki nesne <b>aynı</b> düğümleri gösterirdi.");
  s.diag = "c1"; step([199, 200], "<code>a</code> yok edilince yıkıcısı düğümleri siler. Sonra <code>b</code> yok edilince <b>aynı</b> düğümleri tekrar silmeye çalışır: çift silme (double free), program çöker.");
  s.diag = "c2"; step([199, 200], "<code>= delete</code> ile kopyalama ve atama derleme hatası olur; bu tehlike hiç oluşamaz. Bu iki satır şablondan geliyor.");
});

def("dtor", "Yıkıcı", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  step([257], "<code>~StudentIndex() override { clear(); }</code>: nesne yok edilirken <code>clear()</code> çağrılır; kullanıcı <code>clear</code> çağırmasa bile bütün bellek geri verilir (T15). <code>override</code>: derleyici, <code>Index</code>'in yıkıcısının sanal olduğunu kontrol eder; değilse derleme hatası verir. Asıl iş <code>Index</code>'teki <code>virtual</code>'da: nesne <code>Index*</code> üzerinden silinse bile önce bizim yıkıcımız, sonra <code>Index</code>'inki çalışır. <code>override</code>'ı silsek davranış değişmezdi, sadece bu kontrol olmazdı.");
  s.arr = null; s.bc = 0; s.count = 0;
  step([257], "Sonuç: bütün düğümler, harf kopyaları ve dizi geri verildi.");
});

def("make_index", "make_index: şablondan, değiştirmedik", () => ({ diag: "mk" }), (s, step) => {
  step([260, 261, 262, 263, 264, 265], "Bu kısım şablondan geliyor ve değiştirilmesi yasak. <code>make_index(\"student\")</code>, <code>memory::make</code> ile bizim <code>StudentIndex</code>'imizi takipli bellekte oluşturur; silerken <code>memory::destroy</code> kullanır. Testler ve arama motoru indeksi buradan alır.");
});

window.FF = { SCENES, H, B, esc, table, BASE6 };
})();
