# League 3

A small browser MOBA, three against three, with its own game server. Players only need a browser.

## Play

1. Install [Node.js](https://nodejs.org), version 20 or newer.
2. On Windows, double click **Start game.bat**. On Mac or Linux, run `npm install`, then `npm start`.
3. Open http://localhost:8787, open a room, send the invite link, pick champions, start.

Keep the window open while you play. The computer running it is the server. People on the same network can join with the address the window shows. For people elsewhere, see below.

## Working on it

Each of us has a branch: `Cameron`, `Omie` and `Clug`. Changes are pushed to it automatically, and reach `main` through pull requests. The shared rules are in `CLAUDE.md`, and each of us has our own in `people/`.

## Rooms

Open rooms are listed on the front page, or join with a link or a four letter code. A room is one of two kinds:

- **Match**: three against three, no tools. Bots can fill empty seats.
- **Practice**: the same game with a side panel that everyone shares, or only the host. Every change reaches everyone at once.

## The practice panel

- **Practice**: gold, levels, teleport, no cooldowns, swap champion, dummies that stand or walk, bots that fight, waves, camps, bosses, towers, pause, speed, skip ahead and a damage meter.
- **Numbers**: about 600 sliders, from tower range to item prices. Changed ones are marked. Copy and paste to keep a set.
- **Map**: draw, erase, move or delete walls, brush and river while the game runs, mirrored across the map or not. Drag camps. Change lane width, towers per lane, jungle density and the rest of the map maker's settings live. Maps copy to and from the map maker.

What you change stays in the room for the next match.

## Getting the lowest ping

Ping is mostly distance to the server, so put it close to everyone.

| Where it runs | Good for |
| --- | --- |
| Your own computer, with port 8787 forwarded on the router | Friends who live near you. Nothing in between |
| Your own computer, with everyone on one Tailscale network | The same, without router settings. Everyone installs Tailscale |
| A small rented server in a city near the group | Regular play. Nobody has a host advantage, and it stays on |

For a rented server or a home server with Docker: `docker compose up -d --build`, then open port 8787.

## Hosting it, with every branch on its own address

On a new Ubuntu server, run this once as root, or paste it in as the startup script:

```bash
#!/bin/bash
curl -fsSL https://raw.githubusercontent.com/cameronnayeri/League-3/main/deploy/setup.sh | bash
```

After that the server looks for new commits every 30 seconds by itself:

| Branch | Address |
| --- | --- |
| `main` | the plain address |
| `anna` | `anna.` in front of it |
| `Ben/New-Map` | `ben-new-map.` in front of it |

- A new branch gets an address, and a deleted one loses it. Up to six run at once.
- `main` waits until nobody is in a match before it updates. Other branches update right away.
- A commit that does not start is never used. The last working version stays up.
- The start screen says which branch and commit you are on.

To use your own domain, point `play` and `*.play` at the server with two A records, then run the same command with `DOMAIN=play.example.com bash` at the end instead of `bash`. Certificates are handled for you.

On the server, `moba status` shows what is running and why something did not update, and `moba now` updates `main` without waiting.

## How it hides ping

- The server runs the match 60 times a second and decides everything: damage, gold, deaths and what each team can see.
- Your own champion runs on your computer the moment you click, then is compared with the server's answer for that same moment. Small differences are eased out.
- Other players are drawn a few hundredths of a second in the past so they move smoothly. That delay grows and shrinks with the connection.
- A team is never sent the position of an enemy it cannot see.

## Files

| File | What it is |
| --- | --- |
| `server.js` | Rooms, the match clock, and what each player is sent |
| `public/engine.js` | All the rules. Runs the same on the server and in the page |
| `public/online.js` | The player's side of the connection |
| `public/net.js` | The message format both sides share |
| `public/champs.js` | The champions |
| `public/world.js`, `public/gfx.js`, `public/city.js` | The 3D picture |
| `public/panel.js` | The practice panel and the in-game map editor |
| `public/game.js`, `public/page.html` | Drawing, controls and menus |
| `public/maps.js`, `public/mapgen.js` | The maps |
| `deploy/` | The server setup above |
| `test/` | `npm test` plays scripted matches, also over a slow connection |

[CODE.md](CODE.md) shows how they work together.

## Credits

Ability pictures are made from Fluent Emoji by Microsoft (MIT). The typeface is Overpass (SIL Open Font License). Polygon clipping by Clipper (Boost).
