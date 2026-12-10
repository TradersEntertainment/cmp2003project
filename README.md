# FindFast: A Simple Chained Hash Table

Our engine for the **CMP2003 Data Structures FindFast challenge**. The search template needs a word → list-ID index (`StudentIndex`). We built it as a **hash table with separate chaining**, written in the simplest textbook form, because explaining the code matters more than speed.

| | Result |
|---|---|
| Public tests | **20/20** at scales 1–300,000; clean under AddressSanitizer + UBSan; g++ and clang++ |
| Our extra tests | **11/11** (`student_tests.cpp`) |
| Code size | about 120 lines in the student region, with no tricks |
| Speed at 5,000 keys | build 0.56 ms · 10,000 lookups 0.29 ms · 5,000 updates 0.32 ms |
| Memory at 5,000 keys | 277,027 bytes peak (32-byte node + the word's characters + 8 bytes per bucket) |

## Documents

| File | What it is |
|---|---|
| [`guide/EXPLANATION.md`](guide/EXPLANATION.md) | **Start here.** The code piece by piece with line numbers, complexity, memory and oral-exam Q&A |
| [`guide/ANLATIM_TR.md`](guide/ANLATIM_TR.md) | The same guide in Turkish (Türkçe anlatım) |
| [`guide/line-by-line.html`](guide/line-by-line.html) | **Line-by-line study tool (English):** click any line of the real code to see what it does, why, the likely exam question and an animation (download and open in a browser) |
| [`guide/satir-satir.html`](guide/satir-satir.html) | **Line-by-line study tool (Turkish):** click any line of the real code to see what it does, why, the likely exam question and an animation (download and open in a browser) |
| [`guide/sunum.html`](guide/sunum.html) | **Presentation console (Turkish):** the real code on the left, the animation on the right, the sentence to say underneath; arrow keys or a clicker step through it, clicking a line opens its explanation (download and open in a browser) |
| [`guide/interactive.html`](guide/interactive.html) | Interactive animation of put/find/erase/clear and growth, English and Turkish (download and open in a browser) |
| [`TESTING.md`](TESTING.md) · [`TESTING_TR.md`](TESTING_TR.md) | How to test it on your computer, step by step (English · Türkçe) |
| [`report/report.pdf`](report/report.pdf) | The 2-page report for submission (source: `report/report.html`) |
| [`CONTRIBUTIONS.md`](CONTRIBUTIONS.md) | Contribution statement (fill in names) |
| [`research/`](research) | Earlier speed experiments, including the faster but harder-to-explain first version |

## The idea in one picture

```
buckets_ ──► [0] ──► [ Record("security", …) | next ] ──► nullptr
             [1] ──► [ Record("catalog", …)  | next ] ──► nullptr
             [2] ──► [ Record("data", 9)     | next ] ──► [ Record("archive", …) | next ] ──► nullptr
             [3] ──► nullptr
             [4] ──► [ Record("report", …)   | next ] ──► nullptr
             ...                                 (real positions for 8 buckets)

hash(word) = h * 31 + character, for every character
position   = hash(word) % bucket_count      (8, 16, 32, ... buckets)
```

1. **Each word is one `Node`**: the template's `Record` (its `Key` makes our own copy of the word) plus a `next` pointer.
2. **`put` / `find` / `erase`** compute the position and walk only that one short list.
3. **Before adding a new word**, if there are already as many words as buckets, `grow()` doubles the array and moves every node to its new list. So on average each list holds at most one word.

## Build and run

**One command runs every check:** `.\run_tests.bat` on Windows, `bash run_tests.sh` on Linux/macOS. The last line must say `ALL CHECKS PASSED`. Step-by-step instructions are in [TESTING.md](TESTING.md).

Or one at a time:

```bash
g++ -std=c++17 -O2 -Wall -Wextra -pedantic findfast.cpp -o findfast
./findfast --test all                                      # SUMMARY 20/20
./findfast --demo
./findfast --bench --n 5000 --queries 10000 --updates 5000 # grading-like scale
./findfast --bench --workload data/small.csv
./findfast --app --data docs                               # interactive search

g++ -std=c++17 -O2 -Wall -Wextra -pedantic student_tests.cpp -o student_tests
./student_tests                                            # SUMMARY 11/11
```

On Windows, use `.\findfast.exe` instead of `./findfast`.

## Notes for teammates

- **Edit nothing outside the marked region.** On macOS, clang prints 7 warnings about `move(...)` in the *supplied* engine code. The untouched template prints them too. Leave them alone; our region has no warnings.
- **Check the permitted-structure list** on the course page before submitting, and name the structure the way the list does (we call it "hash table with separate chaining").
- Fill in names in `CONTRIBUTIONS.md` and the report header (`report/report.html`, then re-export the PDF).

## Repository layout

```
findfast.cpp          the submission (only the marked region was edited)
student_tests.cpp     our own tests (includes findfast.cpp, renames its main)
run_tests.bat / .sh   one-command test run (Windows / Linux, macOS)
TESTING.md            step-by-step local testing (TESTING_TR.md: Turkish)
CONTRIBUTIONS.md      contribution statement
guide/                explanation in English and Turkish
report/               2-page report (HTML source + PDF)
research/             earlier speed experiments, benchmark tools, results
data/, docs/          sample workload and documents from the template
```
