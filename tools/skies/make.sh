#!/bin/bash
# THE SKY SET, both steps, four skies at a time: bash tools/skies/make.sh [id ...]   (cd tools && npm i first; about a minute)
cd "$(dirname "$0")/../.."; export OUT=${OUT:-/tmp/skies}; L=${*:-torn acid galaxy moon comet sea}; python3 tools/skies/pack.py $L && printf '%s\n' $L | xargs -P 4 -n 1 sh -c 'node tools/skies/ktx.mjs $0 | tail -1'
