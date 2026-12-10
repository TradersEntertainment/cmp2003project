import sys
src, out, lang, nhead = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
t = open(src, encoding='utf-8').read()
parts = t.split('\n', nhead)
head, rest = '\n'.join(parts[:nhead]), parts[nhead]
pre = f'<!doctype html>\n<html lang="{lang}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
open(out, 'w', encoding='utf-8').write(pre + head + '\n</head>\n<body style="margin:0">\n' + rest + '\n</body>\n</html>\n')
