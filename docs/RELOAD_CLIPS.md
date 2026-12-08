# Reload + jam clips (if Colin wants real Mixamo clips instead of the procedural RELOAD ANIM)

The game builds the reloads and jams procedurally today (src/09h_reload.js, RLA). They use the arms and head only, on top of whatever she is doing. Real clips would replace that per family.

**Search Mixamo for these terms.** I could not check the live library from here, so treat them as search terms, not guaranteed exact titles. Download **In Place**, **Without Skin**, at 30 fps, on the Mixamo skeleton (our rigs look bones up by Mixamo name).

| Family (our weapons) | Reload: search | Jam / fumble: search |
|---|---|---|
| Pistol (pistol, arc) | "Pistol Reload", "Reloading" (pistol pack) | "Pistol" + "Look At" / "Inspect", "Frustrated", "Annoyed Head Shake" |
| Dual pistols | "Reloading" (dual), or 2x the pistol reload mirrored | same as pistol |
| Uzi / SMG | "Reloading" (rifle pack; the short SMG ones) | "Rifle Inspect", "Frustrated" |
| Rifle / auto rifle / shotgun | "Reloading" / "Rifle Reload" (standing + crouch versions), shotgun: "Shotgun Reload" / "Pump" | "Rifle Look", "Weapon Inspect", "Frustrated" |
| MG (minigun / heavy) | "Reloading" (heavy / rifle), or "Rifle Reload" slowed | "Heavy Weapon" + "Frustrated", "Annoyed" |
| Rocket launcher | "Bazooka Reload" / "Launcher Reload" (if present), else "Reloading" (rifle) | "Look At Weapon", "Frustrated" |

**How they would plug in.** Name them reload_pistol / reload_dual / reload_uzi / reload_long / reload_mg / reload_tube, plus jam_pistol / jam_long. Play them as an UPPER-BODY layer, masked from Spine up so the legs keep running or jumping, and time-scale each one to the reload bar's length (AR.len). Then:
- PERFECT / GOOD jumps to the clip's mag-in moment.
- JAM plays the jam clip over the penalty.
- RELOAD ANIM: OFF on the perf panel falls back to no animation.

The procedural version stays as the default for any hero that lacks a clip (NEW-HERO RULE).
