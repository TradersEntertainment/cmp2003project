# FindFast: İndeksimiz Nasıl Çalışıyor? (Türkçe)

Bu dosya `findfast.cpp` içindeki kodumuzu (136–267. satırlar) parça parça Türkçe anlatır. Amaç, sözlü sınavda hocanın soracağı **her satırı** rahatça açıklayabilmen.

> İngilizce sürüm: [EXPLANATION.md](EXPLANATION.md) · Etkileşimli animasyon (Türkçe/İngilizce): [interactive.html](interactive.html). İndirip tarayıcıda aç.
> Satır satır çalışma aracı (tıklanabilir kod + animasyon): [satir-satir.html](satir-satir.html). İndirip tarayıcıda aç.

**İçindekiler**

1. [30 saniyelik özet (ezberle)](#1-30-saniyelik-özet-ezberle)
2. [Bizden ne istendi?](#2-bizden-ne-istendi)
3. [Neden zincirli hash tablosu?](#3-neden-zincirli-hash-tablosu)
4. [Resim](#4-resim)
5. [Kod, parça parça](#5-kod-parça-parça)
6. [Karmaşıklık](#6-karmaşıklık)
7. [Bellek](#7-bellek)
8. [Ölçümler](#8-ölçümler)
9. [Kurallara nasıl uyuyoruz?](#9-kurallara-nasıl-uyuyoruz)
10. [Hocanın sorabileceği sorular](#10-hocanın-sorabileceği-sorular)
11. [Terimler sözlüğü](#11-terimler-sözlüğü)

---

## 1. 30 saniyelik özet (ezberle)

> "**Zincirli bir hash tablosu** (separate chaining) yaptık. Tablo, bağlı listelerden oluşan bir dizi. Bir kelimeyi saklamak için önce klasik `h = h * 31 + harf` formülüyle kelimeden bir sayı hesaplıyoruz. Bu sayının dizi uzunluğuna göre modunu alıyoruz ve kelimeyi o listenin başına ekliyoruz. Her liste düğümü şablondaki `Record`'u tutuyor, böylece kelime kopyalanıyor ve sahibi biz oluyoruz. Kelime sayısı dizi uzunluğuna ulaşınca diziyi iki katına çıkarıp her düğümü yeni listesine taşıyoruz. Böylece listeler çok kısa kalıyor ve `put`, `find`, `erase` ortalamada sabit sürede, artı kelimeyi okuma süresinde çalışıyor."

### En basit hâliyle: çekmeceli dolap

Kodumuz bir **sözlük** tutuyor: her kelimenin bir numarası, yani `ListId`'si var (`network → 17`). Hash tablosunu bir dolap gibi düşün: her çekmece bir **kova (bucket)**, bir çekmecedeki kâğıtlar ise bir **zincir**dir. Yeni bir indekste henüz çekmece yoktur; ilk `put` 8 çekmece oluşturur.

1. **Hangi çekmece?** Bir formül, yani hash fonksiyonu, kelimeden büyük bir sayı üretir (bu, kelimenin kendi numarası olan 17 değildir). Bu sayının çekmece sayısına bölümünden kalan, çekmece numarasıdır.
2. **Çekmecenin içi:** kâğıtlar üst üste durur. Her kâğıtta kelime, numarası ve altındaki kâğıdın adresi (`next`) yazar; en alttaki kâğıtta orada `nullptr` vardır. Çekmecenin kendisi sadece en üstteki kâğıdı gösterir. Buna **bağlı liste** denir.
3. **Arama:** bütün dolabı karıştırmayız. Sadece o çekmeceyi açıp birkaç kâğıdı en üstten başlayarak izleriz, bu yüzden hızlıdır.
4. **Dolap kalabalıklaşınca:** **yeni** bir kelime eklemeden önce kâğıt sayısı çekmece sayısına ulaşmışsa, önce iki kat çekmeceli bir dolap alır, her kâğıdı yeni çekmecesine koyarız. Bir kâğıdın çekmecesi değişebilir, çünkü artık yeni sayıya bölüyoruz. Böylece ortalamada çekmece başına en fazla bir kâğıt düşer.

| Kodda | Dolap benzetmesinde |
|---|---|
| `struct Node { Record record; Node* next; }` | Bir kâğıt. `record` kelimeyi ve numarasını tutar (şablondaki `Record` kelimeyi bizim için kopyalar). `next`, altındaki kâğıdın adresi (en alttakinde `nullptr`). |
| `buckets_`, `bucket_count_`, `count_` | Çekmeceler (her çekmece için en üstteki kâğıdı gösteren bir işaretçi tutan dizi), kaç çekmece olduğu, kaç kâğıt olduğu |
| `hash(word)` | h = 0 ile başla; her harf için `h = h * 31 + harfin kodu`. Çekmece numarası: `h % bucket_count_` |
| `find_node(word)` | Doğru çekmeceyi aç, kâğıtlara en üstten başlayarak tek tek bak |
| `put` | Kelime varsa numarasını değiştir. Yoksa: kâğıt sayısı = çekmece sayısı ise önce büyüt; sonra yeni kâğıdı en üste (listenin başına) koy |
| `find` | Bulduysa numarasını `result`'a yaz. Bulamadıysa `result`'a dokunma |
| `erase` | Silinen kâğıdın üstündeki kâğıt artık doğrudan altındakini göstermeli. Bir kâğıt sadece altındakini bilir, bu yüzden aşağı inerken bir önceki kâğıdı (`prev`) hatırlarız. Silinen kâğıt en üstteyse çekmece onun altındakini gösterir |
| `grow` | İki kat büyük bir çekmece dizisi yap (ilk seferde 8), her kâğıdı sadece işaretçileri değiştirerek yeni çekmecesine koy (hiçbir kâğıt kopyalanmaz ya da yeniden yapılmaz), sonra eski diziyi `memory::deallocate` ile geri ver |
| `clear` / yıkıcı | Bütün kâğıtları yok et (önce `next`'i oku: `destroy`'dan sonra o bellek bizim değil), çekmece dizisini geri ver, sayaçları 0 yap. İndeksin kendisi kullanılmaya devam eder |

**Örnek: `put("data", 9)`**

Başlangıç: tabloda 8 çekmecede 5 kelime var: security (0. çekmece), catalog (1), archive (2), report (4), network (6).

1. `hash("data")` harf kodlarını kullanır: d = 100, a = 97, t = 116. h = 0 ile başla. d'den sonra: 0·31 + 100 = 100. a'dan sonra: 100·31 + 97 = 3197. t'den sonra: 3197·31 + 116 = 99223. a'dan sonra: 99223·31 + 97 = **3076010**.
2. 3076010 % 8 = **2**, yani 2. çekmece.
3. 2. çekmecede zaten "archive" var. İki farklı kelimenin aynı çekmeceye düşmesine **çakışma** denir, sorun değil. "archive" ≠ "data", demek ki "data" henüz yok.
4. `count_` 5, çekmece sayısı 8. 5 < 8 olduğu için `grow()` çağrılmaz.
5. Yeni kâğıt `[data · 9]` 2. çekmecenin en üstüne konur: `next`'i "archive" olur ve 2. çekmece artık onu gösterir. `count_` 6 olur.

## 2. Bizden ne istendi?

Şablondaki arama motoru her kelimeyi bir **liste numarasına** (`uint32_t`) eşler. Biz yalnızca bu eşlemeyi yapan sınıfı, `StudentIndex`'i yazdık:

| Fonksiyon | Ne yapmalı |
|---|---|
| `put(kelime, no)` | Kelimeyi ekle; zaten varsa numarasını değiştir (bir kelimeye asla iki kayıt açma) |
| `find(kelime, sonuç)` | Bulursa numarayı `sonuç`'a yaz ve `true` dön; bulamazsa `false` dön ve `sonuç`'a dokunma |
| `erase(kelime)` | Kelimeyi sil, belleğini geri ver; yoksa `false` dön |
| `size()` | Saklanan farklı kelime sayısı |
| `clear()` | Her şeyi sil, bütün belleği geri ver; nesne sonra yine çalışmalı |
| yıkıcı | `clear()` hiç çağrılmasa bile her şeyi geri ver |

Kurallar:

- hazır kap yok (`vector`, `map`…)
- kütüphanenin arama/sıralama algoritmaları yok
- bütün bellek şablondaki `memory` yardımcılarıyla alınacak
- her kelime **bizim kopyamız** olacak

## 3. Neden zincirli hash tablosu?

| Yapı | n kelimede `find` maliyeti | Neden seçmedik |
|---|---|---|
| Bağlı liste / sırasız dizi | O(n): her kelimeye bak | Binlerce kelimede çok yavaş |
| Sıralı dizi | Arama O(log n), ekleme O(n) | Her eklemede elemanları kaydırmak gerekir |
| Dengeli ağaç (AVL) | O(log n) | Döndürmeler (rotation) yüzünden kod uzun ve anlatması zor |
| **Zincirli hash tablosu** | **Ortalama O(1)** | **Kısa ve basit kod** |

Hoca, kodu anlatabilmenin yarışı kazanmaktan daha önemli olduğunu söyledi. Bu yüzden ders kitabındaki en standart sürümü seçtik ve her fonksiyonu kısa tuttuk.

## 4. Resim

```
 buckets_  (8, 16, 32, ... işaretçilik bir dizi; burada 8, hash'imizin verdiği gerçek konumlarla)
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
           her kutu bir Node:  [ Record (kelime + ListId) | next ]
```

- Bir kelimeyi bulmak için `hash(kelime) % kova_sayısı` hesaplayıp **yalnızca o listeyi** geziyoruz.
- İki farklı kelimenin aynı listeye düşmesine **çakışma (collision)** denir. Normaldir: kelimeleri tek tek karşılaştırırız.

## 5. Kod, parça parça

### 5.1 Düğüm (144–150. satırlar)

```cpp
struct Node {
    Record record;   // kelime (Key'in yaptığı sahipli kopya) ve ListId'si
    Node* next;      // aynı zincirdeki sonraki düğüm ya da nullptr

    Node(string_view word, ListId list, Node* next_node)
        : record(word, list), next(next_node) {}
};
```

- `Record` şablonda hazır verilmiş: içinde bir `Key word` ve bir `ListId list` var.
- `Key`'in kurucusu harfleri `memory::allocate` ile aldığı belleğe **kopyalar**. Yani bir `Record` oluşturduğumuzda kelime otomatik olarak bizim kopyamız olur. Çağıran, `put` döner dönmez kendi metnini yok edebilir (T08 testi).
- `next`, düğümü aynı listedeki bir sonraki düğüme bağlar.
- Kurucu iki parçayı tek satırda doldurur: `record(word, list)` `Record`'un kurucusunu çağırır.

### 5.2 Alanlar (152–154. satırlar)

```cpp
Node** buckets_ = nullptr;   // zincir başlarının dizisi (nullptr = henüz dizi yok)
size_t bucket_count_ = 0;    // buckets_ dizisinin uzunluğu
size_t count_ = 0;           // saklanan kelime sayısı
```

- `buckets_` işaretçilerden oluşan bir dizi. Her eleman bir listenin ilk düğümünü gösterir; liste boşsa `nullptr`'dır.
- `bucket_count_` bu dizinin uzunluğu.
- `count_` kelime sayısı; `size()` bu sayede hemen cevap verir.
- Yeni nesnede hiç dizi yoktur; diziyi ilk `put` oluşturur. Böylece boş indeks hiç dinamik bellek kullanmaz (T01 ve T13 testleri bunu kontrol eder).

### 5.3 Hash fonksiyonu (157–161. satırlar)

```cpp
static size_t hash(string_view word) {
    size_t h = 0;
    for (char c : word) h = h * 31 + static_cast<unsigned char>(c);
    return h;
}
```

- Kelimeyi büyük bir sayıya çevirir. Java'nın `String.hashCode()`'u da bu formülü kullanır.
- "abc" örneği: h = 0 → 0·31 + 97 = 97 → 97·31 + 98 = 3105 → 3105·31 + 99 = **96354**.
- 31 ile çarpmak harflerin **sırasını** önemli kılar: hash("ab") = 3105 ama hash("ba") = 3135.
- Sayı `size_t`'ye sığmayacak kadar büyürse başa sarar (taşma). İşaretsiz sayılarda bu C++'ta tanımlı bir davranıştır, yani güvenlidir.
- `static_cast<unsigned char>`, `char`'ın işaretli olduğu derleyicilerde bile her harfi pozitif bir sayı (0–255) yapar.
- `static`: fonksiyonun bir nesneye ihtiyacı yok, sadece parametresini kullanır.

### 5.4 `find_node`: ortak arama (164–173. satırlar)

```cpp
Node* find_node(string_view word) const {
    if (bucket_count_ == 0) return nullptr;            // henüz dizi yok: hiçbir şey saklanmıyor
    Node* node = buckets_[hash(word) % bucket_count_]; // kelimenin olabileceği tek liste
    while (node != nullptr) {
        if (node->record.word.view() == word) return node;   // kelimelerin kendisini karşılaştır
        node = node->next;
    }
    return nullptr;
}
```

- `hash(word) % bucket_count_` bize 0 ile `bucket_count_ - 1` arasında bir sayı verir: listenin konumu.
- O listeyi gezip saklanan kelimeyi arananla karşılaştırırız. `word.view()` saklanan harfleri `string_view` olarak verir; `==` uzunluğu ve harfleri karşılaştırır.
- `put` ve `find` bu yardımcıyı kullanır, yani arama kodu yalnızca bir kez yazıldı.
- `const`'tur: arama tabloyu asla değiştirmez (T07 ve T19 testleri).

### 5.5 `grow`: tabloyu büyütmek (176–195. satırlar)

```cpp
void grow() {
    size_t new_count = (bucket_count_ == 0) ? 8 : bucket_count_ * 2;
    Node** new_buckets = static_cast<Node**>(memory::allocate(new_count * sizeof(Node*)));
    for (size_t i = 0; i < new_count; ++i) new_buckets[i] = nullptr;

    for (size_t i = 0; i < bucket_count_; ++i) {      // her eski liste için
        Node* node = buckets_[i];
        while (node != nullptr) {                     // içindeki her düğüm için
            Node* next = node->next;                  // eski listenin geri kalanını hatırla
            size_t j = hash(node->record.word.view()) % new_count;
            node->next = new_buckets[j];              // düğümü yeni listesinin başına tak
            new_buckets[j] = node;
            node = next;
        }
    }

    memory::deallocate(buckets_);   // eski dizi artık boş
    buckets_ = new_buckets;
    bucket_count_ = new_count;
}
```

- **Neden büyüyoruz?** Dizi küçük kalırsa listeler uzar ve arama yavaşlar.
- **İlk seferde** 8 boş listelik bir dizi oluşturur, sonra her seferinde iki katına çıkar: 16, 32, 64…
- **Düğümleri taşımak:** konum `bucket_count_`'a bağlı olduğu için her kelimenin yeni bir konumu olur. Hiçbir kelimeyi kopyalamıyoruz; sadece var olan düğümlerin bağlantılarını değiştiriyoruz.
- **`Node* next = node->next;` önce gelmeli.** Sonraki satır `node->next`'in üzerine yazıyor; önce saklamazsak eski listenin geri kalanını kaybederiz.
- En sonda eski dizi bırakılır. `deallocate(nullptr)` hiçbir şey yapmaz, bu yüzden ilk seferde de güvenlidir.

### 5.6 Kurucu (198. satır)

```cpp
StudentIndex() {}   // boş: kova dizisini ilk put oluşturur
```

Bütün alanların başlangıç değerleri tanımlandıkları yerde verilmiş (`= nullptr`, `= 0`), bu yüzden kurucunun yapacak işi yok. Arkasından gelen iki `= delete` satırı şablondan geliyor ve indeksin kopyalanmasını yasaklıyor.

### 5.7 `put` (202–211. satırlar)

```cpp
void put(string_view word, ListId list) override {
    Node* node = find_node(word);
    if (node != nullptr) {          // kelime zaten var: sadece ListId'yi değiştir
        node->record.list = list;
        return;
    }
    if (count_ >= bucket_count_) grow();   // kova başına ortalama en fazla bir kelime
    size_t i = hash(word) % bucket_count_;
    buckets_[i] = memory::make<Node>(word, list, buckets_[i]);   // yeni düğüm listenin başına
    ++count_;
}
```

- **Kelime zaten varsa** sadece numarası değişir. İkinci kayıt açılmaz, `count_` değişmez (T04, T12).
- **Yeni kelimede** önce yer var mı bakarız. Kelime sayısı kova sayısına ulaştıysa tablo iki katına çıkar. Böylece **yük faktörü** (kova başına kelime) en fazla 1 olur. İlk `put`'ta `0 >= 0` doğru olduğu için `grow()` ilk diziyi oluşturur.
- `memory::make<Node>(...)`, şablonun yardımcısıyla **takipli** bellek ayırır ve içinde bir `Node` kurar. Yeni düğümün `next`'i eski ilk düğümdür; yani yeni düğüm listenin başı olur. Başa eklemek sabit sürer.
- `i` konumu `grow()`'dan **sonra** hesaplanır, çünkü büyüme `bucket_count_`'u değiştirir.

### 5.8 `find` (214–219. satırlar)

```cpp
bool find(string_view word, ListId& result) override {
    Node* node = find_node(word);
    if (node == nullptr) return false;   // bulunamadı: result değişmez
    result = node->record.list;
    return true;
}
```

`result`'a yalnızca kelime bulununca yazıyoruz. T05 testi, bulunamayınca `result`'ın değişmediğini kontrol eder.

### 5.9 `erase` (221–238. satırlar)

```cpp
bool erase(string_view word) override {
    if (bucket_count_ == 0) return false;
    size_t i = hash(word) % bucket_count_;
    Node* prev = nullptr;
    Node* node = buckets_[i];
    while (node != nullptr) {
        if (node->record.word.view() == word) {
            if (prev == nullptr) buckets_[i] = node->next;   // listenin ilk düğümüydü
            else prev->next = node->next;                    // önceki düğüm onu atlasın
            memory::destroy(node);   // düğümü ve kelimenin kopyasını bırakır
            --count_;
            return true;
        }
        prev = node;
        node = node->next;
    }
    return false;
}
```

- Tek yönlü bağlı listeden bir düğümü çıkarmak için, **ona işaret eden** işaretçinin onu atlaması gerekir. Bu işaretçi ya kovanın kendisidir (düğüm ilkse) ya da önceki düğümün `next`'i. Bu yüzden `prev`'i tutuyoruz.
- `memory::destroy(node)` sırayla şunları yapar: düğümün yıkıcısı `~Record`'u çağırır, o da `~Key`'i çağırır; `~Key` kopyalanmış harfleri bırakır; en sonda düğümün kendi belleği bırakılır. Tek çağrı her şeyi geri verir.
- Saklanmayan bir kelimede `false` döner ve hiçbir şeyi değiştirmez (T10).

### 5.10 `size`, `clear`, yıkıcı (240–257. satırlar)

```cpp
size_t size() const override { return count_; }

void clear() override {
    for (size_t i = 0; i < bucket_count_; ++i) {
        Node* node = buckets_[i];
        while (node != nullptr) {
            Node* next = node->next;   // düğüm yok edilmeden önce bağlantıyı oku
            memory::destroy(node);
            node = next;
        }
    }
    memory::deallocate(buckets_);   // deallocate(nullptr) hiçbir şey yapmaz
    buckets_ = nullptr;
    bucket_count_ = 0;
    count_ = 0;
}

~StudentIndex() override { clear(); }
```

- **`clear`** her listenin her düğümünü yok eder, sonra diziyi bırakır. Alanları yeni bir nesnenin değerlerine döndürür; indeks sonra yine çalışır (T13).
- **`next`, `destroy`'dan önce okunur.** `destroy`'dan sonra o bellek artık bizim değildir; okumak hata olur.
- **İki kez `clear` güvenlidir** (T14). İkinci seferde `bucket_count_` 0 olduğu için döngü dönmez; `deallocate(nullptr)` da hiçbir şey yapmaz. Hiçbir şey iki kez bırakılmaz.
- **Yıkıcı** sadece `clear()`'ı çağırır. Kullanıcı `clear()` çağırmasa bile bütün bellek geri verilir (T15).

## 6. Karmaşıklık

n = saklanan kelime sayısı, L = kelimenin uzunluğu, b = kova sayısı (ilk büyümeden sonra n ≤ b < 2n).

| İşlem | Ortalama | En kötü | Neden |
|---|---|---|---|
| `put` (yeni kelime) | amortize O(L) | O(n·L) | hash O(L) + yaklaşık 1 düğümlük liste + kopya O(L); `grow` O(n) ama nadiren olur |
| `put` (var olan kelime) | O(L) | O(n·L) | hash + gezme + karşılaştırma |
| `find` | O(L) | O(n·L) | hash + tek bir kısa liste |
| `erase` | O(L) | O(n·L) | hash + gezme + O(1) çıkarma |
| `size` | O(1) | O(1) | saklanan sayaç |
| `clear` / yıkıcı | O(n + b) | O(n + b) | her düğüm ve dizi bir kez bırakılır |
| `grow` | O(n·L) | O(n·L) | her kelimeyi yeniden hash'ler; yalnızca n iki katına çıkınca olur |

**Amortize ne demek?** Dizi iki katına çıktığı için büyüme yalnızca 8, 16, 32… kelimede olur. n ekleme boyunca toplam taşıma 8 + 16 + … + n < 2n düğümdür. Yani ekleme başına ortalama sabit bir iş düşer.

**En kötü durum** ancak neredeyse bütün kelimeler aynı listeye düşerse olur. Denediğimiz hiçbir kelime kümesinde bu olmadı: 100.000 kelimeye kadar en uzun liste 5 düğümdü.

## 7. Bellek

Kelime başına:

- bir `Node`: 32 bayt (`Record` 24 + `next` 8)
- kopyalanan harfler: L bayt (`Key` ayırır)

Ayrıca kova başına 8 bayt ve nesnenin kendisi için 32 bayt.

| 5000 kelimelik CSV iş yükü | Bayt |
|---|---|
| 5000 düğüm × 32 | 160.000 |
| kopyalanan harfler (kelime başına ortalama 14,6) | 73.214 |
| kova dizisi 8192 × 8 | 65.536 |
| `StudentIndex` nesnesi | 32 |
| **tepe değer (benchmark'ın ölçtüğü)** | **298.782** |

Toplam, ölçülen tepe değerle birebir aynı.

## 8. Ölçümler

Şablonun `--bench` komutuyla 31 koşunun ortancası (Intel Xeon 2.3 GHz, `g++ -std=c++17 -O2`):

| İş yükü | Kurulum | Arama | Güncelleme | Tepe bayt |
|---|---|---|---|---|
| `--bench --n 200` | 22,8 µs | 10,0 µs | 9,4 µs | 10.185 |
| `--bench --n 1500` | 163,5 µs | 88,4 µs | 69,9 µs | 78.716 |
| `--bench --n 5000 --queries 10000 --updates 5000` | 558,5 µs | 289,5 µs | 315,0 µs | 277.027 |
| `--bench --workload data/small.csv` (1000 kelime) | 128,7 µs | 68,6 µs | 48,2 µs | 54.628 |
| `data/small.csv` benzeri CSV, 5000 kelime | 744,0 µs | 312,5 µs | 223,2 µs | 298.782 |

En büyük iş yükü yaklaşık 1,5 ms'de bitiyor. Daha önce yazdığımız karmaşık sürüm (`research/variants/fast_version_v1.hpp`) yaklaşık iki kat hızlıydı ve yarı bellek kullanıyordu. Ama anlatması çok daha zor hileler içeriyordu, bu yüzden bu basit sürümü seçtik.

## 9. Kurallara nasıl uyuyoruz?

| Kural | Bizdeki karşılığı |
|---|---|
| Yalnızca işaretli bölge değişti, `make_index` aynı | Otomatik kontrol ediliyor: bölge dışı şablonla birebir aynı |
| Hazır kap yok | Sadece kendi işaretçi dizimiz ve kendi düğümlerimiz |
| Kütüphane arama/sıralama algoritması yok | Hiç yok; listeleri kendimiz geziyoruz |
| Bütün bellek takipli | Dizi için `memory::allocate`/`deallocate`, düğümler için `memory::make`/`destroy`; `Key` harfler için `memory::allocate` kullanıyor |
| Her kelime sahipli kopya | `Record` → `Key` harfleri kopyalıyor |
| Önbellek, ikinci yapı, giriş/çıkış, iş parçacığı yok | Tek bir hash tablosu; `find` sadece okuyor |
| ListId 0 ve 4.294.967.295 sıradan değerler | `Record::list` içinde tam `uint32_t` olarak saklanıyor; işaret olarak kullanılmıyor |

**Testler:**

- `./findfast --test all` 1 ile 300.000 arasındaki ölçeklerde, birçok tohumla **20/20** veriyor.
- AddressSanitizer ve UndefinedBehaviorSanitizer altında temiz.
- `student_tests.cpp` içindeki 11 testimiz geçiyor (11/11).

Testleri nasıl çalıştıracağın: [TESTING_TR.md](../TESTING_TR.md).

## 10. Hocanın sorabileceği sorular

**Hash tablosu nedir?** Her elemanın konumunun, bir hash fonksiyonuyla elemanın kendisinden hesaplandığı bir dizi. Her şeyi aramak yerine doğrudan o konuma atlarız.

**Çakışma nedir, nasıl çözüyorsunuz?** İki farklı kelimenin aynı konumu almasıdır. Aynı konumdaki bütün kelimeleri bir bağlı listede tutuyoruz ("ayrık zincirleme") ve kelimeleri tek tek karşılaştırıyoruz.

**Neden 31 ile çarpıyorsunuz?** Harf sırası önemli olsun (hash("ab") = 3105 ama hash("ba") = 3135; kodları sadece toplasaydık ikisi de 195 olurdu) ve her harf sonucu etkilesin diye. 31 küçük, tek bir asal sayı ve klasik seçim (Java'nın `String.hashCode`'u).

**`h * 31` taşarsa ne olur?** `size_t` işaretsizdir; C++'ta işaretsiz aritmetik 2⁶⁴'e göre başa sarar. Bu tanımlı bir davranıştır. Bize lazım olan tek şey, aynı kelimenin her seferinde aynı sonucu vermesi.

**Neden `% bucket_count_`?** Büyük hash sayısını 0 ile `bucket_count_ - 1` arasında geçerli bir konuma çevirir.

**Yük faktörü nedir, neden 1?** Kelime sayısının kova sayısına bölümü. 1'i geçecekken büyütüyoruz; böylece listeler ortalama yaklaşık 1 düğüm uzunluğunda kalıyor.

**Neden birkaç kova eklemek yerine diziyi iki katına çıkarıyorsunuz?** İki katına çıkmak büyümeyi nadir kılar. Düğümleri taşıma maliyeti bütün eklemelere yayılınca ekleme başına sabit kalır (amortize O(1)).

**Neden listenin başına ekliyorsunuz?** O(1)'dir, sona kadar yürümeye gerek yok. Liste içindeki sıra önemli değil.

**Kelimenin kopyası nerede yapılıyor?** `memory::make<Node>(word, list, …)` içinde. `Node`'un kurucusu bir `Record` kurar, `Record` da bir `Key` kurar; `Key` bellek ayırıp harfleri kopyalar.

**Kelimenin belleği nasıl geri veriliyor?** `memory::destroy(node)` `~Node`'u çağırır; o `~Record`'u, o da `~Key`'i çağırır ve harfler bırakılır. Sonra düğümün kendisi bırakılır.

**`erase`'de `prev` neden var?** Tek yönlü bağlı listede geri gidemeyiz. Bir düğümü çıkarmak için ona işaret eden işaretçiyi değiştirmemiz gerekir, o yüzden önceki düğümü hatırlıyoruz. Önceki düğüm yoksa onu kovanın kendisi gösteriyordur.

**Düğümü yok etmeden önce neden `next`'i okuyorsunuz?** `destroy`'dan sonra o bellek artık bizim değil. Okursak "use-after-free" hatası olur.

**Kurucu neden bellek ayırmıyor?** Böylece boş indeks hiç dinamik bellek kullanmaz ve `clear()` tam olarak o duruma dönebilir (T13). Diziyi ilk `put` oluşturur.

**`find` bir şeyi değiştirebilir mi?** Hayır. `const` olan ve sadece okuyan `find_node` üzerine kurulu (T07, T19).

**`find` bulamazsa ne yapar?** `false` döner ve `result`'a dokunmaz (T05).

**İki kez `clear` neden güvenli?** İkinci seferde 0 kova vardır: döngü dönmez ve `deallocate(nullptr)` hiçbir şey yapmaz.

**`find`'ın karmaşıklığı?** Ortalama O(L): kelimeyi hash'le, yaklaşık bir düğümlük listeyi gez, karşılaştır. Her kelime çakışırsa en kötü durumda O(n·L).

**Neden ağaç değil?** Dengeli ağaç O(log n)'dir ve döndürmeler ister, anlatılacak çok daha fazla kod demek. Hash tablosu ortalamada O(1) ve kodu daha basit.

## 11. Terimler sözlüğü

| Terim | Anlamı |
|---|---|
| hash (özet) | Kelimeden hesaplanan, kelimeyi temsil eden büyük sayı |
| bucket (kova) | Dizideki bir göz; aynı göze düşen kelimeler bir liste oluşturur |
| chaining (zincirleme) | Aynı kovadaki kelimeleri bağlı listede tutma yöntemi |
| collision (çakışma) | İki farklı kelimenin aynı kovaya düşmesi |
| load factor (yük faktörü) | Kelime sayısı / kova sayısı |
| amortized (amortize) | Nadir pahalı işlemlerin maliyeti bütün işlemlere yayılınca işlem başına ortalama |
| owned copy (sahipli kopya) | Bizim ayırıp bizim bıraktığımız, kelimenin kendi kopyası |
| use-after-free | Geri verilmiş belleği okumak ya da yazmak; ciddi bir hata |
| tracked memory (takipli bellek) | Şablonun `memory` yardımcılarıyla alınan ve sayılan bellek |
