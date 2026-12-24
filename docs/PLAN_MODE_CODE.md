# PLAN (not built): a mode's own code only when the mode opens

**Today.** 654 parts are joined into ONE module and run at boot, for every player: 14.5 MB without comments, 5.6 MB packed (first visit, or a build where all parts changed; else only changed parts). In this server's browser running script takes about half of the boot; how much of that is parsing and running the parts was NOT measured, and a phone may differ.

**What belongs to one mode** (sorted by file name, so a rough count; packed one by one):

| group | parts | code | packed |
|---|---|---|---|
| Mother Match, battleground, hive machines | 77 | 1.34 MB | 548 KB |
| races, tracks, cube race | 50 | 0.68 | 291 |
| street / alley / mart | 24 | 0.67 | 262 |
| operations, insides | 21 | 0.47 | 193 |
| the supers' shop pieces | 23 | 0.37 | 148 |
| garage, showroom, paint | 16 | 0.28 | 113 |
| everything else, wanted everywhere or not sorted | 443 | 10.7 | ~4,000 |

**Gain, at the very best**, if all six wait: 211 parts, 3.8 MB of code, 1.55 MB packed: a quarter of the download and of the parsing. Memory for compiled code falls too (not measured). Triangles, draws and frame time gain nothing.

**Why it is not simple.** All parts share one scope: a part uses names of any other, and about 1,400 places wrap a function (`update = (f => ...)(update)`), so the ORDER of parts is part of how the game works. A part that arrives later wraps in another order. The street, the city and the hive machines also use each other (pods in the city, the hero car in the match).

**How, smallest step first**
1. A tool that lists, for a group, every name it takes from outside and every name others take from it. Only a group with few names going OUT can wait. Best guess for the first: the supers' shop pieces or the operations, not the Mother Match.
2. That group becomes a second module, `modes/<name>.js`. The main module gives it the names it reads (getters, as `tools/route.mjs` does for the test) and one `modeHook(name, fn)` in place of each wrap, which runs in the old order.
3. It loads on the mode's own loading screen; the title fetches it quietly after 10 idle seconds, so a tap never waits. If it can't load, the mode says so and the rest plays on.
4. Prove: `tools/shipcheck.mjs` with that mode, the route's boot numbers before / after, and an iPhone's real time from tap to title.

**Advice.** Do step 1 (a tool, nothing of the game changes), then ONE small group, and measure on the phone. If that group's boot gain on the phone isn't at least in step with its size, stop there. Not during a push with 25 workers in the files.
