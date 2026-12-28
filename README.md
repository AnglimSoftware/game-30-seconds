# 30 Seconds

A lightweight, browser-based team word game. Add players, assign them to teams,
then take turns describing five words before the 30-second timer runs out.

## Play

Open `index.html` in a modern browser. No installation or build step is needed.

- Add teams and players, then use the dropdown beside a player to change teams.
  At least two teams are needed, with at least one player on each.
- Choose Easy (3 level 1, 2 level 2), Normal (2 level 1, 2 level 2, 1 level 3),
  or Hard (2 level 2, 3 level 3). Normal is the default.
- Start the game, then select **Start 30-second round** when the team is ready.
- Tap any word to mark it correct (or tap it again to undo). Each correct guess
  earns one point. The words appear only after the timer starts.
- Each round draws five random words from `word-sets.json` according to the
  selected difficulty, then shuffles their order. A word won’t repeat at its
  level until that level’s set has been used, and correctly guessed words never
  repeat during the game.
- When time is up, select **Edit answers** to correct any mistakes, then
  **Done editing** before moving on.
- The scoreboard shows each team's points and completed turns.
- Teams and speakers take turns automatically. The game is saved on this browser
  and device, including across refreshes; the timer keeps running while away.
  Clearing browser data removes the saved game.

Run the game from a web server so the browser can load the JSON word lists.

When releasing changes, update the matching `v` values on the stylesheet and
script URLs in `index.html`. The script passes that version to the other assets
so browsers load files from the same release.
