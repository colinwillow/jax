# VOICE LINES — the pre-recorded voice set (ElevenLabs)

Every spoken line and vocal sound in CYANIDE, in one list. Each one is to be generated with ElevenLabs. Step 2 (`tools/vo_eleven.py`) reads this file and generates every line to `audio/<id>.mp3`: mono, 44.1 kHz, ~64 kbps, loudness-normalised. The lines then replace today's Piper TTS files (`ann_*`, `kv_*`) under the same hooks.

**Format of each line:** `id` | text | delivery (tone / energy / length).
- Lengths are targets. Nothing is longer than ~1.5 s, except where marked.
- Text in [brackets] is an ElevenLabs v3 audio tag for a non-verbal sound (`[grunts]`, `[laughs]`, `[sighs]`, `[exhales sharply]`). Those lines use the `eleven_v3` model. Spoken lines use `eleven_multilingual_v2` (steadier for short callouts).
- Several takes per id are generated. The best one is kept, or a few variants as `_1`, `_2`, `_3` (the game already picks at random and never repeats the last one).

**Tone rules (Colin):**
- Short and punchy.
- No snark at the player: lines are about the hero's own swagger or the fight, never mocking whoever is holding the controller.
- CYAN is the heroine: confident, warm, never cruel.

---

## 1. ANNOUNCER

**Voice character:** a deep, big arena announcer. Low baritone/bass with a warm chest and a slight rasp. Hype, but in control: each word lands, never shouted thin. Think late-night esports caster crossed with a movie-trailer voice. American, neutral. The script adds a short slap echo and compression after (as the Piper announcer has today).

**ElevenLabs settings (suggested):** stability ~0.35 (more drama), similarity ~0.8, style ~0.6, speaker boost on.

### 1.1 Kill callouts (live today: 12b_hitfx `KFW`, these replace the Piper `ann_*` files)
| id | text | delivery |
|---|---|---|
| `ann_first_1` | First blood! | punchy, rising on "blood", ~0.9 s |
| `ann_double_1` | Double kill! | crisp, confident, ~0.9 s |
| `ann_triple_1` | Triple kill! | bigger than double, more lift, ~1.0 s |
| `ann_multi_1` | Multi kill! | huge, drawn out a touch on "multi", ~1.1 s |
| `ann_spree_1` | Killing spree! | rolling, building, ~1.2 s |
| `ann_shatter_1` | Shattered! | a sharp hit, glassy consonants, ~0.8 s |
| `ann_revenge_1` | Revenge! | low and satisfied, a little growl, ~0.8 s |

### 1.2 Match flow (new hooks: the READY… GO sting is `sfxReadyGo`, 06)
| id | text | delivery |
|---|---|---|
| `ann_ready_1` | Ready… | low, held, anticipation, ~0.8 s |
| `ann_go_1` | GO! | explosive, short, ~0.4 s |
| `ann_fight_1` | Fight! | alternate GO, aggressive, ~0.5 s |
| `ann_win_1` | Victory! | triumphant, big and open, ~1.0 s |
| `ann_win_2` | You win! | warm, celebratory, ~0.8 s |
| `ann_lose_1` | Defeat. | low, grave, not mocking, ~0.8 s |
| `ann_lose_2` | Round over. | neutral, final, ~0.9 s |
| `ann_last_1` | Last hero standing! | dramatic, building, ~1.4 s |
| `ann_last_2` | One left! | tense, urgent, ~0.7 s |

### 1.3 ROBUGS waves (05p_robugs: `rbgWave` toasts "WAVE n" / "WAVE n CLEARED" / boss "A ROBOT IS COMING", `rbgOver`)
| id | text | delivery |
|---|---|---|
| `ann_rb_start_1` | Robugs! Hold the beacon! | urgent command, ~1.4 s |
| `ann_rb_wave_1` | Wave incoming! | alert, punchy, ~0.9 s |
| `ann_rb_wave_2` | Here they come! | rising tension, ~0.9 s |
| `ann_rb_clear_1` | Wave cleared! | relieved and proud, ~0.9 s |
| `ann_rb_clear_2` | Wave complete! | bright, ~0.9 s |
| `ann_rb_boss_1` | Warning… a robot is coming! | low warning, the danger in the pause, ~1.5 s |
| `ann_rb_boss_2` | Boss wave! | heavy, ominous, ~0.8 s |
| `ann_rb_over_1` | The beacon has fallen. | grave, slow, ~1.4 s |

### 1.4 Crate rarity reveals (03e cosmetics: stock / common / rare / very rare / import / exotic / black market; the crate cinematic is 08c)
Energy climbs with the rarity.
| id | text | delivery |
|---|---|---|
| `ann_rar_common_1` | Common item. | friendly, ~0.8 s |
| `ann_rar_rare_1` | Rare! | pleased, ~0.6 s |
| `ann_rar_vrare_1` | Very rare! | excited, ~0.8 s |
| `ann_rar_import_1` | Import! | big, ~0.6 s |
| `ann_rar_exotic_1` | Exotic! | thrilled, drawn out, ~0.8 s |
| `ann_rar_bm_1` | Black… market! | the biggest line in the game: hushed "Black…", then exploding "market!", ~1.5 s |

### 1.5 Progression (08d score screen: LEVEL UP)
| id | text | delivery |
|---|---|---|
| `ann_lvlup_1` | Level up! | celebratory, bright, ~0.8 s |
| `ann_lvlup_2` | New level! | alternate, ~0.8 s |

---

## 2. HEROES

**Every hero gets the same slots.** Ids are `vo_<hero>_<slot>_<n>`:

| slot | count | what it hooks (06 `voicePlay` slots) |
|---|---|---|
| `kill` | 5 | a player kill (12b `voicePlay('kill')`, replaces `kv_*`) |
| `death` | 3 | the K.O. (`down`) |
| `spawn` | 3 | spawn / respawn (new hook) |
| `taunt` | 3 | the victory jig (`taunt`) |
| `hurt` | 3 | light hurt (`hurtl`); heavy hurt plays one 8% lower and louder |
| `revive` | 1 | a teammate got them up (co-op `coop_revive`, new hook) |
| `pickup` | 1 | a power-up / gun pickup (`pickup`) |
| `effort` | 3 | jump / double jump / attack effort (`jump`, `djump`, `kiai`, `light`) |

Hero keys: `cy` CYANIDE (all her skins: CYANIDE, ROBE, CLASSIC, ULTRA), `ye` YELLOW, `pe` PEACHES, `pk` PINK (+ PINK II), `gr` GRIM, `mo` MOUSSA, `re` RELIC, `r0` R0-H4, `rh` ROBOTHEAD, `ro` ROACH.

Wiring in step 2: a hero's def gets `vo: '<key>'`. `voicePlay` looks for `vo_<key>_<slot>` first, then falls back to today's set (`VOICES[def.voice]`). So the recorded grunt sets stay as the fallback, and a hero with no ElevenLabs files yet still sounds the same as today. GRIM, MOUSSA and R0-H4 share the BRUTE set today; with this they each get their own voice.

---

### 2.1 CYANIDE (`cy`), the heroine
**Voice character:** young adult woman, mid-20s. A clear mid-range voice, confident and warm with a bit of grit when she fights. Cool under pressure, a smile in the voice on kills. Never shrill, never cruel. Think action-heroine lead: capable, likeable, a little cheeky.

| id | text | delivery |
|---|---|---|
| `vo_cy_kill_1` | Got you. | low, satisfied, ~0.6 s |
| `vo_cy_kill_2` | Too slow! | quick, bright, ~0.7 s |
| `vo_cy_kill_3` | Next! | confident, clipped, ~0.4 s |
| `vo_cy_kill_4` | That's how it's done. | relaxed swagger, ~1.1 s |
| `vo_cy_kill_5` | Lights out. | cool, half-whisper, ~0.7 s |
| `vo_cy_death_1` | [gasps] Agh—! | sharp, cut off, ~0.6 s |
| `vo_cy_death_2` | Nngh… no… | fading, breathy, ~1.0 s |
| `vo_cy_death_3` | [groans] | a falling groan, ~0.9 s |
| `vo_cy_spawn_1` | Let's go. | determined, ~0.6 s |
| `vo_cy_spawn_2` | I'm back. | steady, a grin in it, ~0.6 s |
| `vo_cy_spawn_3` | Round two. | cool, ~0.7 s |
| `vo_cy_taunt_1` | Is that all? | playful, not mean, ~0.8 s |
| `vo_cy_taunt_2` | [laughs] Easy. | light laugh then the word, ~1.0 s |
| `vo_cy_taunt_3` | Who's next? | bright, inviting, ~0.7 s |
| `vo_cy_hurt_1` | [grunts] Ugh! | short, ~0.4 s |
| `vo_cy_hurt_2` | Ah—! | sharp intake, ~0.3 s |
| `vo_cy_hurt_3` | Hnn! | clenched, ~0.3 s |
| `vo_cy_revive_1` | Thanks — I owe you. | warm, a little out of breath, ~1.1 s |
| `vo_cy_pickup_1` | Ooh, nice. | pleased, ~0.6 s |
| `vo_cy_effort_1` | Hup! | jump, light, ~0.25 s |
| `vo_cy_effort_2` | Hyah! | attack, sharp, ~0.35 s |
| `vo_cy_effort_3` | Hah! | double jump, bright, ~0.3 s |

### 2.2 YELLOW (`ye`)
**Voice character:** a woman, late 20s. A lower, smoky alto: mature, tomboyish, dry humour. Laid-back until she fights, then sharp. A veteran who has seen it all.

| id | text | delivery |
|---|---|---|
| `vo_ye_kill_1` | Down you go. | dry, unbothered, ~0.8 s |
| `vo_ye_kill_2` | Called it. | flat, smug-cool, ~0.6 s |
| `vo_ye_kill_3` | Stay down. | low, firm, ~0.6 s |
| `vo_ye_kill_4` | Clean. | one word, satisfied, ~0.4 s |
| `vo_ye_kill_5` | One more for me. | easy, counting, ~0.9 s |
| `vo_ye_death_1` | [groans] Damn… | low, ~0.8 s |
| `vo_ye_death_2` | Ugh—! | cut off, ~0.4 s |
| `vo_ye_death_3` | [exhales] Not yet… | fading, ~1.0 s |
| `vo_ye_spawn_1` | Alright. Let's work. | businesslike, ~1.1 s |
| `vo_ye_spawn_2` | Back on it. | steady, ~0.6 s |
| `vo_ye_spawn_3` | Here we go again. | wry, ~0.9 s |
| `vo_ye_taunt_1` | Too easy. | dry, ~0.6 s |
| `vo_ye_taunt_2` | [chuckles] Yeah. | low chuckle, ~0.8 s |
| `vo_ye_taunt_3` | Keep 'em coming. | relaxed swagger, ~0.8 s |
| `vo_ye_hurt_1` | Tch—! | annoyed, ~0.3 s |
| `vo_ye_hurt_2` | [grunts] | low grunt, ~0.35 s |
| `vo_ye_hurt_3` | Ow—! | sharp, ~0.3 s |
| `vo_ye_revive_1` | Thanks. Good timing. | sincere, understated, ~1.0 s |
| `vo_ye_pickup_1` | I'll take that. | casual, ~0.7 s |
| `vo_ye_effort_1` | Hup. | low, ~0.25 s |
| `vo_ye_effort_2` | Hah! | strong, ~0.3 s |
| `vo_ye_effort_3` | Hrah! | double jump, ~0.35 s |

### 2.3 PEACHES (`pe`)
**Voice character:** a young woman, about 20. Sweet, bubbly, energetic: a sunny, upbeat voice with lots of bounce. Cute but not babyish. Fights like it's a game she's winning.

| id | text | delivery |
|---|---|---|
| `vo_pe_kill_1` | Gotcha! | bouncy, ~0.5 s |
| `vo_pe_kill_2` | Yay, got one! | delighted, ~0.9 s |
| `vo_pe_kill_3` | Boop! | playful, ~0.3 s |
| `vo_pe_kill_4` | Sorry, not sorry! | sing-song, light, ~1.0 s |
| `vo_pe_kill_5` | Hehe, bye! | giggly, ~0.7 s |
| `vo_pe_death_1` | Eek—! | squeak, cut off, ~0.4 s |
| `vo_pe_death_2` | Noooo… | falling, ~1.0 s |
| `vo_pe_death_3` | [whimpers] Ow… | soft, ~0.8 s |
| `vo_pe_spawn_1` | I'm baaack! | sing-song, ~0.8 s |
| `vo_pe_spawn_2` | Let's have fun! | sunny, ~0.8 s |
| `vo_pe_spawn_3` | Peaches is here! | proud, bright, ~0.9 s |
| `vo_pe_taunt_1` | Woo-hoo! | celebratory, ~0.7 s |
| `vo_pe_taunt_2` | [giggles] | a happy giggle, ~0.8 s |
| `vo_pe_taunt_3` | I'm on a roll! | excited, ~0.8 s |
| `vo_pe_hurt_1` | Ow! | quick, ~0.3 s |
| `vo_pe_hurt_2` | Eep! | squeak, ~0.25 s |
| `vo_pe_hurt_3` | Hey! | indignant, ~0.3 s |
| `vo_pe_revive_1` | Aww, thank you! | heartfelt, ~0.9 s |
| `vo_pe_pickup_1` | Ooh, shiny! | delighted, ~0.7 s |
| `vo_pe_effort_1` | Hup! | light, ~0.25 s |
| `vo_pe_effort_2` | Hiyah! | cute kiai, ~0.4 s |
| `vo_pe_effort_3` | Wheee! | double jump, ~0.5 s |

### 2.4 PINK (`pk`), also PINK II
**Voice character:** a petite young woman with an anime-style voice. Higher, smaller and lighter than Peaches; breathy, cute, a little shy, but fierce in a fight. Japanese-anime-dub energy, English lines.

| id | text | delivery |
|---|---|---|
| `vo_pk_kill_1` | Got you~! | cute, up-lilt at the end, ~0.6 s |
| `vo_pk_kill_2` | Yatta! | happy shout, ~0.5 s |
| `vo_pk_kill_3` | Hehe, too slow~ | teasing, sweet, ~0.9 s |
| `vo_pk_kill_4` | Did it! | proud, small, ~0.5 s |
| `vo_pk_kill_5` | Pink power! | fierce-cute, ~0.7 s |
| `vo_pk_death_1` | Kyaa—! | anime squeal, cut off, ~0.5 s |
| `vo_pk_death_2` | Uuu… no fair… | pouty, fading, ~1.1 s |
| `vo_pk_death_3` | [whimpers] | small whimper, ~0.7 s |
| `vo_pk_spawn_1` | Pink, ready! | eager, ~0.7 s |
| `vo_pk_spawn_2` | I'll do my best! | determined-cute, ~0.9 s |
| `vo_pk_spawn_3` | Here I come~! | sing-song, ~0.8 s |
| `vo_pk_taunt_1` | [giggles] | a small, bright giggle, ~0.8 s |
| `vo_pk_taunt_2` | Yay~! | cheerful, ~0.5 s |
| `vo_pk_taunt_3` | I'm so cute and strong! | playful, ~1.2 s |
| `vo_pk_hurt_1` | Eep! | tiny squeak, ~0.25 s |
| `vo_pk_hurt_2` | Kya! | sharp, ~0.3 s |
| `vo_pk_hurt_3` | Ow-ow! | quick, ~0.4 s |
| `vo_pk_revive_1` | Thank you so much! | sincere, breathy, ~0.9 s |
| `vo_pk_pickup_1` | Ooh, for me? | delighted, ~0.7 s |
| `vo_pk_effort_1` | Hup! | tiny, ~0.2 s |
| `vo_pk_effort_2` | Hyah! | small kiai, ~0.3 s |
| `vo_pk_effort_3` | Ei! | double jump, ~0.25 s |

### 2.5 GRIM (`gr`, the big bearded brawler)
**Voice character:** a huge man, 40s. A very deep, gravelly, throaty bass: a barrel chest, slow and heavy. Few words, a lot of weight. A warrior who enjoys the fight. Grunts should sound like real exertion from a big body.

| id | text | delivery |
|---|---|---|
| `vo_gr_kill_1` | Crushed. | low, slow, satisfied, ~0.7 s |
| `vo_gr_kill_2` | Stay down. | rumbling, ~0.8 s |
| `vo_gr_kill_3` | [growls] Next. | growl into the word, ~0.9 s |
| `vo_gr_kill_4` | Too small. | amused, deep, ~0.8 s |
| `vo_gr_kill_5` | HAH! | a big barking laugh, ~0.5 s |
| `vo_gr_death_1` | [groans deeply] | a long, falling groan, ~1.2 s |
| `vo_gr_death_2` | Rrgh… | strained, fading, ~0.9 s |
| `vo_gr_death_3` | Not… like this… | heavy, slow, ~1.4 s |
| `vo_gr_spawn_1` | Grim walks again. | ominous, slow, ~1.3 s |
| `vo_gr_spawn_2` | Time to work. | gruff, ~0.8 s |
| `vo_gr_spawn_3` | [growls] Come on. | rumbling, ~0.9 s |
| `vo_gr_taunt_1` | [laughs heartily] | a booming laugh, ~1.2 s |
| `vo_gr_taunt_2` | Is that it? | amused, ~0.8 s |
| `vo_gr_taunt_3` | Bring more. | deep, eager, ~0.7 s |
| `vo_gr_hurt_1` | [grunts] | deep chest grunt, ~0.35 s |
| `vo_gr_hurt_2` | Hrrgh! | throaty, ~0.4 s |
| `vo_gr_hurt_3` | Uff! | the wind knocked out, ~0.3 s |
| `vo_gr_revive_1` | Hm. Thanks, friend. | gruff but sincere, ~1.1 s |
| `vo_gr_pickup_1` | Heh. Good. | low chuckle, ~0.8 s |
| `vo_gr_effort_1` | Hngh! | jump, heavy, ~0.3 s |
| `vo_gr_effort_2` | RAAH! | a huge attack roar, ~0.6 s |
| `vo_gr_effort_3` | Hup! | double jump, deep, ~0.3 s |

### 2.6 MOUSSA (`mo`)
**Voice character:** a strong man, 30s. A deep, warm, resonant baritone: calm, disciplined, noble. A martial artist: measured breath, controlled power. A faint West African accent is welcome if a voice has it; it must stay natural, never a caricature.

| id | text | delivery |
|---|---|---|
| `vo_mo_kill_1` | Done. | calm, final, ~0.4 s |
| `vo_mo_kill_2` | Focus wins. | measured, ~0.8 s |
| `vo_mo_kill_3` | Rest now. | calm, almost kind, ~0.7 s |
| `vo_mo_kill_4` | Clean strike. | proud, ~0.8 s |
| `vo_mo_kill_5` | Hm. Next. | composed, ~0.7 s |
| `vo_mo_death_1` | [exhales sharply] Ugh… | controlled pain, ~0.8 s |
| `vo_mo_death_2` | Not… yet… | strained, fading, ~1.1 s |
| `vo_mo_death_3` | [groans] | low, ~0.9 s |
| `vo_mo_spawn_1` | I am ready. | steady, ~0.7 s |
| `vo_mo_spawn_2` | Breathe. Then fight. | calm, focused, ~1.3 s |
| `vo_mo_spawn_3` | Again. | determined, ~0.5 s |
| `vo_mo_taunt_1` | Patience wins. | serene, ~0.9 s |
| `vo_mo_taunt_2` | [chuckles] Good. | warm, ~0.8 s |
| `vo_mo_taunt_3` | Who is next? | calm challenge, ~0.8 s |
| `vo_mo_hurt_1` | Hnn! | controlled, ~0.3 s |
| `vo_mo_hurt_2` | Ugh! | short, ~0.3 s |
| `vo_mo_hurt_3` | [grunts] | ~0.35 s |
| `vo_mo_revive_1` | Thank you, brother. | warm, sincere, ~1.0 s |
| `vo_mo_pickup_1` | Useful. | approving, ~0.5 s |
| `vo_mo_effort_1` | Hup! | crisp, ~0.25 s |
| `vo_mo_effort_2` | HAI! | martial kiai, ~0.4 s |
| `vo_mo_effort_3` | Hah! | double jump, ~0.3 s |

### 2.7 RELIC (`re`)
**Voice character:** a lean man, 30s. A mid-low, laid-back, slightly raspy voice: a cool, street-smart scavenger-techie with dreadlocks and a backpack full of junk tech. Easygoing swagger, quick wit.

| id | text | delivery |
|---|---|---|
| `vo_re_kill_1` | Scrapped. | cool, ~0.6 s |
| `vo_re_kill_2` | Salvage time. | easy grin, ~0.9 s |
| `vo_re_kill_3` | Out of date. | dry, ~0.8 s |
| `vo_re_kill_4` | Yeah, that worked. | pleased, relaxed, ~0.9 s |
| `vo_re_kill_5` | Clean pull. | satisfied, ~0.7 s |
| `vo_re_death_1` | Ah, man… | resigned, fading, ~0.8 s |
| `vo_re_death_2` | [groans] Ugh— | cut off, ~0.7 s |
| `vo_re_death_3` | System… down… | weak, ~1.1 s |
| `vo_re_spawn_1` | Rebooted. | cool, ~0.6 s |
| `vo_re_spawn_2` | Back online. | easy, ~0.8 s |
| `vo_re_spawn_3` | Let's dig in. | upbeat, ~0.7 s |
| `vo_re_taunt_1` | Old tech, new tricks. | swagger, ~1.2 s |
| `vo_re_taunt_2` | [laughs] Nice. | relaxed laugh, ~0.9 s |
| `vo_re_taunt_3` | Smooth. | one word, cool, ~0.5 s |
| `vo_re_hurt_1` | Ow—! | quick, ~0.3 s |
| `vo_re_hurt_2` | [grunts] | ~0.35 s |
| `vo_re_hurt_3` | Agh! | sharp, ~0.3 s |
| `vo_re_revive_1` | Appreciate it. | sincere, easy, ~0.8 s |
| `vo_re_pickup_1` | Ooh, parts. | delighted tinkerer, ~0.7 s |
| `vo_re_effort_1` | Hup. | light, ~0.25 s |
| `vo_re_effort_2` | Hah! | attack, ~0.3 s |
| `vo_re_effort_3` | Yah! | double jump, ~0.3 s |

### 2.8 R0-H4 (`r0`, the BIG BOY warrior)
**Voice character:** an enormous, muscular warrior. A deep, booming, commanding bass, more battle-cry than Grim's gravel: loud, proud, a gladiator. Shorter words, huge energy.

| id | text | delivery |
|---|---|---|
| `vo_r0_kill_1` | Broken! | booming, ~0.6 s |
| `vo_r0_kill_2` | For glory! | a battle cry, ~0.8 s |
| `vo_r0_kill_3` | Weak! | dismissive roar, ~0.4 s |
| `vo_r0_kill_4` | Another falls! | proud, ~0.9 s |
| `vo_r0_kill_5` | HRAAH! | a victory roar, ~0.6 s |
| `vo_r0_death_1` | [roars in pain] | a huge falling roar, ~1.2 s |
| `vo_r0_death_2` | I… will return… | heavy, defiant, ~1.4 s |
| `vo_r0_death_3` | [groans] | deep, ~0.9 s |
| `vo_r0_spawn_1` | R-zero rises! | commanding, ~1.0 s |
| `vo_r0_spawn_2` | To battle! | a rally cry, ~0.7 s |
| `vo_r0_spawn_3` | Face me! | a challenge, ~0.5 s |
| `vo_r0_taunt_1` | Who else?! | roaring, ~0.6 s |
| `vo_r0_taunt_2` | [laughs loudly] | a booming laugh, ~1.0 s |
| `vo_r0_taunt_3` | Unstoppable! | proud, ~0.9 s |
| `vo_r0_hurt_1` | Rrgh! | ~0.35 s |
| `vo_r0_hurt_2` | Hunh! | heavy grunt, ~0.3 s |
| `vo_r0_hurt_3` | [grunts] | ~0.35 s |
| `vo_r0_revive_1` | You have my thanks! | loud, honourable, ~1.0 s |
| `vo_r0_pickup_1` | Mine! | eager, ~0.4 s |
| `vo_r0_effort_1` | HUP! | heavy jump, ~0.3 s |
| `vo_r0_effort_2` | RAAAH! | a huge swing, ~0.6 s |
| `vo_r0_effort_3` | Hah! | double jump, ~0.3 s |

### 2.9 ROBOTHEAD (`rh`)
**Voice character:** a friendly little robot. A light, bright synthetic voice: clipped, cheerful, slightly sing-song. Use a clean, youngish ElevenLabs voice; the script then adds a robot treatment (bit-reduce, a light ring-mod, formant up). The grunt slots use ElevenLabs **Sound Effects** (`/v1/sound-generation`) for chirps and servo blips instead of TTS. Keep it "beep boop but stylish" (Colin, build 801), not kazoo / BRRR.

| id | text / prompt | delivery |
|---|---|---|
| `vo_rh_kill_1` | Target eliminated. | crisp, proud, ~1.1 s |
| `vo_rh_kill_2` | Beep-boop! Got you. | cheerful, ~1.0 s |
| `vo_rh_kill_3` | Calculated. | smug-cute, ~0.7 s |
| `vo_rh_kill_4` | Error: you lose. | playful, ~1.0 s |
| `vo_rh_kill_5` | Deleted! | bright, ~0.5 s |
| `vo_rh_death_1` | SFX: "small robot power-down whine with a falling pitch and three soft beeps" | ~1.2 s |
| `vo_rh_death_2` | Sys-tem… fail-ure… | slowing down, pitch dropping, ~1.4 s |
| `vo_rh_death_3` | SFX: "cute robot sad descending bleep" | ~0.8 s |
| `vo_rh_spawn_1` | Booting up! | bright, ~0.7 s |
| `vo_rh_spawn_2` | Online and ready. | cheerful, ~0.9 s |
| `vo_rh_spawn_3` | Hello, world! | cute, ~0.8 s |
| `vo_rh_taunt_1` | SFX: "happy little robot chirp melody, three rising beeps" | ~0.8 s |
| `vo_rh_taunt_2` | Ha. Ha. Ha. | deadpan robot laugh, ~1.0 s |
| `vo_rh_taunt_3` | Victory dance: engaged! | upbeat, ~1.3 s |
| `vo_rh_hurt_1` | SFX: "short robot glitch bleep, hurt" | ~0.3 s |
| `vo_rh_hurt_2` | SFX: "quick metallic servo zap with a squeak" | ~0.3 s |
| `vo_rh_hurt_3` | Ouch-dot-exe! | quick, ~0.7 s |
| `vo_rh_revive_1` | Reboot complete. Thank you! | grateful, ~1.4 s |
| `vo_rh_pickup_1` | Ooh! Upgrade! | excited, ~0.8 s |
| `vo_rh_effort_1` | SFX: "tiny robot servo whir up, jump" | ~0.25 s |
| `vo_rh_effort_2` | SFX: "short robot effort beep with a servo snap" | ~0.3 s |
| `vo_rh_effort_3` | SFX: "rising robot boost blip" | ~0.3 s |

### 2.10 ROACH (`ro`, a faceless insectoid mech)
**Voice character:** no human voice. A clicking, chittering insect-machine: mandible clicks, hydraulic hisses, a low buzzing drone. Mostly ElevenLabs **Sound Effects**. The few "words" are a heavily processed, low, whispery voice (the script adds a ring-mod and a chitter layer), so it reads as alien and machine.

| id | text / prompt | delivery |
|---|---|---|
| `vo_ro_kill_1` | SFX: "insect mech chittering triumph, rapid mandible clicks" | ~0.8 s |
| `vo_ro_kill_2` | Consumed. | low, hissing whisper, ~0.8 s |
| `vo_ro_kill_3` | SFX: "mechanical insect hiss and click burst" | ~0.6 s |
| `vo_ro_kill_4` | Swarm wins. | whispered, layered, ~0.9 s |
| `vo_ro_kill_5` | SFX: "robotic cicada buzz rising" | ~0.8 s |
| `vo_ro_death_1` | SFX: "mechanical insect death screech fading into sparking clicks" | ~1.3 s |
| `vo_ro_death_2` | SFX: "hydraulic hiss collapse, servo grinding down" | ~1.2 s |
| `vo_ro_death_3` | SFX: "insect robot shriek, short" | ~0.6 s |
| `vo_ro_spawn_1` | SFX: "insect mech awakening, clicking and hydraulic hiss" | ~1.0 s |
| `vo_ro_spawn_2` | The hive wakes. | whisper, ominous, ~1.0 s |
| `vo_ro_spawn_3` | SFX: "rapid mandible clicking, alert" | ~0.6 s |
| `vo_ro_taunt_1` | SFX: "insect chittering laugh, rhythmic clicks" | ~1.0 s |
| `vo_ro_taunt_2` | SFX: "metallic wing buzz flourish" | ~0.8 s |
| `vo_ro_taunt_3` | Skrrrtch. | rasping chitter word, ~0.7 s |
| `vo_ro_hurt_1` | SFX: "short insect squeal, metallic" | ~0.3 s |
| `vo_ro_hurt_2` | SFX: "sharp hydraulic hiss" | ~0.3 s |
| `vo_ro_hurt_3` | SFX: "angry click burst" | ~0.3 s |
| `vo_ro_revive_1` | SFX: "grateful soft chirr and clicks" | ~0.8 s |
| `vo_ro_pickup_1` | SFX: "curious insect clicking, rising" | ~0.6 s |
| `vo_ro_effort_1` | SFX: "quick servo leg hop, hydraulic" | ~0.25 s |
| `vo_ro_effort_2` | SFX: "aggressive mandible snap" | ~0.3 s |
| `vo_ro_effort_3` | SFX: "wing buzz burst" | ~0.35 s |

---

## 3. Totals
- Announcer: 32 lines (7 kill callouts, 9 match flow, 8 ROBUGS, 6 rarity, 2 level up).
- Heroes: 10 heroes × 22 = 220 lines. ROBOTHEAD and ROACH use Sound Effects for the non-verbal ones (~25 prompts).
- About 252 clips. At ~1 s each that is ~4,000 characters of TTS plus ~25 SFX generations: a small job on any paid ElevenLabs tier.

## 4. Step 2 (when the key is in)
- `tools/vo_eleven.py`: parses this file's tables. The voice ids go in `tools/vo_voices.json` (Colin picks a voice per hero and the announcer).
- Per line: TTS (or sound-generation for `SFX:`), then trim silence, then a robot / insect treatment where marked, then loudness-normalise (EBU R128, −16 LUFS integrated for heroes, −14 for the announcer, true peak −1.5 dB). Output: mono 44.1 kHz ~64 kbps mp3, `audio/<id>.mp3`.
- Wiring:
  - `ann_*` keep their ids and hooks (12b KFW).
  - The new announcer events are hooked at `sfxReadyGo`, `rbgWave` / `rbgOver`, 08c crate reveal and 08d LEVEL UP.
  - Heroes: `def.vo` plus the `vo_<key>_<slot>` lookup in `voicePlay`, falling back to today's sets.
  - The Piper `kv_*` files stay only as a fallback until each hero's files exist.
- Perf AUDIO gets a VO AUDITION button that steps through every line of the current hero (and the announcer) with the line id on the label. Plus a VO switch: ELEVENLABS / PIPER-RECORDED (old), for A/B.

## 5. How to choose voices (Colin)

**Model:** every spoken line uses **eleven_v3**, ElevenLabs' newest and most expressive TTS model (it reads the [audio tags] and the delivery direction). The wordless robot / insect sounds use ElevenLabs **Sound Effects**. **No pitch shifting:** each voice plays as ElevenLabs renders it. The only post treatment is the character's own: the announcer's arena echo, ROBOTHEAD's robot filter and ROACH's insect filter.

**To swap a voice:**
1. Find a voice: your **My Voices**, or any voice in the ElevenLabs **Voice Library**. A library voice's id works directly (it doesn't have to be added to the account).
2. Send its **name or voice_id** for the hero.
3. It gets re-rendered: the `voice_id` in `tools/vo_voices.json` is changed, then `python3 -I tools/vo_eleven.py <cache> --only <key> --force` regenerates just that hero's 22 lines (or the announcer's 32).

**Current voices:**
| key | who | voice | voice_id |
|---|---|---|---|
| `ann` | ANNOUNCER | Jerry B. – Dark Villain & Cinematic (+ arena echo) | `NxGA8X3YhTrnf3TRQf6Q` |
| `cy` | CYANIDE | Sarah – Mature, Reassuring, Confident | `EXAVITQu4vr4xnSDxMaL` |
| `ye` | YELLOW | Matilda – Knowledgable, Professional | `XrExE9yKIg1WjnnlVkGX` |
| `pe` | PEACHES | Laura – Enthusiast, Quirky Attitude | `FGY2WhTYpPnrIDTdsKH5` |
| `pk` | PINK / PINK II | Jessica – Playful, Bright, Warm (auditions below) | `cgSgspJ2msm6clMCkdW9` |
| `gr` | GRIM | James – Deep, Raspy and Grim | `jtE6dbPUTt2kchN89Uej` |
| `mo` | MOUSSA | Brian – Deep, Resonant and Comforting | `nPczCjzI2devNBz1zQrb` |
| `re` | RELIC | Callum – Husky Trickster | `N2lVS1w4EtoT3dr4eOWO` |
| `r0` | R0-H4 | Harry – Fierce Warrior | `SOYHLrjzK2X1ezoPC6cr` |
| `rh` | ROBOTHEAD | Liam – Energetic (+ robot filter) | `TX3LPaxmHKxFdv7VOQHJ` |
| `ro` | ROACH | Gideon – Rugged, Gravelly (+ insect filter, whispered) | `q1h5HGdnfVxp4TXTJRNN` |

**PINK auditions** (`audio/vo_audition/pink_<voice>.mp3`): the same line in each voice, "Pink, ready! Hehe, too slow~ (giggle) Yatta! Kyaa!". They are the first entries in perf AUDIO > VO AUDITION while PINK is the hero.
| file | voice (Voice Library) | voice_id |
|---|---|---|
| `pink_valf` | Valf – High-Pitched, Cute Anime | `XvLoeRMiL61xTijlXYxl` |
| `pink_aerisita` | Aerisita – Bubbly, Feminine and Outgoing ("perfect for anime, video games") | `vGQNBgLaiM3EdZtxIiuY` |
| `pink_ayla` | Ayla – Bubbly, Cute & Expressive | `b8JMPeNuVrqqWExQc8e9` |
| `pink_jessica` | Jessica (current, now without the +2 st shift) | `cgSgspJ2msm6clMCkdW9` |
