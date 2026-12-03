#!/usr/bin/env python3
# tools/sfx_impacts.py SRC_DIR OUT_DIR -- builds the SWORD IMPACT sets (build 326, his: "it should be CRUSHING through rocks, SMASH ... metal CLANG ...
# rubble, rubble -- GREAT noises") as LAYERED, designed one-shots: each variant = a low THUMP (lowpassed, pitched down) + the material's body
# (crunch / clang / scrape) + a delayed TAIL (debris trickle / metal ring), mixed, limited, levelled to one loudness (mean -17 dB, limited), mono 44.1 kHz mp3.
# Every source is CC0 from OpenGameArt (see audio/AUDIO.md for the exact pages); SRC_DIR is where those downloads were unzipped:
#   75-cc0-breaking-falling-hit-sfx  -> x_sfx_breaking_and_falling/bfh1_*.ogg
#   100-cc0-sfx                      -> x_100-CC0-SFX_0/*.ogg
#   20-sword-sound-effects (clashes) -> x_sword_clash_-_starninjas_0/sword_clash.N.ogg
#   4-metal-dingsrings               -> x_ding_-_starninjas/ding.N.ogg
#   metal-impact-sounds              -> bing1.wav bong1.wav thud3.wav
#   various-sound-effects-0          -> crush.wav break_stone.wav small_rock_impact.wav
#   dull-explosion                   -> explosion_dull.flac
import subprocess, sys, os, re
SRC, OUT = sys.argv[1], sys.argv[2]
B, H, S, DG = 'x_sfx_breaking_and_falling/bfh1_', 'x_100-CC0-SFX_0/', 'x_sword_clash_-_starninjas_0/sword_clash.', 'x_ding_-_starninjas/ding.'

# a layer: (file, gain dB, pitch ratio, delay ms, filter chain or '')
LOW = 'lowpass=f=320,lowpass=f=320'
def T(f, db, r=1.0, ms=0, flt='', ss=0, du=0): return (f, db, r, ms, flt, ss, du)  # ss / du: cut a segment (s) out of a long source first
SETS = {
  # STONE / BRICK / BLOCK: a sub THUMP + a rock CRUNCH + the debris trickling after
  'sw_stone': [
    [T('crush.wav', 0, .80, 0, LOW), T(B + 'rock_breaking_02.ogg', 0, .85), T(B + 'rock_falling_05.ogg', -7, .9, 70)],
    [T('explosion_dull.flac', -2, .75, 0, LOW), T(B + 'rock_breaking_03.ogg', 0, .8), T(B + 'rock_falling_09.ogg', -8, .95, 60)],
    [T(B + 'hit_07.ogg', 0, .8, 0, LOW), T(B + 'breaking_02.ogg', -1, .85), T(B + 'rock_falling_06.ogg', -7, .85, 80)],
    [T(H + 'slam_02.ogg', -1, .7, 0, LOW), T(B + 'rock_breaking_01.ogg', 0, .9), T(B + 'falling_03.ogg', -9, .9, 90)],
    [T('crush.wav', -1, .7, 0, LOW), T(B + 'breaking_03.ogg', 0, .8), T(B + 'rock_falling_07.ogg', -7, .9, 50)],
    [T(H + 'slam_03.ogg', -1, .72, 0, LOW), T(B + 'rock_breaking_02.ogg', 0, .72), T(B + 'rock_falling_03.ogg', -8, .85, 70)],
  ],
  # METAL: a big CLANG + its RING (a struck plate / bell) + a little weight under it
  'sw_metal': [
    [T(H + 'metal_09.ogg', 0, .85), T('bong1.wav', -7, .9, 10), T(H + 'slam_04.ogg', -6, .7, 0, LOW)],
    [T(H + 'metal_08.ogg', 0, .8), T(DG + '4.ogg', -8, .8, 5), T('crush.wav', -9, .7, 0, LOW)],
    [T(H + 'metal_12.ogg', 0, .9), T('bing1.wav', -12, .7, 15), T(H + 'slam_04.ogg', -6, .75, 0, LOW)],
    [T(B + 'metal_hit_02.ogg', 0, .8), T(H + 'gong_02.ogg', -9, 1.1, 10), T('explosion_dull.flac', -9, .8, 0, LOW)],
    [T(B + 'metal_hit_04.ogg', 0, .78), T('bong1.wav', -8, 1.05, 10), T(H + 'metal_09.ogg', -6, .7)],
  ],
  # RUBBLE / DIRT: a gritty crunch of loose stuff, softer low end
  'sw_rubble': [
    [T(B + 'rock_falling_01.ogg', 0, .85), T(B + 'rock_falling_04.ogg', -3, .8, 30), T('thud3.wav', -6, .7, 0, LOW)],
    [T(B + 'falling_05.ogg', 0, .85), T('small_rock_impact.wav', -2, .8), T(B + 'hit_08.ogg', -7, .7, 0, LOW)],
    [T(B + 'rock_falling_08.ogg', 0, .8), T(B + 'falling_06.ogg', -4, .85, 40), T('crush.wav', -10, .8, 0, LOW)],
    [T(B + 'falling_04.ogg', -1, .9), T(B + 'rock_falling_02.ogg', -2, .8, 20), T('thud3.wav', -6, .75, 0, LOW)],
  ],
  # ENEMY / ROBOT: a metal SMASH with a blade ZING (the sparks) over a body thump
  'sw_robot': [
    [T(B + 'metal_hit_05.ogg', 0, .8), T(S + '2.ogg', -6, .85, 0), T('crush.wav', -5, .75, 0, LOW)],
    [T(H + 'metal_01.ogg', 0, .8), T(S + '3.ogg', -7, .9, 0), T('explosion_dull.flac', -5, .8, 0, LOW)],
    [T(H + 'metal_03.ogg', 0, .75), T(S + '5.ogg', -6, .8, 0), T(B + 'hit_07.ogg', -5, .75, 0, LOW)],
    [T(H + 'metal_10.ogg', 0, .8), T(S + '1.ogg', -8, .9, 0), T(H + 'slam_02.ogg', -6, .75, 0, LOW)],
    [T(H + 'pot_01.ogg', 0, .75), T(S + '6.ogg', -7, .85, 0), T('crush.wav', -6, .7, 0, LOW)],
  ],
  # FLESH / SOFT (the wasp): a wet heavy THWACK
  'sw_flesh': [
    [T('thud3.wav', 0, .8), T(H + 'hit_03.ogg', -3, .75), T('crush.wav', -9, .8, 0, LOW)],
    [T(H + 'hit_04.ogg', 0, .8), T(B + 'hit_02.ogg', -3, .9, 0, LOW), T(H + 'hit_01.ogg', -6, .7)],
    [T(H + 'hit_03.ogg', 0, .7), T('thud3.wav', -3, .7, 0, LOW), T(B + 'hit_12.ogg', -6, .8)],
  ],
  # THE BIG LAYER on a kill / a block that breaks through: stone COLLAPSE, metal WRECK
  'sw_break_stone': [
    [T('break_stone.wav', 0, .9), T('crush.wav', -2, .65, 0, LOW), T(B + 'rock_falling_01.ogg', -6, .85, 250)],
    [T('crush.wav', 0, .6, 0, LOW), T(B + 'breaking_01.ogg', 0, .8), T(B + 'falling_04.ogg', -5, .8, 180)],
  ],
  'sw_break_metal': [
    [T(B + 'metal_falling_01.ogg', 0, .8), T('bong1.wav', -4, .75, 0), T('explosion_dull.flac', -3, .65, 0, LOW)],
    [T(B + 'metal_falling_02.ogg', 0, .85), T(H + 'gong_01.ogg', -6, .8, 20), T('crush.wav', -4, .65, 0, LOW)],
  ],
}
# (build 329) REPLACING THE SYNTHS -- explosions, the rocket launch, the sword swing, the throw
W = 'x_swishes/swishes/swish-'
SETS.update({
  # EXPLOSIONS (were a filtered noise burst + a sine drop): a crack + a sub thump + a long rolling tail
  'xboom': [
    [T('explosion.wav', 0, .9), T('explosion_dull.flac', -2, .7, 0, LOW), T('Chunky_Explosion.mp3', -6, .9, 120, '', .3, 2.0)],
    [T('Chunky_Explosion.mp3', 0, .85, 0, '', 0, 2.4), T('explosion_dull.flac', 0, .75, 0, LOW), T(H + 'explosion.ogg', -5, .8)],
    [T('dull_explosion.wav', 0, .9, 0, '', 0, 2.4), T('explosion.wav', -4, .75), T('crush.wav', -6, .6, 0, LOW)],
    [T('explosion.wav', 0, .75), T('dull_explosion.wav', -4, .8, 60, '', .2, 2.0), T(B + 'rock_falling_01.ogg', -10, .8, 500)],
  ],
  # THE ROCKET LAUNCH (was a noise sweep): a punch out of the tube + the motor's roar, fading as it goes
  'launch': [
    [T('explosion_dull.flac', -3, 1.1, 0, 'highpass=f=120'), T('rocket_l.mp3', 0, 1.0, 20, '', 1.7, 1.2), T(W + '7.wav', -4, .6)],
    [T('explosion_dull.flac', -3, 1.0, 0, 'highpass=f=120'), T('rocket_l.mp3', 0, 1.12, 20, '', 2.6, 1.2), T(W + '9.wav', -4, .55)],
    [T(H + 'slam_05.ogg', -5, 1.0), T('missile.wav', 0, 1.15, 0, '', .25, 1.3), T(W + '3.wav', -3, .6)],
  ],
  # THE SWORD SWING (was a sawtooth sweep): a heavy air cut
  'swing': [[T(W + str(n) + '.wav', 0, r), T('whoosh2.wav', -6, 1.4, 0, 'highpass=f=250', .25, .35)] for n, r in ((3, .55), (7, .6), (8, .58), (9, .62), (4, .55))],
  # THE THROW (was a noise sweep): a quick swish
  'throw': [[T(W + str(n) + '.wav', 0, r)] for n, r in ((1, .8), (2, .85), (5, .8), (6, .85))],
})
# (build 331) the BLIPS: the drone / centipede / hive beep (was a square-wave blip) and the hive crystal's fanfare (was a synth arpeggio)
SETS.update({
  'beep': [[T('beep1.wav', 0, 1.0, 0, 'highpass=f=200', 0, .22)]],
  'jingle': [[T('get_important_item.wav', 0, 1.0), T(DG + '4.ogg', -12, 2.0, 380)]],
})
# (build 334, his: "a noise for when a bullet hits rock or stone ... wood, metal, concrete / stone") BULLET IMPACTS by material: short (< .6 s)
SETS.update({
  # STONE / CONCRETE / BRICK: a sharp CHIP + a little CRACK + the grit pattering down after
  'bh_stone': [
    [T(B + 'rock_hit_01.ogg', 0, 1.1), T(B + 'rock_breaking_03.ogg', -5, 1.2), T(B + 'rock_falling_07.ogg', -11, 1.1, 60)],
    [T(B + 'hit_09.ogg', 0, 1.0), T(B + 'rock_falling_04.ogg', -6, 1.25), T(B + 'rock_falling_06.ogg', -12, 1.15, 70)],
    [T(B + 'hit_05.ogg', 0, 1.05), T(B + 'breaking_03.ogg', -6, 1.3), T(B + 'rock_falling_05.ogg', -11, 1.2, 50)],
    [T(B + 'rock_hit_01.ogg', 0, .9), T(B + 'hit_11.ogg', -4, 1.1), T(B + 'rock_falling_09.ogg', -12, 1.1, 80)],
    [T(B + 'hit_13.ogg', 0, 1.1), T(B + 'rock_breaking_02.ogg', -7, 1.35), T(B + 'falling_03.ogg', -12, 1.2, 60)],
  ],
  # METAL: a hard PING / TINK off a plate
  'bh_metal': [
    [T(H + 'metal_02.ogg', 0, 1.1), T(B + 'metal_hit_01.ogg', -4, 1.2)],
    [T(H + 'metal_11.ogg', 0, 1.05), T(B + 'metal_hit_06.ogg', -4, 1.1)],
    [T(B + 'metal_hit_01.ogg', 0, 1.0), T('clink1_0.wav', -5, .9)],
    [T(H + 'tools_01.ogg', 0, 1.1), T(B + 'metal_hit_04.ogg', -6, 1.3)],
    [T(H + 'tools_03.ogg', 0, 1.0), T(H + 'metal_02.ogg', -5, .85)],
  ],
  # METAL, sometimes: the RICOCHET -- a tink + a high blade ring sliding off (the clash rings pitched up)
  'bh_rico': [
    [T(B + 'metal_hit_01.ogg', -2, 1.2), T(S + '4.ogg', -3, 1.5, 15, 'highpass=f=1500')],
    [T(H + 'metal_02.ogg', -2, 1.2), T(S + '9.ogg', -3, 1.65, 10, 'highpass=f=1500')],
    [T(B + 'metal_hit_06.ogg', -2, 1.1), T(S + '10.ogg', -3, 1.4, 15, 'highpass=f=1500')],
  ],
  # WOOD: a THOCK + a splinter
  'bh_wood': [
    [T(B + 'wood_hit_01.ogg', 0, 1.0), T(B + 'wood_breaking_01.ogg', -8, 1.3)],
    [T(B + 'wood_hit_02.ogg', 0, 1.05), T(H + 'wooden_01.ogg', -5, 1.1)],
    [T(B + 'wood_hit_03.ogg', 0, .95), T(B + 'wood_breaking_03.ogg', -9, 1.35)],
    [T(H + 'wooden_02.ogg', 0, 1.0), T(B + 'wood_hit_01.ogg', -5, 1.2)],
  ],
  # GROUND / DIRT: a dull thud + a spray of grit
  'bh_dirt': [
    [T('small_rock_impact.wav', 0, 1.1), T(B + 'rock_falling_02.ogg', -6, 1.2), T('thud3.wav', -6, 1.2, 0, LOW)],
    [T(B + 'hit_08.ogg', -2, 1.15, 0, LOW), T(B + 'rock_falling_08.ogg', -3, 1.15)],
    [T('thud3.wav', -3, 1.3, 0, LOW), T(B + 'falling_06.ogg', -4, 1.2)],
  ],
})
# (build 375, his: "ASMR, just SATISFYING sounds -- think VIDEO POKER ... a really nice RELOAD clip sound when you pick up ammo or a gun") PICKUPS.
# These sources live in a SECOND download folder: run with SRC = that folder (dl2); the earlier packs are reached as ../dl/... (see audio/AUDIO.md).
R, KC, RP, GD = '../dl/', 'x_kenney_casino-audio/Audio/', 'x_80-CC0-RPG-SFX_0/', 'x_gem-gather-mono-files/gem-gather-orig.wav'
HI = 'highpass=f=2500'
SETS.update({
  # GUN EQUIP, pistol / dual: the SLIDE RACK + the click home + a bright glint
  'eq_pistol': [
    [T('reload.wav', 0, 1.0, 0, '', 1.0, .45), T('clipload2.wav', -4, 1.15, 0), T(GD, -12, 1.5, 230, HI)],
    [T('reload.wav', 0, 1.08, 0, '', 1.0, .45), T('gun_reload_lock_or_click_sound.mp3', -6, 1.2, 0, '', 0, .12), T(GD, -12, 1.7, 220, HI)],
    [T('gunreload1.wav', 0, 1.05, 0, '', 1.2, .4), T('clipload1.wav', -5, 1.2, 0), T(GD, -12, 1.6, 210, HI)],
  ],
  # GUN EQUIP, rifle / auto: the MAG seated + the CHARGING HANDLE + a glint
  'eq_rifle': [
    [T('assaultriflereload1_0.wav', 0, 1.0, 0, '', 1.0, .55), T(GD, -12, 1.4, 330, HI)],
    [T('assaultriflereload1_0.wav', 0, 1.08, 0, '', 1.0, .55), T('clipload1.wav', -5, .95, 0), T(GD, -12, 1.55, 310, HI)],
    [T(R + 'x_100-CC0-SFX_0/tools_03.ogg', -6, .8), T('shotguncock_0.wav', 0, 1.05, 60), T(GD, -12, 1.45, 300, HI)],
  ],
  # GUN EQUIP, rocket launcher / heat-seeker: "a giant PROPANE TANK being moved" -- a heavy hollow CLUNK, a gas HISS, the LATCH
  'eq_heavy': [
    [T(R + 'x_100-CC0-SFX_0/metal_09.ogg', 0, .55), T(R + 'x_100-CC0-SFX_0/noise_01.ogg', -11, .8, 120, 'highpass=f=3000'), T(RP + 'lock_02.ogg', -3, .8, 420)],
    [T(R + 'x_100-CC0-SFX_0/metal_08.ogg', 0, .55), T(R + 'x_100-CC0-SFX_0/noise_02.ogg', -11, .85, 140, 'highpass=f=3000'), T(RP + 'lock_01.ogg', -3, .75, 450)],
    [T(R + 'x_100-CC0-SFX_0/pot_02.ogg', 0, .5), T(R + 'x_100-CC0-SFX_0/noise_01.ogg', -11, .75, 130, 'highpass=f=3000'), T(RP + 'chain_01.ogg', -8, .8, 60), T(RP + 'lock_02.ogg', -3, .7, 440)],
  ],
  # AMMO: a clean clip-in CLICK + a short SHIMMER
  'am': [
    [T('clipload1.wav', 0, 1.0), T('singlebullet1.wav', -6, 1.2, 40), T(GD, -9, 1.3, 120, HI)],
    [T('clipload2.wav', 0, 1.0), T(KC + 'chips-stack-2.ogg', -8, 1.2, 30), T(GD, -9, 1.45, 110, HI)],
    [T('clipload1.wav', 0, 1.1), T(KC + 'chips-stack-4.ogg', -8, 1.3, 25), T(GD, -9, 1.38, 120, HI)],
  ],
  # VOLTS: ONE tonal coin (the same pitch in every variant, so the code's combo ladder can climb it in semitones) + a casino CHIP click + a tiny DING
  'vt': [[T('coin.wav', 0, 1.0, 0, '', 0, .35), T(KC + 'chips-stack-%d.ogg' % n, -7, 1.15), T('bell_ding2.wav', -15, 2.0, 30, '', 0, .5)] for n in (1, 3, 5)],
  # A LOOT CRATE OPENS: the latch + a hiss + the reveal sparkle
  'crate_open': [
    [T(RP + 'lock_01.ogg', 0, 1.0), T(R + 'x_100-CC0-SFX_0/noise_02.ogg', -12, 1.0, 60, 'highpass=f=3500'), T(GD, -5, 1.0, 160), T('bell_ding1.wav', -14, 1.5, 200, '', 0, .5)],
    [T(RP + 'lock_02.ogg', 0, 1.05), T(R + 'x_100-CC0-SFX_0/noise_01.ogg', -12, 1.1, 50, 'highpass=f=3500'), T(GD, -5, 1.12, 150), T('bell_ding3.wav', -14, 1.5, 190, '', 0, .5)],
  ],
})
# (build 377) RELOADS, one per gun class, READY TO HOOK UP (there is no reload mechanic yet -- 06 sfxReload(w) waits for one)
SETS.update({
  'rl_pistol': [[T('reload.wav', 0, 1.0)], [T('x_gun_reload_-_starninjas/gun_reload.1.ogg', 0, 1.0), T(GD, -14, 1.5, 820, HI)]],
  'rl_rifle': [[T('assaultriflereload1_0.wav', 0, 1.0)], [T('x_gun_reload_-_starninjas/gun_reload.2.ogg', 0, 1.0)]],
  'rl_auto': [[T('gunreload1.wav', 0, 1.0)], [T('assaultriflereload1_0.wav', 0, 1.1)]],
  # the launcher: the empty tube's latch pops, the heavy tank CLUNKS in on a chain rattle, the gas HISSES, the breech LATCHES shut
  'rl_heavy': [
    [T(RP + 'lock_01.ogg', -3, .7), T(R + 'x_100-CC0-SFX_0/metal_09.ogg', 0, .5, 300), T(RP + 'chain_02.ogg', -8, .8, 330), T(R + 'x_100-CC0-SFX_0/noise_01.ogg', -11, .6, 650, 'highpass=f=2500'), T(RP + 'lock_02.ogg', -1, .7, 1150), T(R + 'x_100-CC0-SFX_0/slam_04.ogg', -6, .6, 1150, LOW)],
    [T(RP + 'lock_02.ogg', -3, .75), T(R + 'x_100-CC0-SFX_0/metal_08.ogg', 0, .5, 280), T(RP + 'chain_01.ogg', -8, .85, 300), T(R + 'x_100-CC0-SFX_0/noise_02.ogg', -11, .6, 620, 'highpass=f=2500'), T(RP + 'lock_01.ogg', -1, .7, 1100), T(R + 'x_100-CC0-SFX_0/slam_04.ogg', -6, .55, 1100, LOW)],
  ],
})
# (build 389, his: "more of a CASINO thing -- the cha-ching, the cash... trigger people's dopamine hits") THE VOLTS PAYOUT. Sources in dl2 (see AUDIO.md).
# A register's 'cha-ching' is a drawer CLUNK ('cha') + a struck BELL ('ching'): built that way from a mechanical clunk + a real bell, no synth.
CN, BL = 'x_coins_-_starninjas/coin.', 'bell_ding3.wav'
SETS.update({
  # each volt: a crisp COIN clink + the bright CHING (ONE bell in every variant: the code's pitch ladder climbs it in tune)
  'cv': [[T(CN + '%d.ogg' % n, 0, r), T(BL, -5, 1.5, 15, 'highpass=f=900', 0, .45)] for n, r in ((2, 1.0), (6, 1.0), (8, .95), (10, 1.05))],
  # every 5th in a chain / a big pickup: the PAYOUT -- a coin cascade spills, the drawer clunks, the bell rings twice (the jackpot ring)
  'cv_big': [
    [T('coinsplash.ogg', 0, 1.0), T(RP + 'item_coins_04.ogg', -3, 1.05, 60), T('lightclunk1.wav', -4, 1.0, 0), T('bell_ding2.wav', -3, 1.5, 40, 'highpass=f=700'), T('bell_ding2.wav', -6, 2.0, 190, 'highpass=f=700')],
    [T('coinsplash.ogg', 0, .92), T('snd_purchase_0.wav', -4, 1.1, 40, '', 0, .9), T('lightclunk2.wav', -4, 1.0, 0), T('bell_ding4.wav', -3, 1.5, 40, 'highpass=f=700'), T('bell_ding4.wav', -6, 2.0, 180, 'highpass=f=700')],
  ],
  # the end of a long chain: the TALLY -- a solid KA-CHING (the register clunk + its bell) over a jingle of coins
  'cv_tally': [
    [T('clank1.wav', -2, 1.1, 0, '', 0, .3), T('bell_ding1.wav', 0, 1.25, 70, 'highpass=f=600'), T('snd_purchase_0.wav', -6, 1.0, 90, '', 0, .9)],
    [T('mechanical2.wav', -2, 1.15, 0, '', 0, .3), T('bell_ding3.wav', 0, 1.2, 70, 'highpass=f=600'), T(RP + 'item_coins_04.ogg', -6, 1.0, 90)],
  ],
})
# (build 446) HIT FEEDBACK (12b_hitfx, was a synth tick + a two-note synth kill): recorded. Sources in dl2 (+ ../dl/).
CC = 'x_Click_Clips/click'
SETS.update({
  # the HIT MARKER: a crisp click + a tiny metallic tink on top + a touch of low weight under it
  'hm_tick': [[T(CC + c + '.wav', 0, r, 0, 'highpass=f=400', 0, .1), T(R + 'x_100-CC0-SFX_0/metal_02.ogg', -9, 1.7, 0, 'highpass=f=2500', 0, .1), T(R + 'thud3.wav', -12, 1.3, 0, LOW, 0, .1)]
              for c, r in (('2', 1.15), ('17', 1.1), ('4', 1.0), ('1', 1.2))],
  # a BODY hit (players / bots): a meaty thud + a slap
  'hm_body': [[T(R + 'thud3.wav', 0, r), T(R + 'x_100-CC0-SFX_0/hit_03.ogg', -4, r * 1.1), T(CC + '2.wav', -10, 1.1, 0, 'highpass=f=400', 0, .08)] for r in (1.0, 1.12, .9)],
  # the KILL CONFIRM: a sharp blade SHING + a bright bell glint over a low THUMP -- distinct, rewarding
  'hm_kill': [
    [T(R + 'x_sword_clash_-_starninjas_0/sword_clash.5.ogg', -2, 1.3, 0, 'highpass=f=1500', 0, .45), T('bell_ding3.wav', -9, 2.0, 10, 'highpass=f=1000', 0, .4), T(R + 'explosion_dull.flac', 0, .8, 0, LOW), T(CC + '2.wav', -4, 1.0, 0, '', 0, .08)],
    [T(R + 'x_sword_clash_-_starninjas_0/sword_clash.2.ogg', -2, 1.35, 0, 'highpass=f=1500', 0, .45), T('bell_ding2.wav', -9, 2.0, 10, 'highpass=f=1000', 0, .4), T(R + 'crush.wav', -2, .75, 0, LOW), T(CC + '17.wav', -4, 1.0, 0, '', 0, .08)],
  ],
})
# (build 449) HER HURT SET: one voice throughout -- AuraVoice's CC0 "female hurt grunts / groans" (dl4/grunts.ogg) cut into its 7 takes, by length:
# the short ones are LIGHT hits, the longer ones HEAVY, the longest the K.O. groan (over a body-fall thud). Plus the READY... GO! sting (no voice).
GR = 'grunts.ogg'
SETS.update({
  'hurt_light': [[T(GR, 0, 1.0, 0, 'highpass=f=90', a, b - a)] for a, b in ((3.71, 4.13), (2.09, 2.71), (.33, 1.15))],
  'hurt_heavy': [[T(GR, 0, 1.0, 0, 'highpass=f=90', a, b - a), T('../dl/thud3.wav', -10, .9, 0, LOW)] for a, b in ((7.32, 8.10), (9.31, 10.29), (11.68, 12.57))],
  'hurt_down': [[T(GR, 0, .96, 0, 'highpass=f=90', 4.91, 1.19), T('../dl/crush.wav', -6, .7, 650, LOW), T('../dl/x_sfx_breaking_and_falling/bfh1_hit_07.ogg', -8, .8, 700, LOW)]],
  # READY... GO!: an electric charge RISES, then the HIT -- a low boom + a blade shing + a bell
  'ready_go': [[T('../dl3/charge.wav', -2, 1.0, 0, 'highpass=f=150', 0, 1.0), T('../dl/whoosh2.wav', -6, 1.3, 400, 'highpass=f=400', .15, .6),
                T('../dl/explosion_dull.flac', 0, .75, 1000, LOW), T('../dl/x_sword_clash_-_starninjas_0/sword_clash.5.ogg', -3, 1.2, 1000, 'highpass=f=1200', 0, .5),
                T('../dl2/bell_ding3.wav', -8, 1.5, 1010, 'highpass=f=800', 0, .6)]],
})
# (build 564, his: "little noises for her when she does a melee -- action noises like in video games, like she's doing karate... NOT those hurt noises")
# HER MELEE EFFORT VOICE: Cici Fyre's CC0 "RPG Voice Starter Pack", TYPE 2 (the medium-tone voice: the closest register to AuraVoice's grunts, ~380 Hz) --
# its three ATTACK shouts (the kiai: 'hah! / hyah!') nudged a touch lower to sit with her, and its three JUMP efforts (short exertions / breaths). Sources in dl4.
RV = 'x_rpgv/RPG Voice Starter Pack/Type 2/'
SETS.update({
  'mv_kiai': [[T(RV + 'attack%d.wav' % n, 0, .94, 0, 'highpass=f=110')] for n in (1, 2, 3)],
  'mv_light': [[T(RV + 'jump%d.wav' % n, 0, .97, 0, 'highpass=f=110')] for n in (1, 2, 3)],
})
# (build 648, his: "ROBOTHEAD plays the girls' voice clips, which makes no sense... every girl gets her OWN voice... male heroes need a male set") PER-HERO VOICES.
# Run with SRC = dl4. Each heroine is a DIFFERENT performer: Cici Fyre's CC0 RPG Voice Starter Pack has three -- TYPE 2 is CYANIDE's kiai (mv_*, above; her hurt
# grunts are AuraVoice), TYPE 1 (the cutesy voice) is PEACHES (pv_*), TYPE 3 (the mature / tomboyish voice) is YELLOW (yv_*). The MALE set (xv_*) is the CC0
# "Voice clip pack: male adventurer (RPG)" (dl5). ROBOTHEAD has no recorded voice: his chirps are built live in 06 (robotVoice).
MA = '../dl5/x_madv/RPG Male Adventurer/'
def fem(t, pre):
    D = 'x_rpgv/RPG Voice Starter Pack/Type %d/' % t; HP = 'highpass=f=110'
    return {pre + '_kiai': [[T(D + 'attack%d.wav' % n, 0, 1.0, 0, HP)] for n in (1, 2, 3)],
            pre + '_light': [[T(D + 'jump%d.wav' % n, 0, 1.0, 0, HP)] for n in (1, 2, 3)],
            pre + '_hurtl': [[T(D + 'damaged%d.wav' % n, 0, 1.03, 0, HP)] for n in (1, 2, 3)],
            pre + '_hurth': [[T(D + 'damaged%d.wav' % n, 0, .94, 0, HP), T('../dl/thud3.wav', -10, .9, 0, LOW)] for n in (1, 2, 3)],
            pre + '_down': [[T(D + 'damaged2.wav', 0, .84, 0, HP), T('../dl/crush.wav', -6, .7, 380, LOW), T('../dl/x_sfx_breaking_and_falling/bfh1_hit_07.ogg', -8, .8, 420, LOW)]]}
SETS.update(fem(1, 'pv')); SETS.update(fem(3, 'yv'))
SETS.update({
  'xv_kiai': [[T(MA + 'attack%d.wav' % n, 0, 1.0, 0, 'highpass=f=80')] for n in (0, 1, 2, 3, 4)],
  'xv_big': [[T(MA + 'attackbig%d.wav' % n, 0, 1.0, 0, 'highpass=f=80', 0, .8)] for n in (0, 1, 2)],
  'xv_light': [[T(MA + f, 0, 1.0, 0, 'highpass=f=80')] for f in ('jump0.wav', 'jump1.wav', 'attack5.wav')],
  'xv_hurtl': [[T(MA + 'hurt%d.wav' % n, 0, 1.0, 0, 'highpass=f=80')] for n in (3, 6, 8, 9)],
  'xv_hurth': [[T(MA + 'hurt%d.wav' % n, 0, 1.0, 0, 'highpass=f=80', 0, .9), T('../dl/thud3.wav', -10, .85, 0, LOW)] for n in (0, 2, 1)],
  'xv_down': [[T(MA + 'death1.wav', 0, 1.0, 0, 'highpass=f=80'), T('../dl/crush.wav', -6, .7, 900, LOW)]],
})
VMAXLEN = ({k: v for p in ('pv', 'yv', 'xv') for k, v in ((p + '_kiai', .6), (p + '_light', .45), (p + '_hurtl', .55), (p + '_hurth', .75), (p + '_down', 1.9))}); VMAXLEN['xv_big'] = .85
# the HEARTBEAT (low HP) is the CC0 "heartbeat sounds" slow loop as it is (already seamless): levelled + encoded by hand --
#   ffmpeg -i dl4/heartbeat_slow_0.wav -af loudnorm=I=-18:TP=-1.5 -ac 1 -ar 44100 -b:a 96k audio/loop_heart.mp3
# (build 524, his: "this little tink-ting noise when the blocks are falling out of the sky -- I don't like the metal") BUILD-IN: a block settling into place
# (the rebuild rain, the voxel regrow). Soft, LOW, muffled stone thocks -- heavily lowpassed, pitched down, no metal. Sources in dl (run with SRC = dl).
MUF = 'lowpass=f=900,lowpass=f=900'
SETS.update({
  'build_in': [
    [T('thud3.wav', 0, .8, 0, MUF), T('small_rock_impact.wav', -8, .75, 0, MUF)],
    [T(B + 'hit_08.ogg', 0, .75, 0, MUF), T(B + 'rock_falling_04.ogg', -10, .7, 10, MUF)],
    [T('thud3.wav', 0, .7, 0, MUF), T(B + 'hit_06.ogg', -6, .7, 0, MUF)],
    [T(B + 'hit_07.ogg', -2, .8, 0, MUF), T('small_rock_impact.wav', -9, .7, 0, MUF)],
  ],
})
# the LOOPS (jetpack roar, sword hum): a steady stretch of a long source, its tail crossfaded into its head so it repeats without a seam
LOOPS = { 'loop_jet': ('rocket_l.mp3', 2.0, 2.4, 'highpass=f=60'), 'loop_hum': ('drone55.wav', 30.0, 2.4, 'lowpass=f=1400') }
MAXLEN = {'mv_kiai': .5, 'mv_light': .4, 'fj_pfft': .25, 'build_in': .35, 'hurt_light': .9, 'hurt_heavy': 1.1, 'hurt_down': 1.7, 'ready_go': 1.7, 'hm_tick': .12, 'hm_body': .3, 'hm_kill': .55, 'cv': .45, 'cv_big': 1.3, 'cv_tally': 1.2, 'rl_pistol': 1.7, 'rl_rifle': 1.7, 'rl_auto': 1.7, 'rl_heavy': 1.8, 'eq_pistol': .6, 'eq_rifle': .75, 'eq_heavy': 1.0, 'am': .45, 'vt': .55, 'crate_open': .8, 'bh_stone': .55, 'bh_metal': .45, 'bh_rico': .6, 'bh_wood': .45, 'bh_dirt': .5, 'beep': .22, 'jingle': 1.3, 'sw_break_stone': 1.9, 'sw_break_metal': 1.9, 'xboom': 2.4, 'launch': 1.2, 'swing': .45, 'throw': .3}
MAXLEN.update(VMAXLEN)  # (build 648) the per-hero voices' lengths

def run(a): return subprocess.run(a, capture_output=True, text=not any(x == 'f32le' for x in a) or a[-1] != '-')
def build(name, layers, out):
    args, chains = ['ffmpeg', '-y', '-v', 'error'], []
    for i, (f, db, r, ms, flt, ss, du) in enumerate(layers):
        args += (['-ss', str(ss)] if ss else []) + (['-t', str(du)] if du else []) + ['-i', os.path.join(SRC, f)]
        c = f'[{i}:a]aformat=channel_layouts=mono,aresample=44100,silenceremove=start_periods=1:start_threshold=-50dB,asetrate={int(44100 * r)},aresample=44100'
        if flt: c += ',' + flt
        c += f',volume={db}dB'
        if ms: c += f',adelay={ms}'
        chains.append(c + f'[l{i}]')
    L = MAXLEN.get(re.sub(r'_\d+$', '', name), 1.25)
    mix = ''.join(f'[l{i}]' for i in range(len(layers))) + f'amix=inputs={len(layers)}:normalize=0:duration=longest,'
    fd = .03 if re.sub(r'_\d+$', '', name) in globals().get('NOFADE', ()) else min(.35, L * .4)
    mix += f'acompressor=threshold=-14dB:ratio=3:attack=2:release=120,atrim=0:{L},afade=t=out:st={L - fd:.2f}:d={fd:.2f}[m]'
    tmp = out + '.wav'
    r = run(args + ['-filter_complex', ';'.join(chains + [mix]), '-map', '[m]', tmp])
    if r.returncode: sys.exit(name + ': ' + r.stderr)
    vd = run(['ffmpeg', '-i', tmp, '-af', 'volumedetect', '-f', 'null', '-']).stderr
    mx, mn = (float(re.search(k + r'_volume: (-?[\d.]+)', vd).group(1)) for k in ('max', 'mean'))
    g = min(-17 - mn, -1 - mx + 7)  # every set at the same LOUDNESS (mean -17 dB), peaks pushed at most 7 dB into the limiter
    run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-af', f'volume={g}dB,alimiter=limit=0.89:attack=1:release=60', '-ac', '1', '-ar', '44100', '-b:a', '96k', out])
    os.remove(tmp)

def build_loop(name, f, ss, du, flt, out, xf=.3):
    import numpy as np
    raw = run(['ffmpeg', '-v', 'error', '-ss', str(ss), '-t', str(du + xf), '-i', os.path.join(SRC, f), '-af', flt, '-ac', '1', '-ar', '44100', '-f', 'f32le', '-']).stdout
    x = np.frombuffer(raw.encode('latin1') if isinstance(raw, str) else raw, np.float32).copy(); n, k = int(du * 44100), int(xf * 44100)
    y = x[:n].copy(); r = np.linspace(0, 1, k, dtype=np.float32); y[:k] = y[:k] * r + x[n:n + k] * (1 - r)   # the tail fades out over the head fading in
    y *= 10 ** (-17 / 20) / (np.sqrt(np.mean(y ** 2)) + 1e-9); y = np.clip(y, -.89, .89)
    tmp = out + '.f32'; y.tofile(tmp)
    run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', tmp, '-b:a', '96k', out]); os.remove(tmp)

# (build 388, his: "a PLASMA GRIND -- almost like a plasma sword cutting through metal or cement") THE SLIDE: a LAYERED LOOP -- an electric blade hum,
# a crackle of sparks, a hiss / sizzle, and the gritty SCRAPE of a block dragged on cinder block -- mixed sample-for-sample, then looped seamlessly.
# Its sources are in a THIRD download folder (dl3); see audio/AUDIO.md. Layers: (file, dB, rate, start s, filter)
MIXLOOPS = {
  'loop_slide': ([('light_sabre1.mp3', 0, 1.0, 59.1, 'lowpass=f=3000'), ('snaploop.wav', 2, 1.0, 0.0, 'highpass=f=900'), ('turbo.wav', -9, 1.15, 2.0, 'highpass=f=3500'),
                  ('scrape-1.ogg', -3, .8, 0.0, 'highpass=f=150'), ('scrape-2.ogg', -3, .85, 0.0, 'highpass=f=150')], 2.4),
}
def build_mixloop(layers, du, out, xf=.3):
    import numpy as np
    n, k = int(du * 44100), int(xf * 44100); acc = np.zeros(n + k, np.float32); pos = 0
    for f, db, r, ss, flt in layers:
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ss), '-i', os.path.join(SRC, f), '-af', f'aformat=channel_layouts=mono,aresample=44100,asetrate={int(44100 * r)},aresample=44100,{flt}',
                              '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], capture_output=True).stdout
        x = np.frombuffer(raw, np.float32); x = x / (np.sqrt(np.mean(x ** 2)) + 1e-9) * 10 ** (db / 20)   # each layer to its own level first
        if f.startswith('scrape'):   # the scrapes are short: lay them end to end, the second one where the first runs out
            L = min(len(x), n + k - pos); acc[pos:pos + L] += x[:L]; pos += int(L * .92); continue
        reps = int(np.ceil((n + k) / max(1, len(x)))); acc += np.tile(x, reps)[:n + k]
    y = acc[:n].copy(); r = np.linspace(0, 1, k, dtype=np.float32); y[:k] = y[:k] * r + acc[n:n + k] * (1 - r)
    y *= 10 ** (-17 / 20) / (np.sqrt(np.mean(y ** 2)) + 1e-9); y = np.clip(y, -.89, .89); tmp = out + '.f32'; y.tofile(tmp)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', tmp, '-b:a', '96k', out]); os.remove(tmp)
# (build 531, his: "her FEET JETS... a little noise, not as loud as the jetpack, subtle -- an air compressor, or a little plasma noise, a 'wawawa'")
# THE FOOT JETS: a soft plasma HISS / compressor breath (the electricity pack's steady turbo hiss, band-limited) over a faint electric tone + a whisper of crackle.
# The 'wawawa' wobble is added live (an LFO on its filter + gain, 06 sfxFootJet). Plus a tiny 'pfft' ignition. Sources in dl3.
MIXLOOPS['loop_footjet'] = ([('turbo.wav', 0, 1.0, 2.0, 'highpass=f=1200,lowpass=f=6500'), ('shieldloop.wav', -14, 1.0, 0.0, 'lowpass=f=1100'),
                             ('snaploop.wav', -15, 1.2, 0.0, 'highpass=f=2500')], 2.0)
# (build 731, his: "I want a cooler plasma thing, something more sexy on the ears") THE FOOT JETS, take 2: a smooth, warm plasma THRUSTER -- Kenney's
# thrusterFire (a soft roar, lowpassed: the bed) + spaceEngine (low warmth) + the rocket's steady burn top end only (an airy hiss) + engineCircular
# bandpassed high and quiet (a shimmer). No crackle / buzz layers. Seamless 3 s loop (0.4 s crossfade). Kenney Sci-Fi Sounds = CC0 (dl6).
MIXLOOPS['loop_footjet'] = ([('../dl6/sci-fi_sounds/Audio/thrusterFire_001.ogg', 0, 1.0, 1.3, 'lowpass=f=2600'), ('../dl6/sci-fi_sounds/Audio/spaceEngine_000.ogg', -5, 1.0, 1.3, 'lowpass=f=900'),
                             ('rocket_l.mp3', -11, 1.0, 1.5, 'highpass=f=2500,lowpass=f=8000'), ('../dl6/sci-fi_sounds/Audio/engineCircular_000.ogg', -16, 1.0, 1.0, 'bandpass=f=4800:w=2500')], 3.0)
SETS.update({
  'fj_pfft': [[T('spark.wav', -3, 1.3, 0, 'highpass=f=1500', 0, .15), T('../dl/whoosh2.wav', 0, 2.2, 0, 'highpass=f=900', .3, .25)],
              [T('continuousspark.wav', -3, 1.2, 0, 'highpass=f=1500', 0, .15), T('../dl/whoosh2.wav', 0, 2.5, 0, 'highpass=f=900', 1.4, .25)]],
})
SETS.update({
  # THE IGNITE + BITE: an electric ground hit + a spark spit + a sub thump + the first scrape
  'slide_start': [
    [T('groundhit.wav', 0, 1.0), T('spark.wav', -4, 1.0, 10), T('../dl/explosion_dull.flac', -6, .7, 0, LOW), T('scrape-1.ogg', -6, 1.0, 60, '', 0, .4)],
    [T('groundhit.wav', 0, .9), T('continuousspark.wav', -4, 1.0, 20), T('../dl/crush.wav', -8, .75, 0, LOW), T('scrape-2.ogg', -6, 1.05, 50, '', 0, .4)],
  ],
  # THE TAIL: the blade powering down + the last scrape + a sizzle
  'slide_end': [
    [T('powerdown.wav', -2, 1.4, 0, '', 0, 1.0), T('scrape-1.ogg', -6, .9, 0, '', .6, .5), T('spark.wav', -8, .8, 80)],
    [T('powerdown.wav', -2, 1.55, 0, '', 0, 1.0), T('scrape-2.ogg', -6, .95, 0, '', .7, .5), T('continuousspark.wav', -8, .8, 60)],
  ],
})
MAXLEN.update({'slide_start': .55, 'slide_end': .6})

# (build 730) THE PISTOL TYPES (his, on the build-687 synths: "really stupid... did you pull those from our sound library or just make them with like
# 10-bit whatever?") -- RECORDED + LAYERED now, like the impacts: a transient (a real 9 mm shot, filtered) + a designed sci-fi body + an electric tail.
# Sources (all CC0 unless noted, see audio/CREDITS.txt): Kenney "Sci-Fi Sounds" (KS), rubberduck/Kenney packs not used; the Electricity game sound
# pack + Electricity sound effects (EL: spark, continuousspark, snaploop, groundhit, charge, chargestart); Zane Little "Theremin Laser SFX" (TH: real
# theremin takes); the game's own pistol_shot_* (CZ 9 mm, Vincent Sevedge, CC-BY 3.0), sw_metal_* and bh_metal_* (our earlier CC0 builds).
KS, EL = '../dl6/sci-fi_sounds/Audio/', '../dl3/'
TH = "../dl7/x_theremin_lasers/Zane's Theremin Lasers/Short/"
AU = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'audio') + '/'
SNAP = 'highpass=f=2200'
SETS.update({
  # PLASMA: a heavy energy blaster -- the shot's low THUMP (lowpassed, pitched down) + a big laser body pitched down (weight) + a spark ZAP + a sizzle
  'gn_plasma': [
    [T(AU + 'pistol_shot_1.mp3', -5, .62, 0, 'lowpass=f=900'), T(KS + 'laserLarge_000.ogg', 0, .72), T(EL + 'spark.wav', -5, .9, 8), T(EL + 'snaploop.wav', -12, 1.0, 55, SNAP, 2.0, .4)],
    [T(AU + 'pistol_shot_2.mp3', -5, .6, 0, 'lowpass=f=900'), T(KS + 'laserLarge_002.ogg', 0, .68), T(EL + 'continuousspark.wav', -6, .95, 8), T(EL + 'snaploop.wav', -12, 1.0, 55, SNAP, 3.0, .4)],
    [T(AU + 'pistol_shot_3.mp3', -5, .64, 0, 'lowpass=f=900'), T(KS + 'laserLarge_004.ogg', 0, .75), T(EL + 'spark.wav', -5, .8, 8), T(EL + 'snaploop.wav', -12, 1.0, 55, SNAP, 1.2, .4)],
  ],
  # its HIT: a wet splash + a spark burst + the crackle fizzing out + a dull knock under it
  'gn_plasma_hit': [
    [T(KS + 'slime_000.ogg', -3, .9), T(EL + 'spark.wav', -2, .85), T(EL + 'snaploop.wav', -9, 1, 30, SNAP, .5, .45), T(KS + 'impactMetal_001.ogg', -8, .8, 0, 'lowpass=f=500')],
    [T(KS + 'slime_000.ogg', -3, .8), T(EL + 'continuousspark.wav', -2, .9), T(EL + 'snaploop.wav', -9, 1, 30, SNAP, 2.6, .45), T(KS + 'impactMetal_002.ogg', -8, .8, 0, 'lowpass=f=500')],
    [T(KS + 'slime_000.ogg', -3, 1.0), T(EL + 'spark.wav', -2, .75), T(EL + 'snaploop.wav', -9, 1, 30, SNAP, 3.8, .45), T(KS + 'impactMetal_000.ogg', -8, .8, 0, 'lowpass=f=500')],
  ],
  # LASER: a tight modern rifle crack -- a big laser body sped up + the shot's top end (the CRACK) + a small laser for the bright edge
  'gn_laser': [
    [T(KS + 'laserLarge_001.ogg', 0, 1.15), T(AU + 'pistol_shot_2.mp3', -9, 1.15, 0, 'highpass=f=1800'), T(KS + 'laserSmall_003.ogg', -5, .9)],
    [T(KS + 'laserLarge_003.ogg', 0, 1.2), T(AU + 'pistol_shot_3.mp3', -9, 1.15, 0, 'highpass=f=1800'), T(KS + 'laserSmall_000.ogg', -5, .95)],
    [T(KS + 'laserLarge_000.ogg', 0, 1.1), T(AU + 'pistol_shot_4.mp3', -9, 1.15, 0, 'highpass=f=1800'), T(KS + 'laserSmall_003.ogg', -5, 1.05)],
  ],
  # its HIT: a hot spark crackle + an electric ground hit + a tiny tick of metal
  'gn_laser_hit': [
    [T(EL + 'continuousspark.wav', 0, 1.0), T(EL + 'groundhit.wav', -4, 1.0), T(KS + 'impactMetal_004.ogg', -10, 1.2, 0, 'highpass=f=300')],
    [T(EL + 'spark.wav', 0, 1.1), T(EL + 'groundhit.wav', -4, .9), T(KS + 'impactMetal_002.ogg', -10, 1.3, 0, 'highpass=f=300')],
    [T(EL + 'continuousspark.wav', 0, .9), T(EL + 'groundhit.wav', -4, 1.1), T(KS + 'impactMetal_000.ogg', -10, 1.25, 0, 'highpass=f=300')],
  ],
  # RAIL CHARGE: the last 1.15 s of a recorded electric charge-up (rising to its peak) + the charge-start crackle on top; no fade (NOFADE)
  'gn_rail_charge': [
    [T(EL + 'charge.wav', 0, 1.0, 0, 'highpass=f=150', 2.55, 1.15), T(EL + 'chargestart.wav', -9, 1.0, 0, 'highpass=f=2000', .3, 1.15)],
  ],
  # RAIL FIRE: a massive crack-boom -- the 9 mm pitched down (the crack) + an explosion crunch + a sub explosion + a struck-metal RING + a big laser
  # pitched way down (the air TEAR)
  'gn_rail': [
    [T(AU + 'pistol_shot_1.mp3', -2, .78), T(KS + 'explosionCrunch_000.ogg', -2, .8), T(KS + 'lowFrequency_explosion_001.ogg', -3, 1.0), T(AU + 'sw_metal_1.mp3', -7, 1.0, 15), T(KS + 'laserLarge_002.ogg', -6, .55)],
    [T(AU + 'pistol_shot_2.mp3', -2, .75), T(KS + 'explosionCrunch_003.ogg', -2, .75), T(KS + 'lowFrequency_explosion_000.ogg', -3, 1.0, 0, '', 0, 1.0), T(AU + 'sw_metal_3.mp3', -7, 1.0, 15), T(KS + 'laserLarge_000.ogg', -6, .52)],
    [T(AU + 'pistol_shot_4.mp3', -2, .8), T(KS + 'explosionCrunch_001.ogg', -2, .82), T(KS + 'lowFrequency_explosion_001.ogg', -3, .9), T(AU + 'sw_metal_5.mp3', -7, 1.05, 15), T(KS + 'laserLarge_004.ogg', -6, .58)],
  ],
  # its HIT: a heavy crunch + a metal impact + a bullet-on-metal ring
  'gn_rail_hit': [
    [T(KS + 'explosionCrunch_002.ogg', 0, .85), T(KS + 'impactMetal_003.ogg', -2, .9), T(AU + 'bh_metal_2.mp3', -5, .9, 10)],
    [T(KS + 'explosionCrunch_000.ogg', 0, .9), T(KS + 'impactMetal_000.ogg', -2, .85), T(AU + 'bh_metal_4.mp3', -5, .9, 10)],
    [T(KS + 'explosionCrunch_004.ogg', 0, .8, 0, '', 0, .7), T(KS + 'impactMetal_001.ogg', -2, 1.0), T(AU + 'bh_metal_1.mp3', -5, .95, 10)],
  ],
  # RAY: a pulsing alien ray gun -- a real THEREMIN swoop (pitched down a touch) + a second theremin take an octave-ish up, offset (the warble
  # beats between them) + an electric crackle texture (bandpassed) + a force-field hum under it
  'gn_ray': [
    [T(TH + 'Space 4.wav', 0, .85), T(TH + 'Space 9.wav', -6, 1.12, 20), T(EL + 'snaploop.wav', -14, 1, 0, 'bandpass=f=3000:w=2500', 1.6, .4), T(KS + 'forceField_000.ogg', -8, 1.2, 0, 'lowpass=f=1200')],
    [T(TH + 'Space 5.wav', 0, .82), T(TH + 'Hyper 1.wav', -7, 1.0, 25), T(EL + 'snaploop.wav', -14, 1, 0, 'bandpass=f=3000:w=2500', 2.4, .4), T(KS + 'forceField_003.ogg', -8, 1.25, 0, 'lowpass=f=1200')],
    [T(TH + 'Smooth 14.wav', 0, .9), T(TH + 'Space 10.wav', -6, 1.08, 20), T(EL + 'snaploop.wav', -14, 1, 0, 'bandpass=f=3000:w=2500', 4.0, .4), T(KS + 'forceField_001.ogg', -8, 1.15, 0, 'lowpass=f=1200')],
  ],
  # its HIT: a crackling disintegration fizz -- the spark crackle + a force-field burst sped up + a theremin chirp pitched down + a spark
  'gn_ray_hit': [
    [T(EL + 'snaploop.wav', 0, 1, 0, 'highpass=f=800', .9, .5), T(KS + 'forceField_002.ogg', -4, 1.4), T(TH + 'Hyper 3.wav', -6, .7), T(EL + 'spark.wav', -5, .9)],
    [T(EL + 'snaploop.wav', 0, 1, 0, 'highpass=f=800', 3.3, .5), T(KS + 'forceField_004.ogg', -4, 1.5), T(TH + 'Hyper 5.wav', -6, .72), T(EL + 'continuousspark.wav', -5, .9)],
    [T(EL + 'snaploop.wav', 0, 1, 0, 'highpass=f=800', 4.2, .5), T(KS + 'forceField_000.ogg', -4, 1.45), T(TH + 'Hyper 7.wav', -6, .68), T(EL + 'spark.wav', -5, 1.1)],
  ],
})
MAXLEN.update({'gn_plasma': .55, 'gn_plasma_hit': .6, 'gn_laser': .32, 'gn_laser_hit': .3, 'gn_rail_charge': 1.15, 'gn_rail': 1.3, 'gn_rail_hit': .8, 'gn_ray': .5, 'gn_ray_hit': .55})
NOFADE = {'gn_rail_charge'}

# (build 806) SURFACE FOOTSTEPS (his: "tag different materials as metal, asphalt, dirt, grass, maybe wood for crates... the footsteps should make different
# noises depending on what you're walking on"). New step sets (concrete / metal / wood / grass keep the build-114 step_stone / _metal / _wood / _grass):
#   st_asphalt: qubodup's Fantozzi STONE steps (CC0, outdoor hard ground), a touch darker + a grit layer;  st_dirt: Fantozzi SAND steps + tinyworlds' mud / gravel
#   (CC0);  st_glass: the concrete step, brightened, + a tiny glass tick (our imp_glass);  st_water: the concrete step muffled + a short splash (peludo, CC0).
# LANDINGS ld_<surf>: the ground thump (k_ground) + that surface's step pitched down, louder (one heavy plant).
FZ, DS = '../dl10/x_fant/Fantozzi-footsteps/flac/Fantozzi-', '../dl10/x_ds/'
SETS.update({
  'st_asphalt': [[T(FZ + f'Stone{lr}{i}.flac', 0, .92, 0, 'lowpass=f=5200'), T(DS + 'gravel.ogg', -15, 1.1, 0, 'highpass=f=1500', .17, .06)] for lr, i in (('L', 1), ('R', 1), ('L', 2), ('R', 3))],
  'st_dirt': [[T(FZ + f'Sand{lr}{i}.flac', 0, .9, 0, 'lowpass=f=4500'), T(DS + 'mud02.ogg', -9, 1.0, 0, '', ss, .06)] for (lr, i), ss in zip((('L', 1), ('R', 2), ('L', 3), ('R', 1)), (0, .1, .16, .22))],
  'st_glass': [[T(AU + f'step_stone_{i}.mp3', -1, 1.08, 0, 'highpass=f=250'), T(AU + f'imp_glass_hit_0{1 + i % 2}.mp3', -17, 1.5, 6, 'highpass=f=2500')] for i in (1, 2, 3, 4)],
  'st_water': [[T(AU + f'step_stone_{i}.mp3', -4, .9, 0, 'lowpass=f=1800'), T(f'../dl10/splash{1 + i % 2}_0.wav', -3, 1.25, 0, 'highpass=f=400', .6 + .05 * i, .3)] for i in (1, 2, 3, 4)],
})
for sf, src in (('asphalt', FZ + 'StoneL2.flac'), ('concrete', AU + 'step_stone_2.mp3'), ('metal', AU + 'step_metal_3.mp3'), ('wood', AU + 'step_wood_2.mp3'), ('grass', AU + 'step_grass_2.mp3'),
                ('dirt', FZ + 'SandR3.flac'), ('glass', AU + 'step_stone_3.mp3'), ('water', '../dl10/splash2_0.wav')):
    ss, du = ((.62, .45) if sf == 'water' else (0, 0))
    SETS['ld_' + sf] = [[T(AU + f'k_ground_{k}.mp3', -3, .85, 0, 'lowpass=f=900'), T(src, 0, r, 0, '', ss, du)] + ([T(AU + 'imp_glass_hit_01.mp3', -12, 1.3, 8, 'highpass=f=2000')] if sf == 'glass' else [])
                        for k, r in ((1, .82), (2, .76))]
MAXLEN.update({'st_asphalt': .35, 'st_dirt': .38, 'st_glass': .35, 'st_water': .42, **{'ld_' + k: .6 for k in ('asphalt', 'concrete', 'metal', 'wood', 'grass', 'dirt', 'glass', 'water')}})
ONLY = sys.argv[3:]  # optional: just these sets
for set_, vs in SETS.items():
    if ONLY and set_ not in ONLY: continue
    for k, layers in enumerate(vs, 1):
        o = os.path.join(OUT, f'{set_}_{k}.mp3'); build(f'{set_}_{k}', layers, o); print(o, os.path.getsize(o))
for nm, (f, ss, du, flt) in LOOPS.items():
    if ONLY and nm not in ONLY: continue
    o = os.path.join(OUT, nm + '.mp3'); build_loop(nm, f, ss, du, flt, o); print(o, os.path.getsize(o))
for nm, (layers, du) in MIXLOOPS.items():
    if ONLY and nm not in ONLY: continue
    o = os.path.join(OUT, nm + '.mp3'); build_mixloop(layers, du, o, .4 if nm == 'loop_footjet' else .3); print(o, os.path.getsize(o))
