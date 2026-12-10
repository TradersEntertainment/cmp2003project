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

def("overview", "Big picture: a chained hash table with 8 buckets", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  step([136, 137, 138, 139, 140, 141, 142, 143], "A chained hash table: <code>buckets_</code> is an array of 8 buckets, and each bucket is a linked list. A word goes to bucket number <code>hash(word) % 8</code>. “data” and “archive” both landed in bucket 2: this is called a <b>collision</b>, and it is normal.");
  s.hb = 2; tag(s, "data", "buckets_[2]");
  step([140, 141], "A bucket points to the first node of its list. In bucket 2, “data” comes first, “archive” is in its <code>next</code>, and <code>nullptr</code> is at the very end.");
});

def("class", "The class: StudentIndex derives from the template's Index", () => ({ diag: "class" }), (s, step) => {
  step([143], "<code>StudentIndex</code> derives from the <code>Index</code> interface in the template. The search engine reaches the index through an <code>Index*</code> and calls <code>put</code>, <code>find</code>, <code>erase</code>, <code>size</code> and <code>clear</code>. We wrote the bodies of these functions.");
  s.diag = "class2";
  step([143, 197], "Inside a <code>class</code>, the default access is <code>private</code>. Everything before <code>public:</code> on line 197 (Node, the fields, hash, find_node, grow) is hidden from the outside; only our own functions use it.");
});

def("node", "The node: Record + next", () => ({ diag: "node0" }), (s, step) => {
  step([144], "A node (Node) has two parts: a <code>Record</code> and a <code>next</code> pointer.");
  s.diag = "node1"; step([145], "<code>Record</code> comes from the template: it holds a <code>Key word</code> and a <code>ListId list</code>. <code>Key</code> <b>copies the letters of the word into tracked memory</b> that it allocates itself. So even if the caller deletes its own text, our copy survives (T08).");
  s.diag = "node2"; step([146], "<code>next</code> is the address of the next node in the same bucket. In the last node of the list it is <code>nullptr</code>.");
  s.diag = "node3"; step([148, 149], "Constructor (member initializer list): when <code>memory::make&lt;Node&gt;(\"data\", 9, buckets_[2])</code> is called, <code>record(word, list)</code> builds the Record (the copy is made here), and <code>next(next_node)</code> links in the old first node (“archive”).");
  s.diag = "node4"; step([150], "A node is 32 bytes: Record 24 (Key's pointer 8 + its length 8, ListId 4, padding 4) + next 8. The letters take another L bytes, stored separately.");
});

def("fields", "Fields: buckets_, bucket_count_, count_", () => ({ arr: null, count: 0 }), (s, step) => {
  step([152, 153, 154], "A new index has no array: <code>buckets_ = nullptr</code>, <code>bucket_count_ = 0</code>, <code>count_ = 0</code>. An empty index allocates no memory for the bucket array; the only thing in tracked memory is the object's own 32 bytes (T13).");
  s.arr = table(BASE6, 8); s.bc = 8; s.count = 6;
  step([152], "After a few <code>put</code> calls: <code>buckets_</code> points to an array of 8 <code>Node*</code> elements. Each element is the first node of a list, or <code>nullptr</code>. <code>Node**</code> = \"the address of an array of Node pointers\".");
  step([153], "<code>bucket_count_ = 8</code>: the length of the array. The bucket number is found with <code>% bucket_count_</code>.");
  step([154], "<code>count_ = 6</code>: the number of distinct words stored. <code>size()</code> returns it, O(1).");
});

def("hash", "hash(\"data\"): h = h * 31 + letter code", () => ({ hash: { w: "data", k: 0 } }), (s, step) => {
  step([156, 157], "<code>hash</code> turns a word into a big number. <code>static</code>: it does not need an object. <code>string_view</code>: it reads the word without copying it (pointer + length).");
  step([158], "Start: <code>h = 0</code>.", { vars: { h: "0" } });
  const w = "data"; let h = 0n;
  for (let k = 0; k < w.length; k++) {
    const c = w.charCodeAt(k); const prev = h; h = (h * 31n + BigInt(c)) & M64;
    s.hash = { w, k: k + 1 };
    step([159], `The code of the letter '${w[k]}' is ${c}: h = ${prev}·31 + ${c} = <b>${h}</b>.`, { vars: { c: `'${w[k]}' (${c})`, h: String(h) } });
  }
  step([160], `Result: <code>return h</code> → <b>${h}</b>. The caller computes the bucket number: ${h} % 8 = <b>${B(w, 8)}</b>.`, { vars: { h: String(h) }, hashMod: 8 });
  s.hash = { w: "ab", k: 2, cmp: "ba" };
  step([159], "Why 31? So that the order of the letters matters: hash(\"ab\") = 97·31 + 98 = <b>3105</b>, hash(\"ba\") = 98·31 + 97 = <b>3135</b>. If we only added up the codes, both would be 195. If the number overflows, it wraps around, because <code>size_t</code> is unsigned; this is well-defined behaviour.");
});

def("find_node", "find_node(\"archive\"): the shared lookup", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  step([164], "<code>find_node(\"archive\")</code> is called. <code>const</code> member function: it only reads; it does not move the found node to the front and keeps no cache.", { vars: { word: q("archive") } });
  step([165], "<code>bucket_count_</code> is 8, not 0, so we continue. (If it were 0, there would be no array, and it would return <code>nullptr</code> at once; this line also prevents a <b>% 0</b> error.)", { vars: { bucket_count_: "8" } });
  s.hb = 2; tag(s, "data", "node"); s.hl.data = "cur";
  step([166], `hash("archive") % 8 = <b>${B("archive", 8)}</b> → <code>node</code> = the first node of bucket 2, “data”.`, { vars: { node: q("data") } });
  tag(s, "data", "node"); s.hl.data = "cur";
  step([167], "<code>node != nullptr</code>: enter the loop.", { vars: { node: q("data") } });
  tag(s, "data", "node"); s.hl.data = "miss";
  step([168], "“data” == “archive”? No. (The comparison looks at the length and the letters: O(L).)", { vars: { node: q("data") } });
  tag(s, "archive", "node"); s.hl.archive = "cur";
  step([169], "<code>node = node->next</code> → “archive”.", { vars: { node: q("archive") } });
  tag(s, "archive", "node"); s.hl.archive = "hit";
  step([168], "“archive” == “archive”? Yes → return this node.", { vars: { node: q("archive") } });
  const miss = "kernel", mb = B(miss, 8);
  s.hb = mb; const first = s.arr[mb][0];
  if (first) { tag(s, first.w, "node"); s.hl[first.w] = "cur"; }
  step([166], `A word that is not in the table: <code>find_node("kernel")</code>. hash % 8 = <b>${mb}</b> → <code>node</code> = ${first ? q(first.w) : "<code>nullptr</code>"}.`, { vars: { word: q(miss), node: first ? q(first.w) : "nullptr" } });
  for (const n of s.arr[mb]) { s.hl[n.w] = "miss"; tag(s, n.w, "node"); step([168, 169], `${q(n.w)} ≠ “kernel” → next.`, { vars: { node: q(n.w) } }); }
  step([167, 170, 171], "End of the list (<code>node == nullptr</code>) → <code>return nullptr</code>: the word is not there.", { vars: { node: "nullptr" } });
});

def("put_existing", "put(\"network\", 5): the word is already there", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  const [b] = find(s.arr, "network"); s.hb = b;
  step([202], "<code>put(\"network\", 5)</code>. <code>override</code>: it replaces the virtual function in Index; if the signature were wrong, the compiler would give an error.", { vars: { word: q("network"), list: "5" } });
  s.hl.network = "hit"; tag(s, "network", "node");
  step([203], `<code>find_node</code> found “network” in bucket ${b}.`, { vars: { node: q("network") } });
  s.hl.network = "hit"; tag(s, "network", "node");
  step([204], "<code>node != nullptr</code>: the word is already there.", { vars: { node: q("network") } });
  s.arr[b][0].l = 5; s.hl.network = "new"; tag(s, "network", "node");
  step([205], "Only its number changes: 17 → <b>5</b>. No second record is created (T04).", { vars: { node: q("network") } });
  step([206], "<code>return</code>: <code>count_</code> did not change (still 6).");
});

def("put_new", "put(\"data\", 9): a new word", () => ({ arr: table(BASE5, 8), count: 5 }), (s, step) => {
  step([202], "<code>put(\"data\", 9)</code>. The table has 5 words and 8 buckets.", { vars: { word: q("data"), list: "9" } });
  s.hb = 2; s.hl.archive = "miss";
  step([203], "<code>find_node(\"data\")</code>: bucket 2 holds only “archive”, no match → <code>nullptr</code>.", { vars: { node: "nullptr" } });
  step([204], "<code>node == nullptr</code>: the word is new, so we do not enter the if.", { vars: { node: "nullptr" } });
  step([208], "<code>count_</code> is 5, <code>bucket_count_</code> is 8: 5 &lt; 8 → <code>grow()</code> is not called.", { vars: { count_: "5", bucket_count_: "8" } });
  s.hb = 2;
  step([209], `<code>i = hash("data") % 8</code> = 3076010 % 8 = <b>2</b>. (The hash is computed a second time here; this line is needed because grow may have changed the number of buckets. It is O(L), so it does not change the complexity.)`, { vars: { i: "2" } });
  s.pending = { w: "data", l: 9 }; tag(s, "archive", "next");
  step([210], "<code>memory::make&lt;Node&gt;(\"data\", 9, buckets_[2])</code>: a new node is built in tracked memory; the Record copies the letters, and <code>next</code> = the old first node, “archive”.", { vars: { i: "2" } });
  s.pending = null; s.arr[2].unshift({ w: "data", l: 9 }); s.hl.data = "new";
  step([210], "<code>buckets_[2] = </code> the new node: the bucket now points to it. We inserted it at the <b>front</b> of the list, O(1); we did not walk to the end.");
  s.count = 6; s.hl.data = "new";
  step([211], "<code>++count_</code> → 6.");
});

def("put_first", "The first put: no array yet", () => ({ arr: null, count: 0 }), (s, step) => {
  step([202, 203], "<code>put(\"data\", 9)</code> on an empty index. <code>find_node</code>: <code>bucket_count_ == 0</code> → returns <code>nullptr</code> at once.", { vars: { word: q("data") } });
  step([208], "<code>count_ >= bucket_count_</code> → 0 >= 0 is <b>true</b> → <code>grow()</code>. The first growth creates the array of 8 buckets.", { vars: { count_: "0", bucket_count_: "0" } });
  s.arr = Array.from({ length: 8 }, () => []); s.bc = 8;
  step([208], "Now there are 8 empty buckets.");
  s.hb = 2; step([209], "<code>i</code> = 3076010 % 8 = 2.", { vars: { i: "2" } });
  s.arr[2].unshift({ w: "data", l: 9 }); s.hl.data = "new"; step([210], "The new node goes to the front of bucket 2.");
  s.count = 1; step([211], "<code>count_</code> = 1.");
});

def("put_grow", "put with growth: the 9th word", () => ({ arr: table(FULL8, 8), count: 8 }), (s, step) => {
  step([202, 203], "There are 8 words in 8 buckets. <code>put(\"kernel\", 7)</code>: <code>find_node</code> did not find it.", { vars: { word: q("kernel"), node: "nullptr" } });
  step([208], "<code>count_ >= bucket_count_</code> → 8 >= 8 is <b>true</b> → <code>grow()</code> first. (8 words fitted into 8 buckets; the growth happens before the 9th word is added.) This way the load factor always stays ≤ 1.", { vars: { count_: "8", bucket_count_: "8" } });
  { const na = Array.from({ length: 16 }, () => []); for (const ch of s.arr) for (const n of ch) na[B(n.w, 16)].unshift(n); s.arr = na; } s.bc = 16;
  step([208], "<code>grow()</code> is done: 16 buckets, and every node is in its new bucket (the details are in the <code>grow</code> scene).");
  const k = B("kernel", 16); s.hb = k;
  step([209], `<code>i = hash("kernel") % 16</code> = <b>${k}</b>. This line comes <b>after</b> grow: if we computed it before, we would get % 8 = ${B("kernel", 8)}, which is the wrong bucket.`, { vars: { i: String(k) } });
  s.arr[k].unshift({ w: "kernel", l: 7 }); s.hl.kernel = "new"; step([210], "The new node goes to the front of the list.");
  s.count = 9; step([211], "<code>count_</code> = 9.");
});

def("grow", "grow(): double the size of the array", () => ({ arr: table(FULL8, 8), count: 8 }), (s, step) => {
  step([174, 175, 176], "<code>grow()</code> is called: a new word is about to be added and <code>count_</code> (8) = <code>bucket_count_</code> (8).");
  step([177], "<code>new_count = (bucket_count_ == 0) ? 8 : bucket_count_ * 2</code> → 16. The first time it would be 8. <code>?:</code> is a short if-else.", { vars: { new_count: "16" } });
  s.narr = Array.from({ length: 16 }, () => []); s.garbage = true;
  step([178], "<code>memory::allocate</code> gives tracked memory for 16 pointers. We do not use <code>new</code>, because untracked memory is not allowed. This memory is still full of random values (?).", { vars: { new_count: "16" } });
  s.garbage = false; step([179], "All the new buckets are set to <code>nullptr</code>. Right now there are <b>two arrays</b> in memory at the same time (8·8 + 16·8 bytes).");
  // detailed: bucket 0 and bucket 1 (a chain), then summary of the rest
  const detail = new Set([0, 1]);
  for (let i = 0; i < 8; i++) {
    while (s.arr[i].length) {
      const n = s.arr[i][0], j = B(n.w, 16), nx = s.arr[i][1];
      if (detail.has(i)) {
        s.hb = i; tag(s, n.w, "node"); s.hl[n.w] = "cur";
        if (table(FULL8, 8)[i][0].w === n.w) step([181, 182], `i = ${i}: <code>node = buckets_[${i}]</code> → ${q(n.w)}. This assignment happens only <b>once</b> per bucket.`, { vars: { i: String(i), node: q(n.w) } });
        else step([183], `Back at the top of the loop: <code>node</code> = ${q(n.w)}, not <code>nullptr</code> → the loop goes on. (Line 182 does not run again; <code>node</code> got this value from <code>node = next</code> on line 188.)`, { vars: { i: String(i), node: q(n.w) } });
        tag(s, n.w, "node"); s.hl[n.w] = "cur"; if (nx) { tag(s, nx.w, "next"); s.hl[nx.w] = "prev"; }
        step([183, 184], `<code>next = node->next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>"}. <b>We save it first</b>, because line 186 will change <code>node->next</code>; if we did not save it, we would lose the rest of the old list.`, { vars: { node: q(n.w), next: nx ? q(nx.w) : "nullptr" } });
        s.nhb = j; tag(s, n.w, "node"); s.hl[n.w] = "cur";
        step([185], `<code>j = hash(${q(n.w)}) % 16</code> = <b>${j}</b> (with 8 buckets it was ${B(n.w, 8)}: the bucket can change).`, { vars: { node: q(n.w), j: String(j) } });
        s.arr[i].shift(); s.narr[j].unshift(n); s.hl[n.w] = "new"; s.nhb = j;
        step([186, 187], `<code>node->next = new_buckets[${j}]</code> and <code>new_buckets[${j}] = node</code>: the node is linked in at the front of the new list. The word was not copied; only pointers changed.`, { vars: { j: String(j) } });
        if (nx) { tag(s, nx.w, "node"); s.hl[nx.w] = "cur"; }
        step([188], `<code>node = next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>, this bucket is done"}.`, { vars: { node: nx ? q(nx.w) : "nullptr" } });
      } else {
        s.arr[i].shift(); s.narr[j].unshift(n); s.hl[n.w] = "new"; s.hb = i; s.nhb = j;
        step(table(FULL8, 8)[i][0].w === n.w ? [181, 182, 183, 184, 185, 186, 187, 188] : [183, 184, 185, 186, 187, 188], `Same steps: ${q(n.w)} moves from old bucket ${i} to new bucket ${j}.`, { vars: { i: String(i), node: q(n.w), j: String(j) } });
      }
    }
  }
  s.hb = -1; s.nhb = -1;
  step([189, 190, 192], "All nodes have moved to the new array; the old array is no longer used for anything (its cells may still hold old addresses, but nobody reads them). <code>memory::deallocate(buckets_)</code> gives it back. The nodes are <b>not deleted</b>; they now live in the new array. (The first time, <code>buckets_</code> is nullptr and deallocate does nothing.)");
  s.arr = s.narr; s.narr = null; s.bc = 16;
  step([193, 194], "<code>buckets_ = new_buckets</code>, <code>bucket_count_ = 16</code>. One growth costs O(n·L) (the hash of every node is computed again), but it only happens when a new word arrives while the table holds 8, 16, 32… words. On average that is a constant number of moves per insert, so <code>put</code> is amortised O(L).");
});

def("find", "find: write if found, leave untouched if not", () => ({ arr: table(BASE6, 8), count: 6, vars: { result: "987654321" } }), (s, step) => {
  step([214], "<code>find(\"network\", result)</code>. <code>result</code> is a reference: we will write the answer into the caller's variable. Right now it is 987654321.", { vars: { result: "987654321" } });
  const [b] = find(s.arr, "network"); s.hb = b; s.hl.network = "hit"; tag(s, "network", "node");
  step([215], `<code>find_node</code> found “network” in bucket ${b}.`, { vars: { result: "987654321", node: q("network") } });
  step([216], "<code>node != nullptr</code>, so we continue.", { vars: { result: "987654321" } });
  s.hl.network = "hit";
  step([217], "<code>result = node->record.list</code> → 17.", { vars: { result: "17" } });
  step([218], "<code>return true</code>.", { vars: { result: "17" } });
  const mb = B("kernel", 8); s.hb = mb;
  step([215], "Now <code>find(\"kernel\", result)</code>, with <code>result</code> back at 987654321: <code>find_node</code> → <code>nullptr</code>.", { vars: { result: "987654321", node: "nullptr" } });
  step([216], "<code>return false</code>. <code>result</code> was <b>never written</b>; it is still 987654321 (this is exactly what T05 checks).", { vars: { result: "987654321" } });
});

function eraseScene(target) {
  return (s, step) => {
    step([221], `<code>erase(${q(target)})</code>.`, { vars: { word: q(target) } });
    step([222], "<code>bucket_count_</code> is 8, not 0. (If it were 0, there would be nothing to delete; this also prevents % 0.)");
    const b = B(target, 8); s.hb = b;
    step([223], `<code>i = hash(${q(target)}) % 8</code> = <b>${b}</b>.`, { vars: { i: String(b) } });
    step([224], "<code>prev = nullptr</code>: there is no previous node yet.", { vars: { i: String(b), prev: "nullptr" } });
    const chain = s.arr[b]; let prev = null;
    if (!chain.length) { step([225, 226], "<code>node = buckets_[i]</code> → <code>nullptr</code>: the list is empty.", { vars: { node: "nullptr" } }); step([237], "<code>return false</code>: the word was not there, nothing changed (T10)."); return; }
    tag(s, chain[0].w, "node"); s.hl[chain[0].w] = "cur";
    step([225], `<code>node = buckets_[${b}]</code> → ${q(chain[0].w)}.`, { vars: { prev: "nullptr", node: q(chain[0].w) } });
    for (let j = 0; j < chain.length; j++) {
      const n = chain[j];
      tag(s, n.w, "node"); s.hl[n.w] = "cur"; if (prev) { tag(s, prev.w, "prev"); s.hl[prev.w] = "prev"; }
      step([226, 227], `${q(n.w)} == ${q(target)}? ${n.w === target ? "<b>Yes.</b>" : "No."}`, { vars: { prev: prev ? q(prev.w) : "nullptr", node: q(n.w) } });
      if (n.w === target) {
        s.hl[n.w] = "gone"; tag(s, n.w, "node"); if (prev) { tag(s, prev.w, "prev"); s.hl[prev.w] = "prev"; }
        if (!prev) { s.hot = { b, pos: 0 }; step([228], `<code>prev == nullptr</code>: it is the first node. <code>buckets_[${b}] = node->next</code> → the bucket now points to ${chain[1] ? q(chain[1].w) : "<code>nullptr</code>"}.`, { vars: { prev: "nullptr", node: q(n.w) } }); }
        else { s.hot = { b, pos: j }; step([229], `<code>prev->next = node->next</code>: ${q(prev.w)} now points to ${chain[j + 1] ? q(chain[j + 1].w) : "<code>nullptr</code>"}, so ${q(n.w)} is skipped.`, { vars: { prev: q(prev.w), node: q(n.w) } }); }
        chain.splice(j, 1);
        step([230], `<code>memory::destroy(node)</code>: the node of ${q(n.w)} and its copy of the letters are given back (~Node → ~Record → ~Key).`);
        s.count--; step([231, 232], `<code>--count_</code> → ${s.count}, <code>return true</code>.`);
        return;
      }
      prev = n; tag(s, n.w, "prev"); s.hl[n.w] = "prev";
      step([234], `<code>prev = node</code> → ${q(n.w)}. In a singly linked list we cannot go back, so we remember the previous node.`, { vars: { prev: q(n.w), node: q(n.w) } });
      const nx = chain[j + 1]; if (nx) { tag(s, nx.w, "node"); s.hl[nx.w] = "cur"; } tag(s, n.w, "prev"); s.hl[n.w] = "prev";
      step([235], `<code>node = node->next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>"}.`, { vars: { prev: q(n.w), node: nx ? q(nx.w) : "nullptr" } });
    }
    step([226, 236, 237], "End of the list → <code>return false</code>: the word was not there, and <code>count_</code> did not change (T10).");
  };
}
def("erase_head", "erase(\"data\"): the first node of the list", () => ({ arr: table(BASE6, 8), count: 6 }), eraseScene("data"));
def("erase_middle", "erase(\"archive\"): not the first node", () => ({ arr: table(BASE6, 8), count: 6 }), eraseScene("archive"));
def("erase_missing", "erase(\"catalogs\"): a word that is not there", () => ({ arr: table(BASE6, 8), count: 6 }), eraseScene("catalogs"));

def("destroy", "memory::destroy(node): what is given back?", () => ({ diag: "d0" }), (s, step) => {
  step([230, 247], "<code>memory::destroy(node)</code> does two things: first it runs the object's destructor, then it gives its memory back.");
  s.diag = "d1"; step([230, 247], "The destructor chain: <code>~Node</code> → the <code>~Record</code> inside it → the <code>~Key</code> inside that. <code>~Key</code> gives back the memory that holds the word's letters with <code>memory::deallocate</code>.");
  s.diag = "d2"; step([230, 247], "Then the node's own 32 bytes are given back. One call cleans up both the node and the copy of the word, so there is no leak (the memory check at the end of the tests confirms this).");
});

def("clear", "clear(): delete everything, reset the fields", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  // clear never writes buckets_[i]: a deleted node stays drawn (struck through) in its row until the array is freed
  const dead = [], raw = step;
  step = (l, c, o) => { dead.forEach(w => { s.hl[w] = s.hl[w] || "gone"; }); raw(l, c, o); };
  step([242], "<code>clear()</code>: every node will be deleted and the array will be given back.");
  for (let i = 0; i < 8; i++) {
    const ch = s.arr[i]; if (!ch.length) continue;
    const detail = ch.length > 1;
    for (let j = 0; j < ch.length; j++) {
      const n = ch[j], nx = ch[j + 1]; s.hb = i;
      if (detail) {
        tag(s, n.w, "node"); s.hl[n.w] = "cur"; if (nx) { tag(s, nx.w, "next"); s.hl[nx.w] = "prev"; }
        step(table(BASE6, 8)[i][0].w === n.w ? [243, 244, 245, 246] : [245, 246], `${table(BASE6, 8)[i][0].w === n.w ? `i = ${i}: ` : `Back at the top of the loop (<code>node</code> = ${q(n.w)}, not nullptr; line 244 does not run again). `}<code>next = node->next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>"}. We read it <b>first</b>: after <code>destroy</code> that memory is no longer ours, and reading it would be a use-after-free.`, { vars: { i: String(i), node: q(n.w), next: nx ? q(nx.w) : "nullptr" } });
        s.hl[n.w] = "gone"; tag(s, n.w, "node"); step([247], `<code>memory::destroy(node)</code> → ${q(n.w)} is deleted.`, { vars: { node: q(n.w) } });
        dead.push(n.w); if (nx) { tag(s, nx.w, "node"); s.hl[nx.w] = "cur"; }
        step([248], `<code>node = next</code> → ${nx ? q(nx.w) : "<code>nullptr</code>"}.`, { vars: { node: nx ? q(nx.w) : "nullptr" } });
      } else {
        s.hl[n.w] = "gone"; step([243, 244, 245, 246, 247, 248], `i = ${i}: the list has one node, ${q(n.w)}. First <code>next</code> is read (<code>nullptr</code>), then the node is deleted.`, { vars: { i: String(i) } }); dead.push(n.w);
      }
    }
  }
  s.hb = -1;
  step([249, 250, 251], "All nodes are deleted (struck through). The bucket cells still hold old addresses, but nothing reads them any more. <code>memory::deallocate(buckets_)</code>: the array is given back.");
  s.arr = null; s.bc = 0; s.count = 0;
  step([252, 253, 254], "<code>buckets_ = nullptr</code>, <code>bucket_count_ = 0</code>, <code>count_ = 0</code>. The object is just like a freshly created one: you can <code>put</code> into it again (T13).");
  step([243], "A second <code>clear()</code>: since <code>bucket_count_</code> is 0, the loop <b>does not run at all</b>.");
  step([251], "<code>memory::deallocate(nullptr)</code> does nothing. Nothing was deleted twice, so calling clear twice is safe (T14).");
});

def("size", "size(): return the counter", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  step([240], "<code>size()</code> just returns <code>count_</code> → 6. It does not count the lists, so it is O(1). <code>const</code>: it changes nothing.", { vars: { "return": "6" } });
});

def("ctor", "Constructor: an empty object", () => ({ arr: null, count: 0, diag: "ctor" }), (s, step) => {
  step([198], "<code>StudentIndex() {}</code>: the body is empty. The fields get their initial values on lines 152–154 (default member initializers): <code>nullptr</code>, 0, 0. No memory is allocated; the first <code>put</code> creates the array. This way <code>clear()</code> can return to exactly this state (T13).");
});

def("copy", "Why is copying forbidden?", () => ({ diag: "c0" }), (s, step) => {
  step([199, 200], "If copying were allowed, <code>b = a</code> would only copy the <code>buckets_</code> pointer, and both objects would point to the <b>same</b> nodes.");
  s.diag = "c1"; step([199, 200], "When <code>a</code> is destroyed, its destructor deletes the nodes. Then, when <code>b</code> is destroyed, it tries to delete the <b>same</b> nodes again: a double free, and the program crashes.");
  s.diag = "c2"; step([199, 200], "With <code>= delete</code>, copying and assignment become compile errors, so this danger can never happen. These two lines come from the template.");
});

def("dtor", "Destructor", () => ({ arr: table(BASE6, 8), count: 6 }), (s, step) => {
  step([257], "<code>~StudentIndex() override { clear(); }</code>: when the object is destroyed, <code>clear()</code> is called, so all memory is given back even if the user never calls <code>clear</code> (T15). <code>override</code>: the compiler checks that the destructor of <code>Index</code> is virtual, and gives an error if it is not. The real work is done by <code>virtual</code> in <code>Index</code>: even when the object is deleted through an <code>Index*</code>, our destructor runs first and then the one of <code>Index</code>. Without <code>override</code> the behaviour would be the same, only this check would be gone.");
  s.arr = null; s.bc = 0; s.count = 0;
  step([257], "Result: all nodes, the letter copies and the array have been given back.");
});

def("make_index", "make_index: from the template, unchanged", () => ({ diag: "mk" }), (s, step) => {
  step([260, 261, 262, 263, 264, 265], "This part comes from the template and must not be changed. <code>make_index(\"student\")</code> creates our <code>StudentIndex</code> in tracked memory with <code>memory::make</code>, and uses <code>memory::destroy</code> to delete it. The tests and the search engine get the index from here.");
});

window.FF = { SCENES, H, B, esc, table, BASE6 };
})();
