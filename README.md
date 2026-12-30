# 30 Seconds

A lightweight, browser-based team word game. Add players, assign them to teams,
then take turns describing five words before the 30-second timer runs out.

## Play

Visit the hosted game in a modern browser. No installation or build step is needed.
To run it locally, start a web server from the project directory:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000/`. Opening `index.html` directly does not work
because browsers restrict loading the JSON word lists from local files.

- Add teams and players, then use the dropdown beside a player to change teams.
  At least two teams are needed, with at least two players on each.
- Choose Normal (3 level 1, 2 level 2), Harder (2 level 1, 2 level 2, 1 level 3),
  or Hardest (2 level 2, 3 level 3). Normal is the default.
- Start the game, then select **Start 30-second round** when the team is ready.
- Tap any word to mark it correct (or tap it again to undo). Each correct guess
  earns one point. The words appear only after the timer starts.
- A countdown track plays during each round: a ticking clock and bass pulse that
  get more urgent every ten seconds, beeps for the last five seconds, and a
  time's-up buzzer. Use **Sound on/off** to mute it. The track is `countdown.mp3`,
  played by `countdown-audio.js`; it was synthesised in Chrome from the code in
  commit `838066f`. After a refresh mid-round, tap a word to bring the sound back.
  On iPhone it may pause music from other apps; turn the game's sound off to keep
  your music playing.
- Each round draws five random words from `word-sets.json` according to the
  selected difficulty, then shuffles their order. A word won’t repeat at its
  level until that level’s set has been used, and correctly guessed words never
  repeat during the game.
- When time is up, select **Edit answers** to correct any mistakes, then
  **Done editing** before moving on.
- The scoreboard shows each team's points and completed turns.
- To finish, select **Exit game** (available between rounds) and confirm. Your
  teams are kept, and scores reset when you start again.
- Teams and speakers take turns automatically. The game is saved on this browser
  and device, including across refreshes; the timer keeps running while away.
  Clearing browser data removes the saved game.

The page includes search-engine metadata, Open Graph and Twitter card tags,
WebApplication structured data, `robots.txt`, and `sitemap.xml`. Their canonical
URL uses `https://30seconds.anglimsoftwaresolutions.ie/`. The social share image
is `og-image.png`; the icons are `favicon.svg` and `apple-touch-icon.png`.

The fonts, Shrikhand and Karla, are served from `fonts/` rather than a
third-party CDN. Both use the SIL Open Font License, included alongside them.

Visits are counted with Cloudflare Web Analytics; its script tag is at the end of
each HTML page.

`rules.html`, `tips.html` and `faq.html` are static pages, linked from every
page's footer and listed in `sitemap.xml`. Update them when the gameplay changes.

When releasing changes, update the matching `v` values on the stylesheet and
script URLs in `index.html` and the other HTML pages. The script passes that version to the other assets
so browsers load files from the same release.
