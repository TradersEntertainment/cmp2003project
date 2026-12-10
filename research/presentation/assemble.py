import json, sys, re
SATIR, SUNUM, SRC, OUT = sys.argv[1:5]
lines = open(SRC, encoding='utf-8').read().split('\n')[135:267]
assert lines[0].startswith('// BEGIN STUDENT') and lines[-1].startswith('// END STUDENT'), (lines[0], lines[-1])
base = open(SATIR + '/template.html', encoding='utf-8').read()
css = base[base.index('<style>') + 7: base.index('</style>')]
app = open(SATIR + '/app.js', encoding='utf-8').read()
part1 = app[:app.index('/* ================= player')]
js = '\n'.join([open(SATIR + '/engine.js', encoding='utf-8').read(), open(SATIR + '/content.js', encoding='utf-8').read(),
                part1, open(SUNUM + '/present.js', encoding='utf-8').read()])
t = open(SUNUM + '/template.html', encoding='utf-8').read()
code = json.dumps(lines, ensure_ascii=False).replace('</', '<\\/')
assert '</script' not in js.lower()
t = t.replace('/*BASE_CSS*/', css).replace('/*CODE_LINES*/', code).replace('/*APP_JS*/', js)
open(OUT, 'w', encoding='utf-8').write(t)
print('assembled', len(lines), 'lines,', len(t), 'bytes')
