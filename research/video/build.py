"""Assemble the narrated explainer video.

Inputs in V: script.json, audio/<seg>.mp3, stt/<seg>.json (word timestamps), frames/<seg>_<k>.png
Outputs in V/build: seg wavs, audio.wav, images.txt, captions.ass, chapters.txt, then out mp4 (argv[2]).
"""
import json, os, re, subprocess, sys, difflib

V = sys.argv[1]
OUT = sys.argv[2]
B = os.path.join(V, 'build')
os.makedirs(B, exist_ok=True)
d = json.load(open(os.path.join(V, 'script.json'), encoding='utf-8'))

LEAD = 0.5      # silence before the first segment
GAP = d.get('gap', 0.8)  # silence after each segment
TAIL = d.get('tail', 2.5)  # silence after the last segment

# Everything language-specific comes from script.json.
CUES = {s['id']: [v.get('cue') for v in s['visuals']] for s in d['segments']}
CHAPTERS = {s['id']: s['chapter'] for s in d['segments']}
# Spoken form -> caption form (longest first). Phrases are never split across two captions.
CAPTION = sorted([tuple(x) for x in d['caption']], key=lambda x: -len(x[0]))
SOFT = set(d.get('soft', []))
TITLE = d['title']


def norm(w):
    w = w.replace('İ', 'i').replace('I', 'ı').lower()
    return re.sub(r'[^\wçğıöşüâ]', '', w)


def dur(path):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                          '-of', 'csv=p=0', path]).decode().strip())


def word_spans(text):
    return [(m.start(), m.end()) for m in re.finditer(r'\S+', text)]


def align(text, stt_words):
    """Time (start, end) for every whitespace word of the script text."""
    spans = word_spans(text)
    sw = [norm(text[a:b]) for a, b in spans]
    tw = [norm(w['text']) for w in stt_words]
    times = [None] * len(spans)
    sm = difflib.SequenceMatcher(None, sw, tw, autojunk=False)
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            w = stt_words[blk.b + k]
            times[blk.a + k] = (w['start'], w['end'])
    # interpolate unmatched words by character position
    known = [i for i, t in enumerate(times) if t is not None]
    first_t = stt_words[0]['start']
    last_t = stt_words[-1]['end']
    for i in range(len(times)):
        if times[i] is not None:
            continue
        lo = max([k for k in known if k < i], default=None)
        hi = min([k for k in known if k > i], default=None)
        t0, c0 = (times[lo][1], spans[lo][1]) if lo is not None else (first_t, 0)
        t1, c1 = (times[hi][0], spans[hi][0]) if hi is not None else (last_t, len(text))
        f0 = (spans[i][0] - c0) / max(1, c1 - c0)
        f1 = (spans[i][1] - c0) / max(1, c1 - c0)
        times[i] = (t0 + f0 * (t1 - t0), t0 + f1 * (t1 - t0))
    matched = len(known) / len(spans)
    return spans, times, matched


def word_at(spans, pos):
    for i, (a, b) in enumerate(spans):
        if b > pos:
            return i
    return len(spans) - 1


def chunks(text, spans, maxlen=78):
    """Split the narration into one-line captions: (first word, last word) index pairs."""
    glued = set()   # word indices after which no break is allowed
    for spoken, _ in CAPTION:
        for m in re.finditer(r'(?<!\w)' + re.escape(spoken) + r'(?!\w)', text):
            i0, i1 = word_at(spans, m.start()), word_at(spans, m.end() - 1)
            glued.update(range(i0, i1))
    n = len(spans)
    w = lambda i: text[spans[i][0]:spans[i][1]]
    length = lambda a, b: spans[b][1] - spans[a][0]
    # 1. clauses: always break after . ? ! ; and after : (unless glued)
    clauses, start = [], 0
    for i in range(n):
        if (w(i)[-1] in '.?!;:' and i not in glued) or i == n - 1:
            clauses.append((start, i))
            start = i + 1

    # 2. a clause longer than maxlen is split into balanced parts, preferring breaks after commas
    def split(a, b):
        if length(a, b) <= maxlen:
            return [(a, b)]
        best, best_score = None, None
        mid = spans[a][0] + length(a, b) / 2
        for i in range(a, b):
            if i in glued:
                continue
            score = abs(spans[i][1] - mid) - (12 if w(i)[-1] == ',' else 0) + (8 if w(i).lower() in SOFT else 0)
            if best_score is None or score < best_score:
                best, best_score = i, score
        return split(a, best) + split(best + 1, b)

    # a very short clause (like "Özetle:") joins the next one
    merged = []
    for a, b in clauses:
        if merged and length(*merged[-1]) < 12 and w(merged[-1][1])[-1] not in '.?!':
            merged[-1] = (merged[-1][0], b)
        else:
            merged.append((a, b))
    out = []
    for a, b in merged:
        out.extend(split(a, b))
    return out


def caption_text(s):
    for spoken, shown in CAPTION:
        s = re.sub(r'(?<!\w)' + re.escape(spoken) + r'(?!\w)', lambda m: shown, s)
    s = re.sub(r'[;,:]$', '', s)
    return s


def ass_time(t):
    t = max(0.0, t)
    h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60
    return f'{h}:{m:02d}:{s:05.2f}'


segs = d['segments']
wavs, images, events, chapters = [], [], [], []
t_off = 0.0
report = []
for si, s in enumerate(segs):
    sid = s['id']
    mp3 = os.path.join(V, 'audio', sid + '.mp3')
    wav = os.path.join(B, sid + '.wav')
    lead = LEAD if si == 0 else 0.0
    gap = TAIL if si == len(segs) - 1 else GAP
    af = (f'adelay={int(lead * 1000)}:all=1,' if lead else '') + f'apad=pad_dur={gap}'
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-af', af, '-ar', '44100', '-ac', '1', wav])
    seg_dur = dur(wav)
    wavs.append(wav)

    stt = [w for w in json.load(open(os.path.join(V, 'stt', sid + '.json')))['words'] if w['type'] == 'word']
    text = s['text']
    spans, times, matched = align(text, stt)

    # visuals
    cues = CUES[sid]
    assert len(cues) == len(s['visuals']), sid
    starts = []
    for k, c in enumerate(cues):
        if c == 'skip':
            continue
        if c is None:
            starts.append((k, 0.0))
            continue
        pos = text.find(c)
        assert pos >= 0, (sid, c)
        starts.append((k, lead + times[word_at(spans, pos)][0] - 0.15))
    for j, (k, st) in enumerate(starts):
        en = starts[j + 1][1] if j + 1 < len(starts) else seg_dur
        images.append((os.path.join(V, 'frames', f'{sid}_{k}.png'), en - st))
        report.append(f'{sid}_{k} {t_off + st:7.2f}s  {en - st:5.2f}s')

    # captions
    ch = chunks(text, spans)
    for ci, (a, b) in enumerate(ch):
        st = lead + times[a][0]
        en = lead + times[b][1] + 0.35
        if ci + 1 < len(ch):
            en = min(en, lead + times[ch[ci + 1][0]][0] - 0.02)
        txt = caption_text(text[spans[a][0]:spans[b][1]])
        events.append((t_off + st, t_off + en, txt))

    chapters.append((t_off, t_off + seg_dur, CHAPTERS[sid]))
    report.append(f'  {sid}: {seg_dur:.2f}s, aligned {matched:.0%}, {len(ch)} captions')
    t_off += seg_dur

# audio
with open(os.path.join(B, 'wavs.txt'), 'w') as f:
    for w in wavs:
        f.write(f"file '{w}'\n")
audio = os.path.join(B, 'audio.wav')
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i',
                       os.path.join(B, 'wavs.txt'), '-c', 'copy', audio])

# images (concat demuxer needs the last file repeated)
with open(os.path.join(B, 'images.txt'), 'w') as f:
    for p, du in images:
        f.write(f"file '{p}'\nduration {du:.3f}\n")
    f.write(f"file '{images[-1][0]}'\n")

# captions
with open(os.path.join(B, 'captions.ass'), 'w', encoding='utf-8') as f:
    f.write('[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 0\n\n')
    f.write('[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, '
            'BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, '
            'Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\n')
    f.write('Style: Default,Inter,40,&H003B291E,&H003B291E,&H00F6F1EE,&H00F6F1EE,0,0,0,0,100,100,0,0,1,'
            '0,0,2,100,100,30,1\n\n')
    f.write('[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n')
    for st, en, txt in events:
        f.write(f'Dialogue: 0,{ass_time(st)},{ass_time(en)},Default,,0,0,0,,{txt}\n')

# chapters
with open(os.path.join(B, 'chapters.txt'), 'w', encoding='utf-8') as f:
    f.write(';FFMETADATA1\ntitle=' + TITLE + '\n')
    for st, en, name in chapters:
        f.write(f'[CHAPTER]\nTIMEBASE=1/1000\nSTART={int(st * 1000)}\nEND={int(en * 1000)}\ntitle={name}\n')

print('\n'.join(report))
print(f'total {t_off:.2f}s, {len(events)} captions, longest caption {max(len(e[2]) for e in events)} chars')

ass = os.path.join(B, 'captions.ass').replace(':', r'\:')
vf = (f'scale=1728:972:flags=lanczos,pad=1920:1080:96:4:color=0xEEF1F6,fps=30,format=yuv420p,'
      f"subtitles='{ass}'")
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', os.path.join(B, 'images.txt'),
                       '-i', audio, '-i', os.path.join(B, 'chapters.txt'), '-map', '0:v', '-map', '1:a',
                       '-map_metadata', '2', '-map_chapters', '2', '-vf', vf,
                       '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-tune', 'stillimage',
                       '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', OUT])
print('wrote', OUT, f'{dur(OUT):.2f}s', os.path.getsize(OUT) // 1024, 'KB')
