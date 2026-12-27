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
  playerDraft: "",
  round: 0,
  activeTeam: 0,
  activePlayer: 0,
  words: [],
  usedWords: [],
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
  storageWarning: document.querySelector("#storage-warning"),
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
const STORAGE_KEY = "30-seconds-game-v1";

function setGamePhase(phase) {
  state.phase = phase;
  elements.gameScreen.classList.toggle("is-playing", phase === "playing");
  elements.gameScreen.classList.toggle("is-finished", phase === "finished");
  elements.gameScreen.classList.toggle("is-editing", phase === "editing");
  document.querySelector("#back-to-setup").hidden = phase === "playing";
}

function saveGame() {
  try {
    const { timerId, ...game } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    elements.storageWarning.hidden = true;
  } catch {
    elements.storageWarning.hidden = false;
  }
}

function restoreGame() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    elements.storageWarning.hidden = false;
    return;
  }
  if (!saved) return;
  const phases = ["setup", "ready", "playing", "finished", "editing"];
  const validTeams = Array.isArray(saved.teams) && saved.teams.length >= 2 && saved.teams.every((team) =>
    team && typeof team.name === "string" && Array.isArray(team.players) &&
    team.players.every((player) => player && typeof player.name === "string") &&
    Number.isSafeInteger(team.score) && team.score >= 0);
  const validRound = Number.isSafeInteger(saved.round) && saved.round >= 0 &&
    Number.isSafeInteger(saved.activeTeam) && saved.activeTeam >= 0 &&
    Number.isSafeInteger(saved.activePlayer) && saved.activePlayer >= 0 &&
    Number.isFinite(saved.seconds) && saved.seconds >= 0 && saved.seconds <= ROUND_SECONDS &&
    Number.isFinite(saved.deadline);
  const validWords = Array.isArray(saved.words) && saved.words.every((entry) =>
    entry && typeof entry.word === "string" && typeof entry.guessed === "boolean");
  if (!validTeams || !phases.includes(saved.phase) || !Object.hasOwn(wordDecks, saved.deckDifficulty) ||
      typeof saved.playerDraft !== "string" || !validRound || !validWords ||
      !Number.isSafeInteger(saved.guessed) || saved.guessed !== saved.words.filter((word) => word.guessed).length ||
      (saved.usedWords !== undefined && (!Array.isArray(saved.usedWords) || saved.usedWords.some((word) => typeof word !== "string")))) return;
  if (saved.phase !== "setup" && (saved.round < 1 || saved.words.length !== 5 ||
      saved.teams.some((team) => team.players.length === 0) || saved.activeTeam >= saved.teams.length ||
      saved.activePlayer >= saved.teams[saved.activeTeam].players.length ||
      saved.teams[saved.activeTeam].score < saved.guessed ||
      (saved.phase === "playing" && saved.deadline <= 0))) return;
  const { teams, deckDifficulty, playerDraft, round, activeTeam, activePlayer, words, guessed, seconds, deadline, phase } = saved;
  Object.assign(state, {
    teams, deckDifficulty, playerDraft, round, activeTeam, activePlayer, words, guessed, seconds, deadline, phase,
    usedWords: saved.usedWords ?? saved.words.map((entry) => entry.word),
  });
}

elements.playerName.addEventListener("input", () => {
  state.playerDraft = elements.playerName.value;
  saveGame();
});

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
  state.playerDraft = "";
  renderRoster();
  saveGame();
  elements.playerName.focus();
});

document.querySelector("#add-team").addEventListener("click", () => {
  state.teams.push({ name: `Team ${state.teams.length + 1}`, players: [], score: 0 });
  renderRoster();
  saveGame();
  elements.rosterGrid.lastElementChild.querySelector("input").focus();
});

document.querySelectorAll('input[name="deck-difficulty"]').forEach((option) => {
  option.addEventListener("change", () => {
    if (option.checked) {
      state.deckDifficulty = option.value;
      saveGame();
    }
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
  setGamePhase("setup");
  state.deadline = 0;
  document.body.classList.remove("time-up");
  elements.gameScreen.hidden = true;
  elements.setupScreen.hidden = false;
  renderRoster();
  saveGame();
});

elements.startRound.addEventListener("click", startTimer);
elements.nextRound.addEventListener("click", prepareRound);
elements.editAnswers.addEventListener("click", () => {
  if (state.phase !== "finished") return;
  setGamePhase("editing");
  document.body.classList.remove("time-up");
  elements.roundCardTitle.textContent = "Edit answers";
  elements.roundInstruction.textContent = "Tap any word to correct the score, then select Done editing.";
  elements.editAnswers.hidden = true;
  elements.nextRound.hidden = true;
  elements.saveAnswers.hidden = false;
  renderWordList();
  saveGame();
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
      saveGame();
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
        saveGame();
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
        saveGame();
      });
      const remove = document.createElement("button");
      remove.className = "player-remove";
      remove.type = "button";
      remove.textContent = "×";
      remove.setAttribute("aria-label", `Remove ${player.name}`);
      remove.addEventListener("click", () => {
        team.players.splice(playerIndex, 1);
        renderRoster();
        saveGame();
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
  state.words = Array.from({ length: 5 }, (_, level) => {
    const candidates = [...new Map(decks.map((deck) => [deck[level].word, deck[level]])).values()];
    let available = candidates.filter((entry) => !state.usedWords.includes(entry.word));
    if (available.length === 0) {
      state.usedWords = state.usedWords.filter((word) => !candidates.some((entry) => entry.word === word));
      available = candidates;
    }
    const selected = available[Math.floor(Math.random() * available.length)];
    state.usedWords.push(selected.word);
    return { ...selected, guessed: false };
  });
  state.guessed = 0;
  state.seconds = ROUND_SECONDS;
  setGamePhase("ready");
  state.deadline = 0;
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
  saveGame();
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
    button.append(word, level);
    button.addEventListener("click", () => toggleWord(index));
    item.append(button);
    return item;
  }));
  elements.wordProgress.textContent = `${state.guessed} / ${state.words.length} GUESSED`;
}

function startTimer() {
  if (state.phase !== "ready") return;
  setGamePhase("playing");
  state.deadline = Date.now() + ROUND_SECONDS * 1000;
  elements.startRound.hidden = true;
  renderWordList();
  saveGame();
  elements.wordList.querySelector("button").focus();
  state.timerId = setInterval(tick, 200);
}

function tick() {
  if (state.phase !== "playing") return;
  state.seconds = Math.min(ROUND_SECONDS, Math.max(0, Math.ceil((state.deadline - Date.now()) / 1000)));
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
  if (state.phase === "editing") updateRoundFeedback();
  saveGame();
  elements.wordList.children[index].querySelector("button").focus();
}

function showRoundSummary() {
  clearInterval(state.timerId);
  setGamePhase("finished");
  document.body.classList.add("time-up");
  updateTimer();
  renderWordList();
  renderScoreboard();
  elements.roundCardLabel.textContent = "ROUND COMPLETE";
  elements.roundCardTitle.textContent = "Time’s up!";
  elements.roundInstruction.textContent = `${teamName(state.activeTeam)} got ${state.guessed} ${state.guessed === 1 ? "word" : "words"}. Answers are locked.`;
  updateRoundFeedback();
  elements.startRound.hidden = true;
  elements.editAnswers.hidden = false;
  elements.saveAnswers.hidden = true;
  elements.nextRound.hidden = false;
  elements.nextRound.textContent = `Next up: ${teamName((state.activeTeam + 1) % state.teams.length)} →`;
  saveGame();
  elements.editAnswers.focus();
}

function updateRoundFeedback() {
  const score = state.teams[state.activeTeam].score;
  elements.roundFeedback.textContent = `Score: ${score} ${score === 1 ? "point" : "points"}`;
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

restoreGame();
elements.playerName.value = state.playerDraft;
document.querySelector(`input[name="deck-difficulty"][value="${state.deckDifficulty}"]`).checked = true;
renderRoster();
if (state.phase !== "setup") {
  elements.setupScreen.hidden = true;
  elements.gameScreen.hidden = false;
  elements.activeTeamName.textContent = teamName(state.activeTeam);
  elements.speakerName.textContent = state.teams[state.activeTeam].players[state.activePlayer].name;
  elements.roundNumber.textContent = state.round;
  elements.scoreboardRound.textContent = `ROUND ${state.round}`;
  renderScoreboard();
  updateTimer();
  if (state.phase === "ready") {
    renderWordList();
  } else if (state.phase === "finished") {
    showRoundSummary();
  } else {
    elements.startRound.hidden = true;
    if (state.phase === "playing") {
      setGamePhase("playing");
      tick();
      if (state.phase === "playing") {
        renderWordList();
        state.timerId = setInterval(tick, 200);
      }
    } else {
      setGamePhase("editing");
      elements.roundCardLabel.textContent = "ROUND COMPLETE";
      elements.roundCardTitle.textContent = "Edit answers";
      elements.roundInstruction.textContent = "Tap any word to correct the score, then select Done editing.";
      elements.saveAnswers.hidden = false;
      updateRoundFeedback();
      renderWordList();
    }
  }
}
