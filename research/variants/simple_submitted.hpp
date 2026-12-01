namespace findfast {
// StudentIndex: a hash table with separate chaining.
//
// buckets_ is an array of linked lists ("chains"). A word goes into the chain
// at position hash(word) % bucket_count_. Each node of a chain holds one
// Record (an owned copy of the word plus its ListId) and a pointer to the next node.
class StudentIndex final : public Index {
    struct Node {
        Record record;   // the word (owned copy, made by Key) and its ListId
        Node* next;      // next node in the same chain, or nullptr

        Node(string_view word, ListId list, Node* next_node)
            : record(word, list), next(next_node) {}
    };

    Node** buckets_ = nullptr;   // array of chain heads (nullptr = no array yet)
    size_t bucket_count_ = 0;    // length of the buckets_ array
    size_t count_ = 0;           // number of words stored

    // Classic string hash: h = h * 31 + character, for every character.
    static size_t hash(string_view word) {
        size_t h = 0;
        for (char c : word) h = h * 31 + static_cast<unsigned char>(c);
        return h;
    }

    // Returns the node that holds `word`, or nullptr if the word is not stored.
    Node* find_node(string_view word) const {
        if (bucket_count_ == 0) return nullptr;
        Node* node = buckets_[hash(word) % bucket_count_];
        while (node != nullptr) {
            if (node->record.word.view() == word) return node;
            node = node->next;
        }
        return nullptr;
    }

    // Doubles the number of buckets (8 the first time) and moves every node
    // into its chain in the new array.
    void grow() {
        size_t new_count = (bucket_count_ == 0) ? 8 : bucket_count_ * 2;
        Node** new_buckets = static_cast<Node**>(memory::allocate(new_count * sizeof(Node*)));
        for (size_t i = 0; i < new_count; ++i) new_buckets[i] = nullptr;

        for (size_t i = 0; i < bucket_count_; ++i) {
            Node* node = buckets_[i];
            while (node != nullptr) {
                Node* next = node->next;   // remember the rest of the old chain
                size_t j = hash(node->record.word.view()) % new_count;
                node->next = new_buckets[j];   // put the node at the front of its new chain
                new_buckets[j] = node;
                node = next;
            }
        }

        memory::deallocate(buckets_);   // the old array is empty now
        buckets_ = new_buckets;
        bucket_count_ = new_count;
    }

public:
    StudentIndex() {}   // empty: the bucket array is created by the first put
    StudentIndex(const StudentIndex&) = delete;
    StudentIndex& operator=(const StudentIndex&) = delete;

    void put(string_view word, ListId list) override {
        Node* node = find_node(word);
        if (node != nullptr) {   // the word exists: only replace its ListId
            node->record.list = list;
            return;
        }
        if (count_ >= bucket_count_) grow();   // keep at most one word per bucket on average
        size_t i = hash(word) % bucket_count_;
        buckets_[i] = memory::make<Node>(word, list, buckets_[i]);   // new node at the front of the chain
        ++count_;
    }

    bool find(string_view word, ListId& result) override {
        Node* node = find_node(word);
        if (node == nullptr) return false;   // not found: result is not changed
        result = node->record.list;
        return true;
    }

    bool erase(string_view word) override {
        if (bucket_count_ == 0) return false;
        size_t i = hash(word) % bucket_count_;
        Node* prev = nullptr;
        Node* node = buckets_[i];
        while (node != nullptr) {
            if (node->record.word.view() == word) {
                if (prev == nullptr) buckets_[i] = node->next;   // it was the first node of the chain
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
};

