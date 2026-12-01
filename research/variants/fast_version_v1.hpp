// The faster, more complex version we submitted first (compact nodes, fingerprint,
// 8-byte hash). Replaced by the simple version in findfast.cpp because explaining
// the code matters more than speed. Kept here for reference only.
namespace findfast {
// StudentIndex: a hash table with separate chaining.
//
//   buckets_ ──► [0] ──► node ──► node ──► nullptr
//                [1] ──► nullptr
//                [2] ──► node ──► nullptr
//                ...     (bucket count is a power of two)
//
// Every word is ONE tracked allocation (a "node") that holds the link, the value
// and an owned copy of the characters:
//
//   offset  0: Node* next    8 bytes  next node in the same bucket
//   offset  8: ListId list   4 bytes  the value stored for the word
//   offset 12: fingerprint   1 byte   8 bits of the word's hash, for quick rejection
//   offset 13: length        1 byte for words shorter than 128 characters (varint)
//   then     : characters    L bytes
//
// So a normal word costs 14 + L bytes, plus its share of the bucket array.
class StudentIndex final : public Index {
    // Only the link is a real C++ member; the other fields follow it inside the
    // same allocation and are reached through the byte offsets below. (As real
    // members, ListId and the fingerprint would pad Node to 16 bytes: +3 per word.)
    struct Node {
        Node* next;
    };

    static constexpr size_t kListOffset = sizeof(Node);                    // 8
    static constexpr size_t kPrintOffset = kListOffset + sizeof(ListId);   // 12
    static constexpr size_t kLengthOffset = kPrintOffset + 1;              // 13
    static constexpr unsigned kInitialBits = 3;   // first bucket array: 2^3 = 8 buckets
    static constexpr size_t kMaxLoad = 2;         // grow before a bucket average exceeds 2 words

    Node** buckets_ = nullptr;   // array of chain heads; nullptr before the first put and after clear()
    size_t bucket_count_ = 0;    // 0 or a power of two
    size_t count_ = 0;           // number of distinct words
    unsigned shift_ = 64;        // bucket index = hash >> shift_, i.e. the top (64 - shift_) bits.
                                 // 64 means "no table": it is never used while buckets_ is null.
                                 // (Shifting by 64 would be undefined.)

    // ---- Hashing ---------------------------------------------------------------

    // Reads 8 (or 4) characters as one integer. char_traits copy compiles to a
    // single load and, unlike a pointer cast, is valid at any address.
    static uint64_t load8(const char* p) {
        uint64_t value;
        char_traits<char>::copy(reinterpret_cast<char*>(&value), p, 8);
        return value;
    }
    static uint64_t load4(const char* p) {   // 64-bit result, so `load4(...) << 32` is valid
        uint32_t value;
        char_traits<char>::copy(reinterpret_cast<char*>(&value), p, 4);
        return value;
    }

    // Mixing constants: kSeed = 2^64 / golden ratio (Fibonacci hashing); kMulA and
    // kMulB are the two multipliers of the MurmurHash3 64-bit finaliser. They are
    // odd, so each multiplication is invertible and no step throws information away.
    static constexpr uint64_t kSeed = 0x9E3779B97F4A7C15ull;
    static constexpr uint64_t kMulA = 0xFF51AFD7ED558CCDull;
    static constexpr uint64_t kMulB = 0xC4CEB9FE1A85EC53ull;

    // 64-bit hash that consumes 8 characters per step. Each step mixes the block
    // in with a multiplication and a shift-xor (the multiplication spreads bits
    // upwards, the shift brings them back down); the final rounds make every
    // output bit depend on every input character.
    static uint64_t hash_of(string_view word) {
        const char* p = word.data();
        size_t n = word.size();
        uint64_t h = kSeed ^ n;   // the length is part of the hash
        uint64_t tail;
        if (n >= 8) {
            while (n > 8) {
                h = (h ^ load8(p)) * kMulA;
                h ^= h >> 32;
                p += 8;
                n -= 8;
            }
            tail = load8(p + n - 8);   // the last 8 characters (may overlap the previous block)
        } else if (n >= 4) {
            tail = load4(p) | (load4(p + n - 4) << 32);
        } else {
            tail = 0;
            for (size_t i = 0; i < n; ++i) tail = (tail << 8) | static_cast<unsigned char>(p[i]);
        }
        h = (h ^ tail) * kMulB;
        h ^= h >> 29;
        h *= kMulA;
        h ^= h >> 32;
        return h;
    }

    // The bucket uses the top bits of the hash and the fingerprint the low 8 bits,
    // so a fingerprint still separates words that share a bucket.
    static unsigned char fingerprint(uint64_t h) { return static_cast<unsigned char>(h); }

    // ---- Reading and writing the fields of a node ------------------------------

    static char* bytes(Node* node) { return reinterpret_cast<char*>(node); }
    static const char* bytes(const Node* node) { return reinterpret_cast<const char*>(node); }

    static ListId list_of(const Node* node) {
        ListId list;
        char_traits<char>::copy(reinterpret_cast<char*>(&list), bytes(node) + kListOffset, sizeof list);
        return list;
    }
    static void set_list(Node* node, ListId list) {
        char_traits<char>::copy(bytes(node) + kListOffset, reinterpret_cast<const char*>(&list), sizeof list);
    }
    static unsigned char fingerprint_of(const Node* node) {
        return static_cast<unsigned char>(bytes(node)[kPrintOffset]);
    }

    // Lengths are stored as a varint: 7 bits per byte, and a set top bit (128)
    // means "another byte follows". Words under 128 characters need one byte,
    // yet any length still fits.
    static size_t varint_size(size_t length) {
        size_t size = 1;
        for (; length >= 128; length >>= 7) ++size;
        return size;
    }
    static char* write_varint(char* out, size_t length) {
        for (; length >= 128; length >>= 7) *out++ = static_cast<char>((length & 127) | 128);
        *out++ = static_cast<char>(length);
        return out;   // the characters start here
    }
    // The stored word: decodes the length, then points at the characters.
    static string_view word_of(const Node* node) {
        const unsigned char* p = reinterpret_cast<const unsigned char*>(bytes(node) + kLengthOffset);
        size_t length = *p++;
        if (length >= 128) {   // rare: 128 or more characters
            length &= 127;
            for (unsigned shift = 7;; shift += 7) {
                const unsigned char byte = *p++;
                length |= static_cast<size_t>(byte & 127) << shift;
                if (byte < 128) break;
            }
        }
        return {reinterpret_cast<const char*>(p), length};
    }

    // ---- Comparing ------------------------------------------------------------

    // True when the n characters at a and b are equal; 8 characters per step.
    static bool equal_text(const char* a, const char* b, size_t n) {
        if (n >= 8) {
            for (size_t i = 0; i + 8 < n; i += 8)
                if (load8(a + i) != load8(b + i)) return false;
            return load8(a + n - 8) == load8(b + n - 8);   // the last 8 (may overlap)
        }
        if (n >= 4) return load4(a) == load4(b) && load4(a + n - 4) == load4(b + n - 4);
        for (size_t i = 0; i < n; ++i)
            if (a[i] != b[i]) return false;
        return true;
    }

    // Does this node hold exactly `word`? The one-byte fingerprint rejects almost
    // every other word before the length and the characters are even looked at.
    static bool holds(const Node* node, unsigned char print, string_view word) {
        if (fingerprint_of(node) != print) return false;
        const string_view stored = word_of(node);
        return stored.size() == word.size() && equal_text(stored.data(), word.data(), word.size());
    }

    // ---- Creating and destroying nodes ----------------------------------------

    // One allocation with an owned copy of the word, linked in front of `next`.
    static Node* make_node(string_view word, ListId list, unsigned char print, Node* next) {
        const size_t size = kLengthOffset + varint_size(word.size()) + word.size();
        char* raw = static_cast<char*>(memory::allocate(size));
        Node* node = ::new (raw) Node{next};   // placement new (as memory::make does): builds the link, allocates nothing
        set_list(node, list);
        raw[kPrintOffset] = static_cast<char>(print);
        char* text = write_varint(raw + kLengthOffset, word.size());
        char_traits<char>::copy(text, word.data(), word.size());
        return node;
    }

    static void free_chain(Node* node) {
        while (node) {
            Node* next = node->next;   // read the link before the node is released
            memory::deallocate(node);
            node = next;
        }
    }

    // ---- Growing ---------------------------------------------------------------

    // Moves every node into a new array of 2^bits buckets. The old array is
    // released BEFORE the new one is requested, so the two never exist at the
    // same time and growing never needs more memory than the new table itself.
    void rehash(unsigned bits) {
        Node* all = nullptr;   // 1. thread every node onto one temporary list
        for (size_t i = 0; i < bucket_count_; ++i) {
            Node* node = buckets_[i];
            while (node) {
                Node* next = node->next;
                node->next = all;
                all = node;
                node = next;
            }
        }
        memory::deallocate(buckets_);   // 2. release the old array first
        buckets_ = nullptr;             //    (never leave a pointer to freed memory)
        bucket_count_ = 0;

        const size_t new_count = size_t(1) << bits;   // 3. then request the new one
        buckets_ = static_cast<Node**>(memory::allocate(new_count * sizeof(Node*)));
        bucket_count_ = new_count;
        shift_ = 64 - bits;
        for (size_t i = 0; i < bucket_count_; ++i) buckets_[i] = nullptr;

        while (all) {   // 4. put each node in its new bucket
            Node* node = all;
            all = node->next;
            Node*& head = buckets_[hash_of(word_of(node)) >> shift_];
            node->next = head;
            head = node;
        }
    }

public:
    StudentIndex() {}   // empty: nothing is allocated until the first put
    StudentIndex(const StudentIndex&) = delete;
    StudentIndex& operator=(const StudentIndex&) = delete;

    void put(string_view word, ListId list) override {
        const uint64_t h = hash_of(word);
        const unsigned char print = fingerprint(h);
        if (buckets_) {   // an existing word only gets its new ListId
            for (Node* node = buckets_[h >> shift_]; node; node = node->next) {
                if (holds(node, print, word)) {
                    set_list(node, list);
                    return;
                }
            }
        }
        // A new word. Grow first, so the bucket below belongs to the final table.
        if (!buckets_) rehash(kInitialBits);
        else if (count_ >= kMaxLoad * bucket_count_) rehash(64 - shift_ + 1);   // one more bit = 2x buckets
        Node*& head = buckets_[h >> shift_];
        head = make_node(word, list, print, head);   // insert at the front of the chain
        ++count_;
    }

    bool find(string_view word, ListId& result) override {
        if (!buckets_) return false;
        const uint64_t h = hash_of(word);
        const unsigned char print = fingerprint(h);
        for (const Node* node = buckets_[h >> shift_]; node; node = node->next) {
            if (holds(node, print, word)) {
                result = list_of(node);
                return true;
            }
        }
        return false;   // a miss leaves result unchanged
    }

    bool erase(string_view word) override {
        if (!buckets_) return false;
        const uint64_t h = hash_of(word);
        const unsigned char print = fingerprint(h);
        // `link` is the address of the pointer that leads to the current node
        // (first the bucket slot, then the previous node's next), so removing the
        // node is a single store wherever it is: no special case for the head.
        for (Node** link = &buckets_[h >> shift_]; *link; link = &(*link)->next) {
            Node* node = *link;
            if (holds(node, print, word)) {
                *link = node->next;
                memory::deallocate(node);
                --count_;
                return true;
            }
        }
        return false;
    }

    size_t size() const override { return count_; }

    void clear() override {
        for (size_t i = 0; i < bucket_count_; ++i) free_chain(buckets_[i]);
        memory::deallocate(buckets_);   // deallocate(nullptr) does nothing, so a second clear is safe
        buckets_ = nullptr;
        bucket_count_ = 0;
        count_ = 0;
        shift_ = 64;
    }

    ~StudentIndex() override { clear(); }
};

