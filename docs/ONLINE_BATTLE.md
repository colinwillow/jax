# THE BATTLEGROUND ONLINE: four players, each with a ride, robots and a mother hive

Read from the code and measured on Dec 24 (build 3181). The newest state is at the end ("BUILDS").

## 1. WHAT ONLINE PLAY IS TODAY

**The line.** A WebSocket to our own relay (`server/worker.js`, Cloudflare, one Durable Object per room code). It passes each message to everybody else in the room and adds the sender's id. It knows nothing of the game.
Limits: 12 per room, **60 messages a second per player (a burst of 120; more are dropped without a word)**, 24,000 bytes a message (more = thrown out), 90 s of silence = out.
Lost packets never lose a message, they hold up everything behind them (0.2 s and more): bad internet = the others freeze, then catch up. Supabase carries accounts and saves, not the play.

**Getting together.** A code (`CY-XXXX`, `?room=`), an invite link, or a quick match through the relay's match list. That list takes ffa4, 1v1, 2v2, 3v3, zombies, coop. A new name in it needs a server deploy.

**Who decides what**

| What | Who |
|---|---|
| each player's body, health, shots | that player's phone: 15 poses a second (all bones), shots as events |
| a hit on a player | the shooter's phone sees it, the victim's phone takes the damage |
| match clock, scores, places, the round | the host, twice a second |
| the match's bots | the host, 10 poses a second per bot, as if they were players |
| co-op enemies (old robots, walkers, the like) | the phone they are nearest to, 10 a second, handed over when it moves on |
| who is host | the one who opened the room, then the longest in it: every phone works it out alike, so when the host goes the next one is host at once |

**How many.** ffa4 = 4, 3v3 = 6; bots fill the empty places and give one up when a person comes. Somebody who reloads gets back in within 3 hours.

**Drawing the others.** 0.13 s behind, between the two poses around that moment. Poses are stamped when they ARRIVE, so a shaky line shakes the motion.

**The cars.** Only a hero's own car (12zzzj): where it is, folded / out / blown up, its parts and paint.

## 2. MEASURED (two browsers, this machine, our real relay code in `tools/netrelay.mjs`)

| | messages a second out | bytes a second out |
|---|---|---|
| a player, small hero (Cyan base), 12 poses/s reached | 15 | 11,600 |
| a player, Kuro (more bones, more gear), 12 poses/s reached | 17 | 19,400 |
| the same at the full 15 poses | about 18-20 | 14,500 / 24,400 |
| **a host with three bots (ffa4)** | **43 at 30 frames/s; 50 and more at 60** | 33,400 |

- One pose is 970 bytes (Cyan base) to 1,630 (Kuro). In a full match every phone takes in three of those streams.
- **The host is nearly at the relay's limit before a single robot is sent.** Shots, robots and chips on top would be dropped silently. So: everything a phone has to say in one frame goes out as one message.
- Only local: the environment these tests run in may not reach the real relay. Cloudflare's own delay, phones and mobile internet are NOT measured.

## 3. WHAT IS MISSING FOR THE BATTLEGROUND

1. **Cars:** any ride but the hero's own; steering, hover form, boost; damage, parts off; shooting somebody else's car; a turn that is as late as the position; a parked car more than 60 m off; three others' cars on a small phone (the limit is two).
2. **Mother mode has nothing online:** chips, buying, throwing, the robots and both mothers live on one phone, and it knows two sides, not four.
3. **The match list** has no "battle". A private code works without a server change.
4. **The end:** the result is a line of text in the status chip.

## 4. THE PLAN

- One message a frame per phone; the sender's own clock in it; each phone is drawn as late as its line needs, no later.
- Each player owns their ride. Another phone shows a car that breaks (12zzv) in its place; hits on it are sent to the owner, the owner's word counts.
- The host owns robots, chips and mothers. The robots go out as ONE packed swarm message, a few times a second; buys, throws and hits are asked of the host. Host gone = the next one takes over from the last swarm it saw.

## 5. TESTING

`tools/netplay.mjs <dir> <how many> '<query>'` keeps 1 to 4 browsers in one room and runs what is dropped into `<dir>`; `tools/netrelay.mjs` is the relay with a bad line in front (`/ctl?delay=75&jit=15&loss=.03` = 150 ms from phone to phone, 3 % lost each way) and a counter per socket (`/stat`).

## BUILDS
