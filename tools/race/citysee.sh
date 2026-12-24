#!/bin/bash
# Bakes models/environment/citysee.json (what the houses hide along the city's race lap) on a held page that shows ?sb=street&race=1 (port 9811): bash tools/race/citysee.sh (about 12 minutes)
H=$(dirname "$0"); ev() { curl -s -m 60 --data-binary "$1" http://localhost:9811/__ev; echo; }
curl -s -m 60 --data-binary @"$H/citysee.js" http://localhost:9811/__ev; echo
for i in $(seq 1 1500); do [ "$(ev 'return window.__see.done||0')" = 1 ] && break; sleep 1; done
ev 'return window.__see.out||window.__see' | python3 -c "import sys,json; t=json.loads(sys.stdin.read()); print(t) if isinstance(t,dict) else open('models/environment/citysee.json','w').write(t)"; ev 'const s=window.__see;return [s.n,s.W,s.hid,s.e]'; ls -l models/environment/citysee.json
