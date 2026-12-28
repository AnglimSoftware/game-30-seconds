# 30 Seconds

A lightweight, browser-based team word game. Add players, assign them to teams,
then take turns describing five words before the 30-second timer runs out.

## Play

Open `index.html` in a modern browser. No installation or build step is needed.

- Add teams and players, then use the dropdown beside a player to change teams.
  At least two teams are needed, with at least one player on each.
- Start the game, then select **Start 30-second round** when the team is ready.
- Tap any word to mark it correct (or tap it again to undo). Each correct guess
  earns one point. The words appear only after the timer starts.
- Each round draws one random word from level 1, two from level 2, and two from
  level 3 in `word-sets.json`, then shuffles their order. A word won’t repeat at
  its level until that level’s set has been used.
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
