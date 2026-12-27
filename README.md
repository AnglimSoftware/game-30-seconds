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
- Each round draws one random word from each of five difficulty levels. Each
  level has 5,000 words, and prompts are not repeated until that level’s pool
  has been used.
- When time is up, answers are locked. Select **Edit answers** to correct any
  mistakes, then **Done editing** before moving on.
- Teams and speakers take turns automatically. The game is saved on this browser
  and device, including across refreshes; the timer keeps running while away.
  Clearing browser data removes the saved game.

The word pools are adapted from [FrequencyWords](https://github.com/hermitdave/FrequencyWords)
and [WordNet 3.0](https://wordnet.princeton.edu/), with source and license details
in `word-pools.js`. The pool data is licensed under CC BY-SA 4.0.
