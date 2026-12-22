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

**NO SELF-NAMING, NO THIRD PERSON (Colin, every hero: "she never speaks in the third person, she never says her own name. I absolutely hate that."):** no hero ever says their own name or refers to themselves in the third person ("Cyan's in the house!", "Pink wins!", "Grim walks again." are out). Say "I" / "I'm" or drop the subject ("I'm in! Let's go!", "I win~!", "I walk again."). The announcer may say hero names; heroes may name OTHER heroes.

**NEVER THREE BEATS (Colin, the standard for every hero; revised after 1057):** two SHORT beats are fine ("Don't cry, it's just a game~", "Hm. Next.", "Sorry~ not sorry!"). If one part is a full sentence, the line is that one sentence only ("Aww, did that hurt?", not "Aww, did that hurt? My bad~"). So: at most two short beats, or one full sentence, never three.
- A laugh counts as one beat ("Ha. Ha. Ha.").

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
| `ann_choose_1` | Who's your daddy? | huge, hyped arcade announcer shout, ~1.3 s (THE PICK, build 1409+: copied to vo_an_choose.mp3 for the WHO'S YOUR DADDY? screen; before: "Choose your baddie" / "Choose your fighter") |
| `ann_choose_2` | Who's your daddy? | booming, drawn-out and dramatic, ~1.5 s |
| `ann_choose_3` | Who's your daddy? | excited, punchy and fast, ~1.1 s |
| `ann_hub_1` | Home is where the havoc is. | warm but swaggering arcade announcer, a sly welcome home, ~1.8 s (THE HUB GREETING, build 1783: the Construct, every hero for now -- 06 HUBG) |
| `ann_hub_2` | Daddy's home. | big, smug arcade announcer, a slow swaggering welcome, ~1.4 s (HUB GREETING #2, build 1800) |
| `ann_last_2` | One left! | tense, urgent, ~0.7 s |

### 1.3 ROBUGS waves (05p_robugs: `rbgWave` toasts "WAVE n" / "WAVE n CLEARED" / boss "A ROBOT IS COMING", `rbgOver`)
| id | text | delivery |
|---|---|---|
| `ann_rb_start_1` | Hold the beacon! | urgent command, ~1.4 s |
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

### 2.1 CYANIDE (`cy`), the heroine (voice: "CYANIDE - CYAN astro (designed)" = cyan_astro_2, the scrappy bold tomboy; Colin's pick, rendered build 1098). LIVE SET = Colin's quip picks (build 1101): blunt deadpan trash talk + a few clever ones; per-hero pool sizes in 06 `VO_HCNT`. Earlier: script re-toned for a heroic, cheeky anime lead: the sultry lines are swapped ("honey", "sugar", "Don't keep me waiting", the dry "Pity.")
**Voice character (Colin, round 3: "the female equivalent of Astro Boy"):** the MAIN heroine, the best voice in the game. A bright, youthful anime-hero girl in her late teens: scrappy, bold, tomboyish, a confident grin in every line, quick and punchy, a bit of grit in her laugh. Earnest and brave, cheeky rather than sultry; a hero having fun in a fight. (Qualities only; no imitation of any real performer.) The earlier cool-heroine direction ("swagger of a retro action heroine") is retired.

| id | text | delivery |
|---|---|---|
| `vo_cy_kill_1` | You fell over really well. | mock-polite, impressed, ~0.85 s |
| `vo_cy_kill_2` | BONK! Nap time. | gleeful, ~0.9 s |
| `vo_cy_kill_3` | Lag excuse incoming. | smart-alec, quick, ~0.9 s |
| `vo_cy_kill_4` | Oops. Was that your face? | fake-innocent, ~1.1 s |
| `vo_cy_kill_5` | Gotcha! Don't tell your mom. | cheeky, ~1.2 s |
| `vo_cy_kill_6` | Beep boop. You lose. | deadpan robot voice, flat, ~1.0 s |
| `vo_cy_kill_7` | Too slow! | cheeky, punchy, ~0.6 s |
| `vo_cy_kill_8` | Lights out! | punchy, triumphant, ~0.7 s |
| `vo_cy_kill_9` | Respawn's that way. | deadpan, helpful, ~0.9 s |
| `vo_cy_death_1` | [gasps] Oh, no you didn't- | indignant, cut off, ~1.0 s |
| `vo_cy_death_2` | Nngh... not fair! | fading, indignant, ~1.0 s |
| `vo_cy_death_3` | [groans] | a falling groan, ~0.9 s |
| `vo_cy_spawn_1` | I'm in! Let's go! | big, heroic shout, ~1.1 s |
| `vo_cy_spawn_2` | Did you miss me? Be honest. | cheeky, ~0.85 s |
| `vo_cy_spawn_3` | Round two! I brought snacks. | fired up, ~0.85 s |
| `vo_cy_spawn_4` | I'm back. Nobody touch my stuff. | bossy, bright, ~0.85 s |
| `vo_cy_taunt_1` | Is this the tutorial? | innocent, fake-confused, ~1.0 s |
| `vo_cy_taunt_2` | You're really bad at this. | deadpan, flat, matter-of-fact, ~0.85 s |
| `vo_cy_taunt_3` | Man, you're terrible. | deadpan, flat, a little bored, ~0.9 s |
| `vo_cy_taunt_4` | This is easy. | deadpan, flat, bored, ~0.7 s |
| `vo_cy_taunt_5` | Wow. Just... wow. | deadpan, flat, unimpressed, ~0.85 s |
| `vo_cy_taunt_6` | Are you even trying? | deadpan, flat, matter-of-fact, ~0.9 s |
| `vo_cy_taunt_7` | That was sad. | deadpan, flat, bored, ~0.7 s |
| `vo_cy_taunt_8` | You okay over there? | deadpan, flat, mock-concerned, ~0.9 s |
| `vo_cy_taunt_9` | I've seen toasters dodge better. | cheeky, ~0.85 s |
| `vo_cy_taunt_10` | Not even using my good hand. | smug, casual, ~1.1 s |
| `vo_cy_taunt_11` | You fight like a shopping cart. | playful, ~0.85 s |
| `vo_cy_taunt_12` | Try the other buttons! | helpful, cheeky, ~0.9 s |
| `vo_cy_hurt_1` | [grunts] Hey! | short, ~0.4 s |
| `vo_cy_hurt_2` | Ow! Rude! | indignant, ~0.7 s |
| `vo_cy_hurt_3` | Hnn! | clenched, ~0.3 s |
| `vo_cy_hurt_4` | Hey! I was posing! | indignant, quick, ~0.9 s |
| `vo_cy_hurt_5` | Ow, my everything! | whiny, quick, ~0.8 s |
| `vo_cy_revive_1` | Thanks! I owe you a sandwich. | sunny, grateful, ~0.85 s |
| `vo_cy_revive_2` | You're my favorite. Don't tell anyone. | warm, sly, ~0.85 s |
| `vo_cy_pickup_1` | Ooh! Mine now. | delighted, greedy, ~0.8 s |
| `vo_cy_pickup_2` | Finders keepers! | gleeful, ~0.7 s |
| `vo_cy_pickup_3` | Shiny! Is it edible? | delighted, curious, ~0.9 s |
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
| `vo_ye_spawn_1` | Let's work. | businesslike, ~1.1 s |
| `vo_ye_spawn_2` | Back on it. | steady, ~0.6 s |
| `vo_ye_spawn_3` | Here we go again. | wry, ~0.9 s |
| `vo_ye_taunt_1` | Too easy. | dry, ~0.6 s |
| `vo_ye_taunt_2` | [chuckles] Yeah. | low chuckle, ~0.8 s |
| `vo_ye_taunt_3` | Keep 'em coming. | relaxed swagger, ~0.8 s |
| `vo_ye_hurt_1` | Tch—! | annoyed, ~0.3 s |
| `vo_ye_hurt_2` | [grunts] | low grunt, ~0.35 s |
| `vo_ye_hurt_3` | Ow—! | sharp, ~0.3 s |
| `vo_ye_revive_1` | Good timing. | sincere, understated, ~1.0 s |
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
| `vo_pe_spawn_3` | Ta-da! I'm here! | proud, bright, ~0.9 s |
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
| `vo_pk_kill_5` | Cuteness power! | fierce-cute, ~0.7 s |
| `vo_pk_death_1` | Kyaa—! | anime squeal, cut off, ~0.5 s |
| `vo_pk_death_2` | Uuu… no fair… | pouty, fading, ~1.1 s |
| `vo_pk_death_3` | [whimpers] | small whimper, ~0.7 s |
| `vo_pk_spawn_1` | I'm ready~! | eager, ~0.7 s |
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
| `vo_gr_spawn_1` | I walk again. | ominous, slow, ~1.3 s |
| `vo_gr_spawn_2` | Time to work. | gruff, ~0.8 s |
| `vo_gr_spawn_3` | [growls] Come on. | rumbling, ~0.9 s |
| `vo_gr_taunt_1` | [laughs heartily] | a booming laugh, ~1.2 s |
| `vo_gr_taunt_2` | Is that it? | amused, ~0.8 s |
| `vo_gr_taunt_3` | Bring more. | deep, eager, ~0.7 s |
| `vo_gr_hurt_1` | [grunts] | deep chest grunt, ~0.35 s |
| `vo_gr_hurt_2` | Hrrgh! | throaty, ~0.4 s |
| `vo_gr_hurt_3` | Uff! | the wind knocked out, ~0.3 s |
| `vo_gr_revive_1` | Thanks, friend. | gruff but sincere, ~1.1 s |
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
| `vo_mo_spawn_2` | Breathe. | calm, focused, ~1.3 s |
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

### 2.7 RELIC (`re`), the ancient wanderer (rendered in relic_spry_2, saved as "CYANIDE - RELIC spry (designed)")
**Voice character (Colin):** a REALLY old man, with long grey dreads and beard: a wise, eccentric elder. A weird, distinctive old-man voice, aged and gravelly or reedy, with a peculiar cadence. Unhurried, amused by everything, a little unhinged. His lines are cryptic zen: mystic, sage-like wisdom that's slightly off. Auditions: section 5, "RELIC casting".

| id | text | delivery |
|---|---|---|
| `vo_re_kill_1` | The river does not ask. | slow, serene, ~1.2 s |
| `vo_re_kill_2` | Even the mountain falls. | quiet certainty, ~1.2 s |
| `vo_re_kill_3` | You were never here. | soft, eerie, ~1.1 s |
| `vo_re_kill_4` | Breathe... and gone. | a slow exhale between, ~1.2 s |
| `vo_re_kill_5` | Hm. Dust. | dry, unbothered, ~0.8 s |
| `vo_re_death_1` | [exhales] Ahh... the wheel turns. | content, fading, ~1.5 s |
| `vo_re_death_2` | [chuckles weakly] At last. | amused, fading, ~1.2 s |
| `vo_re_death_3` | [groans] Hmmm... | a long, old groan, ~1.0 s |
| `vo_re_spawn_1` | I have been here before. | knowing, ~1.2 s |
| `vo_re_spawn_2` | The tea is still warm. | pleased, odd, ~1.1 s |
| `vo_re_spawn_3` | Hm. Again, the dream. | drowsy wonder, ~1.2 s |
| `vo_re_taunt_1` | The leaf forgives the wind. | gentle, sage, ~1.3 s |
| `vo_re_taunt_2` | [cackles] Ohh, delightful. | an old man's cackle, ~1.3 s |
| `vo_re_taunt_3` | Sit. Unlearn. | stern, then amused, ~1.0 s |
| `vo_re_hurt_1` | [grunts] Hm! | short, old, ~0.4 s |
| `vo_re_hurt_2` | Ooh-! | surprised, ~0.3 s |
| `vo_re_hurt_3` | Hff! | breath knocked out, ~0.3 s |
| `vo_re_revive_1` | The wheel says thank you. | warm, odd, ~1.2 s |
| `vo_re_pickup_1` | Ah. A gift from nowhere. | delighted, ~1.2 s |
| `vo_re_effort_1` | Hup. | light, old, ~0.25 s |
| `vo_re_effort_2` | Hah! | sharp, ~0.3 s |
| `vo_re_effort_3` | Hoo! | a reedy whoop, double jump, ~0.35 s |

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
| `vo_r0_spawn_1` | I rise again! | commanding, ~1.0 s |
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
| `vo_rh_kill_2` | Beep-boop! | cheerful, ~1.0 s |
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
| `vo_rh_revive_1` | Reboot complete! | grateful, ~1.4 s |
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

### 2.11 RODEO (`rd`), the cowgirl (voice: Allison, Voice Library, a young Southern cowgirl; Colin: "a Southern belle / Daisy-Duke cowgirl, twangy, playful, confident, a Yeehaw for sure")
Per-hero pools (06 `VO_HCNT`): kill 7, spawn 4, taunt 6. She never says her own name or speaks in the third person.

| id | text / prompt | delivery |
|---|---|---|
| `vo_rd_kill_1` | Yeehaw! | whooping holler, ~0.6 s |
| `vo_rd_kill_2` | Yee-haw, that's a bullseye! | delighted, ~1.3 s |
| `vo_rd_kill_3` | Wrangled ya! | sassy, ~0.6 s |
| `vo_rd_kill_4` | Down ya go, sugar. | sweet and sly, ~0.9 s |
| `vo_rd_kill_5` | Well, butter my biscuit! | tickled, ~1.1 s |
| `vo_rd_kill_6` | Hogtied and done. | proud, ~0.9 s |
| `vo_rd_kill_7` | Shoulda stayed in the barn! | teasing, ~1.1 s |
| `vo_rd_death_1` | Aw, shoot—! | cut off, ~0.6 s |
| `vo_rd_death_2` | Thrown clean off my horse… | fading, wry, ~1.3 s |
| `vo_rd_death_3` | [groans] Dang it… | pained, ~0.9 s |
| `vo_rd_spawn_1` | Giddy up! | bright holler, ~0.6 s |
| `vo_rd_spawn_2` | Saddle up, partner! | confident, ~0.9 s |
| `vo_rd_spawn_3` | Ride 'em out! | rallying, ~0.7 s |
| `vo_rd_spawn_4` | Let's wrangle 'em up! | eager, ~0.9 s |
| `vo_rd_taunt_1` | Hold yer horses! | playful, ~0.8 s |
| `vo_rd_taunt_2` | That's a heap o' trouble, darlin'. | sly drawl, ~1.4 s |
| `vo_rd_taunt_3` | Well, bless your heart. | sugary-mean, ~1.1 s |
| `vo_rd_taunt_4` | [laughs] Too slow, cowpoke! | playful, ~1.2 s |
| `vo_rd_taunt_5` | This town ain't big enough for the both of us. | mock-serious, ~2.0 s |
| `vo_rd_taunt_6` | Y'all ain't ready for me. | confident, ~1.1 s |
| `vo_rd_hurt_1` | Ow, dang! | sharp, ~0.4 s |
| `vo_rd_hurt_2` | Yowch! | quick, ~0.3 s |
| `vo_rd_hurt_3` | Whoa there! | startled, ~0.5 s |
| `vo_rd_revive_1` | Much obliged, partner! | warm, ~0.9 s |
| `vo_rd_pickup_1` | Well, ain't that a treat! | tickled, ~1.0 s |
| `vo_rd_effort_1` | Hyah! | jump, ~0.25 s |
| `vo_rd_effort_2` | Yah! | attack, ~0.3 s |
| `vo_rd_effort_3` | Whoo! | double jump, ~0.3 s |

### 2.12 HAVOC (`hv`), the armoured, masked heroine (voice: Juliet, Voice Library, dark villain; cool, clipped, menacing tactical lines, never cute, never shouting)
Per-hero pools (06 `VO_HCNT`): kill 7, spawn 4, taunt 6. She never says her own name or speaks in the third person.

| id | text / prompt | delivery |
|---|---|---|
| `vo_hv_kill_1` | Target down. | flat, clipped, ~0.7 s |
| `vo_hv_kill_2` | Eliminated. | cold, ~0.7 s |
| `vo_hv_kill_3` | Clean. | quiet, ~0.5 s |
| `vo_hv_kill_4` | You were never a threat. | cold contempt, ~1.2 s |
| `vo_hv_kill_5` | Next. | bored, ~0.4 s |
| `vo_hv_kill_6` | Kill confirmed. | clipped report, ~0.8 s |
| `vo_hv_kill_7` | Stay down. | low, menacing, ~0.6 s |
| `vo_hv_death_1` | Compromised… | strained, ~1.0 s |
| `vo_hv_death_2` | Not… finished. | pained, defiant, ~1.0 s |
| `vo_hv_death_3` | [grunts] Armor's breached. | pained, ~1.0 s |
| `vo_hv_spawn_1` | Weapons hot. | calm, ready, ~0.7 s |
| `vo_hv_spawn_2` | Moving in. | low, focused, ~0.6 s |
| `vo_hv_spawn_3` | Online. Hunting. | cold, ~0.9 s |
| `vo_hv_spawn_4` | Let's make this quick. | cool, ~0.9 s |
| `vo_hv_taunt_1` | Run. It won't help. | menacing, slow, ~1.2 s |
| `vo_hv_taunt_2` | I see you. | whisper-cold, ~0.6 s |
| `vo_hv_taunt_3` | You're outmatched. | flat, ~0.8 s |
| `vo_hv_taunt_4` | Fear is the right call. | quiet menace, ~1.1 s |
| `vo_hv_taunt_5` | Is that all? | unimpressed, ~0.7 s |
| `vo_hv_taunt_6` | Pathetic. | disdainful, ~0.6 s |
| `vo_hv_hurt_1` | Tch. | sharp, irritated, ~0.3 s |
| `vo_hv_hurt_2` | Hit. | clipped report, ~0.3 s |
| `vo_hv_hurt_3` | Ngh. | short grunt, ~0.3 s |
| `vo_hv_revive_1` | Back in it. Thanks. | curt, ~0.9 s |
| `vo_hv_pickup_1` | Useful. | cool, ~0.5 s |
| `vo_hv_effort_1` | Hup. | jump, ~0.25 s |
| `vo_hv_effort_2` | Hah! | attack, ~0.3 s |
| `vo_hv_effort_3` | Hngh. | double jump, ~0.3 s |

### 2.13 BUG (`bg`), the bee-girl (voice: Lulu Lolipop, Voice Library, high-pitched and bubbly; buzzy, little bee puns)
Per-hero pools (06 `VO_HCNT`): kill 7, spawn 4, taunt 6. She never says her own name or speaks in the third person.

| id | text / prompt | delivery |
|---|---|---|
| `vo_bg_kill_1` | Buzz off! | cheeky, ~0.6 s |
| `vo_bg_kill_2` | Bee-utiful! | delighted, ~0.7 s |
| `vo_bg_kill_3` | That stings, huh? | teasing, ~0.9 s |
| `vo_bg_kill_4` | Un-bee-lievable! | gleeful, ~0.9 s |
| `vo_bg_kill_5` | That's how I bee! | bouncy, ~0.9 s |
| `vo_bg_kill_6` | Bzzzt! Gotcha! | buzzy, ~0.9 s |
| `vo_bg_kill_7` | Sweet as honey! | sing-song, ~0.9 s |
| `vo_bg_death_1` | Bzz… ow… | fading, ~0.9 s |
| `vo_bg_death_2` | My wings—! | cut off, ~0.6 s |
| `vo_bg_death_3` | Aww, bee-trayed… | pouty, fading, ~1.1 s |
| `vo_bg_spawn_1` | Ready to bee-gin! | eager, ~0.9 s |
| `vo_bg_spawn_2` | Let's buzz! | bright, ~0.6 s |
| `vo_bg_spawn_3` | Time to bring the sting! | bold-cute, ~1.1 s |
| `vo_bg_spawn_4` | Hive five, let's go! | bouncy, ~1.0 s |
| `vo_bg_taunt_1` | Mind your own beeswax! | sassy, ~1.1 s |
| `vo_bg_taunt_2` | [giggles] Bzz bzz! | playful, ~0.9 s |
| `vo_bg_taunt_3` | I'm the bee's knees! | proud, ~1.0 s |
| `vo_bg_taunt_4` | You're un-bee-lievably slow! | teasing, ~1.3 s |
| `vo_bg_taunt_5` | Float like a butterfly, sting like me! | sing-song, ~1.7 s |
| `vo_bg_taunt_6` | Catch me if you can! | playful, ~1.0 s |
| `vo_bg_hurt_1` | Eek! | tiny squeak, ~0.3 s |
| `vo_bg_hurt_2` | Ow, rude! | sharp, ~0.4 s |
| `vo_bg_hurt_3` | Bzzt! | startled buzz, ~0.3 s |
| `vo_bg_revive_1` | Thanks, honey! | sweet, ~0.7 s |
| `vo_bg_pickup_1` | Ooh, sweet nectar! | delighted, ~0.9 s |
| `vo_bg_effort_1` | Hup! | jump, ~0.25 s |
| `vo_bg_effort_2` | Hah! | attack, ~0.3 s |
| `vo_bg_effort_3` | Yip! | double jump, ~0.4 s |

---

### 2.14 KURO (`ku`): PROPOSED, NOT RECORDED (voice: Emily E., Voice Library; Colin's pick)
**PROPOSED: nothing below is recorded or in the game until Colin says yes.** (The ids have no backticks on purpose, so tools/vo_eleven.py skips these rows. On a yes: add the backticks, record, then wire `ku` in 06 `VO_HERO` / `VO_HCNT` / `VO_TIER` and drop the door-only key in 12zp_doorlines.)
**Voice character:** dry, bored, few words. She would rather be at home. She talks about the situation or herself: never her own name, never at the player, never three beats.
Per-hero pools: kill 7, spawn 4, taunt 6, pickup 2, plus `low` 2 (NEW: no hero has low-health lines today, so it needs a small hook) and 4 T1 reacts. `spawn` is also what the select screen says. The `hurt` and `effort` lines would replace the quiet grunts she has now; they can be left out.
35 lines, 554 characters of speech, about 1700 with the direction tags.

| id | text | delivery |
|---|---|---|
| vo_ku_kill_1 | That's one. | flat, ~0.8 s |
| vo_ku_kill_2 | Well. That's done. | mildly relieved, ~1.4 s |
| vo_ku_kill_3 | That looked expensive. | dry, ~1.3 s |
| vo_ku_kill_4 | I barely moved. | bored, ~1.0 s |
| vo_ku_kill_5 | Somebody will sweep that up. | indifferent, ~1.6 s |
| vo_ku_kill_6 | Shame about the jacket. | faintly sorry, ~1.3 s |
| vo_ku_kill_7 | And now it's quiet. | content, ~1.3 s |
| vo_ku_death_1 | Oh. Great. | weak, deadpan, ~1.2 s |
| vo_ku_death_2 | There goes my evening… | fading, ~1.4 s |
| vo_ku_death_3 | [exhales] Typical… | fading, ~1.2 s |
| vo_ku_spawn_1 | Fine. I'll go. | resigned, ~1.3 s |
| vo_ku_spawn_2 | Let's get it over with. | bored, ~1.3 s |
| vo_ku_spawn_3 | I was comfortable. | mildly put out, ~1.2 s |
| vo_ku_spawn_4 | Okay. I'm up. | sleepy, ~1.2 s |
| vo_ku_taunt_1 | I could be asleep right now. | bored, ~1.5 s |
| vo_ku_taunt_2 | This is my excited face. | deadpan, ~1.4 s |
| vo_ku_taunt_3 | I've seen scarier laundry. | unimpressed, ~1.5 s |
| vo_ku_taunt_4 | So this is the hard part. | doubtful, ~1.4 s |
| vo_ku_taunt_5 | Loud bunch. | mildly annoyed, ~0.9 s |
| vo_ku_taunt_6 | I've had worse Tuesdays. | dry, ~1.4 s |
| vo_ku_hurt_1 | Ow. | flat, ~0.4 s |
| vo_ku_hurt_2 | Tch. | annoyed, ~0.3 s |
| vo_ku_hurt_3 | [grunts] Rude. | under the breath, ~0.7 s |
| vo_ku_low_1 | That's a lot of blood. | mildly interested, ~1.4 s |
| vo_ku_low_2 | I should probably sit down. | tired, ~1.5 s |
| vo_ku_revive_1 | Thanks. I was nearly asleep. | dry, a little warm, ~1.7 s |
| vo_ku_pickup_1 | Don't mind if I do. | casual, ~1.1 s |
| vo_ku_pickup_2 | Free is free. | shrugging, ~1.0 s |
| vo_ku_effort_1 | Hup. | jump, ~0.25 s |
| vo_ku_effort_2 | Hah. | attack, ~0.3 s |
| vo_ku_effort_3 | Hngh. | double jump, ~0.3 s |
| vo_ku_t1_1 | Okay. | under the breath, ~0.5 s |
| vo_ku_t1_2 | Next. | under the breath, ~0.4 s |
| vo_ku_t1_3 | Huh. | faintly surprised, ~0.4 s |
| vo_ku_t1_4 | Done. | under the breath, ~0.4 s |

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
| `cy` | CYANIDE | CYANIDE - CYAN astro (designed): Voice Design cyan_astro_2, the scrappy bold tomboy anime lead (Colin's pick), rendered with the energy tags + polish. Fallback: "CYANIDE - CYAN v2 (designed)" `wRKP3POrLEU9jrwsJfD7` | `aHv2gyX5lFxHPtoZaq0y` |
| `ye` | YELLOW | Matilda – Knowledgable, Professional | `XrExE9yKIg1WjnnlVkGX` |
| `pe` | PEACHES | Laura – Enthusiast, Quirky Attitude | `FGY2WhTYpPnrIDTdsKH5` |
| `pk` | PINK / PINK II | Aerisita – Bubbly, Feminine and Outgoing (Voice Library; Colin's pick from the auditions) | `vGQNBgLaiM3EdZtxIiuY` |
| `gr` | GRIM | James – Deep, Raspy and Grim | `jtE6dbPUTt2kchN89Uej` |
| `mo` | MOUSSA | LaSean Pickens (Voice Library), Colin's pick "final_6": creative stability 0.0, speed 0.92, tag [warm, thoughtful] (vo_voices.json `speed` / `tag`). (The account copy "CYANIDE - MOUSSA (designed)" was deleted on Colin's choice to free a slot for CYAN astro) | `bQxW1c7YCr6VQgQhw8KX` |
| `re` | RELIC | CYANIDE - RELIC spry (designed): Voice Design relic_spry_2 (the jolly booming elder), Colin's pick for now; his zen script is rendered in it. (The earlier "CYANIDE - RELIC (designed)" was deleted on Colin's approval to free a voice slot) | `GV5Wz3bf0ocYOg52kImx` |
| `r0` | R0-H4 | Harry – Fierce Warrior | `SOYHLrjzK2X1ezoPC6cr` |
| `rh` | ROBOTHEAD | Liam – Energetic (+ robot filter) | `TX3LPaxmHKxFdv7VOQHJ` |
| `ro` | ROACH | Gideon – Rugged, Gravelly (+ insect filter, whispered) | `q1h5HGdnfVxp4TXTJRNN` |

**MOUSSA final comparison (Colin is torn between v2_1, v2_5 and v2_6).** v2_1 was saved to the account as **"CYANIDE - MOUSSA (designed)"** (`uTcnTM3GK320V16apEGe`; since deleted to free a slot for CYAN astro), which also made remixes possible. Each clip reads the same 5 lines from his script (kill / hurt / spawn / taunt / revive): "Focus wins. … Ugh! … I am ready. … Patience wins. … Thank you, brother." They're first in VO AUDITION while MOUSSA is the hero.

| file | voice | measured character |
|---|---|---|
| `moussa_final_1` | v2_1, "CYANIDE - MOUSSA (designed)" | deep (~85 Hz), thoughtful, a little breathy, 7.9 s |
| `moussa_final_1a` | remix of v2_1, "slightly warmer" (generated `NefovNHKHpHXURB0qsyd`, not saved) | same depth (~84 Hz), about the same, a touch more lift |
| `moussa_final_1b` | remix of v2_1, "slightly deeper and slower" (generated `Ju2CY9MXsrvTOJiUbsnB`, not saved) | the narrowest range (58–99 Hz), the most even and settled |
| `moussa_final_5` | LaSean, robust stability, speed 0.88, [even, composed] | slow (11.7 s), even; the pitch reading is unreliable (vocal fry on the "Ugh") |
| `moussa_final_6` | LaSean, creative stability, speed 0.92, [warm, thoughtful] | ~108 Hz, warmer, more varied, 11.4 s |

**MOUSSA casting, round 2 (Colin: the closest was moussa_lasean; he wants LaSean-like variations, plus a fresh design: slightly deep, even-keeled, measured, calm, articulate, composed, a quiet strength; NOT street / slangy / cool-guy).** Each clip reads "Focus wins. … Rest now. … Who is next?". All 6 are first in VO AUDITION while MOUSSA is the hero.
- **Voice Remix wasn't possible:** ElevenLabs only remixes your OWN custom voices (designed or cloned), not library voices, even when added to the account. LaSean was added for the try and then removed again; the account is unchanged. The LaSean "variations" are the same voice at different eleven_v3 settings + delivery tags.

| file | source | measured character | id |
|---|---|---|---|
| `moussa_v2_1` | fresh design | deep-ish (~89 Hz), the most pauses, a little breathy, thoughtful | generated `uTcnTM3GK320V16apEGe` |
| `moussa_v2_2` | fresh design | deep (~86 Hz), even and smooth, steady pacing | generated `bYvWdKPs0ytdClmpf2nX` |
| `moussa_v2_3` | fresh design | the DEEPEST (~61 Hz, very low and resonant), the slowest, very even | generated `TXeueKWdlzRogaRRLP4A` |
| `moussa_v2_4` | LaSean, natural stability, speed 0.9, [calm, measured] | ~119 Hz, slower, relaxed pauses | library `bQxW1c7YCr6VQgQhw8KX` |
| `moussa_v2_5` | LaSean, robust stability, speed 0.88, [even, composed] | ~116 Hz, the narrowest pitch range = the most even-keeled | library `bQxW1c7YCr6VQgQhw8KX` |
| `moussa_v2_6` | LaSean, creative stability, speed 0.92, [warm, thoughtful] | ~118 Hz, warmer lift, a bit livelier | library `bQxW1c7YCr6VQgQhw8KX` |

If Colin picks a LaSean variation, his set is rendered with LaSean + those settings (a per-hero `speed` / `stability` in tools/vo_voices.json). If he picks a design, it's saved first.

**MOUSSA casting (open; Colin: MOUSSA is a 24-year-old Black man).** A STAND-IN until his friend's voice clone arrives. Each clip reads three of his existing lines, all within the two-beat rule: "Focus wins. … Rest now. … Who is next?". All 9 are first in VO AUDITION while MOUSSA is the hero.
- Voice Design (`eleven_ttv_v3`), pass A: *a young Black man around 24; confident, smooth, grounded; a warm mid-low voice, natural American delivery; relaxed and cool, quiet intensity in a fight.* Pass B: *the same age; more energetic, playful swagger, a brighter, livelier delivery; charismatic, a smile in the voice.*

| file | source | measured character | id |
|---|---|---|---|
| `moussa_design_1` | design A | mid-low (~102 Hz), laid-back with measured pauses, a little breathy | generated `Qzsp095U7JSK5fdMNiOi` |
| `moussa_design_2` | design A | mid-low (~102 Hz), smooth and grounded, more fluid | generated `shEkcw0KcQUT4EyGYd3m` |
| `moussa_design_3` | design A | the lowest design (~92 Hz), steady and even, calm, quietly intense | generated `gMbPvyzg00NUZlUCu3qX` |
| `moussa_design_4` | design B | the brightest (~149 Hz), big expressive swings, the most energetic | generated `UXCUg3BaIFaJNvXdr8mb` |
| `moussa_design_5` | design B | bright (~124 Hz), the cleanest tone, quick and crisp | generated `fllOmPDWZGRRoLRXe463` |
| `moussa_design_6` | design B | mid (~110 Hz), a very wide range (dips + lifts), playful swagger | generated `zy6Ohlqj6cPvira8WnUC` |
| `moussa_lasean` | Library: LaSean Pickens ("a calm, mellow-toned black man from Mississippi") | ~106 Hz, clean and mellow | `bQxW1c7YCr6VQgQhw8KX` |
| `moussa_chris` | Library: Chris – Clear & Friendly ("a young Black African American male voice with a soft, slightly raspy tone and a warm, natural delivery") | soft, warm, a light rasp | `K99b3onCzXC4a1mC0NdD` |
| `moussa_jaedon` | Library: Jaedon – Deep, Calm ("deep but calming, very monotone but not absent of emotion") | the deepest (~88 Hz), calm, even | `78vsloy2wobMJLSLDZrV` |

Library listings marketed as "urban / spice" were skipped (caricature risk).

**MOUSSA's FUTURE CLONE (his friend's recording, with the friend's consent):**
1. The friend records 1–3 minutes of clean speech: a quiet room, one voice, no music, natural delivery (some calm lines, some energetic ones).
2. Colin (or this tool, with the file) creates an ElevenLabs **Instant Voice Clone** (`POST /v1/voices/add`, or My Voices > Add > Instant Voice Clone). That gives a `voice_id`.
3. Swap it in: `tools/vo_voices.json` > `mo.voice_id`, then `python3 -I tools/vo_eleven.py <cache> --only mo --force`. That re-renders his 22 lines + his T1 reacts in the friend's voice; nothing else changes. Record the consent note next to the voice in CREDITS.

**CYAN quip pool (Colin: "funnier… witty, smart-alec, dumb, quirky, not so generic"; candidates, NOT live).** Her voice: a cheeky, scrappy tomboy anime lead; playful trash talk, sometimes dumb-funny, never mean, crude or sultry. The rules hold: never three beats, no "Mm.", never her own name. ★ = rendered in the astro voice as `cyan_quip_N` (VO AUDITION, first while she is the hero). Her live set is unchanged until Colin picks.
- KILL: ★1 "Wow. You fell over really well." · ★2 "BONK! Nap time." · ★3 "That's a lag excuse waiting to happen." · "Respawn's that way." · "Ten out of ten. Great falling." · "Gotcha! Don't tell your mom." · "Oops. Was that your face?" · "Beep boop. You lose."
- TAUNT: ★4 "I've seen toasters dodge better." · ★5 "Is this the tutorial?" · ★6 "I'm not even using my good hand." · ★7 "You fight like a sleepy shopping cart." · "Hurry up, my snacks are getting cold." · "Yawn. Wake me when it's hard." · "Try the other buttons!"
- SPAWN: ★8 "Okay, I'm back. Nobody touch my stuff." · ★9 "Did you miss me? Be honest." · "Round two! I brought snacks." · "Reboot complete. Mostly."
- HURT: ★10 "Ow! Rude!" · "Hey! I was posing!" · "Ow, my everything!" · "That one counted? Ugh."
- REVIVE: ★11 "Thanks! I owe you a sandwich." · "You're my favorite. Don't tell anyone."
- PICKUP: ★12 "Ooh! Mine now." · "Finders keepers!" · "Shiny! Is it edible?"
- T1 REACTS: ★13 "Nailed it." · "Called it!" · "Ha! Classic." · "Boop!"

**CYAN casting, round 3: "the female Astro Boy" (Colin: v2 "doesn't fit her at all").** Voice Design (`eleven_ttv_v3`), previews only (the account is at 10/10, so nothing is saved). Direction, as qualities only (no actor copied): a bright, youthful, earnest anime-hero girl in her late teens; plucky, brave, upbeat, clear, crisp attacks, a big heart; heroic shouts that ring. Each clip reads one spawn shout, one kill and one taunt: "Cyan's in the house! … Too slow! … Is that all you've got?". The clips are cut on scribe word timestamps and run through VO POLISH. They're first in VO AUDITION while she is the hero.

| clip | prompt leaning | generated_voice_id | f0 median (range) |
|---|---|---|---|
| `cyan_astro_1` | bright, earnest, plucky tomboy | `CrrGS5dnhLtxgJrBTRJ4` | 360 Hz (223–510) |
| `cyan_astro_2` | scrappy, bold tomboy | `aHv2gyX5lFxHPtoZaq0y` | 418 Hz (264–535) |
| `cyan_astro_3` | sweet but brave | `LtBuDRuCQLe2uKAalNjq` | 382 Hz (275–487) |
| `cyan_astro_4` | playful rasp, plucky | `QCMkPfKbzVUL9c4lXP1E` | 391 Hz (235–516) |
| `cyan_astro_5` | VERY bright, sunny | `W4vsTjA34x3Ld64TDZsx` | 398 Hz (267–498) |
| `cyan_astro_6` | confident heroic lead | `KQqaUgBxPcPpZh8wywkG` | 339 Hz (208–486) |

Generated previews expire, and they can't do TTS until saved. Saving Colin's pick needs a free voice slot (delete one on the account first, done by Colin or the orchestrator); then her script is rendered in it with energy + polish.

**CYAN = cyan_tr_3 for now:** saved as **"CYANIDE - CYAN (designed)"** (`38aNfN3ydO2c1YWBqArq`). Her full set (26 lines, cooler script) is rendered in it and is her default.

**CYAN remixes** of the saved voice (eleven_ttv_v3 remix; Colin: "a touch younger", early-mid 20s, brighter and more spirited, youthful heroic energy of an animated comic hero "but a little older"; keep the cool composure and the low smoky base). Each reads "Next. … Too slow. … Cyan's in the house! … Don't keep me waiting. … Pity. Don't get up." They're first in VO AUDITION while she is the hero. All keep her base (~146 Hz median against tr_3's 141) but reach much higher on emphasis (up to ~230–270 Hz against 192), which is the extra spark.

| file | prompt | measured character | generated_voice_id |
|---|---|---|---|
| `cyan_remix_1` | younger, brighter, animated-heroine spirit | the most lift (to ~268 Hz), more breath; transcribed slurred ("two slows"), so may run words together | `anUV6C3wA80Jls7OxOus` |
| `cyan_remix_2` | same | big lift (to ~267 Hz), clean articulation | `wRKP3POrLEU9jrwsJfD7` |
| `cyan_remix_3` | younger, bold, upbeat, heroic spark, still cool | moderate lift (to ~228 Hz), closest to tr_3 with more energy | `5Ki4KXxw3cYBHRL4cFfx` |
| `cyan_remix_4` | same | moderate lift (to ~226 Hz), steady, clean | `0BDsXAENvueS0EoBq4Vj` |

If Colin picks a remix, it's saved and her set re-rendered in it.

**No "Mm." for CYAN (Colin):** her lines open cool, not breathy: "Mm. Next." became "Next.", and the T1 "Mm-hm." became "Right.".

**CYAN casting, round 2 (Colin: none of the first 9; the new reference is the vibe of a classic adventure-heroine film lead, translated into qualities).** A low, smoky, controlled alto; cool, composed, unflappable; quietly confident; a dry, understated wit with a hint of a smirk; athletic (crisp breathy efforts, clipped commands); sultry but restrained, the appeal from calm confidence rather than cuteness. Each clip (re-cut: Colin found the opening "Mm." too sexual to judge by) reads "Next. … Too slow, sugar. … Cyan's in the house! … Don't keep me waiting. … Pity. Don't get up." All 9 are first in VO AUDITION while she is the hero.

| file | pass | measured character | generated_voice_id |
|---|---|---|---|
| `cyan_tr_1` | A, refined / slightly posh British | low alto (~160 Hz), measured, controlled | `ca4eoSVXKbKT1La5jNVb` |
| `cyan_tr_2` | A | lower (~148 Hz), slow and composed, the most pauses | `DTIib8NqJgwgTpQlfpu3` |
| `cyan_tr_3` | A | the LOWEST (~143 Hz), the smoothest, unhurried | `38aNfN3ydO2c1YWBqArq` |
| `cyan_tr_4` | B, neutral American | low (~162 Hz), the quickest and most clipped, a little husky | `mB7Xu5s3MdRa9bkeAcQj` |
| `cyan_tr_5` | B | low-mid (~164 Hz), the widest lift, a touch of smirk | `9vkL7rUvefDn8TUSUMlk` |
| `cyan_tr_6` | B | mid (~175 Hz), clean and crisp | `adi9PGptakAU0U1NW2Qj` |
| `cyan_tr_7` | C, huskier / dangerous | low (~153 Hz), slow and controlled, smooth | `QVLcO39fQcVkT6YIwk5Z` |
| `cyan_tr_8` | C | low (~149 Hz), the huskiest grain, the narrowest / flattest delivery | `AXeHLXW7y1qohTreFOYP` |
| `cyan_tr_9` | C | low (~160 Hz), very steady, deliberate | `sEK9gOOZnjKi0Zd1BxY6` |

**Script swaps for this cooler, drier persona: APPLIED** (Colin didn't object). Drop most of the "sugar / baby", keep one for flavour:
- kill: "Too slow, sugar." → **"Too slow."**; "Hold still, baby." → **"Don't get up."**; "Now that's what I call a party." → **"Hm. Amateur."** (keep "Next." and "Lights out.")
- taunt: "Ooh, I'm good." → **"Pity."**; "Who's next, sugar?" → **"Don't keep me waiting."** (keep "(laugh) Too easy, honey." as the one playful line)
- hurt: "Ow- rude!" → **"That was rude."**
- spawn: "Round two, baby." → **"Right. Again."**
- revive: keep **"Thanks, sugar."** (one warm "sugar" moment)

**CYAN casting (open; Colin: the MAIN heroine, "the best voice in the game").** Voice Design (`eleven_ttv_v3`), 3 passes × 3 previews. Each reads a calm line, a sassy kill quip and a battle shout: "Mm. Next. … Too slow, sugar. … Cyan's in the house!". They're first in VO AUDITION while she is the hero. Her new script (2.1) is rendered once Colin picks; until then the game plays her current lines (Sarah).
- A, *smooth sultry alto:* late twenties, a smooth, sultry, warm alto; cool and composed, a purr of confidence; tasteful charm; retro-70s action-heroine attitude.
- B, *bright sassy swagger:* mid twenties, a brighter voice with sassy swagger and an audible smirk; cute but tough, quick-witted, a little teasing.
- C, *husky action heroine:* around thirty, a husky, strong voice with tasteful sex appeal; punchy commands in a fight, low and smoky when calm.

| file | pass | measured character | generated_voice_id |
|---|---|---|---|
| `cyan_design_1` | A | warm mid (~189 Hz), expressive lifts, relaxed pauses | `cuSJxBu6oyWIljNAEq9C` |
| `cyan_design_2` | A | the lowest alto of A (~170 Hz), smooth and even, the most "purr" | `ibDQSlQ6uEgWhCXdcgcR` |
| `cyan_design_3` | A | warm (~190 Hz), the slowest and most languid, long pauses | `56WZX7jRE7Nz7DSvzB8z` |
| `cyan_design_4` | B | VERY high reading (~440 Hz): either very bright and squeaky or a pitch-tracker octave error; listen first | `hzvekDoGaPd1KkomtU72` |
| `cyan_design_5` | B | bright (~237 Hz), the cleanest tone, crisp and quick | `ABusAIKKFvj6wYKufp6b` |
| `cyan_design_6` | B | bright (~259 Hz), lively swings, sassy | `Ezei51FBzclox0PUpTb4` |
| `cyan_design_7` | C | mid (~193 Hz), husky texture, punchy | `UOS43exqTxBiPMr4qJVG` |
| `cyan_design_8` | C | the lowest overall (~163 Hz), the huskiest / smokiest, steady | `UYGHDKplUc6nNJMMm3eq` |
| `cyan_design_9` | C | mid-bright (~211 Hz), husky with energy | `9cOWbbtwPEt6mnQUX7VM` |

**RELIC: the SPRY direction (3rd design pass; Colin: the first 6 were "too spooky, too gruff, too Clint Eastwood").** For now he picked relic_design_1, saved to the account as **"CYANIDE - RELIC (designed)"** (`nQxr0aUX37csZngf9AMy`); the full new set (26 lines) is rendered in it and is his default. The new direction: an old man who is SPRY. Deep, bold, booming (a Viking chest voice) but vibrant and full of life; laughs easily; a twinkle in the eye; a dancer, light on his feet; a cheerful old martial-arts master, warm and fun. Each clip reads "The river does not ask. … Hm. Dust. … The leaf forgives the wind. … Hah! Again! … (laugh) Delightful!". They're first in VO AUDITION while RELIC is the hero.
- Pass A, *jolly booming elder:* a spry, jolly old man in his eighties, a deep booming chest voice like an old Viking chieftain, vibrant, laughs easily, never menacing or weary.
- Pass B, *sprightly mischievous elder:* a deep base but light, quick and bouncy delivery, playful and giggly, a dancer.

| file | pass | measured character (median pitch is pushed up by the laughs) | generated_voice_id |
|---|---|---|---|
| `relic_spry_1` | A | the wildest swings (73–359 Hz), very animated and theatrical | `r8hS4Fr4197zpbpKApKG` |
| `relic_spry_2` | A | the deepest centre (~148 Hz), clean, booming but controlled | `GV5Wz3bf0ocYOg52kImx` |
| `relic_spry_3` | A | big and bright (~179 Hz), lively, roomy delivery | `hyyfaFfw6QKr0DLjaAk7` |
| `relic_spry_4` | B | mid (~165 Hz), the most pauses, a bit raspy, mischievous | `FIS1OGoXFM20H9iZuC0c` |
| `relic_spry_5` | B | deep centre (~147 Hz), the cleanest / smoothest tone, flowing | `fCtqUGFqnuysQpsTT3Qu` |
| `relic_spry_6` | B | the highest and quickest (~224 Hz), bouncy, giggly | `GK3CfulynfbjjQzCPkGM` |

**RELIC voice DESIGN (build 1070; Colin passed on the 3 library voices):** ElevenLabs Voice Design (`/v1/text-to-voice/design`, model `eleven_ttv_v3`), two passes, 3 previews each. Each clip is cut to the three lines ("The river does not ask. … Hm. Dust. … The leaf forgives the wind."); they're the first 6 entries in VO AUDITION while RELIC is the hero.
- Pass A, "deeper / smokier": *a very old man past eighty; deep, low, raspy, gravelly, like an ancient monk who smoked for decades; weathered; slow, calm, grounded, breathy pauses; warm but cracked; wise, cryptic, quietly mischievous; a wise old martial-arts master.*
- Pass B, "reedier / more eccentric": *an ancient eccentric man around ninety; reedier, thinner, crackling, a dry rasp, a peculiar sing-song cadence, odd pauses, soft chuckles; a hermit sage who talks to the wind; warm, worn, playful.*

| file | pass | measured character | generated_voice_id |
|---|---|---|---|
| `relic_design_1` | A | deep (~79 Hz), the breathiest and most pause-heavy, wide expressive swings | `nQxr0aUX37csZngf9AMy` |
| `relic_design_2` | A | the DEEPEST (~63 Hz, near vocal fry), steady and gravelly | `cGVdGyWDFbUVD0vrkd2V` |
| `relic_design_3` | A | low (~87 Hz), very even and calm, the raspiest texture | `2OVexcNEpznP1zJqlSZ9` |
| `relic_design_4` | B | the highest (~108 Hz), big sing-song swings, eccentric, pausy | `TqkevjPZuOm0KAkweTxn` |
| `relic_design_5` | B | mid (~87 Hz), the cleanest / least raspy, reedy and clear | `FBUJV7WzzJuLd0kgoNHc` |
| `relic_design_6` | B | mid-high (~99 Hz), raspy and odd, moderately pausy | `BqbDY29LXJ5TsMiIHYBG` |

Nothing is saved to the account yet. When Colin picks, the chosen preview's generated_voice_id is saved with `/v1/text-to-voice` (a permanent voice), and his full set is rendered with it. Generated previews are temporary, so pick before they expire (about a day).

**RELIC casting (open):** the auditions are `audio/vo_audition/relic_<voice>.mp3`, the same three new lines in each voice ("The river does not ask. … Hm. Dust. … The leaf forgives the wind."). They are the first entries in VO AUDITION while RELIC is the hero. His full new script (section 2.7) is rendered once Colin picks a voice; until then the game still plays his old lines (Callum).
| file | voice (Voice Library) | voice_id |
|---|---|---|
| `relic_alden` | Alden – Tired Old Man ("soft vocal fry … an old sage or fading mage") | `S9V0fuqWOqX0i8Kb8ctu` |
| `relic_gerald` | Gerald – Exciting Older Character ("eccentric, raspy and colourful") | `fGIZlgPQ75MMlvQ6WxgY` |
| `relic_matthew` | Matthew Schmitz – Ancient Sage Dragon Wizard ("wisdom and old age, underlying rasp") | `HAvvFKatz0uu0Fv55Riy` |

**PINK casting (done):** Colin auditioned Valf (`XvLoeRMiL61xTijlXYxl`), Aerisita (`vGQNBgLaiM3EdZtxIiuY`), Ayla (`b8JMPeNuVrqqWExQc8e9`) and Jessica (`cgSgspJ2msm6clMCkdW9`) on the same line and picked **Aerisita** ("this one sounded the best"). All 22 PINK lines are rendered in her voice. The audition clips were removed.
For a future casting round: put clips in `audio/vo_audition/<hero>_<voice>.mp3`, list them in 06 `VO_AUD` (e.g. `{ pk: ['pink_valf', …] }`), and they come first in VO AUDITION while that hero is picked.

## 6. BARKS: the kill-chatter tiers (Colin: "subtle grunts / one-word reactions most of the time, a medium line now and then, a full sentence every third kill or on streaks")

How shooters pace it (Overwatch / Apex / Valorant): most kills get a tiny reaction or nothing, and the big lines are saved for moments.

| tier | what | lines per hero |
|---|---|---|
| **T1** | a breath, grunt or one-word react ("Yeah." "Okay." "Heh."), quieter | `vo_<k>_t1_*`: 4 each (PINK 8) |
| **T2** | a short phrase | the hero's short kill lines (doc target ≤ 0.8 s) + PINK's `vo_pk_t2_*` |
| **T3** | a full quip, bratty / sarcastic | the longer kill lines (> 0.8 s) + the spoken taunts + PINK's `vo_pk_t3_*` (when a hero's T3 pool is spent, it falls back to T2) |

**Which tier plays (VO CHATTER NORMAL):**
- **T3:** first blood, revenge, a triple or multi kill, every 3rd kill of a streak, a melee / launch kill (a melee or smash within 0.9 s), and a 6% chance on any other kill. T3 has its own cooldown (20 s); when it's on cooldown, a T3 moment becomes T2.
- **T2:** every 3rd kill.
- **T1:** most other kills (70%); the other 30% say nothing.

**Rules so it doesn't nag:**
- Global cooldown: no hero bark within 4 s of the last one (perf slider).
- No repeats: a shuffle bag per tier; a line never comes back within the last 5 plays (or n−1 if the tier is smaller).
- The announcer wins: a T1 is skipped while the announcer talks; a T2 / T3 waits until the announcer has finished. If the announcer starts over a hero line, the hero line ducks to 25%.
- Only YOUR hero barks. Teammates' and enemies' heroes never bark (the strictest form of "quieter / rarer"; nothing in the game plays other players' voice lines).
- **LOW:** cooldown ×1.6, T2 every 5th kill, T1 35%, T3 only on big moments with a 35 s cooldown. **HIGH:** cooldown ×0.5, T2 every 2nd kill, T1 90%, T3 cooldown 10 s, 15% random T3. **OFF:** no kill barks (the announcer still calls).

### 6.1 PINK barks (Aerisita)
| id | text | delivery |
|---|---|---|
| `vo_pk_t1_1` | Hehe. | quiet, quick, playful, ~0.4 s |
| `vo_pk_t1_2` | Yay! | quiet, quick, playful, ~0.4 s |
| `vo_pk_t1_3` | Mm-hm! | quiet, quick, playful, ~0.4 s |
| `vo_pk_t1_4` | Got it~ | quiet, quick, playful, ~0.4 s |
| `vo_pk_t1_5` | Easy! | quiet, quick, playful, ~0.4 s |
| `vo_pk_t1_6` | Ooh! | quiet, quick, playful, ~0.4 s |
| `vo_pk_t1_7` | [giggles] Heh! | quiet, quick, playful, ~0.4 s |
| `vo_pk_t1_8` | Yep! | quiet, quick, playful, ~0.4 s |
| `vo_pk_t2_1` | Too easy~ | teasing, sing-song, ~0.8 s |
| `vo_pk_t2_2` | Byeee! | teasing, sing-song, ~0.8 s |
| `vo_pk_t2_3` | Oopsie! | teasing, sing-song, ~0.8 s |
| `vo_pk_t2_4` | Nice try! | teasing, sing-song, ~0.8 s |
| `vo_pk_t2_5` | Tag, you're it! | teasing, sing-song, ~0.8 s |
| `vo_pk_t2_6` | Ha, missed me! | teasing, sing-song, ~0.8 s |
| `vo_pk_t2_7` | Sorry~ not sorry! | teasing, sing-song, ~0.8 s |
| `vo_pk_t2_8` | I win~! | teasing, sing-song, ~0.8 s |
| `vo_pk_t3_1` | Oops, did I do that? | bratty, playful, sarcastic, ~1.4 s |
| `vo_pk_t3_2` | Aww, did that hurt? | bratty, playful, sarcastic, ~1.4 s |
| `vo_pk_t3_3` | You should've seen your face! | bratty, playful, sarcastic, ~1.4 s |
| `vo_pk_t3_4` | Was that supposed to be hard? | bratty, playful, sarcastic, ~1.4 s |
| `vo_pk_t3_5` | You're so slow! | bratty, playful, sarcastic, ~1.4 s |
| `vo_pk_t3_6` | Don't cry, it's just a game~ | bratty, playful, sarcastic, ~1.4 s |
| `vo_pk_t3_7` | I didn't even try that time! | bratty, playful, sarcastic, ~1.4 s |
| `vo_pk_t3_8` | Wanna go again? | bratty, playful, sarcastic, ~1.4 s |

### 6.2 T1 reacts, every other hero (their own voices)
| id | text | delivery |
|---|---|---|
| `vo_cy_t1_1` | Nailed it. | smug, quick, ~0.5 s |
| `vo_cy_t1_2` | Called it! | cheeky, quick, ~0.5 s |
| `vo_cy_t1_3` | Ha! Classic. | amused, quick, ~0.6 s |
| `vo_cy_t1_4` | Easy! | bright, quick, ~0.4 s |
| `vo_cy_t1_5` | Oh yeah! | bright, quick, ~0.4 s |
| `vo_cy_t1_6` | Boop! | silly, quick, ~0.3 s |
| `vo_ye_t1_1` | Yep. | quiet, quick, under the breath, ~0.4 s |
| `vo_ye_t1_2` | Mm. | quiet, quick, under the breath, ~0.4 s |
| `vo_ye_t1_3` | Done. | quiet, quick, under the breath, ~0.4 s |
| `vo_ye_t1_4` | Easy. | quiet, quick, under the breath, ~0.4 s |
| `vo_pe_t1_1` | Yay! | quiet, quick, under the breath, ~0.4 s |
| `vo_pe_t1_2` | Hehe! | quiet, quick, under the breath, ~0.4 s |
| `vo_pe_t1_3` | Yes! | quiet, quick, under the breath, ~0.4 s |
| `vo_pe_t1_4` | Ooh! | quiet, quick, under the breath, ~0.4 s |
| `vo_gr_t1_1` | Hmph. | quiet, quick, under the breath, ~0.4 s |
| `vo_gr_t1_2` | Heh. | quiet, quick, under the breath, ~0.4 s |
| `vo_gr_t1_3` | Good. | quiet, quick, under the breath, ~0.4 s |
| `vo_gr_t1_4` | Hrm. | quiet, quick, under the breath, ~0.4 s |
| `vo_mo_t1_1` | Hm. | quiet, quick, under the breath, ~0.4 s |
| `vo_mo_t1_2` | Good. | quiet, quick, under the breath, ~0.4 s |
| `vo_mo_t1_3` | Yes. | quiet, quick, under the breath, ~0.4 s |
| `vo_mo_t1_4` | Ha. | quiet, quick, under the breath, ~0.4 s |
| `vo_re_t1_1` | Hm. | a quiet old hum, ~0.5 s |
| `vo_re_t1_2` | Mm. | a quiet old hum, ~0.5 s |
| `vo_re_t1_3` | [dry chuckle] Heh. | a quiet old hum, ~0.5 s |
| `vo_re_t1_4` | Hmmm. | a quiet old hum, ~0.5 s |
| `vo_r0_t1_1` | HA! | quiet, quick, under the breath, ~0.4 s |
| `vo_r0_t1_2` | Yes! | quiet, quick, under the breath, ~0.4 s |
| `vo_r0_t1_3` | Hrah! | quiet, quick, under the breath, ~0.4 s |
| `vo_r0_t1_4` | Good! | quiet, quick, under the breath, ~0.4 s |
| `vo_rh_t1_1` | Beep! | quiet, quick, under the breath, ~0.4 s |
| `vo_rh_t1_2` | Affirmative. | quiet, quick, under the breath, ~0.4 s |
| `vo_rh_t1_3` | Boop! | quiet, quick, under the breath, ~0.4 s |
| `vo_rh_t1_4` | Okay! | quiet, quick, under the breath, ~0.4 s |
| `vo_ro_t1_1` | SFX: "single sharp insect click" | quiet, quick, under the breath, ~0.4 s |
| `vo_ro_t1_2` | SFX: "short mechanical insect chirr" | quiet, quick, under the breath, ~0.4 s |
| `vo_ro_t1_3` | SFX: "quick hydraulic hiss, short" | quiet, quick, under the breath, ~0.4 s |
| `vo_ro_t1_4` | SFX: "two fast mandible clicks" | quiet, quick, under the breath, ~0.4 s |
| `vo_rd_t1_1` | Ha! | quiet, quick, under the breath, ~0.4 s |
| `vo_rd_t1_2` | Woo! | quiet, quick, under the breath, ~0.4 s |
| `vo_rd_t1_3` | Yup! | quiet, quick, under the breath, ~0.4 s |
| `vo_rd_t1_4` | Easy! | quiet, quick, under the breath, ~0.4 s |
| `vo_hv_t1_1` | Down. | quiet, quick, under the breath, ~0.4 s |
| `vo_hv_t1_2` | Clean. | quiet, quick, under the breath, ~0.4 s |
| `vo_hv_t1_3` | Done. | quiet, quick, under the breath, ~0.4 s |
| `vo_hv_t1_4` | Next. | quiet, quick, under the breath, ~0.4 s |
| `vo_bg_t1_1` | Bzz! | quiet, quick, under the breath, ~0.4 s |
| `vo_bg_t1_2` | Hehe! | quiet, quick, under the breath, ~0.4 s |
| `vo_bg_t1_3` | Yay! | quiet, quick, under the breath, ~0.4 s |
| `vo_bg_t1_4` | Sweet! | quiet, quick, under the breath, ~0.4 s |

## 7. HOUSE STANDARD: energy + polish (Colin: "dry, no sound studio environment, no energy")
- **Energy per line type** (tools/vo_eleven.py, voices with `"energy": true` in vo_voices.json; CYAN is on, other heroes get it on their next re-render):
  - kills / T2: [confident, punchy]; taunts / T3: [confident, playful]
  - spawn: [projected, energetic], plus [shouting] when the line ends with "!"
  - hurt: [physical, strained]; effort: [physical, breathy effort] (+ shouting on "!"); death: [pained, physical]
  - these lines render at stability 0.0 (creative = the most expressive). Calm lines (T1, revive, pickup) keep the voice's own stability and stay cool.
- **Polish** (tools/vo_polish.py, offline, no credits; runs automatically after every render): gentle 2.5:1 compression, +3 dB presence at 4 kHz, de-ess, a short band-limited room (early taps 19–71 ms, ~-15 dB under), gated-RMS normalise + a -1.5 dB limiter. No pitch change. The announcer skips the room (it has its arena echo). Output: audio/vop/; the raw renders stay in audio/vo/. Perf AUDIO > VO POLISH: ON (MASTERED) / OFF (RAW), default ON.

## 8. HUB TALK (12g_hublife HUBTALK; Colin, Dec 13: "easy simple little witty stupid things")
Walk up to a hero living in the hub, hold interact: she turns to you and says ONE line in a speech bubble. Not recorded yet: the bubble shows the text. The game asks for `audio/<id>.mp3` when `HUBTALK.vo` is on (ids below; the index is the line's place in her `HUBTALK[hero]` list, from 1). Same rules: short, playful, never mean, no snark at the player, never her own name, never the third person, never three beats.

| id | text | delivery |
|---|---|---|
| `vo_peaches_hub_1` | Hiii! Love the outfit. | sunny, ~1.1 s |
| `vo_peaches_hub_2` | The coffee machine and I are besties now. | conspiratorial, giggly, ~1.6 s |
| `vo_peaches_hub_3` | Snack time? Snack time. | hopeful, then decided, ~1.2 s |
| `vo_peaches_hub_4` | Boop! Gotcha. | playful, ~0.7 s |
| `vo_peaches_hub_5` | Pretty sure that gate just winked at me. | whispered, delighted, ~1.5 s |
| `vo_peaches_hub_6` | Bet you can't out-dance me. | teasing, bouncy, ~1.1 s |
| `vo_peaches_hub_7` | This floor is so shiny I can see my socks. | amazed, ~1.6 s |
| `vo_rodeo_hub_1` | Howdy, partner! | warm holler, ~0.8 s |
| `vo_rodeo_hub_2` | This place could use a horse or two. | wry drawl, ~1.4 s |
| `vo_rodeo_hub_3` | Coffee's strong enough to lasso a bull. | proud, twangy, ~1.5 s |
| `vo_rodeo_hub_4` | Well, ain't you a sight. | sweet, sly, ~1.0 s |
| `vo_rodeo_hub_5` | Boots polished. Spurs ready. | confident, two beats, ~1.2 s |
| `vo_rodeo_hub_6` | Holler if ya need wranglin'. | easy, friendly, ~1.1 s |
| `vo_rodeo_hub_7` | Whole lotta neon for one barn. | amused, ~1.2 s |
| `vo_hub_1` … `vo_hub_6` | the generic set (any hero without her own lines): Hey you! / Nice day for a portal. / I was totally not napping. / Ready when you are. / Shh. Thinking. / That gate hums when it's happy. | in the speaking hero's own voice (rendered per hero later) |

## 9. LOCKED DOORS (12zp_doorlines; Colin: "we could use a few, not the same thing over and over")
What she says when a door won't open (docs/DOORS.md). Dry, under her breath, amused; about the door or herself, NEVER at the player. About one try in two, the whole set before any repeats, ~8 s apart, never over another voice. `home` = only right after something answers from inside. A hero with no lines here stays silent.
KURO (`ku`, Emily E., Voice Library; Colin picked her from audio_feedback/kuro_auditions.mp3): the same six lines, flat, bored, quiet. They play only at doors; everything else of hers is still the quiet grunts (her full set is PROPOSED in 2.14).
| id | text | delivery |
|---|---|---|
| `vo_cy_door_1` | Damn. Locked. | muttering dryly under her breath, ~1.2 s |
| `vo_cy_door_2` | That's a very serious lock. | dry and amused under her breath, ~1.6 s |
| `vo_cy_door_3` | Okay. Good door. | muttering, dryly amused, ~1.3 s |
| `vo_cy_door_4` | It's always the nice doors. | wry and quiet under her breath, ~1.6 s |
| `vo_cy_door_5` | Fine. Didn't want to come in. | muttering, mock indifferent, ~1.9 s |
| `vo_cy_home_1` | Somebody's home. | quiet and amused under her breath, ~1.1 s |
| `vo_ku_door_1` | Damn. Locked. | ~2.2 s |
| `vo_ku_door_2` | That's a very serious lock. | ~2.6 s |
| `vo_ku_door_3` | Okay. Good door. | ~2.2 s |
| `vo_ku_door_4` | It's always the nice doors. | ~2.6 s |
| `vo_ku_door_5` | Fine. Didn't want to come in. | ~3.0 s |
| `vo_ku_home_1` | Somebody's home. | ~2.0 s |
