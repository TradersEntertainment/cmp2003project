# FindFast: How Our Index Works

This guide walks through our code in `findfast.cpp` (lines 136–267), piece by piece. After reading it, any team member should be able to explain every line in the final question-and-answer session.

> Türkçe sürüm: [ANLATIM_TR.md](ANLATIM_TR.md) · Interactive animation (English/Türkçe): [interactive.html](interactive.html) (download it and open it in a browser)
> Line-by-line study tool (clickable code + animations): [line-by-line.html](line-by-line.html), download it and open it in a browser.

**Contents**

1. [The 30-second version](#1-the-30-second-version)
2. [What we had to build](#2-what-we-had-to-build)
3. [Why a hash table with chaining](#3-why-a-hash-table-with-chaining)
4. [The picture](#4-the-picture)
5. [The code, piece by piece](#5-the-code-piece-by-piece)
6. [Complexity](#6-complexity)
7. [Memory](#7-memory)
8. [Measurements](#8-measurements)
9. [How each rule is satisfied](#9-how-each-rule-is-satisfied)
10. [Questions the examiner may ask](#10-questions-the-examiner-may-ask)

---

## 1. The 30-second version

> "We built a **hash table with separate chaining**. The table is an array of linked lists. To store a word, we compute a number from it with the classic hash `h = h * 31 + character`, take that number modulo the array length, and put the word at the front of that linked list. Each list node holds the template's `Record`, so the word is copied and owned by us. When the number of words reaches the array length, we double the array and move every node to its new list. That keeps the lists very short, so `put`, `find` and `erase` take constant time on average, plus the time to read the word."

### The simplest picture: a cabinet with drawers

Our code keeps a **dictionary**: every word has a number, its `ListId` (`network → 17`). Picture the hash table as a cabinet; a drawer is a **bucket**, and the sheets in one drawer are a **chain**. A new index has no drawers yet; the first `put` creates 8.

1. **Which drawer?** A formula, the hash function, turns the word into a big number (not the word's own number 17). The remainder of that number divided by the number of drawers is the drawer.
2. **Inside a drawer:** sheets of paper lie on top of each other. Each sheet holds a word, its number and the address of the sheet under it (`next`; `nullptr` on the bottom sheet). The drawer only points to its top sheet. That is a **linked list**.
3. **Searching:** we never search the whole cabinet. We open only that drawer and follow its few sheets from the top, which is why it is fast.
4. **When the cabinet gets crowded:** before adding a **new** word, if there are already as many sheets as drawers, we first get a cabinet with twice as many drawers and put every sheet into its new drawer. A sheet's drawer can change, because we now divide by the new number. So on average a drawer holds at most one sheet.

| In the code | In the cabinet picture |
|---|---|
| `struct Node { Record record; Node* next; }` | A sheet. `record` holds the word and its number (the template's `Record` copies the word for us). `next` is the address of the sheet under it (`nullptr` on the bottom sheet). |
| `buckets_`, `bucket_count_`, `count_` | The drawers (an array with one pointer per drawer, to its top sheet), how many drawers there are, how many sheets there are |
| `hash(word)` | Start with h = 0; for every character, `h = h * 31 + its code`. Drawer: `h % bucket_count_` |
| `find_node(word)` | Open the right drawer and check its sheets one by one, from the top |
| `put` | Word already there? Change its number. Otherwise: if sheets = drawers, grow first; then put a new sheet on top (the front of the list) |
| `find` | Found: write its number into `result`. Not found: do not touch `result` |
| `erase` | The sheet above the removed one must now point to the sheet below it. A sheet only knows the sheet under it, so on the way down we remember the previous sheet (`prev`). If the removed sheet is on top, the drawer points to the sheet below it |
| `grow` | Make a drawer array twice as big (8 the first time) and put every sheet into its new drawer by changing pointers only (no sheet is copied or rebuilt), then give the old array back with `memory::deallocate` |
| `clear` / destructor | Destroy every sheet (read `next` first: after `destroy` that memory is not ours), give back the drawer array and set the counts to 0. The index itself stays usable |

**Example: `put("data", 9)`**

Start: the table holds 5 words in 8 drawers: security (drawer 0), catalog (1), archive (2), report (4), network (6).

1. `hash("data")` uses the character codes d = 100, a = 97, t = 116. Start with h = 0. After d: 0·31 + 100 = 100. After a: 100·31 + 97 = 3197. After t: 3197·31 + 116 = 99223. After a: 99223·31 + 97 = **3076010**.
2. 3076010 % 8 = **2**, so drawer 2.
3. Drawer 2 already holds "archive". Two different words in one drawer is a **collision**, and it is fine. "archive" ≠ "data", so "data" is not stored yet.
4. `count_` is 5 and there are 8 drawers. 5 < 8, so `grow()` is not called.
5. The new sheet `[data · 9]` goes on top of drawer 2: its `next` is "archive", and drawer 2 now points to it. `count_` becomes 6.

## 2. What we had to build

The search engine in the template maps every word to a *list ID* (a `uint32_t`). We wrote only that map, the class `StudentIndex`:

| Function | What it must do |
|---|---|
| `put(word, list)` | Add the word, or replace its ID if it is already stored (never two records for one word) |
| `find(word, result)` | If found, write the ID into `result` and return `true`; otherwise return `false` and leave `result` unchanged |
| `erase(word)` | Remove the word and free its memory; return `false` if it was not there |
| `size()` | Number of different words stored |
| `clear()` | Remove everything and free all memory; the object must work again afterwards |
| destructor | Free everything, even if `clear()` was never called |

Rules: no standard containers (`vector`, `map`, …), no library search/sort algorithms, all memory through the template's `memory` helpers, and every word must be our own copy.

## 3. Why a hash table with chaining

| Structure | `find` cost with n words | Why not |
|---|---|---|
| Linked list / unsorted array | O(n): check every word | Too slow for thousands of words |
| Sorted array | O(log n) search, but O(n) to insert | Every insert shifts elements |
| Balanced tree (AVL) | O(log n) | Rotations make it long and hard to explain |
| **Hash table with chaining** | **O(1) on average** | **Short and simple code** |

The teacher told us that explaining the code matters more than winning the speed race. So we chose the most standard textbook version and kept every function short.

## 4. The picture

```
 buckets_  (an array of 8, 16, 32, ... pointers; here 8, with the real positions of our hash)
 ┌─────┐
 │  0  │──► [ "security" | … ] ──► nullptr
 ├─────┤
 │  1  │──► [ "catalog" | … ] ──► nullptr
 ├─────┤
 │  2  │──► [ "data" | 9 ] ──► [ "archive" | … ] ──► nullptr
 ├─────┤
 │  3  │──► nullptr
 ├─────┤
 │  4  │──► [ "report" | … ] ──► nullptr
 ├─────┤
 │  5  │──► nullptr
 ├─────┤
 │  6  │──► [ "network" | … ] ──► nullptr
 ├─────┤
 │  7  │──► nullptr
 └─────┘
            each box is a Node:  [ Record (word + ListId) | next ]
```

- To find a word, we compute `hash(word) % bucket_count_` and walk only that one list.
- Two different words in the same list is called a **collision**. It is normal; we just compare the words one by one.

## 5. The code, piece by piece

### 5.1 The node (lines 144–150)

```cpp
struct Node {
    Record record;   // the word (owned copy, made by Key) and its ListId
    Node* next;      // next node in the same chain, or nullptr

    Node(string_view word, ListId list, Node* next_node)
        : record(word, list), next(next_node) {}
};
```

- `Record` is supplied by the template. It holds a `Key word` and a `ListId list`.
- The `Key` constructor **copies** the characters into memory it allocates with `memory::allocate`. So when we create a `Record`, the word becomes our own copy automatically. The caller may destroy its text right after `put` returns (test T08).
- `next` links the node to the next node of the same list.
- The constructor fills both parts in one line. `record(word, list)` calls the `Record` constructor.

### 5.2 The fields (lines 152–154)

```cpp
Node** buckets_ = nullptr;   // array of chain heads (nullptr = no array yet)
size_t bucket_count_ = 0;    // length of the buckets_ array
size_t count_ = 0;           // number of words stored
```

- `buckets_` is an array of pointers. Each element is the first node of one list, or `nullptr` if that list is empty.
- `bucket_count_` is the length of that array.
- `count_` is the number of words, so `size()` can answer instantly.
- A new object has no array at all: the array is created by the first `put`. That way an empty index uses no dynamic memory, which tests T01 and T13 check.

### 5.3 The hash function (lines 157–161)

```cpp
static size_t hash(string_view word) {
    size_t h = 0;
    for (char c : word) h = h * 31 + static_cast<unsigned char>(c);
    return h;
}
```

- This turns a word into a big number. It is the same formula Java uses for `String.hashCode()`.
- Example for "abc": h = 0 → 0·31 + 97 = 97 → 97·31 + 98 = 3105 → 3105·31 + 99 = **96354**.
- Multiplying by 31 makes the **order** of the letters matter: hash("ab") = 3105 but hash("ba") = 3135.
- If the number gets too big for `size_t`, it simply wraps around. For unsigned numbers that is well defined in C++, so it is safe.
- `static_cast<unsigned char>` makes every character a positive number (0–255), even on compilers where `char` is signed.
- `static` means the function does not need an object. It only uses its parameter.

### 5.4 `find_node`: the shared search (lines 164–173)

```cpp
Node* find_node(string_view word) const {
    if (bucket_count_ == 0) return nullptr;            // no array yet: nothing stored
    Node* node = buckets_[hash(word) % bucket_count_]; // the only list the word can be in
    while (node != nullptr) {
        if (node->record.word.view() == word) return node;   // compare the actual words
        node = node->next;
    }
    return nullptr;
}
```

- `hash(word) % bucket_count_` gives a number from 0 to `bucket_count_ - 1`: the position of the list.
- We walk that list and compare the stored word with the wanted one. `word.view()` gives the stored characters as a `string_view`, and `==` compares length and characters.
- Both `put` and `find` use this helper, so the search code is written only once.
- It is `const`: searching never changes the table (tests T07 and T19).

### 5.5 `grow`: making the table bigger (lines 176–195)

```cpp
void grow() {
    size_t new_count = (bucket_count_ == 0) ? 8 : bucket_count_ * 2;
    Node** new_buckets = static_cast<Node**>(memory::allocate(new_count * sizeof(Node*)));
    for (size_t i = 0; i < new_count; ++i) new_buckets[i] = nullptr;

    for (size_t i = 0; i < bucket_count_; ++i) {      // for every old list
        Node* node = buckets_[i];
        while (node != nullptr) {                     // for every node in it
            Node* next = node->next;                  // remember the rest of the old list
            size_t j = hash(node->record.word.view()) % new_count;
            node->next = new_buckets[j];              // put it at the front of its new list
            new_buckets[j] = node;
            node = next;
        }
    }

    memory::deallocate(buckets_);   // the old array is empty now
    buckets_ = new_buckets;
    bucket_count_ = new_count;
}
```

- **Why grow?** If the array stayed small, the lists would get long and searching would get slow.
- **The first time**, it creates an array of 8 empty lists. After that it doubles: 16, 32, 64, …
- **Moving the nodes:** the position depends on `bucket_count_`, so every word must go to a new position. We do not copy any words; we only relink the existing nodes.
- **`Node* next = node->next;`** must come first. The next line overwrites `node->next`, and we would lose the rest of the old list.
- At the end, the old array is freed. `deallocate(nullptr)` does nothing, so this is safe the first time too.

### 5.6 Constructor (line 198)

```cpp
StudentIndex() {}   // empty: the bucket array is created by the first put
```

All fields already have their starting values (`= nullptr`, `= 0`) where they are declared, so the constructor has nothing to do. The two `= delete` lines after it (supplied by the template) forbid copying the index.

### 5.7 `put` (lines 202–211)

```cpp
void put(string_view word, ListId list) override {
    Node* node = find_node(word);
    if (node != nullptr) {          // the word exists: only replace its ListId
        node->record.list = list;
        return;
    }
    if (count_ >= bucket_count_) grow();   // keep at most one word per bucket on average
    size_t i = hash(word) % bucket_count_;
    buckets_[i] = memory::make<Node>(word, list, buckets_[i]);   // new node at the front
    ++count_;
}
```

- **Word already stored:** only change its ID. No second record is created, and `count_` does not change (tests T04 and T12).
- **New word:** first make sure there is room. When the number of words reaches the number of buckets, the table doubles. This keeps the **load factor** (words per bucket) at most 1. On the very first `put`, `0 >= 0` is true, so `grow()` creates the first array.
- `memory::make<Node>(...)` allocates **tracked** memory and builds a `Node` in it, using the template's helper. The new node's `next` is the old first node, so the new node becomes the head of the list. Inserting at the front takes constant time.
- The position `i` is computed **after** `grow()`, because growing changes `bucket_count_`.

### 5.8 `find` (lines 214–219)

```cpp
bool find(string_view word, ListId& result) override {
    Node* node = find_node(word);
    if (node == nullptr) return false;   // not found: result is not changed
    result = node->record.list;
    return true;
}
```

We write to `result` only when the word is found. Test T05 checks that a miss leaves `result` untouched.

### 5.9 `erase` (lines 221–238)

```cpp
bool erase(string_view word) override {
    if (bucket_count_ == 0) return false;
    size_t i = hash(word) % bucket_count_;
    Node* prev = nullptr;
    Node* node = buckets_[i];
    while (node != nullptr) {
        if (node->record.word.view() == word) {
            if (prev == nullptr) buckets_[i] = node->next;   // it was the first node of the list
            else prev->next = node->next;                    // skip it from the previous node
            memory::destroy(node);   // frees the node and its copy of the word
            --count_;
            return true;
        }
        prev = node;
        node = node->next;
    }
    return false;
}
```

- To remove a node from a singly linked list, the pointer that points **to** it must skip it. That pointer is either the bucket itself (when the node is first) or the previous node's `next`. That is why we keep `prev`.
- `memory::destroy(node)` runs the node's destructor, which runs `~Record`, which runs `~Key`. `~Key` frees the copied characters. Then the node's own memory is freed. One call releases everything.
- A word that is not stored returns `false` and changes nothing (test T10).

### 5.10 `size`, `clear`, destructor (lines 240–257)

```cpp
size_t size() const override { return count_; }

void clear() override {
    for (size_t i = 0; i < bucket_count_; ++i) {
        Node* node = buckets_[i];
        while (node != nullptr) {
            Node* next = node->next;   // read the link before the node is destroyed
            memory::destroy(node);
            node = next;
        }
    }
    memory::deallocate(buckets_);   // deallocate(nullptr) does nothing
    buckets_ = nullptr;
    bucket_count_ = 0;
    count_ = 0;
}

~StudentIndex() override { clear(); }
```

- **`clear`** destroys every node of every list, then frees the array. It resets the fields to the same values a new object has, so the index works again afterwards (test T13).
- **`next` is read before `destroy`.** After `destroy`, the node's memory is gone and must not be read.
- **Calling `clear` twice is safe** (test T14). The second time, `bucket_count_` is 0, so the loop does nothing, and `deallocate(nullptr)` does nothing. Nothing is freed twice.
- **The destructor** just calls `clear()`, so all memory is released even if the user never called `clear()` (test T15).

## 6. Complexity

n = number of stored words, L = length of the word, b = number of buckets (n ≤ b < 2n after the first growth).

| Operation | Average | Worst case | Why |
|---|---|---|---|
| `put` (new word) | O(L), amortised | O(n·L) | hash O(L) + a list of about 1 node + copy O(L); `grow` is O(n) but happens rarely |
| `put` (existing word) | O(L) | O(n·L) | hash + walk + compare |
| `find` | O(L) | O(n·L) | hash + walk one short list |
| `erase` | O(L) | O(n·L) | hash + walk + unlink in O(1) |
| `size` | O(1) | O(1) | stored counter |
| `clear` / destructor | O(n + b) | O(n + b) | every node and the array freed once |
| `grow` | O(n·L) | O(n·L) | rehashes every word; happens only when n doubles |

- **Amortised O(1) for growing.** The array doubles, so it grows only at 8, 16, 32, … words. Across n inserts, the total moving work is 8 + 16 + … + n < 2n node moves. That is a constant amount per insert on average.
- **The worst case** happens only if almost all words land in the same list. With our hash this did not happen on any key set we tried: up to 100,000 words, the longest list had 5 nodes.

## 7. Memory

Per word: one `Node` (32 bytes: `Record` 24 + `next` 8) plus the copied characters (L bytes, allocated by `Key`). Plus 8 bytes per bucket and the object itself (32 bytes).

| 5,000-word CSV workload | Bytes |
|---|---|
| 5,000 nodes × 32 | 160,000 |
| copied characters (average 14.6 per word) | 73,214 |
| bucket array 8,192 × 8 | 65,536 |
| `StudentIndex` object | 32 |
| **peak, as measured by the benchmark** | **298,782** |

The sum matches the measured peak exactly.

## 8. Measurements

Median of 31 runs of the template's `--bench` (Intel Xeon 2.3 GHz, `g++ -std=c++17 -O2`):

| Workload | Build | Lookup | Update | Peak bytes |
|---|---|---|---|---|
| `--bench --n 200` | 22.8 µs | 10.0 µs | 9.4 µs | 10,185 |
| `--bench --n 1500` | 163.5 µs | 88.4 µs | 69.9 µs | 78,716 |
| `--bench --n 5000 --queries 10000 --updates 5000` | 558.5 µs | 289.5 µs | 315.0 µs | 277,027 |
| `--bench --workload data/small.csv` (1,000 words) | 128.7 µs | 68.6 µs | 48.2 µs | 54,628 |
| CSV like `data/small.csv`, 5,000 words | 744.0 µs | 312.5 µs | 223.2 µs | 298,782 |

The largest workload finishes in about 1.5 ms. An earlier, more complex version of ours (kept in `research/variants/fast_version_v1.hpp`) was about twice as fast and used about half the memory. It needed tricks that are much harder to explain, so we chose this simple version.

## 9. How each rule is satisfied

| Rule | How we comply |
|---|---|
| Edit only between the markers, `make_index` unchanged | Checked automatically: everything outside the region is identical to the template |
| No standard containers | Only our own array of pointers and our own nodes |
| No library search/sort algorithms | None; we walk the lists ourselves |
| All memory tracked | `memory::allocate`/`deallocate` for the array; `memory::make`/`destroy` for nodes; `Key` uses `memory::allocate` for characters |
| Owned copy of every word | `Record` → `Key` copies the characters |
| No cache, no second structure, no I/O, no threads | One hash table; `find` only reads |
| ListId 0 and 4,294,967,295 are normal values | Stored in `Record::list` as a full `uint32_t`; never used as markers |

**Testing:**
- `./findfast --test all` gives **20/20** at scales 1–300,000 with many seeds.
- It is clean under AddressSanitizer and UndefinedBehaviorSanitizer.
- Our own 11 tests in `student_tests.cpp` pass (11/11).

See [TESTING.md](../TESTING.md) for how to run the tests.

## 10. Questions the examiner may ask

**What is a hash table?** An array where the position of each item is computed from the item itself by a hash function, so we can jump straight to it instead of searching everything.

**What is a collision and how do you handle it?** Two different words get the same position. We keep all words of a position in a linked list ("separate chaining") and compare the words one by one.

**Why multiply by 31?** So that letter order matters (hash("ab") = 3105 but hash("ba") = 3135; just adding the codes would give 195 for both) and every letter affects the result. 31 is a small odd prime and the classic choice (Java's `String.hashCode`).

**What happens when `h * 31` overflows?** `size_t` is unsigned, and unsigned arithmetic in C++ wraps around modulo 2⁶⁴. That is well defined, and we only need the result to be the same every time for the same word.

**Why `% bucket_count_`?** It turns the big hash number into a valid position from 0 to `bucket_count_ - 1`.

**What is the load factor and why 1?** Words divided by buckets. We grow when it would go above 1, so the lists stay about 1 node long on average.

**Why double the array instead of adding a few buckets?** Doubling makes growth rare, so the cost of moving the nodes, spread over all inserts, is constant per insert (amortised O(1)).

**Why do you insert at the front of the list?** It is O(1): no need to walk to the end. The order inside a list does not matter.

**Where is the copy of the word made?** In `memory::make<Node>(word, list, …)`. The `Node` constructor builds a `Record`, and `Record` builds a `Key`, which allocates memory and copies the characters.

**How is the word's memory freed?** `memory::destroy(node)` calls `~Node`, which calls `~Record` and then `~Key`, which frees the characters. Then the node itself is freed.

**Why `prev` in `erase`?** In a singly linked list we cannot go backwards. To remove a node we must change the pointer that points to it, so we remember the previous node. If there is no previous node, the bucket itself points to it.

**Why read `next` before destroying a node?** After `destroy`, that memory no longer belongs to us. Reading it would be a use-after-free bug.

**Why does the constructor allocate nothing?** An empty index then uses no dynamic memory, and `clear()` can return to exactly that state (test T13). The first `put` creates the array.

**Is `find` allowed to change anything?** No. It is built on `find_node`, which is `const` and only reads (tests T07 and T19).

**What does `find` do on a miss?** It returns `false` and does not touch `result` (test T05).

**Why is calling `clear` twice safe?** The second time there are 0 buckets, so the loop does nothing, and `deallocate(nullptr)` does nothing.

**Complexity of `find`?** O(L) on average (hash the word, walk a list of about one node, compare); O(n·L) in the worst case if every word collides.

**Why not a tree?** A balanced tree is O(log n) and needs rotations, which are much more code to explain. A hash table is O(1) on average with simpler code.
