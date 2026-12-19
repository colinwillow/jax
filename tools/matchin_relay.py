# a minimal ROBITS-protocol relay for the MATCH BY INPUT test: join -> room_state; anything else -> everyone else in the room + {id}
import asyncio, json, sys, websockets
rooms = {}; nid = [0]; log = open(sys.argv[2], 'w')
async def h(ws):
    me = None; room = None
    try:
        async for raw in ws:
            m = json.loads(raw)
            if m.get('type') == 'join':
                nid[0] += 1; me = nid[0]; room = m['room']; rooms.setdefault(room, {})[me] = ws
                log.write(f'join {room} id{me} {m.get("name")}\n'); log.flush()
                await ws.send(json.dumps({'type': 'room_state', 'yourId': me, 'playerCount': len(rooms[room]), 'room': room})); continue
            if room is None: continue
            m['id'] = me; out = json.dumps(m)
            for k, w in list(rooms[room].items()):
                if k != me:
                    try: await w.send(out)
                    except Exception: pass
    finally:
        if room and me in rooms.get(room, {}):
            del rooms[room][me]
            for w in list(rooms[room].values()):
                try: await w.send(json.dumps({'type': 'player_left', 'id': me}))
                except Exception: pass
async def main():
    async with websockets.serve(h, '127.0.0.1', int(sys.argv[1])): await asyncio.Future()
asyncio.run(main())
