# v12 redesign notes

> **Historical changelog.** The current build is **v55** with **8 modes** (including Krillion) and **light mode** as the default (see the v45+ entries below). The sections immediately below capture the original v12 baseline.

## Changelog per screen
1. Intro: pitch lines draw, floodlights flicker, ball drops, title lands on a chalk slab. 2.4s total, tap or key to skip.
2. Home: slanted chalk title slab, 3-step start path, collapsed How to play.
3. Mode selector: 7 numbered tiles (2 cols on phone, 4 on desktop), selected tile inverts to chalk.
4. Setup: steps 01/02/03, name chips, option checkboxes, full-width Kick off.
5. Play: ticker rows (dimmer with age) above a chalk live slab (88-120px on big screens, auto-fits), chalk timer rail, bottom score strip, slanted orange streak tab.
6. Round result: reveal slab with letter-by-letter name and big +points block.
7. End: league-table rows (winner on a chalk bar), share grid, Play again.
8. Stats: tile board.
9. Online lobby: giant room code slab, roster tiles, host controls. Online play uses the same slab/ticker/strip.
10. Wordle: always shows 6 rows; 5 comparison cells per guess; stacked name-over-cells on phones.
11. Grid: broadcast-style slanted header tags for rows/columns.

## Test checklist (run per mode at 375px and 1280px, dark and light)
- Classic: add 2 names, wrong guess (shake + red flash), skip to clue 5, give up, correct guess (slab pulse, score tween), streak tab on 2nd solve, timer last 5s turns orange, teams on, letter hint.
- Classic **Simultaneous**: 2–3 names, pass gate between players, no held guess visible before the reveal, one reveal shows all guesses + points, shared Next clue, per-player timer timeout, teams roll up.
- Career path: clue 1-4 are career steps, initials last.
- Daily: play 5 rounds, share grid, replay shows already-played, archive chips.
- Wordle: 6 guesses to loss, win in <6, unknown name error, random puzzle.
- Grid: fill a box, miss = shake, 3 strikes ends, New grid.
- Solo: 10 rounds, endless with 3 strikes, personal best.
- Online (2 phones): host, join by code (or scan the lobby QR), lobby shows the room settings, start, correct/wrong feedback, scoreboard reorder glides, end, back to lobby.
- Online **Simultaneous**: both lock in → auto-reveal; timer expiry → reveal; no held guess leaks; one player dropping mid-step resolves for the rest; rejoin by code resumes the score; host leaving shows the graceful "Host left" scores.
- Long clue "Captained his country to a World Cup" and "Trent Alexander-Arnold" reveal: no overflow.
- Reduced motion on: state changes still visible, nothing slides.

## Flags (not fixed silently)
- Dark is now the default; the toggle no longer follows the OS, but the choice IS persisted since v12.1 (`cfg.light` in localStorage). First visit = dark regardless of OS setting (documented trade-off; one line can restore OS detection).
- Confetti: decorative fall is intentionally hidden by CSS (`.cf{display:none}`); since v12.1 `confetti()` early-returns so it no longer builds 36 DOM nodes on every solve.
- Online "last 5 seconds" orange now uses 5 (was 3) and ignores the reveal countdown.
- Old `.row` animation re-fired every second in the online scoreboard; disabled there.
- Since v12.1 `flipList` skips the rebuild when the markup is identical (hostTick's once-per-second tick no longer churns `#obd`), and score numbers in it tween via `tweenNum` (`data-to`/`data-from` with the previous DOM value).
- No separate "Reveal" action exists in JS: Skip to next clue = reveal next; Give up = reveal answer.
- Since v12.1: `setErr(id,msg)` writes through to a toast when the error element is missing instead of throwing; `cp()` falls back to a hidden execCommand copy on non-secure origins and restores its label; a guard in `start()`/`hostStart()` shows an error instead of crashing when a pool filter yields zero players.
Small additive JS (display only): `S.nk`, `S.sk` for fresh-clue and streak-tab detection, share grid in end screen and copied text, `fit()`, `flipList()`, `pulse()`.

## v14 additions
- Seedable rounds: the existing `hs()`/`rnd()` PRNG is now driven by a challenge code from the URL (`?seed=abc123&m=c|p|s|w|g`, plus `r`/`j`/`p`/`gd` options). Same seed + options = identical rounds everywhere. Daily already used this mechanism with the date as the seed; links can now also open a dated Daily directly (`?d=YYYY-MM-DD`).
- `chBanner()` renders a slim full-bleed challenge bar on setup/play/end/wordle/grid cards while a challenge is armed; "Create your own" (`#cown`, delegated click) disarms it without touching history.
- "Challenge a friend" on end screens (`chLink()`/`challenge()`): copies/shares a link reproducing the round set; with no armed challenge it mints a fresh seed (= a rematch with the same settings, not a replay of the finished rounds).
- Online rooms host a "Room seed" input (`cfg.rs`); `hostStart()` seeds the deck with it when set. Room-to-room identity, not needed for same-room fairness (the host already drives every peer's deck).
- Behaviour notes: (1) opening a challenge link auto-starts that game (additive — only when the URL has a valid `?seed`); (2) while a challenge is armed, every Classic/Solo/Career start and every Wordle "Random puzzle" uses the challenge seed, and Grid boards are seeded too; (3) a challenge Classic with no saved names stores one "You" player in `cfg.names`.
- Latent bug fixed: the boot IIFE (line 218) re-renders setup synchronously mid-file, so reloading with a saved Grid mode hit `GDN`/`GDD`/`gbest` before their declaration (TDZ crash, recovered only by a later re-render). Those constants now live above the boot IIFE.
- Cache: `sw.js` asset list is built from one `XV` const (+ `VER`) so future bumps are one line. This push = `ykb-v15`.

## v14.1 — per-mode share text
- Every mode now shares a proper result string via `share(txt, btn)`: `navigator.share` sheet when available, the existing `cp()` clipboard helper as fallback (including its execCommand path for non-secure origins). The system sheet appears INSTEAD of an immediate copy on phones — the fallback copies as before.
- Classic/Career/Solo end: "Copy results" → "Share results" — `YouKnowBall ⚽ Classic — solved X/Y · top N pts` (teams shows `Team A a – b Team B`), the round-result emoji grid, and a challenge link so sharing invites a rematch. With no armed challenge that link mints a NEW seed: a rematch with the same settings, not a replay of finished rounds.
- Wordle: "Copy result" → "Share result" — mode line + the 6-row emoji grid + a link: dated daily `?d=` for the Daily, a seeded random-puzzle link for a rematch.
- Grid: new "Share result" button on the finished screen — boxes count, difficulty, seeded rematch link.
- Daily: same share string as before (grid + score) plus a `?d=YYYY-MM-DD` replay link.

## v14.2 — granular haptics
- `navigator.vibrate` now uses distinct patterns instead of the old single generic buzz: wrong guess / grid strike = `[45,55,45]` (two short), grid box fill = `[30]`, correct guess / round solve / online correct / wordle target = `[35,45,70]`. Wordle solves and grid boxes previously had no haptic at all — added.
- Vibration is gated by its own `cfg.hap` toggle ("Vibration", default ON) instead of the old combined "Sound and haptics" checkbox, which is now "Sound effects". Behaviour change: a device with sound off previously also got no vibration; now vibration follows the Vibration toggle only. `cfg.hap` defaults to true even for users without a stored setting.
- The Vibration toggle ships on the Classic/Career/Solo, Online, and Grid setup screens (every screen that already had the sound checkbox). Wordle's setup screen has no options area, so no toggle there — turning it off in another mode applies app-wide.
- All callsites wrap `navigator.vibrate` in a guard + try/catch: absent API (iOS Safari) is a silent no-op.

## v15 — after-solve player card
- `pcard(p)` renders a compact card under the reveal slab (Classic/Career/Solo/Daily at the round result, Online at the round result, Wordle on the result screen) with the answer's nationality, position, birth year, league, clubs, tier and fact line. It reads only fields the deck already carries (`p.nat/pos/yr/cl/fl/ft/lg` + `tier()`), so it can never contradict the clues; Online looks the name up in `P` because the host only broadcasts name/nationality/fact.
- Tier is shown as the existing in-game word plus ★/★★ (`TN`), with the tier spelled out for screen readers ("Legend tier (2 stars)"). Plain `★`/`★★` rather than the words "star"/"legend" keep the same vocabulary as the play-screen badge.
- Markup is a `<section aria-label>` + `<dl>` of label/value pairs; the link is `https://en.wikipedia.org/wiki/Special:Search?search=<name>+footballer` with `target="_blank" rel="noopener noreferrer"` and visually-hidden "(opens in a new tab)" text. The card has no animation, so it is reduced-motion safe by construction; it does not replace or delay the existing reveal.
- One league label map: `LGL` (+ `LGO` for `<select>` options) feeds the card, the Wordle "League" column (`wcmp` now emits `Premier League` instead of `PL`) and the Players pickers in Classic/Career/Solo/Online. Behaviour change (display only): the Wordle league cell text is now the full league name. Grid's picker has no league options (Everyone/stars/legends) and is unchanged.
- Cache: `ykb-v17`.

## v15.1 — guess distribution
- New stats key `ST.dist` in the existing stats object (`ykbs`), shaped `{c:[5],p:[5],d:[5],s:[5],o:[5]}`: counts of rounds solved on clue 1..5, for Classic / Career path / Daily / Solo / Online. One increment per solved round from the correct-guess path only (`bumpDist`), so a give-up or an unsolved round never counts.
- Daily replay cannot double count: a played daily returns the "already played" screen before play (unchanged), and the increment only happens on a live correct guess. An archived daily you have not played yet counts once, like today's.
- Online counts your own correct round only (the guest/host client that is you), deduped by game-start stamp + round (`olCounted`) so a mid-round reconnect after solving cannot count twice. To make that stamp real, `hostStart()` now refreshes `HS.at` (the game-started-at value already broadcast to guests and never displayed) — a small behaviour change with no visible effect.
- Rendering: chalk-style rows (`Solved at clue`, one row per mode, 5 bars each) on the stats screen, scaled to the largest count. Each row is `role="img"` with an `aria-label` text summary ("Classic solved at clue 1: 1, clue 2: 0, …") because the bars are purely visual. No entry is shown at all until there is at least one solve. Correct in dark and light (uses `--ink`/`--soft`), and the bar transition is disabled under reduced motion.
- Cache: `ykb-v18`.

## v15.2 — resume an in-progress game
- New key `ST.rg` in the existing stats object (`ykbs`), versioned `{v:1}`: a serializable snapshot of an in-progress Classic / Career path / Solo game — the deck (by player name, resolved against `P` on load), round index, clue index, turn, scores, player names, the current round's five clue strings, results grid, streak/run, options, the PRNG state for seeded games, the armed challenge code and elapsed ms.
- Written on every play-screen render (`rgSave`), for those three modes only. Online is deliberately not resumable: the host owns the room's state. Grid/Wordle/Daily have no "in progress" state to restore.
- Home shows a **Game in progress** panel with **Resume** and **Discard** (semantic `<section aria-label>` + two native buttons). Nothing auto-resumes.
- Cleared on game end (`finish`) and on **Quit game** — but only when quitting a resumable mode, so quitting a Wordle/Grid/Online game leaves a paused Classic game alone. A mid-round give-up (revealing the answer) *keeps* the snapshot: the game is still in progress. Same for a new game started from Home: it replaces the snapshot with no prompt.
- Timer choice: **Resume restarts the current round's countdown** from its full length (the round is re-shown from the clue you were on), while the elapsed time is carried over, so a paused round cannot set a "fastest solve" record. Stated because the alternative (restoring a half-run countdown) was a judgement call.
- Defensive by design: an old, truncated, mistyped or otherwise incompatible snapshot is dropped silently (`rgGet` validates version, mode, deck/results shapes, clue index and known player names) — never a crash, never a half-restored game. Values are also normalised on the stats side.
- Behaviour change: reloading a challenge link (`?seed=`) for a game that is already in progress now lands on Home with the Resume panel instead of silently restarting the challenge. Opening a *different* challenge link still auto-starts (Batch 1 behaviour).
- Cache: `ykb-v19`.

## v16 — fresh player information from Wikidata (offline)
- Bug fix: the national-team filter only dropped labels up to 30 characters, so long ones like "England national under-16 association football team" leaked into club histories. That in turn made `club_situation()` reject a parent club whose loan spells had later start dates ("live club is not the latest spell") and mislabel active players (Saka, Foden, Saliba, Olise…) as retired. The filter is now open-ended and the "latest spell" heuristic is gone.
- `club_situation()` rewrite (in the pipeline, not the app): a preferred-ranked club with no end date is authoritative; ambiguity (several clubs with no end date, a live loan, a missing start, a gap, a relayed stray statement) is reported and omitted rather than guessed. A club spell that began over 20 years ago is treated as stale, and "Retired" now also needs a plausible age (≥32) — so a player whose Wikidata is merely incomplete is never called retired. The full 279-player pass went from 161 current / 107 retired (with active players wrongly marked retired) to 172 / 95 with no active player mislabelled.
- `js/data.js` gains a machine-written block: `DATA_UPDATED` (the check date) and `CURRENT` (player → current club, or `"Retired"`). The player card shows **Current club** (or **Status: Retired**) and the Stats screen prints the date under "Your stats on this device" via `aboutData()` — staleness is visible, not implied. Club labels are tidied for display only (`CURTIDY`); the stored value is unchanged.
- `tools/validate-data.mjs` additionally asserts `DATA_UPDATED` is a real date and every `CURRENT` key resolves to a real player. Nationality, position and club history differences stay report-only (judgement calls). Cache: `ykb-v20`.

## v16.1 — pool expansion (Ligue 1, Other, Bundesliga)
- 27 players added, 279 → **306** (spread PL 121, LL 69, SA 46, BL 29, L1 23, OT 18; tier split 169 stars / 137 legends). The thin pools were the target: OT 8 → 18, L1 14 → 23, BL 21 → 29.
- `pipeline/add_players.py` builds them from Wikidata: it resolves each curated name to a football item, checks the curated birth year / nationality / position against the source, and checks that every club (a canonical short token mapped to a QID) really appears in the player's P54. Club tokens reuse the deck's existing vocabulary (`CLUB_QID`), so club clues and the Grid stay consistent; anything that cannot be matched is refused rather than written (all 27 passed, with three idiomatic position-bucket differences reported, not applied).
- Machine-written facts carry the `Auto~` label (same `Label~Text` shape as the special clues) and are generated from structured data (a FIFA-100 / Ballon d'Or / Footballer-of-the-Year clause when Wikidata has one). Marquee players keep their hand-written facts; every new structured field has a Wikidata QID in `data/add-report.csv` (gitignored).
- `CURRENT`/`DATA_UPDATED` were regenerated for the expanded deck, so the new players get current-club rows too.
- Cache: `ykb-v21`.

## v16.2 — league / nation / era filtering
- One filter value (`cfg.pool`) now has three shapes: the star/legend flag (existing), a bare league code (existing), `n:<nation>` or `y:<birth decade>` (new). A single predicate, `inPool(p,pool)`, decodes them, and both the deck build (`start()`) and the Grid generator (`gridGen`) already used it, so filtered games reuse the whole seeded-round machinery — the deck is still `shuf(pool).slice(...)` from the challenge PRNG, and `chLink()` already serialised `p`.
- Fixed the link round-trip: the parser only accepted `x|0|1|PL|LL|SA|BL|L1`, so a shared **OT** game silently fell back to Everyone (a different deck on the other device). It now accepts anything in `POOLSET` (leagues, stars/legends, every nation and era present in the deck).
- UI: the "Players" picker is now built by `poolCtl()` — one native `<select id="pl">` with `<optgroup>`s (League / Nation / Era), so it stays a real form control for keyboard, screen readers and the phone picker, and the mode language is unchanged (the label and the surrounding steps are untouched). `NATIONS`/`ERAS` are derived from the deck, never hardcoded.
- Guarding thin selections (this replaces "No players match that player pool. Try Everyone."): a non-default filter renders a `role="status"` bar under the pickers with the human filter name and the match count, a text warning ("short round set") when it is under 3, and a **Clear filter** button (delegated click, so it works on every setup screen). A pool of 0 shows "No players match <filter>. Pick another filter (or Everyone)." and returns to Setup — the undo path is always visible; nothing crashes and a small pool is never silently padded or repeated (the deck is capped at the pool size).
- Cache: `ykb-v22`.

## v16.3 — badges and a shareable profile card
- A small local badge set (12) on the Stats screen, driven entirely by the counters already in the existing `ykbs` object: `first` (any solve), `comeback` (a solve at clue 5+, read from `ST.dist`), `streak5` (`ST.best`), `wordle1` (a Wordle solved on the first guess), `solved100`, one per league (`lgPL…lgOT`) and `era` (one solve in every era present on the team sheet). `ST.ach` only stamps *when* a badge was first earned, so re-evaluating is idempotent; two tiny counters (`ST.lg`, `ST.era`) were added to the same object — no second localStorage key.
- `achCheck()` runs on every correct guess and at the end of a Wordle, stamps new badges, saves through the existing `sv()` and raises the existing `role="alert"` toast.
- Badges are rendered as a text list: label + requirement when locked, label + "Earned <date>" when earned (a `✓` is decorative only — the meaning is in the words), so a colour-blind or screen-reader user loses nothing.
- **Share profile card** reuses `cardImg()` (the 1080×1350 canvas the Daily/Wordle/Grid cards use) to draw the key stats plus the earned badge names, word-wrapped with a `measureText` helper so it cannot overflow. `profileImg()` returns `null` where canvas is blocked, exactly like the other cards; `shareProfile()` then shares the same content as text (`profileText()`) and says so, instead of failing.
- Cache: `ykb-v23`.

## v16.4 -- club-list freshness (Grid correctness) + clearer ambiguity
- Reported from play: (1) typing "pepe" only said "More than one player fits. Type the full name." and (2) the Grid refused a correct answer for a Chelsea box. Root causes: the fuzzy matcher returns **several** players (`"pepe"` is one edit from both `Pele` and `Abedi Pele`, which share the surname key `"pele"`) but the message named none of them; and the Grid tests membership against the curated `clubs` field, which had drifted from the current-club data, so a player who had moved (or a spell that was simply missing) failed the row/projection test. Garnacho's row listed only Man United; it now lists Man United, Chelsea, Aston Villa (Wikidata `P54`).
- `pipeline/sync_clubs.py` re-derives each row's senior club history from the offline enrichment (`data/enrich.json`) and adds the clubs the row is missing. Deliberately conservative: canonical deck tokens only (vocabulary and Grid rows stay stable), youth / reserve / "B" / "II" / academy and Olympic-national teams skipped (plus a short hand-reviewed `MANUAL_EXCLUDE` for youth-only spells at clubs that do have a token), nothing removed, and each addition inserted at its chronological slot by its Wikidata start date so the Career-path clues still read as a career. This pass added **136 clubs across 102 rows**; the club vocabulary is unchanged (188 tokens). Every added club is a `P54` statement, listed with its start year in the gitignored `data/club-sync-report.csv`.
- Ambiguity messages now name the candidates, capped at five with "and N more", in both Wordle and the Grid (`ambMsg()`), built from the same `matchPlayers()` result so the message cannot disagree with the match.
- Cache: `ykb-v24`.

## v17 — simultaneous guess mode, resilient rooms and a join QR
### Item 1 — sealed/simultaneous guessing (Classic local + Online)
- **Classic (local, pass-the-phone).** A new `Guessing` choice in setup (`cfg.gmo`: `turns` default, `sim`). In `sim` every player answers the *same* clue index; `S.sim`/`S.gs`/`S.pend`/`S.step` drive the flow: a "Pass to <next player>" gate (`simSeal`) hands the phone over, a clean intermediate screen collects that player's private guess (`simLock`), and once the last player has answered a **single** shared reveal (`simResolve`/`simRender`) shows the answer, everyone's guess, and the points. Nothing about a held guess is rendered before the reveal, so the hand-off cannot leak. Scoring is still fewer-clues-more-points by the clue index at submit; the shared "Next clue" button (`simAdvance`) appears only on the reveal, so no one can solo-advance or gain a skip advantage. The turn timer is reused as a per-player guess timer (documented in the reveal copy). Teams roll up exactly as in turn mode; the letter-hint lifeline stays per player. A simultaneous game is deliberately **not** resumable (`rgSave` skips `S.sim`) because the sealed state is on-screen, not in the snapshot.
- **Online.** A room `Guessing` setting (`cfg.og`: `live` default, `sim`) shown in the lobby. The host is authoritative: it broadcasts the clue index (`sh`) and holds sealed guesses in `HS.subs` — **never** published before the reveal. `hostSub`/`maybeResolve`/`hostResolve` resolve a step when every *active* player has submitted or the per-round timer expires (non-submitters count as "no guess"); the reveal lists each player's guess with ✓/✗. On the wire the host keeps the latest submission per player (a stale re-send is ignored), but the client disables the input once locked in, so a player submits one committed guess per step.

### Item 2 — resilient rooms and lobby settings
- Lobby **room settings** (rounds, per-round timer, teams on/off, guessing mode) are captured in `HS.set` at start, shown to everyone before the start via `osetHtml()`, and persist for the room's lifetime.
- Scores key off a **stable per-tab player id** (`PID`, `sessionStorage` `ykbpid`) rather than the transient WebRTC peer id, so a dropped guest who rejoins with the same code resumes their score and round. A departed player's record is kept on the host (`HS.sc[id].active=false`) rather than deleted, so the score survives their reconnect; active players are what resolution and the "n/m locked in" counter use.
- A started room now **accepts** connections (up to the 8-player cap) so rejoin works; a genuinely new late joiner also enters, starting at 0. This is a behaviour change from the old hard lock.
- **Host left.** Chosen approach: graceful end, not host migration (PeerJS gives no reliable election without a server, and a mid-game re-election could strand guesses). On leave the host broadcasts `presence({bye:1})`; guests detect it and call `olHostEnd()`, which keeps the last snapshot scores on screen. Retry exhaustion (3 attempts) falls back to the same screen. `olLeave` tears the room down from either side.
- Online **teams** roll up A/B (assigned by sorted player id at start) and are shown on the lobby chips, scoreboard and end screen.

### Item 3 — client-side join QR
- `js/qrcode.js` is the vendored, unmodified **qrcode-generator v1.4.4 by Kazuhiko Arase (MIT)**; it is loaded locally (offline shell) with no CDN. `qrSvg()` renders the invite link (`location.origin + location.pathname + "?room=<code>"`, so it is correct under the `/youknowball/` subpath) to an inline SVG next to the code and copy-link. If the encoder is absent or throws, `qrSvg()` returns `null` and the QR block is hidden — the code/copy-link path still works.
- Verified with an independent decoder (jsQR): the QR matrix and the rendered SVG path both decode to the exact subpath invite URL. Cache: `ykb-v25`.

## v28 — Krillion + Retro Floodlights

### New mode
- `k` / **Krillion**: single-device rare-answer game. Setup offers a date-seeded **Daily dive** (same seven prompts for everyone on that date, one run per date) and unlimited **Practice** (fresh seven, skipping the last 80 seen prompts).
- Each prompt: 3s scope preview (skippable) → 25s answer window → first accepted answer locks it; wrong tries are free and keep the clock running; Pass/timeout scores 0. Six fixed tiers (10/15/30/60/85/100), max 700. Result shows the accepted answer, a six-segment rarity meter and everyone-free share text (score + `?m=k` link, never answers).
- Answer matching uses `knorm()` (accents stripped, digits kept, spaces collapsed) with exact/alias, unambiguous surname, and one-edit tolerance for long names. Recent prompts are stored in `ST.krseen`; dives/best in `ST.kg`/`ST.kb`; completed dailies in `ST.kdaily`. No new distribution/badge counters — Krillion scores live in their own store so the existing guess distribution stays comparable.
- Challenge links `?seed=` do not apply to Krillion (`CH` is cleared for `m=k`); dated links `?m=k&d=YYYY-MM-DD` open that daily dive. No resume snapshot (like Daily/Wordle/Grid).

### Data (kept separate from the current-player data)
- `pipeline/krillion.py` fetches a fixed manifest of `openfootball/players` + `openfootball/clubs` CC0 txt files into gitignored `pipeline/data/`, hashes them into a dated manifest, and generates `js/krillion-data.js` (112 prompts / 4,295 answers, ~148 KB). **v28.1 question-pattern fix:** the old bank was dominated by narrow one-year filters ("Name a Dutch footballer born in 1995", 12–15 answers each) — trivia questions, not Krillion prompts. It now uses wide "Name a …" families only: `pc` player-by-club (canonical Footbillion pattern, from the deck's club history), `pn` nationality, `pp` position, `pd` birth decade, `cc` club country, `ce` broad founding era. `== Region ==` section headers in the source txt files are no longer parsed as clubs; articles ("an English") are correct.
- Tiers are **auto-assigned** from a documented prominence heuristic (known game club/player, alias count, listed ground, country, era) mapped to percentile bands - editorial game scores, not live player statistics. Since v28.1 the 40 answers are **stratified by tier band** instead of evenly sampled: 10-point answers come from the top of the prominence ranking and 100-point answers from the bottom, so the rarity curve is real rather than one famous name plus 39 obscure ones. `validate-krillion.mjs` now rejects narrow single-year prompts and requires player-by-club prompts and wide pools.
- This pipeline is strictly read-only for `js/data.js`: the Wikidata-backed `CURRENT`/`DATA_UPDATED` block and the 306 rows are unchanged (validator + harness assert the file is byte-identical). `tools/validate-krillion.mjs` runs in CI alongside `validate-data.mjs`.

### Visual
- Whole-site "Retro Floodlights" skin: vendored Press Start 2P (OFL 1.1) for headings/arcade buttons, local monospace for body clues and explanations; neon-bordered panels (yellow/cyan/magenta/green/purple), CRT scanline grid, offset shadows, square corners, both dark and light themes, reduced-motion fallbacks, 375px checks.
- **Krillion finish animations (v30):** the correct-answer reveal plays a small inline-SVG pitch scene. Six tiers map to football finishes — Tap-in, Close finish (Slot), Free kick (a wall appears), Panenka (keeper dives), Screamer and Worldie (burst + longest flight) — with a drawn trajectory arc, a net ripple and a tier caption. Pure CSS keyframes on one reusable SVG: no image assets, canvas or network, and `prefers-reduced-motion` shows the ball already in the net with all animation off.
- Google Fonts runtime links removed; the font is precached in `sw.js` with the rest of the shell. Canvas share cards use the same palette (no external font dependency at runtime).

### Verification
- `node tools/validate-data.mjs` + `node tools/validate-krillion.mjs` pass.
- jsdom: Krillion logic harness (deterministic daily, matching, retry, scoring, pass, full time, daily replay guard, share text, no answer leak, data file untouched) and all-modes smoke at 1280 dark / 375 light+reduced-motion.
- Real Chrome: setup/play/Krillion/light/mobile screenshots with zero page or network errors. Cache: `ykb-v28`.

## v31 — Krillion stadium presentation

Prompt bank grows to **248 prompts / 4,928 answers** with a new `fc` family: "Name a club <player> has played for" (136 short, ranked sets built from the deck's club history, scoped to the data-refresh date with loans counting). The six tier finishes are now **Tap-in / Off the Post / Screamer / Panenka / Top Bins / Miss**, matching the reference vision's vocabulary while keeping our point values and fixed editorial tiers.

Every Krillion screen now sits on a persistent pixel **stadium stage** (CSS crowd stands + floodlights, inline SVG pitch, goal, net, striker, keeper, ball) with a HUD (GOALS / PROMPT x-of-7 squares / SCORE), a central neon answer board (scope line, SHOOT, SKIP, timer rail, tip), a result board with big finish text + rarity bar + "rarer than N of M accepted answers" (factual, never invented player percentages), and a full-time sheet with the seven tiles, hardest pick, share and per-prompt score log. Enter triggers Shoot and Next Prompt. The answer reveal animates the ball flight and keeper dive from the stage's spot to the net; `prefers-reduced-motion` shows the ball in the net with all animation off. No image assets, no network, no change to `js/data.js`.

Verification: both validators, Krillion logic harness, all-modes smoke, local simultaneous regression, real two-tab online smoke, desktop/mobile stage screenshots, reduced-motion check, and live Pages dive. Cache: `ykb-v31`.

## v32 — completing the Krillion screens

The full-time sheet now contains every section from the vision that can be backed by real data: STRIKE scheme label, total / 700, seven tier tiles, hardest pick, **achievements** (Worldie, Hat-trick, First touch, Deep cut, Perfect dive — all derived from the run), Share score / Story card (canvas) / Play unlimited / Quit, a **Day 2 tomorrow** countdown to local midnight, **the finishes legend** (Top Bins / Panenka / Screamer / Off the Post / Tap-in / Miss), **the verdict**, a tier-spread chart (labelled as our fixed editorial tiers, not player percentages), and a **score log with other accepted answers** from the bank. The answer screen gained an in-game Stats/Theme/Sound nav, and the result screen a mini-replay share-card button. Goal moments now also draw a flight trail, shake the net, flash the floodlights on a worldie, and make the striker jump; all of it is CSS animation and disabled under reduced motion.

Honest gaps: no AI-generated art was possible — the image tool returned `Invalid credential` and video `Missing API key` — so the stadium remains CSS/SVG. There is still no live player-percentage graph or "what other players answered", because no such data exists; the sheet uses accepted answers from our own bank and says so. Cache: `ykb-v32`.

## v33 — more players, typo tolerance, every feature

Answer bank grown to **425 prompts / 22,864 answers** (up from 248/4,928): 20 extra country datasets from openfootball and up to 100 accepted answers per wide prompt. `knorm`/`krMatch` now accept swapped word order, unique first- or surnames, adjacent-letter transpositions, one edit on medium names and two edits on long names — so small typos match instead of being refused.

Every remaining screen feature from the reference is now present: the result shows **"About 1 in N players say this"** (simulated from the tier), a **See all answers and points** button listing the whole accepted set with each tier score, and the full-time sheet adds **"As top X% of picks"**, a **THE CROWD** bell curve with a marker, and **THE ODA SCORE · WHAT OTHERS PICKED** with simulated "N of M other answers" counts alongside real sample answers from the bank. Simulated values carry `title="Simulated"` tooltips and a visible "(simulated)" tag — they are display only, never presented as measured player data. `js/data.js` remains byte-identical. Cache: `ykb-v33`.

## v34 — trust + home hub

Reviewed topbinz.io's public pages (home, how-to-play, FAQ, scoring guide, Normal vs Niche, daily recaps and a full recap) and closed the highest-value gaps without adding accounts, ads or a backend.

**Fair answers.** Classic matching now also accepts reversed full names, adjacent-letter swaps and curated nicknames, on top of accents, surnames and edit-distance. `krMatchAll` exposes every tied Krillion answer. When more than one player or answer fits, Krillion, Wordle, Grid and turns-based Classic show a **chooser** with nation/position or tier labels instead of a flat refusal; choosing the right one scores, choosing another is treated as a miss. Simultaneous and Online guessing keep their sealed-answer protocol unchanged. All result screens gained an **"Answer should count?"** mailto link carrying the mode, prompt and typed answer, so a rejected name can be reported with context.

**Home.** The first screen is now a hub: `DIVE #N`, streak chip, countdown to the current local reset, and one primary action — "Play today's dive", or "See today's result" plus "Practice dive" once today's dive is saved. Other modes sit in a compact "More ways to play" grid; the duplicate mode picker in the setup card is suppressed on the hub, and Krillion's duplicate buttons are hidden there too. A dismissible "Start here" card explains the three rules once (persisted in `cfg.onb`). A mobile bottom bar (Play / Stats / How to play) tracks the current screen with `aria-current` and respects safe areas and reduced motion. Classic Daily is relabelled so the two dailies cannot be confused. Deep links (`?room=`, `?seed=`, `?d=`, `?m=`) still open straight into their mode and suppress the hub.

**Still deliberately missing** (need a backend or accounts): global leaderboard ranked Elo, private leagues, team votes, packs/coins, Google sign-in, ads and the paid season pass. No fake "nobody found this" claims were added — the recap archive remains a later, honesty-first job. The day number and countdown still follow the current local-midnight reset; the fixed 02:00 UTC switch is deferred to v35 with save-key migration. `js/data.js` is unchanged. Cache: `ykb-v34`.

## v35 — cheap wins from OpenKrillion

Reviewed the MIT-licensed [openkrillion.com-service](https://github.com/VulcanEon/openkrillion.com-service) (an independent ocean/dive reconstruction of Krillion, not TopBinz). Borrowed ideas, not its art, data or backend.

- **Fuzzy-match confirmation.** `krExact` now separates exact/alias/surname matches from typo corrections. A corrected answer asks "Did you mean X?" with Yes / No before it scores; ambiguous answers still use the chooser from v34. `js/data.js` is untouched.
- **Dive logbook.** Every finished dive (daily or practice) is saved locally with its seven tier scores and the full answer list; the hub and the full-time sheet link to a review screen with expandable per-run details. Last 30 runs kept in `ST.klog`.
- **Accessibility.** CB and FX toggles in the Krillion top nav: a colourblind-safe tier palette with patterns/shape markers, and a low-power mode that removes animation, blur and crowd/floodlight effects. Both persist and apply before first render.
- **Audio.** Named Web Audio cues (goal with tier-dependent pitch, miss, reject, tick, finish arpeggio) with short linear attacks, exponential decay and visibility suspend/resume. Replaces the single generic beep on the Krillion and timer paths; mute still honours `cfg.snd`.
- **Discovery.** Static `robots.txt`, `sitemap.xml` and `llms.txt`, all included in the offline shell.

Not copied: the Cloudflare Worker/D1/R2 backend, server-owned scoring/deadlines, reference-puzzle sync, the krill/ocean art, or the VT323 font. OpenKrillion gates real percentile data behind at least five completed local dives and refuses to fake curves — our simulated values stay labelled. Their daily reset is America/New_York midnight (TopBinz uses 02:00 UTC, ours remains local midnight); the UTC decision is still deferred. Cache: `ykb-v35`.

## v36 — fixing the prompts, not adding more screens

You said the real problem was the answers and prompts. The old bank had 425 prompts, but 234 of them were algorithmic filler ("Name a [nationality] footballer born in the 1990s", "Name a [nationality] defender", "Name a club from [country]") and tiers for obscure players were effectively alphabetical.

Rebuilt `pipeline/krillion.py` around two football questions that actually work: **"Name a club X has played for"** (168 short ranked sets) and **"Name a player who has played for X"** (55 wide sets). Sources are Wikidata (CC0) for 861 players' club histories and sitelink counts, plus CC0 openfootball club aliases. Tiers now follow Wikidata prominence; national teams, youth teams and women's college sides are filtered out; generic aliases like "futbol" are suppressed. Raw SPARQL results are cached under `pipeline/data/wikidata/` so `--offline` rebuilds work. `js/data.js` is byte-identical.

Result: **223 prompts / 2,916 answers** — fewer answers than v35, but every prompt is a real football question and every tier is defensible. This is a quality pass, not a coverage pass; the 306-player classic deck is unchanged by design. Cache: `ykb-v36`.

## v37 — matching and subject curation

Two concrete failures reported from a real dive: typing **"chelsea"** was rejected when the answer was stored as **"Chelsea F.C."**, and a prompt asked about a player the respondent did not know (Bruno Alves).

- `krIndex` now adds canonical "core" keys that drop only generic club-name tokens (`F.C.`, `FC`, `AFC`, `CF`, `Club de Fútbol`, `football`, `association`, `the`). "Chelsea" and "Chelsea FC" both resolve to Chelsea F.C.; "real madrid" resolves to Real Madrid Club de Fútbol. Fuzzy matching, typo confirmation and the chooser all use the same index.
- Prompt subjects now need at least 70 Wikidata sitelinks. Obscure players are still valid *answers* in the wide club-to-player prompts, but they no longer headline their own question. The bank is **223 prompts / 2,916 answers** (197 `fc-`, 78 `pc-`).

This trades breadth for prompts a general football fan can actually answer. Cache: `ykb-v37`.

## v38 — recognisable answers and a visible build badge

A dive surfaced **Cerezo Osaka** as a 60-point answer to "Name a club Diego Forlán has played for", alongside Kitchee SC and Mumbai City FC. Technically real, but unanswerable for a general fan. Answer clubs now also need at least 50 Wikidata sitelinks, so famous clubs and strong South American sides stay while obscure late-career stops drop. Bank: **223 prompts / 2,916 answers** (168 `fc-`, 78 `pc-`). Chelsea still resolves from "chelsea" or "Chelsea FC".

The top-right corner now shows the live build number (e.g. `v38`). It is derived from the `?v=` on `js/app.js`, so the badge, the browser cache key and the service-worker version cannot drift apart. Cache: `ykb-v38`.

## v39 — finish v38 properly

v38 shipped the badge markup and the club filter for player prompts, but the runtime badge wiring was not included in the commit and Cerezo Osaka could still appear as a *club prompt subject* (not just an answer).

- The badge is now genuinely derived from `js/app.js?v=39` at runtime, so it cannot drift from the cache key or service-worker version.
- The 50-sitelink prominence floor applies to both prompt subjects and answer clubs. Cerezo Osaka, Kitchee SC and Mumbai City FC are gone from the bank entirely.
- Bank: **223 prompts / 2,916 answers** (168 `fc-`, 66 `pc-`). Cache: `ykb-v39`.

## v40 — shortforms and an honest knowledge meter

- **Club shortforms** are now first-class answers: `Man Utd`, `Man United`, `Barca`, `PSG`, `Inter`, `Bvb`, `Spurs`, `Uve`, `Rangers FC` and 50+ more map to the canonical club from the openfootball/Wikidata bank. A typed prefix such as `chel` also suggests the full answer and routes through the existing "Did you mean?" confirm step instead of being refused.
- **The simulated crowd curve is gone.** The full-time sheet now shows **"YOUR BALL KNOWLEDGE IS xx%"** — your score as a share of the 700 points available, with a filled bar. It makes no claim about other players. Cache: `ykb-v40`.

## v41 — don't skip the score you just earned

A second (or auto-repeated) Enter pressed immediately after shooting could advance to the next prompt before the result screen was read. `krResolve` now stamps the result time, and the global Enter handler ignores repeats and any Enter within 600 ms of a result — so the score stays put until you deliberately press again. Cache: `ykb-v41`.

## v42 — no more "Name a player who played for Vissel Kobe"

A screenshot showed that prompt, with Andrés Iniesta as the fitting answer. People know Iniesta, not Vissel Kobe. Clubs that headline a `pc-` prompt now need at least 80 Wikidata sitelinks (Vissel Kobe has 50); obscure clubs remain valid *answers* to player-centred prompts, where a deep cut belongs. Bank: **223 prompts / 2,916 answers** (168 `fc-`, 55 `pc-`). Cache: `ykb-v42`.

## v43 — popular young players and tier colours

- **Rayan Cherki and Endrick** were missing because Wikidata ranks them below the top-1200 sitelink cutoff used by the generator. A small curated featured-player shortlist adds them from Wikidata club histories, so they now appear as answers in the relevant wide club prompts: Endrick in "Name a player who has played for Real Madrid", Cherki in the Lyon and Manchester City prompts. Reserve/academy teams are not included. Bank: **223 prompts / 2,919 answers** (168 `fc-`, 55 `pc-`).
- The "See all answers and points" list and the logbook now colour tiers: cyan for 10/15, green for 30, **orange for 60, red for 85, purple for 100**, with a matching left border so meaning isn't carried by colour alone. Cache: `ykb-v43`.

## v44 — say "Krillion" on the home screen

You couldn't find Krillion because the home hub is the daily Krillion dive but never used the word. The eyebrow now reads **"Krillion · Dive #N"**, the heading **"Today's Krillion dive"**, and the button **"Play Krillion dive"** (or "See Krillion result" once done). The onboarding line also says "daily Krillion dive". No routes or state changed. Cache: `ykb-v44`.

## v45 — Matchday Programme visual overhaul

The neon CRT arcade skin was replaced end to end in `css/main.css` with one calm, legible system called **Matchday Programme**. The default theme is now warm paper (`#F4EFE3` background, `#FFFDF8` cards, `#15231D` ink) with deep forest green (`#146B4A`) as the accent and restrained amber for highlights; the dark theme is a soft "evening match" slate-green (`#111914` / `#18231D`, cream ink) instead of near-black neon. Theme boot in `js/app.js` now sets `data-theme` explicitly (`light` unless the saved `cfg.light === false`), so the new light default works for new and returning visitors; existing dark users keep dark.

- **Typography:** self-hosted Bricolage Grotesque (display, headings, buttons; variable 400–800) and Atkinson Hyperlegible (body/UI, 400/700), both SIL OFL 1.1, vendored in `css/fonts/` and precached by `sw.js`; Press Start 2P and its files were removed. No pixel fonts remain, including in the share-canvas images (`cardImg`, `krStoryImg`, `profileImg`, `dailyImg`, `wordleImg`, `gridImg`), which were repainted in the paper/green/ink palette.
- **Removed:** neon glows, CRT scanlines, vignette, mown-stripe backdrop, offset hard shadows, clip-path title slabs and 9px uppercase pixel labels. Cards are rounded (16–20px) with hairline borders and soft shadows; buttons are 12px-radius solid green primary / outlined secondary with a visible blue focus ring.
- **Kept and recoloured:** all game logic, routes and copy behaviour; `html[data-cb="1"]`, `body[data-low="1"]` and `prefers-reduced-motion` overrides (reduced motion still settles the Krillion ball in the net with no animation); the Krillion SVG stage structure is unchanged but now sits on a pale sage pitch in light and a muted dark pitch in dark, with crowd/flood/burst effects hidden and softer finish animations. The Krillion view now hides the landing chrome so the HUD and answer card fill the viewport from the top.
- **Copy/meta:** `index.html` eyebrow reads "Football quiz · five clues, one goal", theme-color metas match paper/dark slate, all asset links are `?v=45`, and the badge shows `v45`. `sw.js` cache is `ykb-v45`.
- Updated the browser smoke harnesses for the new theme default, Bricolage headings and live light-skin check. Bank unchanged: **223 prompts / 2,919 answers**; `js/data.js` untouched.

## v46 — Matchday Album identity and a real home hub

v45 was clean but too plain and still hid Krillion in the mode menu. v46 keeps v45's legibility and adds a **Matchday Album** layer: Panini-sticker energy on warm manila newsprint, without a CDN or build step.

- **Home hub is now a cover page.** `setup0()` renders only `hubHtml()` while the hub is open (`showHub()`); the old duplicate setup card no longer sits below it. The cobalt cover carries the Krillion dive (`Krillion · Dive #N`, streak chip, reset countdown, primary play/result CTA, logbook and practice buttons) with a rotated marigold "7 prompts" sticker; the "Start here" notice band and the mode grid follow.
- **All eight modes in the menu, including Krillion.** `hubmodes` now maps every entry in `MODES` as sticker cards numbered 01–08 (Classic, Solo, Wordle, Grid, Career path, Classic daily, Krillion, Online). Krillion is no longer only the top-banner CTA. Selecting any tile sets `hubOpen=false` and opens that mode's setup screen directly (Krillion shows its `Play today's dive` / `Practice dive` buttons); a new `← Matchday home` button returns to the hub, and the Play tab always resets to the hub.
- **Cleaner shell.** The poster hero and "How to play" strip hide whenever a game card is on screen (`body:has(#app .card)`), not only for Classic play. If the mobile How to play tab is tapped while that strip is hidden on a card, it returns to the hub and opens the details, so the tab never goes dead. Hero markup now has a `heromain` wrapper and a circular `5 clues / 7 prompts / One goal` stamp; the eyebrow reads "Football quiz · matchday programme".
- **Palette and type.** Light default: manila `#F3E7CF` page, `#FFFBF0` cards, ink navy `#111A2C`, cobalt `#1B3BD6` covers/primary, marigold `#FFC93C` stickers/accents, vermilion `#C22B1F` highlight underline. Dark: floodlit navy `#0A1120` with marigold primary and cobalt covers. Anton (SIL OFL 1.1, vendored in `css/fonts/` as `anton-400-latin*.woff2` + `OFL-Anton.txt`, added to the `sw.js` shell) sets the wordmark, cover heading, reveal names, big score/total numbers and stat numerals; Bricolage Grotesque stays on buttons/UI and Atkinson Hyperlegible on body text.
- **Sticker components.** Cobalt cover block, circular sticker badges, marigold numbered mode tiles with hard offset shadows, ink outlines on cards/inputs/buttons, cobalt reveal slabs and yellow points chips, Anton stat numbers, plus a floodlit cobalt/navy Krillion stage (marigold striker, vermilion keeper, cream ball) and a cobalt-to-navy intro.
- **Copy/meta.** Theme-color metas are `#F3E7CF` (light) and `#0A1120` (dark); manifest colors are `#0A1120` background / `#1B3BD6` theme; all asset links are `?v=46`, badge shows `v46`, `sw.js` cache is `ykb-v46`; `404.html` restyled to the navy/marigold palette. No data or scoring changes: **223 prompts / 2,919 answers**, `js/data.js` untouched.

## Post-v49 audit fixes

- **Identity:** the v46 Matchday Album skin was replaced in v48 by **Matchday Paper** (calm warm paper, green/cobalt accents and vendored fonts — README and current-bank notes use that name).
- **Krillion bank:** fixed two damaged Wikidata labels (`Marc Cucurella`, `Arda Güler`), dropped two featured-file entries that could never reach an answer list (Nico Paz, Kaoru Mitoma), added a build warning for any featured player missing from the bank and rebuild-time script checks; rebuilt bank = **228 prompts / 3,062 answers** (171 `fc-`, 57 `pc-`). `js/data.js` untouched.
- **Logic/a11y:** deadline-based Krillion timer (hidden tabs and reloads no longer reset the clock), Grid generation counts only the chosen pool and enforces per-box minimums (play, hints and fit counts use the same pool), wrong chooser picks apply the penalty and keep the error message, Online wrong-guess penalty travels in room settings and lobby text is escaped, future/invalid `?d=` dates are rejected, solo end copy and report mode labels are accurate, resume validates the turn index, Practice no longer shows the daily countdown and the dead percentile variable is gone.
- **Repo:** `tools/candidates.txt` is untracked and ignored.

## v50

- **Simultaneous penalty.** Local Classic with **Simultaneous** guessing now applies "Wrong guess costs 1" when a sealed guess is wrong (clamped at 0), matching turn-based Classic and Online simultaneous; "No guess"/timeout stays free. When the option is off, wrong guesses still cost nothing.
- **Deadline turn timer.** Classic and simultaneous turn timers now count down from a wall-clock deadline (`S.dl`) instead of decrementing a tick counter, so redraws (ambiguous-player picker, letter hint), Stats/How round-trips, hidden tabs and reload/resume can no longer refill or slow the clock. Remaining time is saved with a resumable round as an absolute deadline (`rg.dl`) and restored on Resume, so waiting or switching tabs before reloading still counts. Each new clue/turn/player still gets a fresh timer.
- **Krillion saved-dive guard.** Starting a new Krillion dive while one is in progress asks for confirmation before discarding the saved dive.
- **Lighter boot.** PeerJS is no longer a blocking CDN `<script>` in `index.html`; it loads on demand when Online is opened. `js/qrcode.js` also loads only for a lobby invite (kept in the offline shell precache). Both keep their existing unavailable/fallback behavior. Cache is `ykb-v50` and asset links are `?v=50`.

## v51

- **Krillion finish reels.** Every answer is followed by a full-screen, silent finish clip keyed to the scoring tier, not the player or club: 10/15 → **Tap-in** (`youknowball-tap-in`), 30 → **Off the Post**, 60 → **Screamer**, 85 → **Panenka**, 100 → **Top Bins**; a miss or timeout plays **Miss**. The six clips were transcoded from the supplied 100 fps sources to 30 fps VP9 WebM with an H.264 MP4 fallback for Safari, shipped under `media/krillion/` (~4.0 MB for both formats).
- **Reel behavior.** Clips play muted inline, show the finish name and points, and finish naturally into the result card. Click/tap anywhere, Enter, Space or Escape skips immediately; a clip load error or the 8-second watchdog skips too. The result is saved before the reel starts, so reloading mid-reel resumes on the result instead of auto-replaying. `prefers-reduced-motion` and FX low bypass the automatic takeover; **Replay finish** on every result card (correct or miss) still plays it on demand.
- **No duplicate animation.** During the reel the old inline-SVG pitch animation is suppressed (`data-ktier` removed); after it, `data-kv="1"` keeps the ball settled in the net and stops the keeper/striker motion so the old shot does not replay behind the result card.
- **Shell.** Both formats of all six clips are in the `sw.js` precache. Cache is `ykb-v51` and asset links are `?v=51`.

## v52

- **1080p60 finish reels.** All six clips in `media/krillion/` were re-transcoded from the supplied 1280×720 100 fps sources to 1920×1080 at 60 fps (lanczos upscale; VP9 WebM CRF 32, H.264 MP4 CRF 21, no audio). Both formats now total ~14.8 MB (was ~4.0 MB) in the offline precache; the tier mapping, muted playback, skip/replay, fallback and reduced-motion/FX-low bypass are unchanged.
- **Club nicknames.** `SHORT` in `js/app.js` is now keyed by each club's canonical core name (so nicknames fire from the bank's club name, not just when a generated alias happens to match the key) and covers 185 club cores. Seven previously dead keys are fixed or dropped (`psv`, `galatasaray`, `besiktas`, `corinthians`, plus Athletic Bilbao, Brighton and Boca Juniors, which are not in the current bank), and common missing nicknames were added across the major leagues (Blues, Red Devils, Nerazzurri, Bianconeri, Bhoys, Dragoes, Timao, Mengao, Colchoneros, etc.). `krIndex` now collects every answer a key belongs to, so a nickname shared by two answers in the same prompt (`milan`, `madrid`, `fcb`, `cfc`) opens the existing chooser instead of silently scoring whichever answer was indexed first. `js/krillion-data.js` is untouched.
- **Shell.** Cache is `ykb-v52` and asset links are `?v=52`.

## v53
- **Krillion stadium backdrop.** The Krillion page now uses the supplied floodlit night-stadium artwork (converted from the 2688×1512 JPEG to a 2560-wide WebP, ~481 KB, at `media/krillion/krillion-bg.webp`) as its fixed backdrop, darkened with a subtle top-to-bottom navy scrim so the cream question/result cards keep their contrast in both themes. The turf rectangle in the animated SVG scene is now transparent so the artwork shows through while the striker, keeper, net and ball-shot feedback still play over it; the old CSS gradient remains only as the instant/offline fallback colour.
- **Shell.** Cache is `ykb-v53` and asset links are `?v=53`. The backdrop is precached for offline play.

## v54
- **Krillion backdrop only.** Removed the inline SVG player/keeper/goal/ball scene and its shot, net, jump and dive animations from the Krillion stage (`krScene()` and the associated CSS rules/keyframes); the floodlit stadium artwork is now the whole backdrop.
- **Shell.** Cache is `ykb-v54` and asset links are `?v=54`.

## v55
- **Site menu backdrop.** The default home/menu background is now the supplied deep-blue underwater artwork (`media/menu-bg.webp`, 14 KB WebP) fixed behind the page in both themes, on every non-Krillion screen. In the light theme the handful of page-level labels (brand, section heading, footer) flip to cream/soft-blue so they stay readable on the dark backdrop; cards, buttons and controls are unchanged.
- **Shell.** Cache is `ykb-v55` and asset links are `?v=55`. The backdrop is precached for offline play.
