#!/bin/bash
# what a frame costs from everywhere on the lap (every STEP metres, no pictures): bash tools/cuberace/cost.sh   (page.mjs on 9811, viewport 390,844; TM=DAY|NIGHT...)
cd "$(dirname "$0")/../.."; L=$(seq -s, 70 ${STEP:-75} 3790); NOSHOT=1 RUN=${RUN:-9} bash tools/cuberace/live.sh /tmp/cbrcost 30 $L | grep '"d"' | sed -E 's/^([0-9]+) .*"d":([0-9]+),"t":([0-9]+).*/\1 \2 \3/' | awk '{n++; d+=$2; t+=$3; if($2>D){D=$2;Dl=$1} if($3>T){T=$3;Tl=$1} if($3>200000||$2>140) print} END{print n" places; draws mean "d/n", worst "D" at "Dl"; triangles mean "int(t/n)", worst "T" at "Tl}'
