import json, sys
S, src, out = sys.argv[1], sys.argv[2], sys.argv[3]
lines = open(src).read().split('\n')[135:267]
assert lines[0].startswith('// BEGIN STUDENT') and lines[-1].startswith('// END STUDENT'), (lines[0], lines[-1])
t = open(S + '/template.html').read()
js = open(S + '/engine.js').read() + '\n' + open(S + '/content.js').read() + '\n' + open(S + '/app.js').read()
code = json.dumps(lines, ensure_ascii=False).replace('</', '<\\/')
t = t.replace('/*CODE_LINES*/', code).replace('/*APP_JS*/', js)
open(out, 'w').write(t)
print('assembled', len(lines), 'lines,', len(t), 'bytes')
