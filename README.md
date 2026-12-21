# Top Answers

A host-run survey game for two teams on one screen (laptop or TV). Built with React + Vite.

## Run it locally

```powershell
.\start.ps1
```

Opens http://localhost:5173. (Or `npm install` then `npm run dev` if Node is on your PATH.)

### On a phone, tablet or Mac (same Wi-Fi)

The server also listens on your local network. Vite prints a **Network** address when it starts,
for example `http://192.168.4.27:5173`. Open that on any device on the same Wi-Fi. The first time,
Windows may ask whether to let Node.js through the firewall: allow it on **private** networks.

On iPhone/iPad (Safari): Share → **Add to Home Screen**. On Android (Chrome): menu → **Add to Home screen**.
It then opens full-screen like an app.

### Hosting on Netlify

The repo includes `netlify.toml`. In Netlify: **Add new site → Import an existing project → GitHub**,
pick this repo, and keep the detected settings (build command `npm run build`, publish directory `dist`).
Every push to `main` then redeploys automatically.

`npm run build` creates a static `dist/` folder, so any other static host works too. Paths are relative,
so a sub-folder works as well.

## Phone remote

Run the game from your phone while the board is on a TV or laptop:

1. During a game, click **Phone remote** on the board. It shows a QR code and a 4-letter room code.
2. Scan the QR code with the phone, or open the site on the phone, tap **Use as phone remote** and enter the code.
3. The phone shows the hidden answers (with accepted alternates), scores and strikes. Tap buzz-ins, answers,
   strikes, play/pass, next round and undo there; the board updates instantly.

How it works: the phone connects **directly** to the board over WebRTC using [PeerJS](https://peerjs.com).
PeerJS's free public server is used only to introduce the two devices. No account, keys or server of our own,
so it works on Netlify and locally. Notes:

- Both devices need internet access to pair. Same Wi-Fi is most reliable; some strict networks
  (corporate/hotel Wi-Fi, some mobile carriers) block direct connections.
- Anyone with the room code can control the board. Codes are random; reload the board tab for a new one.
- If the phone sleeps or the board reloads, the phone reconnects by itself (a board reload starts a fresh game).
- The phone runs the Lightning Round too: buzz-ins, answers, misses, swaps and next question.
- **Answer key window on this device** (in the same panel) opens the answers in a second window on the
  board's own computer. That's handy with a laptop and a TV as two screens.

### Device notes

- Layout adapts to phones (one ranked column, host buttons pinned to the bottom), phones held sideways, laptops and TVs.
- On touch screens, tap the team button when someone buzzes and tap tiles to reveal. Keyboard shortcuts still work on PC and Mac (`Cmd+Z` undoes on Mac).
- **Full screen** button: PC, Mac and Android (iPhone Safari doesn't support it; use Add to Home Screen instead).
- Question sets are stored per device and browser. Use Export/Import JSON to move them between devices.

## Playing

- **Hidden question:** each round starts with the question hidden on the audience board ("get ready for the
  face-off…"). Read it from the host screen, phone remote or answer key, then press **Show question** (`S`).
  It also appears automatically as soon as a team buzzes in.
- **Face-off:** `Q` = left team buzzes, `P` = right team buzzes. The host clicks a tile (or presses `1`–`8`) for a correct answer, or `X` if it's not on the board. The #1 answer wins control outright; otherwise the other team gets a chance to beat it.
- **Play or pass**, then the team in control keeps guessing. `X` = strike. Three strikes and the other team gets one guess to steal the bank.
- **Multipliers** per round are set on the setup screen.
- **Lightning Round:** five face-to-face questions, each with its own board. One player from each team
  buzzes in (`Q`/`P`); the first to buzz answers first, then the other player must give a different answer.
  Both score the points for their own answer (`1`–`8` or tap a tile; `X` = not on the board, 0 points), and
  the points go straight onto the team scores. Tiles are tinted with the color of the team that found them.
- **Swap question:** replaces the current question with an unused one from the same set(s), for a repeat or
  any other reason. In regular rounds this restarts the round (with a confirmation if points are already in
  the bank); in the Lightning Round it works until someone has answered. Setup shows how many spares are left.
- `Ctrl+Z` / **Undo** reverses host mistakes during a round. **Fix scores** shows ±5 buttons.
- **Host screen** (button in the bottom bar, or `H`): switches the whole screen from the audience board to a
  private host view with every answer (and accepted alternates) and all the controls. Tap an answer when a
  player says it. **Show audience board** (or `H` again) switches back, with your actions already applied.
  Handy when you're hosting from one laptop or phone and turn it toward the players to show the board.
- **Phone remote** puts the answers and all host controls on your phone (see below).
- **Sound** (bottom bar, or **Sound settings** on the home screen): volume, mute, a studio-audience
  on/off switch, and a button to preview each effect. All sounds are original and synthesized in the
  browser (no audio files): board ding, strike buzzer, buzz-in, question stinger, round-win and steal
  fanfares with applause and cheers, crowd "ohh"/"aww", and a final fanfare.

## Question sets

Built in: the 30-question Starter Pack plus 8 themed packs of 15 (Food & Drink, Around the House, Work &
School, Kids & Family, Holidays & Parties, Travel & Outdoors, Movies, Music & Games, Sports & Nature): 150
original questions in all. In setup, **Everything (all sets mixed)** draws from every set, including your own.

**No repeats:** each device remembers which questions it has played (including swapped-in ones). New games
pick unplayed questions first, so nothing repeats until every question in the chosen set has come up; then
that set starts over. Setup shows how many are still unplayed and has a **Reset** button.

**Question sets** on the home screen: copy any built-in set or start a new set. Up to 8 answers per question, sorted by points automatically. Sets are saved in the browser (localStorage). Use **Export JSON** / **Import JSON** to back them up or move them between computers.

### Generate with AI

**Question sets → ✨ Generate with AI**: enter a topic (plus an optional style and how many questions) and
Claude writes a new set with ranked answers, points and accepted alternate wordings. It's saved like any
other set, so you can edit it afterwards. Point values are invented, not from a real survey.

Setup (one time): create an API key at console.anthropic.com, then in Netlify go to **Site configuration →
Environment variables**, add `ANTHROPIC_API_KEY` and redeploy. The key stays on Netlify: the page calls
`netlify/edge-functions/generate-survey.js`, which calls Claude (`claude-opus-5-5`, low effort, structured JSON output)
and streams the result back. The function only accepts requests from the site's own pages and caps a
request at 15 questions. A 10-question set typically costs a few cents.

It only runs where the edge function runs: on Netlify, or locally with `npx netlify dev` (with
`ANTHROPIC_API_KEY` in your environment). The plain `npm run dev` server shows a message instead.

JSON format:

```json
{
  "name": "Family night",
  "questions": [
    { "prompt": "Name something Grandma always says.",
      "answers": [ { "text": "Put a sweater on", "points": 45, "alts": ["sweater"] },
                   { "text": "Eat more", "points": 20 } ] }
  ]
}
```

## Holiday Edition

From December 1 to 31 the game switches to the Holiday Edition by itself (by the device's clock). Open **Holiday settings** on the home screen, or **Holiday** in the host bar during a game, to change it:

- **Holiday Edition:** Automatic (December 1–31), Always on, or Off.
- **Celebrating:** All of them, Christmas, or Winter & New Year's. This picks the decorations, the music and which packs go into the **Holiday mix**.
- **Decorations:** Full (falling snow, twinkling lights, pictures, fireworks), Light (lights and pictures, nothing moves) or Off (holiday colors only). Devices set to "reduce motion" never animate.
- **Holiday sounds:** sleigh bells, chimes and short public-domain carols ("Jingle Bells", "Deck the Halls", "O Christmas Tree", "Auld Lang Syne"), all played by the game itself.

Three original question packs come with it: Christmas, Winter Fun and New Year's (15 questions each). While the edition is on, setup starts on the Holiday mix; the rest of the year these packs stay at the bottom of the list and out of "Everything". Settings are saved per device.
