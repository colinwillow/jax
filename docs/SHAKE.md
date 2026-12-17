# SCREEN SHAKE audit (build 2142)

Every former `shake = Math.max(shake, v)` call, now `shk(kind, v)`. FULL = v exactly as before (a POSITION jitter of up to v x 0.56 m per axis at ~10 + 24 Hz, decaying 7/s: ~0.33 s to 10 %). SUBTLE only shakes the kinds boom / hurt (v >= .3) / big / super / collapse; the rest are reserved (no shake).

| # | part:line | kind | old v (FULL) |
|---|---|---|---|
| 2 | 03_fx:275 | boom | `clamp(1.1 - dCam / 25, .15, 1) * power` |
| 3 | 04_enemies:104 | misc | `.15` |
| 4 | 04_enemies:112 | misc | `.15` |
| 5 | 04_enemies:364 | misc | `.18` |
| 6 | 04_enemies:726 | misc | `.2` |
| 7 | 04_enemies:777 | misc | `.1 * near` |
| 8 | 04_enemies:827 | hurt | `.35` |
| 9 | 04_enemies:834 | misc | `.5` |
| 10 | 04_enemies:859 | misc | `.12` |
| 11 | 04_enemies:875 | hurt | `.25` |
| 12 | 04_enemies:1045 | misc | `.35` |
| 13 | 04_enemies:1103 | hurt | `.3` |
| 14 | 04_enemies:1212 | misc | `.12` |
| 15 | 04_enemies:1279 | hurt | `.25` |
| 16 | 04_enemies:1364 | misc | `.15` |
| 17 | 04_enemies:1432 | hurt | `.25` |
| 18 | 04b_flyer:128 | misc | `.14` |
| 19 | 04c_eblocks:46 | misc | `.06` |
| 20 | 05_props:118 | land | `.08` |
| 21 | 05_props:146 | hurt | `.2` |
| 22 | 05_props:622 | land | `HEFT.step.shake * h` |
| 23 | 05_props:821 | misc | `.12` |
| 24 | 05c_crane_play:208 | misc | `.04` |
| 25 | 05c_crane_play:219 | big | `.25` |
| 26 | 05c_crane_play:235 | big | `.4` |
| 27 | 05c_crane_play:250 | big | `.3` |
| 28 | 05c_crane_play:251 | big | `.9` |
| 29 | 05c_crane_play:267 | misc | `.06` |
| 30 | 05d_hive:189 | misc | `.35` |
| 31 | 05d_hive:365 | misc | `.18` |
| 32 | 05d_hive:389 | misc | `.2` |
| 33 | 05d_hive:392 | misc | `.25` |
| 34 | 05d_hive:411 | big | `1` |
| 35 | 05d_hive:427 | misc | `.3` |
| 36 | 05d_hive:428 | misc | `.2` |
| 37 | 05d_hive:577 | misc | `.08` |
| 38 | 05d_hive:681 | big | `1` |
| 39 | 05d_hive:774 | misc | `.3` |
| 40 | 05d_hive:808 | big | `1.2` |
| 41 | 05d_hive:917 | misc | `.15` |
| 42 | 05d_hive:975 | big | `.45` |
| 43 | 05d_hive:1085 | misc | `.15` |
| 44 | 05d_hive:1088 | big | `.5` |
| 45 | 05d_hive:1113 | misc | `.1 + .3 * k` |
| 46 | 05d_hive:1119 | misc | `.15` |
| 47 | 05d_hive:1126 | big | `1.2` |
| 48 | 05d_hive:1205 | misc | `.2` |
| 49 | 05e_cubezone:145 | big | `.35` |
| 50 | 05f_centipede:121 | misc | `.22` |
| 51 | 05f_centipede:121 | misc | `.08` |
| 52 | 05f_centipede:174 | misc | `.25` |
| 53 | 05f_centipede:268 | misc | `.08` |
| 54 | 05g_loot:169 | bhit | `.12` |
| 55 | 05g_loot:429 | gun | `.07 + .05 * MG.flashK` |
| 56 | 05g_loot:473 | gun | `.3` |
| 57 | 05g_loot:559 | gun | `D.shake` |
| 58 | 05g_loot:679 | misc | `big ? .26 : .2` |
| 59 | 05g_loot:790 | bhit | `.12` |
| 60 | 05g_loot:800 | misc | `.1` |
| 61 | 05g_loot:1212 | bhit | `.08` |
| 62 | 05g_loot:1507 | gun | `.08` |
| 63 | 05g_loot:1542 | boost | `.2 + .35 * k` |
| 64 | 05g_loot:1582 | misc | `.16` |
| 65 | 05g_loot:1585 | melee | `.25` |
| 66 | 05h_puzzle:209 | land | `.05 + .1 * k` |
| 67 | 05h_puzzle:253 | misc | `.15` |
| 68 | 05h_puzzle:328 | misc | `.15` |
| 69 | 05j_spider:111 | misc | `.06 * (1 - pd / 12)` |
| 70 | 05j_spider:152 | hurt | `.2` |
| 71 | 05m_bike:261 | misc | `.12` |
| 72 | 05m_bike:449 | hurt | `Math.min(.45, v / 32)` |
| 73 | 05m_bike:451 | land | `clamp(imp / 60, .05, .25)` |
| 74 | 05m_bike:464 | misc | `.22` |
| 75 | 05m_bike:484 | misc | `.12` |
| 76 | 05m_bike:630 | land | `.06` |
| 77 | 05m_bike:636 | misc | `.15` |
| 78 | 05m_bike:651 | hurt | `.5` |
| 79 | 05m_bike:681 | boost | `.15 + .3 * k` |
| 80 | 05n_rubik:113 | misc | `.12` |
| 81 | 05n_rubik:125 | big | `.6` |
| 82 | 05n_rubik:160 | misc | `.1 + .3 * k` |
| 83 | 05n_rubik:168 | big | `1.2` |
| 84 | 05n_rubik:241 | misc | `.04 + .05 * T.w / RB.warn` |
| 85 | 05n_rubik:251 | misc | `.07` |
| 86 | 05n_rubik:255 | misc | `.25` |
| 87 | 05n_rubik:285 | boost | `.35` |
| 88 | 05o_secbeacon:45 | misc | `.12` |
| 89 | 05o_secbeacon:69 | misc | `.3` |
| 90 | 05o_secbeacon:109 | misc | `.15` |
| 91 | 05o_secbeacon:144 | big | `.6` |
| 92 | 05o_secbeacon:258 | land | `.08` |
| 93 | 05p_robugs:113 | misc | `.2` |
| 94 | 05q_jet:117 | hurt | `.4` |
| 95 | 05q_jet:222 | misc | `.25` |
| 96 | 05s_boombox:479 | misc | `.12` |
| 97 | 05s_boombox:1385 | misc | `.1` |
| 98 | 05y_arena:367 | misc | `Math.min(.35, .08 + m * .012)` |
| 99 | 05y_arena:420 | misc | `Math.min(.12, vn * .006)` |
| 100 | 05y_arena:462 | misc | `.4` |
| 101 | 05y_arena:544 | misc | `Math.min(.3, .08 + n * .003)` |
| 102 | 05yg_goalseq:26 | big | `.7` |
| 103 | 05yg_goalseq:134 | big | `.6` |
| 104 | 05za_construct:1086 | misc | `.05` |
| 105 | 05za_construct:2154 | misc | `CONPF.shake * nk` |
| 106 | 05za_construct:2647 | misc | `.12` |
| 107 | 05zc_clam:76 | misc | `.08` |
| 108 | 05zc_clam:81 | hurt | `.15` |
| 109 | 07b_wallrun:433 | land | `.16 + k * .26` |
| 110 | 07b_wallrun:579 | land | `.2 + k * .3` |
| 111 | 09_combat:143 | misc | `.25` |
| 112 | 09_combat:152 | misc | `.25` |
| 113 | 09_combat:165 | misc | `Math.min(.6, .2 + n * .02)` |
| 114 | 09_combat:171 | super | `big ? .7 : .45` |
| 115 | 09_combat:216 | super | `.45 + k * .7` |
| 116 | 09_combat:241 | melee | `n ? .18 : .1` |
| 117 | 09_combat:692 | melee | `m.fin ? .38 : .22` |
| 118 | 09_combat:694 | melee | `m.fin || kill ? .34 : .2` |
| 119 | 09_combat:695 | melee | `big ? .2 : .13` |
| 120 | 09_combat:696 | melee | `m.fin ? .28 : .16` |
| 121 | 09_combat:698 | melee | `.08` |
| 122 | 09_combat:725 | melee | `.1` |
| 123 | 09_combat:2171 | gun | `perfect ? .16 : .1` |
| 124 | 09_combat:2415 | bhit | `EHIT.kill.shake` |
| 125 | 09_combat:2422 | bhit | `Math.min(.2, .05 + .035 * dmg)` |
| 126 | 09_combat:2849 | melee | `.22 * slK('master') * big` |
| 127 | 09_combat:2860 | melee | `.3 * slK('master')` |
| 128 | 09_combat:2862 | melee | `.3` |
| 129 | 09b_smash:185 | melee | `fin || kill ? .4 : .28` |
| 130 | 09b_smash:190 | melee | `.16` |
| 131 | 09c_throw:161 | misc | `.35` |
| 132 | 09c_throw:213 | melee | `A.hit ? .18 : .3` |
| 133 | 09e_emp:104 | hurt | `.35` |
| 134 | 09e_emp:187 | misc | `big ? .3 : .15` |
| 135 | 09g_wmel:74 | melee | `.25` |
| 137 | 10_update:302 | land | `.05 + k * .12` |
| 138 | 10_update:302 | land | `HEFT.land.shake * hk * (.5 + k)` |
| 139 | 10_update:393 | land | `.2 * w` |
| 140 | 10_update:396 | land | `.25 + .2 * w` |
| 143 | 11_net:227 | hurt | `.5` |
| 144 | 11_net:614 | boom | `mine ? 1 : clamp(1.1 - d / 25, .15, .9)` |
| 145 | 11_net:617 | boom | `mine ? .5 : .3 * v` |
| 146 | 11_net:633 | boom | `mine ? .45 : .3 * v` |
| 147 | 12_bots:638 | melee | `.25` |
| 148 | 12_bots:662 | melee | `ln ? .45 : .18` |
| 149 | 12_bots:673 | melee | `.3` |
| 150 | 12b_hitfx:101 | hurt | `.1 + Math.min(.15, dmg * .04)` |
| 151 | 12b_hitfx:204 | misc | `.06` |
| 152 | 12b_hitfx:245 | melee | `big ? .3 : .2` |
| 153 | 12c_drone:142 | misc | `.08` |

Also the melee camera KICK (09b SMK: a .35-.5 m position impulse per melee hit): FULL only.
