"""Text-to-speech for every segment: python3 -I tts.py V [segIds...] -> V/audio/<id>.mp3"""
import json, os, sys, urllib.request, ssl
V = sys.argv[1]; only = set(sys.argv[2:])
d = json.load(open(os.path.join(V, 'script.json'), encoding='utf-8'))
ctx = ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
os.makedirs(os.path.join(V, 'audio'), exist_ok=True)
for s in d['segments']:
    if only and s['id'] not in only: continue
    body = {'text': s['text'], 'model_id': 'eleven_multilingual_v2', 'language_code': d['language'],
            'voice_settings': {'stability': 0.55, 'similarity_boost': 0.8, 'style': 0.0,
                               'use_speaker_boost': True, 'speed': d['speed']}}
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{d['voice']}?output_format=mp3_44100_128",
                                 data=json.dumps(body).encode(), method='POST',
                                 headers={'xi-api-key': 'dummy', 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    try:
        data = urllib.request.urlopen(req, context=ctx, timeout=180).read()
    except urllib.error.HTTPError as e:
        print(s['id'], 'HTTP', e.code, e.read()[:300]); sys.exit(1)
    open(os.path.join(V, 'audio', s['id'] + '.mp3'), 'wb').write(data)
    print(s['id'], len(data) // 1024, 'KB')
