const wordDecks = {
  easy: [
    [
      { word: "Pancake", difficulty: "Easy" },
      { word: "Lighthouse", difficulty: "Getting there" },
      { word: "Photosynthesis", difficulty: "Tricky" },
      { word: "Roller coaster", difficulty: "Challenging" },
      { word: "Time machine", difficulty: "Stretch" },
    ],
    [
      { word: "Toothbrush", difficulty: "Easy" },
      { word: "Hot air balloon", difficulty: "Getting there" },
      { word: "Gravity", difficulty: "Tricky" },
      { word: "Pirate ship", difficulty: "Challenging" },
      { word: "Fire-breathing dragon", difficulty: "Stretch" },
    ],
    [
      { word: "Watermelon", difficulty: "Easy" },
      { word: "Traffic jam", difficulty: "Getting there" },
      { word: "Eclipse", difficulty: "Tricky" },
      { word: "Treasure map", difficulty: "Challenging" },
      { word: "Invisible cloak", difficulty: "Stretch" },
    ],
    [
      { word: "Sunglasses", difficulty: "Easy" },
      { word: "Sleeping bag", difficulty: "Getting there" },
      { word: "Ecosystem", difficulty: "Tricky" },
      { word: "Haunted house", difficulty: "Challenging" },
      { word: "Underwater city", difficulty: "Stretch" },
    ],
  ],
  hard: [
    [
      { word: "Pancake", difficulty: "Easy" },
      { word: "Lighthouse", difficulty: "Getting there" },
      { word: "Photosynthesis", difficulty: "Tricky" },
      { word: "Roller coaster", difficulty: "Challenging" },
      { word: "Black hole", difficulty: "Stretch" },
    ],
    [
      { word: "Toothbrush", difficulty: "Easy" },
      { word: "Hot air balloon", difficulty: "Getting there" },
      { word: "Gravity", difficulty: "Tricky" },
      { word: "Escape room", difficulty: "Challenging" },
      { word: "Time machine", difficulty: "Stretch" },
    ],
    [
      { word: "Watermelon", difficulty: "Easy" },
      { word: "Traffic jam", difficulty: "Getting there" },
      { word: "Eclipse", difficulty: "Tricky" },
      { word: "The Great Wall of China", difficulty: "Challenging" },
      { word: "Submarine", difficulty: "Stretch" },
    ],
    [
      { word: "Sunglasses", difficulty: "Easy" },
      { word: "Sleeping bag", difficulty: "Getting there" },
      { word: "Ecosystem", difficulty: "Tricky" },
      { word: "The Statue of Liberty", difficulty: "Challenging" },
      { word: "The solar system", difficulty: "Stretch" },
    ],
  ],
};

const ROUND_SECONDS = 30;
const teamColors = ["#ee765a", "#7189e9", "#a57bcc", "#49a98a", "#dd9e42", "#d45d91"];
const state = {
  teams: [
    { name: "The Comets", players: [], score: 0 },
    { name: "The Rockets", players: [], score: 0 },
  ],
  deckDifficulty: "easy",
  round: 0,
  activeTeam: 0,
  activePlayer: 0,
  words: [],
  guessed: 0,
  seconds: ROUND_SECONDS,
  deadline: 0,
  timerId: null,
  phase: "setup",
};

const elements = {
  setupScreen: document.querySelector("#setup-screen"),
  gameScreen: document.querySelector("#game-screen"),
  rosterGrid: document.querySelector("#roster-grid"),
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
  editAnswers: document.querySelector("#edit-answers"),
  saveAnswers: document.querySelector("#save-answers"),
  nextRound: document.querySelector("#next-round"),
  scoreboardRound: document.querySelector("#scoreboard-round"),
  scoreboardTeams: document.querySelector("#scoreboard-teams"),
};

const teamName = (index) => state.teams[index].name.trim() || `Team ${index + 1}`;
const playerTotal = () => state.teams.reduce((total, team) => total + team.players.length, 0);

document.querySelector("#add-player-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = elements.playerName.value.trim();
  if (!name) {
    elements.playerName.focus();
    return;
  }
  const destination = state.teams.reduce((best, team, index) =>
    team.players.length < state.teams[best].players.length ? index : best, 0);
  state.teams[destination].players.push({ name });
  elements.playerName.value = "";
  renderRoster();
  elements.playerName.focus();
});

document.querySelector("#add-team").addEventListener("click", () => {
  state.teams.push({ name: `Team ${state.teams.length + 1}`, players: [], score: 0 });
  renderRoster();
  elements.rosterGrid.lastElementChild.querySelector("input").focus();
});

document.querySelectorAll('input[name="deck-difficulty"]').forEach((option) => {
  option.addEventListener("change", () => {
    if (option.checked) state.deckDifficulty = option.value;
  });
});

elements.startGame.addEventListener("click", () => {
  if (state.teams.length < 2 || state.teams.some((team) => team.players.length === 0)) return;
  state.round = 0;
  state.teams.forEach((team) => { team.score = 0; });
  elements.setupScreen.hidden = true;
  elements.gameScreen.hidden = false;
  prepareRound();
});

document.querySelector("#back-to-setup").addEventListener("click", () => {
  clearInterval(state.timerId);
  state.phase = "setup";
  document.body.classList.remove("time-up");
  elements.gameScreen.hidden = true;
  elements.setupScreen.hidden = false;
  renderRoster();
});

elements.startRound.addEventListener("click", startTimer);
elements.nextRound.addEventListener("click", prepareRound);
elements.editAnswers.addEventListener("click", () => {
  if (state.phase !== "finished") return;
  state.phase = "editing";
  document.body.classList.remove("time-up");
  elements.roundCardTitle.textContent = "Edit answers";
  elements.roundInstruction.textContent = "Tap any word to correct the score, then select Done editing.";
  elements.editAnswers.hidden = true;
  elements.nextRound.hidden = true;
  elements.saveAnswers.hidden = false;
  renderWordList();
  elements.saveAnswers.focus();
});
elements.saveAnswers.addEventListener("click", () => {
  if (state.phase !== "editing") return;
  showRoundSummary();
});

function renderRoster() {
  const total = playerTotal();
  elements.playerCount.textContent = `${total} ${total === 1 ? "PLAYER" : "PLAYERS"}`;
  elements.startGame.disabled = state.teams.length < 2 || state.teams.some((team) => team.players.length === 0);
  elements.setupMessage.textContent = elements.startGame.disabled ? "Add at least one player to every team to start." : "";

  elements.rosterGrid.replaceChildren(...state.teams.map((team, index) => {
    const section = document.createElement("section");
    section.className = "roster-column";
    const header = document.createElement("div");
    header.className = "team-header";
    const label = document.createElement("label");
    label.className = "team-name-field";
    const caption = document.createElement("span");
    const dot = document.createElement("i");
    dot.style.backgroundColor = teamColors[index % teamColors.length];
    caption.append(dot, ` TEAM ${index + 1}`);
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 20;
    input.value = team.name;
    input.setAttribute("aria-label", `Team ${index + 1} name`);
    input.addEventListener("input", () => {
      team.name = input.value;
      elements.rosterGrid.querySelectorAll(`option[data-team-index="${index}"]`).forEach((option) => {
        option.textContent = teamName(index);
      });
    });
    label.append(caption, input);
    header.append(label);
    if (state.teams.length > 2) {
      const removeTeam = document.createElement("button");
      removeTeam.type = "button";
      removeTeam.className = "player-remove remove-team";
      removeTeam.textContent = "×";
      removeTeam.setAttribute("aria-label", `Remove team ${index + 1}`);
      removeTeam.title = "Remove empty team";
      removeTeam.disabled = team.players.length > 0;
      removeTeam.addEventListener("click", () => {
        if (team.players.length > 0) return;
        state.teams.splice(index, 1);
        renderRoster();
      });
      header.append(removeTeam);
    }
    const count = document.createElement("p");
    count.className = "roster-team-count";
    count.textContent = `${team.players.length} ${team.players.length === 1 ? "PLAYER" : "PLAYERS"}`;
    const list = document.createElement("ul");
    list.className = "player-list";
    team.players.forEach((player, playerIndex) => {
      const item = document.createElement("li");
      item.className = "player-row";
      const name = document.createElement("span");
      name.className = "player-row-name";
      name.textContent = player.name;
      const selector = document.createElement("select");
      selector.className = "player-team-select";
      selector.setAttribute("aria-label", `Team for ${player.name}`);
      state.teams.forEach((otherTeam, otherIndex) => {
        const option = document.createElement("option");
        option.value = otherIndex;
        option.dataset.teamIndex = otherIndex;
        option.textContent = teamName(otherIndex);
        option.selected = otherIndex === index;
        selector.append(option);
      });
      selector.addEventListener("change", () => {
        const [moved] = team.players.splice(playerIndex, 1);
        state.teams[Number(selector.value)].players.push(moved);
        renderRoster();
      });
      const remove = document.createElement("button");
      remove.className = "player-remove";
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Remove ${player.name}`);
      remove.addEventListener("click", () => {
        team.players.splice(playerIndex, 1);
        renderRoster();
      });
      item.append(name, selector, remove);
      list.append(item);
    });
    section.append(header, count, list);
    if (!team.players.length) {
      const empty = document.createElement("p");
      empty.className = "empty-roster";
      empty.textContent = "Add or move a player here.";
      section.append(empty);
    }
    return section;
  }));
}

function prepareRound() {
  clearInterval(state.timerId);
  document.body.classList.remove("time-up");
  state.round += 1;
  state.activeTeam = (state.round - 1) % state.teams.length;
  const teamTurns = Math.floor((state.round - 1) / state.teams.length);
  state.activePlayer = teamTurns % state.teams[state.activeTeam].players.length;
  const decks = wordDecks[state.deckDifficulty];
  state.words = decks[(state.round - 1) % decks.length].map((entry) => ({ ...entry, guessed: false }));
  state.guessed = 0;
  state.seconds = ROUND_SECONDS;
  state.phase = "ready";
  updateTimer();
  elements.activeTeamName.textContent = teamName(state.activeTeam);
  elements.speakerName.textContent = state.teams[state.activeTeam].players[state.activePlayer].name;
  renderWordList();
  renderScoreboard();
  elements.roundNumber.textContent = state.round;
  elements.scoreboardRound.textContent = `ROUND ${state.round}`;
  elements.roundCardLabel.textContent = "UP NEXT";
  elements.roundCardTitle.textContent = "Ready when you are?";
  elements.roundInstruction.textContent = "The words will appear when the timer starts.";
  elements.roundFeedback.textContent = "";
  elements.startRound.hidden = false;
  elements.editAnswers.hidden = true;
  elements.saveAnswers.hidden = true;
  elements.nextRound.hidden = true;
  elements.startRound.focus();
}

function renderWordList() {
  if (state.phase === "ready") {
    elements.wordList.replaceChildren();
    elements.wordProgress.textContent = `0 / ${state.words.length} GUESSED`;
    return;
  }
  const editable = state.phase === "playing" || state.phase === "editing";
  elements.wordList.replaceChildren(...state.words.map((entry, index) => {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = `word-item${entry.guessed ? " is-guessed" : ""}`;
    button.disabled = !editable;
    button.setAttribute("aria-pressed", String(entry.guessed));
    const level = document.createElement("span");
    level.className = "word-level";
    const levelText = document.createElement("span");
    levelText.textContent = `LEVEL ${index + 1}`;
    const dots = document.createElement("span");
    dots.className = "level-dots";
    dots.setAttribute("aria-hidden", "true");
    for (let dot = 0; dot < 5; dot += 1) {
      const marker = document.createElement("i");
      if (dot <= index) marker.className = "active";
      dots.append(marker);
    }
    level.append(levelText, dots);
    const word = document.createElement("span");
    word.className = "word-text";
    word.textContent = entry.word;
    const difficulty = document.createElement("span");
    difficulty.className = "word-difficulty";
    difficulty.textContent = entry.difficulty;
    const status = document.createElement("span");
    status.className = "word-status";
    status.setAttribute("aria-hidden", "true");
    status.textContent = entry.guessed ? "✓" : "○";
    button.append(level, word, difficulty, status);
    button.addEventListener("click", () => toggleWord(index));
    item.append(button);
    return item;
  }));
  elements.wordProgress.textContent = `${state.guessed} / ${state.words.length} GUESSED`;
}

function startTimer() {
  if (state.phase !== "ready") return;
  state.phase = "playing";
  state.deadline = Date.now() + ROUND_SECONDS * 1000;
  elements.roundCardLabel.textContent = "YOUR WORDS";
  elements.roundCardTitle.textContent = "Describe. Don’t say it.";
  elements.roundInstruction.textContent = "Tap any word when your team guesses it. Tap again to undo.";
  elements.startRound.hidden = true;
  renderWordList();
  elements.wordList.querySelector("button").focus();
  state.timerId = setInterval(tick, 200);
}

function tick() {
  if (state.phase !== "playing") return;
  state.seconds = Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000));
  updateTimer();
  if (state.seconds === 0) showRoundSummary();
}

function toggleWord(index) {
  if (state.phase === "playing") {
    tick();
    if (state.phase !== "playing") return;
  } else if (state.phase !== "editing") {
    return;
  }
  const entry = state.words[index];
  entry.guessed = !entry.guessed;
  const change = entry.guessed ? 1 : -1;
  state.guessed += change;
  state.teams[state.activeTeam].score += change;
  renderWordList();
  renderScoreboard();
  elements.wordList.children[index].querySelector("button").focus();
}

function showRoundSummary() {
  clearInterval(state.timerId);
  state.phase = "finished";
  document.body.classList.add("time-up");
  updateTimer();
  renderWordList();
  renderScoreboard();
  elements.roundCardLabel.textContent = "ROUND COMPLETE";
  elements.roundCardTitle.textContent = "Time’s up!";
  elements.roundInstruction.textContent = `${teamName(state.activeTeam)} got ${state.guessed} ${state.guessed === 1 ? "word" : "words"}. Answers are locked.`;
  const score = state.teams[state.activeTeam].score;
  elements.roundFeedback.textContent = `Score: ${score} ${score === 1 ? "point" : "points"}`;
  elements.editAnswers.hidden = false;
  elements.saveAnswers.hidden = true;
  elements.nextRound.hidden = false;
  elements.nextRound.textContent = `Next up: ${teamName((state.activeTeam + 1) % state.teams.length)} →`;
  elements.editAnswers.focus();
}

function updateTimer() {
  elements.timerValue.textContent = state.seconds;
  elements.timer.setAttribute("aria-label", `${state.seconds} seconds remaining`);
  elements.timer.classList.toggle("is-urgent", state.seconds <= 5);
  elements.timerProgress.style.strokeDashoffset = `${276.46 * (1 - state.seconds / ROUND_SECONDS)}`;
}

function renderScoreboard() {
  elements.scoreboardTeams.replaceChildren(...state.teams.map((team, index) => {
    const item = document.createElement("div");
    item.className = "score-team";
    const dot = document.createElement("span");
    dot.className = "team-dot";
    dot.style.backgroundColor = teamColors[index % teamColors.length];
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
