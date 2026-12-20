# Christmas Championship 2026 — v3.2.1

Bilingual English / Arabic, TV-oriented, local-first Christmas tournament. All runtime assets are local; no install, build, or network connection required for the host games.

## Launch

1. Extract the ZIP and open the `championship-repo` folder.
2. Run `python -m http.server 8000` (on Windows, `py -m http.server 8000` also works).
3. Open http://localhost:8000. Alternatively open `index.html` directly, but storage and audio behavior may differ by browser.
4. Open Settings (gear) to edit the roster, number of teams, reward names and odds, game settings, sound, and motion. Start the team draw.

For GitHub Pages, publish this repository to your GitHub account, then select **Settings > Pages > Deploy from a branch > main / (root)**. Open the published HTTPS address on the TV. No external deployment was performed for you.

Quick isolated demos: `?demo=1` (Fear Pong), `?demo=2` (Perfect Split), `?demo=3` (Second Matching), `?demo=4` (Reversed Song), `?demo=1&rewards` (reward wheels), `?demo=5&podium` (sample finale). Demo mode never writes your real save.

## Rules and changes

- All names are displayed on the wheel. The initial four draws prioritize Fadi, Charbel, Rodin and Ricardo if present, with randomized order. This separates them across four teams; fewer teams cannot guarantee separation. The last remaining name is assigned automatically. Team slots are filled row by row.
- The scoreboard sorts teams by total points, highest first, with draw order breaking equal scores on the display. For four teams, points are 100, 80, 60 and 40. Shared places receive averaged points; the point range is scaled for other team counts.
- Fear Pong includes coin tossing, brackets for four teams, cup hits, misses, alternating players, undo and last-cup rebuttals. This game uses four teams.
- Perfect Split ranks relative weight error, with configurable rounds. Second Matching ranks absolute time error, with a large blind-click timer. Tie options: share points or play a further round.
- Reward wheels use ten equal segments, with stable reward colors and rank-dependent odds (80/70/60/50% default win odds). Each team spins once per game. Settings supports adding/removing custom rewards (up to 7 actual prizes plus no reward) and editing segment counts per place. Once any wheel is spun, that game retains its original reward configuration. Roster changes after the draw require confirmation and restart the tournament.
- Finale includes podium, overall tie challenge, and per-player statistics.
- Reversed Song uses locally selected audio files, random non-overlapping 5–10 second clips (shorter at the end if needed), all-team answer reveal and extra songs for ties. Phone submission is not connected yet. Use the host interface for manual team submissions.

## Saves and resets

Game actions auto-save to the current browser's localStorage. Settings has TXT export/import for a portable JSON backup. A GitHub Pages static site cannot write directly to a server TXT file. Reset Game removes that game's scores, statistics, prizes and state. Reset All starts a clean tournament, preserving the roster and customization, and replaces the local save; older separately exported backup files cannot be removed by a website. Audio files are not included in the save; reselect the same files after reload. v3 uses a fresh save schema; older builds are not automatically migrated.

## Firebase / phone answers (next step)

To connect remote phones securely, provide:
1. A Firebase project with a registered Web app and its public web configuration, including `databaseURL`.
2. A Realtime Database created in locked mode and Authentication enabled (anonymous sign-in for players, a separate authenticated host account).
3. Your intended GitHub Pages URL or other hosting origin.
4. Around 20 authorized audio files and their intended song titles.

Do not send account passwords, private keys or service-account credentials. The app still needs session joining, host authorization, database security rules and synchronization before remote phones can be used. No Firebase credentials are required for local play.

## Version history and checks

The ZIP includes `.git` with the original import and revision commits. Run `git log --oneline` or `git tag` to inspect versions. `npm test` performs mocked-browser tests for core scoring, drawing, persistence, precision and Fear Pong. No dependencies are required. Revised screens were also checked in a desktop browser, including wheels, coin toss, precision inputs, blind-click timer, and finale. Actual TV hardware, mobile remote play, a complete live tournament and real song files still need validation.

## Firebase (v3.2.1)

This release includes the configured Firebase project, private host-only cloud snapshot, anonymous team-phone claims, per-clip submissions, and on-device QR codes. Before using it, publish `database.rules.json` in the Firebase Realtime Database Rules tab; enable Email/Password and Anonymous sign-in. Do not enable public read/write rules.

Host: open Settings > Saves > Cloud & phones, sign in with the configured host account. Choose Start cloud save to upload current local progress, or Restore cloud save if one exists. Cloud updates automatically while active; localStorage and TXT export continue to work. A revision check pauses synchronization if another host changes the cloud copy. The same browser resumes sync on reload if its previous revision still matches. Audio files remain local and should be reselected following reload.

After the draw, open Cloud & phones to obtain each team's private QR/link. One phone claims each invitation. In Reversed Song, start a clip and have each team select and lock an answer. Click Load phone answers on the TV; answers are scored only once per clip and only revealed on the host after all active teams submit. Manual submission remains available. Replace phone revokes its previous link and pending response. Reset All removes the cloud snapshot's old results and revokes existing invitations on the next successful sync; Reset Game clears only that game.

Rules have not been published by this repository and live tests require the host to publish them and sign in. The cloud model tests cover serialization, invitation ownership fields, clip isolation, resets and QR generation; these are not Firebase Emulator security-rule tests.

## v3.2.1
- Authenticated, actively syncing configured host + exact default eight-player roster: a clearly labeled preset-pairing draw (random team order). Other rosters or local play retain the age-priority randomized draw.
- Reset All immediately queues a clean cloud snapshot, rotates the tournament ID and revokes team links. Reset Game queues its clean state. Wait for Cloud saved before closing the host.
- The separate player.html phone page accepts a team code or complete invitation link. The host shows each team's joined status. Anonymous authentication must be enabled.
- Song library: songs.html lets the repository owner publish authorized audio and bilingual titles, edit titles or remove files. Create a short-lived fine-grained GitHub token restricted to karkafifady/Christmas with Contents: Read and write. Enter it only on the song library page; the page never saves it. Audio and titles are public and committed to GitHub. Removing audio from the current branch does not erase it from Git history. Do not publish copyrighted audio without permission. Local files remain an alternative.
- Reversed Song loads the published catalog automatically on a fresh game, or via Load published songs. Wait for GitHub Pages deployment after adding songs. No additional Firebase rules are required for the catalog.

## v3.2.1: Cloud startup and invitations
Signing in now activates cloud saving automatically when no cloud snapshot exists, or restores an existing cloud snapshot on an unused device. If both copies contain progress, choose Restore cloud save or Upload this device explicitly. The draw is blocked while resolving that choice. A previously started compatible draw can adopt the preset partners; an incompatible completed draw offers a confirmed restart (which clears scores). Open Team QR codes from the host header or Show team QR codes after the draw; the panel includes confirmed cloud revision and saved pick count. Wait until Cloud saved and all eight picks are saved before sharing the four invitations.

## v3.3.0 — separate test host
Publish the complete updated `database.rules.json` in Firebase Realtime Database > Rules before signing in as the test user. The existing championship remains in `christmas2026`; the test account uses `christmas2026_test`. No database migration or reset is necessary. Only the original UID is eligible for preset partners. Both accounts have independent browser saves, cloud revisions and phone invitations. Test invitation codes start with `test-`; legacy championship phone codes remain valid. Host sign-in is tab-scoped; sign in again after closing the tab if needed. The song catalog remains shared.

## v3.3.1 — host-only song screens
Guests cannot open, load or play the game song catalog, even after completing a local draw. Reversed Song requires an active authorized host cloud session; both configured accounts are allowed. The Song Library admin page also checks Firebase host authentication before fetching the catalog. It still requires a GitHub token for edits and uploads. The host can navigate to the library in the same tab to reuse the existing login. This is an application UI restriction, not storage privacy: the public GitHub repository and historically published audio remain publicly accessible. For actual secrecy, use host-only local audio or private storage; do not rely on obscurity of file URLs.

### v3.3.2
Defaults: five songs and one Perfect Split round. Existing former defaults migrate, other custom counts and active game plans are retained. The `?guest=1` URL isolates local saves and never initializes host authentication or loads the song library, even with a persisted host session. Audio hosted in a public GitHub repository remains publicly accessible.

### v3.3.4
Restores the v3.3.2 horizontal header and original decorations, tabs and game area. Modestly enlarges the Settings, Team QR codes and Cloud controls.
