#!/bin/bash
# stt.sh V lang [segIds...]: word timestamps for every audio/<id>.mp3 -> stt/<id>.json
V=$1; L=$2; shift 2
ids="$@"; [ -z "$ids" ] && ids=$(cd $V/audio && ls *.mp3 | sed 's/\.mp3$//')
for id in $ids; do
  curl -sS --cacert /root/.ccr/ca-bundle.crt -H 'xi-api-key: dummy' -F model_id=scribe_v1 -F language_code=$L \
    -F file=@$V/audio/$id.mp3 https://api.elevenlabs.io/v1/speech-to-text -o $V/stt/$id.json && echo "$id $(python3 -I -c "import json,sys; print(json.load(open(sys.argv[1]))['text'][:60])" $V/stt/$id.json)"
done
