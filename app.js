const wordDecks = [
  [
    { word: "Pancake", difficulty: "Easy" },
    { word: "Lighthouse", difficulty: "Getting there" },
    { word: "Photosynthesis", difficulty: "Tricky" },
    { word: "Déjà vu", difficulty: "Hard" },
    { word: "Schadenfreude", difficulty: "Expert" },
  ],
  [
    { word: "Toothbrush", difficulty: "Easy" },
    { word: "Hot air balloon", difficulty: "Getting there" },
    { word: "Gravity", difficulty: "Tricky" },
    { word: "The butterfly effect", difficulty: "Hard" },
    { word: "Nostalgia", difficulty: "Expert" },
  ],
  [
    { word: "Watermelon", difficulty: "Easy" },
    { word: "Traffic jam", difficulty: "Getting there" },
    { word: "Eclipse", difficulty: "Tricky" },
    { word: "A blessing in disguise", difficulty: "Hard" },
    { word: "Serendipity", difficulty: "Expert" },
  ],
  [
    { word: "Sunglasses", difficulty: "Easy" },
    { word: "Sleeping bag", difficulty: "Getting there" },
    { word: "Ecosystem", difficulty: "Tricky" },
    { word: "The elephant in the room", difficulty: "Hard" },
    { word: "Ephemeral", difficulty: "Expert" },
  ],
];

const state = {
  teams: [
    { nameInput: document.querySelector("#team-one-name"), players: [], score: 0 },
    { nameInput: document.querySelector("#team-two-name"), players: [], score: 0 },
  ],
  round: 0,
  activeTeam: 0,
  activePlayer: 0,
  deckIndex: 0,
  words: [],
  wordIndex: 0,
  guessed: 0,
  seconds: 30,
  timerId: null,
  phase: "setup",
};

const elements = {
  setupScreen: document.querySelector("#setup-screen"),
  gameScreen: document.querySelector("#game-screen"),
  playerName: document.querySelector("#player-name"),
  playerCount: document.querySelector("#player-count"),
  startGame: document.querySelector("#start-game"),
  setupMessage: document.querySelector("#setup-message"),
  roundNumber: document.querySelector("#round-number"),
  activeTeamName: document.querySelector("#active-team-name"),
  speakerName: document.querySelector("#speaker-name"),
  timer: document.querySelector("#timer"),
  timerValue: document.querySelector("#timer-value"),
  timerProgress: document.querySelector("#timer-progress"),
  roundCardLabel: document.querySelector("#round-card-label"),
  roundCardTitle: document.querySelector("#round-card-title"),
  roundInstruction: document.querySelector("#round-instruction"),
  wordProgress: document.querySelector("#word-progress"),
  wordList: document.querySelector("#word-list"),
  roundFeedback: document.querySelector("#round-feedback"),
  startRound: document.querySelector("#start-round"),
  nextWord: document.querySelector("#next-word"),
  skipWord: document.querySelector("#skip-word"),
  nextRound: document.querySelector("#next-round"),
  scoreboardRound: document.querySelector("#scoreboard-round"),
  scoreboardTeams: document.querySelector("#scoreboard-teams"),
};

const teamName = (index) => state.teams[index].nameInput.value.trim() || `Team ${index + 1}`;
const playerTotal = () => state.teams.reduce((total, team) => total + team.players.length, 0);

document.querySelector("#add-player-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = elements.playerName.value.trim();
  if (!name) {
    elements.playerName.focus();
    return;
  }
  const destination = state.teams[0].players.length <= state.teams[1].players.length ? 0 : 1;
  state.teams[destination].players.push({ name });
  elements.playerName.value = "";
  elements.playerName.focus();
  renderRoster();
});

state.teams.forEach((team, index) => {
  team.nameInput.addEventListener("input", () => {
    document.querySelector(`#team-${index + 1}-heading-name`).textContent = teamName(index);
    renderScoreboard();
    if (state.phase !== "setup") renderGameHeading();
  });
});

elements.startGame.addEventListener("click", () => {
  if (playerTotal() < 2 || state.teams.some((team) => team.players.length === 0)) {
    elements.setupMessage.textContent = "Add at least one player to each team to get started.";
    return;
  }
  state.phase = "ready";
  state.round = 0;
  state.teams.forEach((team) => { team.score = 0; });
  elements.setupScreen.hidden = true;
  elements.gameScreen.hidden = false;
  prepareRound();
});

document.querySelector("#back-to-setup").addEventListener("click", () => {
  clearInterval(state.timerId);
  state.phase = "setup";
  elements.gameScreen.hidden = true;
  elements.setupScreen.hidden = false;
  renderRoster();
});

elements.startRound.addEventListener("click", startTimer);
elements.nextWord.addEventListener("click", () => resolveWord(true));
elements.skipWord.addEventListener("click", () => resolveWord(false));
elements.nextRound.addEventListener("click", prepareRound);

function renderRoster() {
  const one = state.teams[0].players.length;
  const two = state.teams[1].players.length;
  elements.playerCount.textContent = `${playerTotal()} ${playerTotal() === 1 ? "PLAYER" : "PLAYERS"}`;
  elements.startGame.disabled = one + two < 2 || one === 0 || two === 0;
  elements.setupMessage.textContent = "";

  state.teams.forEach((team, index) => {
    const list = document.querySelector(`#team-${index + 1}-players`);
    const empty = document.querySelector(`#team-${index + 1}-empty`);
    document.querySelector(`#team-${index + 1}-count`).textContent = team.players.length;
    empty.hidden = team.players.length > 0;
    list.replaceChildren(...team.players.map((player, playerIndex) => {
      const item = document.createElement("li");
      item.className = `player-row ${index === 1 ? "team-two" : ""}`;
      const avatar = document.createElement("span");
      avatar.className = "player-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.textContent = player.name.trim().charAt(0);
      const name = document.createElement("span");
      name.className = "player-row-name";
      name.textContent = player.name;
      const selector = document.createElement("select");
      selector.className = "player-team-select";
      selector.setAttribute("aria-label", `Move ${player.name} to another team`);
      selector.title = "Move player to another team";
      ["↔"].forEach((label) => {
        const option = document.createElement("option");
        option.value = "switch";
        option.textContent = label;
        option.setAttribute("aria-label", "Switch team");
        selector.append(option);
      });
      selector.addEventListener("change", () => movePlayer(index, playerIndex));
      const remove = document.createElement("button");
      remove.className = "player-remove";
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Remove ${player.name}`);
      remove.addEventListener("click", () => {
        team.players.splice(playerIndex, 1);
        renderRoster();
      });
      item.append(avatar, name, selector, remove);
      return item;
    }));
  });
}

function movePlayer(from, index) {
  const [player] = state.teams[from].players.splice(index, 1);
  state.teams[1 - from].players.push(player);
  renderRoster();
}

function prepareRound() {
  clearInterval(state.timerId);
  state.round += 1;
  state.activeTeam = (state.round - 1) % state.teams.length;
  const teamTurns = Math.floor((state.round - 1) / state.teams.length);
  state.activePlayer = teamTurns % state.teams[state.activeTeam].players.length;
  state.deckIndex = Math.floor((state.round - 1) / wordDecks.length) % wordDecks.length;
  state.words = wordDecks[state.deckIndex].map((entry) => ({ ...entry, status: "waiting" }));
  state.wordIndex = 0;
  state.guessed = 0;
  state.seconds = 30;
  state.phase = "ready";
  updateTimer();
  renderGameHeading();
  renderWordList();
  renderScoreboard();
  elements.roundNumber.textContent = state.round;
  elements.scoreboardRound.textContent = `ROUND ${state.round}`;
  elements.roundCardLabel.textContent = "UP NEXT";
  elements.roundCardTitle.textContent = "Ready when you are?";
  elements.roundInstruction.textContent = "Describe each word without saying it. Start at level 1 and work your way up.";
  elements.roundFeedback.textContent = "";
  elements.startRound.hidden = false;
  elements.nextWord.hidden = true;
  elements.skipWord.hidden = true;
  elements.nextRound.hidden = true;
  elements.startRound.focus();
}

function renderGameHeading() {
  elements.activeTeamName.textContent = teamName(state.activeTeam);
  elements.speakerName.textContent = state.teams[state.activeTeam].players[state.activePlayer]?.name ?? "Player";
}

function renderWordList() {
  elements.wordList.replaceChildren(...state.words.map((entry, index) => {
    const item = document.createElement("li");
    item.className = `word-item${index === state.wordIndex && state.phase === "playing" ? " is-current" : ""}${entry.status === "guessed" ? " is-guessed" : ""}${entry.status === "skipped" ? " is-skipped" : ""}`;
    const level = document.createElement("span");
    level.className = "word-level";
    level.append(`LEVEL ${index + 1}`);
    const dots = document.createElement("span");
    dots.className = "level-dots";
    for (let dot = 0; dot < 5; dot += 1) {
      const marker = document.createElement("i");
      if (dot <= index) marker.className = "active";
      dots.append(marker);
    }
    level.append(dots);
    const word = document.createElement("span");
    word.className = "word-text";
    word.textContent = entry.word;
    const difficulty = document.createElement("span");
    difficulty.className = "word-difficulty";
    difficulty.textContent = entry.difficulty;
    const status = document.createElement("span");
    status.className = "word-status";
    status.setAttribute("aria-label", entry.status === "guessed" ? "Guessed" : entry.status === "skipped" ? "Skipped" : "Not guessed");
    status.textContent = entry.status === "guessed" ? "✓" : entry.status === "skipped" ? "↗" : "·";
    item.append(level, word, difficulty, status);
    return item;
  }));
  elements.wordProgress.textContent = `${state.guessed} / 5 GUESSED`;
}

function startTimer() {
  if (state.phase !== "ready") return;
  state.phase = "playing";
  elements.roundCardLabel.textContent = "YOUR WORDS";
  elements.roundCardTitle.textContent = "Describe. Don’t say it.";
  elements.roundInstruction.textContent = "The whole list is visible. Keep the clues coming and mark each word as you go.";
  elements.startRound.hidden = true;
  elements.nextWord.hidden = false;
  elements.skipWord.hidden = false;
  elements.nextWord.focus();
  renderWordList();
  state.timerId = setInterval(() => {
    state.seconds -= 1;
    updateTimer();
    if (state.seconds <= 0) finishRound();
  }, 1000);
}

function resolveWord(guessed) {
  if (state.phase !== "playing") return;
  state.words[state.wordIndex].status = guessed ? "guessed" : "skipped";
  if (guessed) {
    state.guessed += 1;
    state.teams[state.activeTeam].score += 1;
  }
  state.wordIndex += 1;
  if (state.wordIndex >= state.words.length) {
    finishRound();
    return;
  }
  renderWordList();
  renderScoreboard();
  elements.roundFeedback.textContent = guessed ? "Nice one! Keep going." : "Skipped. On to the next!";
}

function finishRound() {
  if (state.phase !== "playing") return;
  clearInterval(state.timerId);
  state.phase = "finished";
  updateTimer();
  renderWordList();
  renderScoreboard();
  elements.roundCardLabel.textContent = "ROUND COMPLETE";
  elements.roundCardTitle.textContent = state.seconds === 0 ? "Time’s up!" : "All five. Nicely done.";
  elements.roundInstruction.textContent = `${teamName(state.activeTeam)} got ${state.guessed} ${state.guessed === 1 ? "word" : "words"} this round. One point for each correct guess.`;
  elements.roundFeedback.textContent = `Score: ${state.teams[state.activeTeam].score} points`;
  elements.nextWord.hidden = true;
  elements.skipWord.hidden = true;
  elements.nextRound.hidden = false;
  elements.nextRound.textContent = `Next up: ${teamName(1 - state.activeTeam)} →`;
  elements.nextRound.focus();
}

function updateTimer() {
  elements.timerValue.textContent = state.seconds;
  elements.timer.setAttribute("aria-label", `${state.seconds} seconds remaining`);
  elements.timer.classList.toggle("is-urgent", state.seconds <= 5);
  elements.timerProgress.style.strokeDashoffset = `${276.46 * (1 - state.seconds / 30)}`;
}

function renderScoreboard() {
  elements.scoreboardTeams.replaceChildren(...state.teams.map((team, index) => {
    const item = document.createElement("div");
    item.className = "score-team";
    const dot = document.createElement("span");
    dot.className = `team-dot ${index === 1 ? "team-dot-two" : "team-dot-one"}`;
    const name = document.createElement("span");
    name.className = "score-team-name";
    name.textContent = teamName(index);
    const score = document.createElement("span");
    score.className = "score-value";
    score.textContent = team.score;
    item.append(dot, name, score);
    return item;
  }));
}

renderRoster();
