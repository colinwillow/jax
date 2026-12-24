#!/bin/bash
# A WHOLE RACE in race mode by the autopilot on a held page (tools/live/page.mjs, page 'race' or 'racepeak'): bash tools/race/lap.sh [speed 34] [easy|medium|hard]  -> prints places, times, jumps, rescues; the page is left at the finish film. ~60 s
F=$(find tools -name fun_race.js | head -1); T=$(mktemp); python3 - "$F" "$T" "${1:-34}" "${2:-medium}" <<'P'
import sys,re
s=open(sys.argv[1]).read(); a=s.index("for(const V of VEH.list)if(V.ride)vehOff(V,P)"); b=s.index("const prof=[],log=[]")
s=s[:a]+"RCM.lvl='"+sys.argv[4]+"';rcmGo(false);const T=RCM.T;readInput=()=>{ri();input.jump=false};VEH.dbg=[0,0];{const g0=FRC.stats.races;for(let k=0;k<1500&&FRC.stats.races===g0;k++){update(1/60);truckPost(camera,P,1/60)}out.go=FRC.st}"+s[b:]
s=s.replace("CUTS","").replace("VMX",sys.argv[3]).replace("WHO","hero").replace("LAPS","1"); open(sys.argv[2],'w').write(s)
P
ev() { curl -s -m 60 --data-binary "$1" http://localhost:9811/__ev; echo; }; curl -s --data-binary @"$T" http://localhost:9811/__ev; echo
for i in $(seq 1 150); do R=$(ev "return window.LP"); [ "$R" != null ] && { echo "$R"; exit 0; }; sleep 1; done; echo "NOT DONE at $(ev 'return window.LPS')"
