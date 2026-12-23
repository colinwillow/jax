# Menu audit (Dec 23)

Every screen, upright (390 x 844) and sideways (844 x 390), OLD and NEW. NEW is behind the debug panel, TITLE: MENUS. Pictures: `images/feedback/bigpush/menus/`.

## What was wrong, worst first

| # | Screen | Finding | Now |
|---|---|---|---|
| 1 | Online room | a code and a START button: nobody could see who was in, or who was ready | done: everybody's own hero on a platform, with their state on it |
| 2 | Joining | dropped you straight into the match, and used the phone's own keyboard | done: lands in the room; our own letter pad |
| 3 | A friend drops | nothing on screen | done: their platform goes red, LEFT, then opens again; the room passes on if the host goes |
| 4 | Sideways panes | cut off at the bottom | done: two columns, fits 390 px high |
| 5 | Pause, end card | the HUD and toasts drew over them | done: they step back |
| 6 | Pause | ten equal buttons | done: RESUME big, pairs with an icon, LEAVE apart |
| 7 | Controls | a wall of text | done: touch / gamepad / keys, one row a move |
| 8 | Mode cards | small still pictures, all alike | done: the focused card is big and moves |
| 9 | Finding players | a spinner | done: open platforms that work while they search, PLAY NOW after 3 s |
| 10 | End card | plain box | done: hero, result, score plates, REMATCH |
| 11 | Race card, count, plates | plain text | done, on for everybody (UI kit) |
| 12 | Other sandboxes' cards | five different plain boxes | done, on for everybody |
| 13 | Race map | an empty box | done, on for everybody |
| 14 | Play buttons | thin grey circles | done, on for everybody (switch: BUTTONS ON THE SCREEN) |
| 15 | Health frame, small map frame | grey next to the new buttons | done, on for everybody (same switch; `tools/hud_painted.py`) |
| 16 | Swarm orders menu | plain rounded boxes | done, on for everybody (same switch) |
| 17 | Menu sounds | high ring and latch sounds | done in NEW: soft and low |
| 18 | Phone pages | an empty black top half | done: the place behind the page |
| 19 | DEBUG tab | sat on BACK and on the close button | done: folded to the left edge while a page is up |

## Still open

- **The big map's window** keeps its old plain frame (the race's roads are drawn in it).
- **Prints 16 to 35 and the paint shop's sticker sheets** are still the flat art (garage worker).
- **Never tried:** a real phone, the real online server, the sounds by ear, START launching a match for two real players, DROP IN, the round card between online rounds, walking every page with the keyboard.

## Before NEW becomes the default

1. Colin tries it on the phone and says yes.
2. Two real devices play one match from the room, and one of them drops and comes back.
