const wordPools = window.wordPools;
const ROUND_SECONDS = 30;
const MIN_TEAM_PLAYERS = 2;
const teamColors = ["#d9482b", "#1f8a86", "#e59a12", "#7d4a8c", "#5f8230", "#c4497a"];
const difficultyLevels = {
  easy: [0, 0, 0, 1, 1],
  normal: [0, 0, 1, 1, 2],
  hard: [1, 1, 2, 2, 2],
};
const state = {
  teams: [
    { name: "The Comets", players: [], score: 0 },
    { name: "The Rockets", players: [], score: 0 },
  ],
  playerDraft: "",
  round: 0,
  activeTeam: 0,
  activePlayer: 0,
  words: [],
  usedWords: [],
  guessedWords: [],
  difficulty: "easy",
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
  difficulty: document.querySelector("#difficulty"),
  setupMessage: document.querySelector("#setup-message"),
  storageWarning: document.querySelector("#storage-warning"),
  roundNumber: document.querySelector("#round-number"),
  activeTeamName: document.querySelector("#active-team-name"),
  speakerName: document.querySelector("#speaker-name"),
  timer: document.querySelector("#timer"),
  timerValue: document.querySelector("#timer-value"),
  roundCardLabel: document.querySelector("#round-card-label"),
  roundCardTitle: document.querySelector("#round-card-title"),
  roundInstruction: document.querySelector("#round-instruction"),
  roundResultGuessed: document.querySelector("#round-result-guessed"),
  roundResultTotal: document.querySelector("#round-result-total"),
  roundResultTeam: document.querySelector("#round-result-team"),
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
const canStartGame = () => state.teams.length >= 2 && state.teams.every((team) => team.players.length >= MIN_TEAM_PLAYERS);
const STORAGE_KEY = "30-seconds-game-v1";

function setGamePhase(phase) {
  state.phase = phase;
  document.body.classList.toggle("round-in-progress", phase === "playing");
  elements.gameScreen.classList.toggle("is-playing", phase === "playing");
  elements.gameScreen.classList.toggle("is-finished", phase === "finished");
  elements.gameScreen.classList.toggle("is-editing", phase === "editing");
  document.querySelector("#exit-game").hidden = phase === "playing";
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
  if (!validTeams || !phases.includes(saved.phase) || typeof saved.playerDraft !== "string" || !validRound || !validWords ||
      !Number.isSafeInteger(saved.guessed) || saved.guessed !== saved.words.filter((word) => word.guessed).length ||
      (saved.difficulty !== undefined && !Object.prototype.hasOwnProperty.call(difficultyLevels, saved.difficulty)) ||
      (saved.guessedWords !== undefined && (!Array.isArray(saved.guessedWords) || saved.guessedWords.some((word) => typeof word !== "string"))) ||
      (saved.usedWords !== undefined && (!Array.isArray(saved.usedWords) || saved.usedWords.some((word) => typeof word !== "string")))) return;
  if (saved.phase !== "setup" && (saved.round < 1 || saved.words.length !== 5 ||
      saved.teams.some((team) => team.players.length === 0) || saved.activeTeam >= saved.teams.length ||
      saved.activePlayer >= saved.teams[saved.activeTeam].players.length ||
      saved.teams[saved.activeTeam].score < saved.guessed ||
      (saved.phase === "playing" && saved.deadline <= 0))) return;
  const { teams, playerDraft, round, activeTeam, activePlayer, words, guessed, seconds, deadline, phase } = saved;
  Object.assign(state, {
    teams, playerDraft, round, activeTeam, activePlayer, words, guessed, seconds, deadline, phase,
    usedWords: saved.usedWords ?? saved.words.map((entry) => entry.word),
    guessedWords: saved.guessedWords ?? saved.words.filter((entry) => entry.guessed).map((entry) => entry.word),
    difficulty: saved.difficulty ?? "easy",
  });
}

elements.difficulty.addEventListener("change", () => {
  state.difficulty = elements.difficulty.querySelector('input[name="difficulty"]:checked').value;
  saveGame();
});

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

elements.startGame.addEventListener("click", () => {
  if (!canStartGame()) return;
  state.round = 0;
  state.usedWords = [];
  state.guessedWords = [];
  state.difficulty = elements.difficulty.querySelector('input[name="difficulty"]:checked').value;
  state.teams.forEach((team) => { team.score = 0; });
  elements.setupScreen.hidden = true;
  elements.gameScreen.hidden = false;
  prepareRound();
});

const exitDialog = document.querySelector("#exit-dialog");
document.querySelector("#exit-game").addEventListener("click", () => {
  // Cleared so that closing with Escape never reuses an earlier "exit".
  exitDialog.returnValue = "";
  exitDialog.showModal();
});

exitDialog.addEventListener("close", () => {
  if (exitDialog.returnValue !== "exit") return;
  clearInterval(state.timerId);
  countdownAudio.stop();
  setGamePhase("setup");
  state.deadline = 0;
  document.body.classList.remove("time-up");
  elements.gameScreen.hidden = true;
  elements.setupScreen.hidden = false;
  renderRoster();
  saveGame();
  window.scrollTo(0, 0);
});

const soundToggle = document.querySelector("#sound-toggle");
const updateSoundToggle = () => {
  soundToggle.textContent = countdownAudio.isMuted() ? "🔇 Sound off" : "🔊 Sound on";
};
soundToggle.addEventListener("click", () => {
  countdownAudio.setMuted(!countdownAudio.isMuted());
  updateSoundToggle();
  tick();
});
updateSoundToggle();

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
  updateRoundFeedback();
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
  elements.startGame.disabled = !canStartGame();
  elements.setupMessage.textContent = elements.startGame.disabled ? `Each team needs at least ${MIN_TEAM_PLAYERS} players to start.` : "";

  elements.rosterGrid.replaceChildren(...state.teams.map((team, index) => {
    const section = document.createElement("section");
    section.className = "roster-column";
    section.style.setProperty("--team", teamColors[index % teamColors.length]);
    const header = document.createElement("div");
    header.className = "team-header";
    const label = document.createElement("label");
    label.className = "team-name-field";
    const caption = document.createElement("span");
    const dot = document.createElement("i");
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
    const count = document.createElement("span");
    count.className = "roster-count";
    count.textContent = team.players.length;
    count.setAttribute("aria-label", `${team.players.length} ${team.players.length === 1 ? "player" : "players"}`);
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
    header.append(count);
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
    section.append(header, list);
    return section;
  }));
}

function prepareRound() {
  clearInterval(state.timerId);
  document.body.classList.remove("time-up");
  if (state.round > 0) {
    const guessedWords = new Set(state.guessedWords);
    state.words.filter((entry) => entry.guessed).forEach((entry) => {
      guessedWords.add(entry.word);
    });
    state.guessedWords = [...guessedWords];
  }
  const levels = difficultyLevels[state.difficulty];
  const usedWords = new Set(state.usedWords);
  const guessedWords = new Set(state.guessedWords);
  const roundWords = [];
  const nextWords = [];
  for (const level of levels) {
    const candidates = wordPools[level];
    const usedKey = (word) => `${level}:${word}`;
    let available = candidates.filter((word) =>
      !guessedWords.has(word) && !usedWords.has(usedKey(word)) && !roundWords.includes(usedKey(word)));
    if (available.length === 0) {
      const prefix = `${level}:`;
      state.usedWords = state.usedWords.filter((key) => !key.startsWith(prefix) || guessedWords.has(key.slice(prefix.length)));
      candidates.forEach((word) => {
        const key = usedKey(word);
        if (!guessedWords.has(word)) usedWords.delete(key);
      });
      available = candidates.filter((word) =>
        !guessedWords.has(word) && !usedWords.has(usedKey(word)) && !roundWords.includes(usedKey(word)));
    }
    if (available.length === 0) {
      elements.roundFeedback.textContent = `No unused ${level + 1} words remain. Start a new game to continue.`;
      return;
    }
    const selected = available[Math.floor(Math.random() * available.length)];
    const selectedKey = usedKey(selected);
    state.usedWords.push(selectedKey);
    usedWords.add(selectedKey);
    roundWords.push(selectedKey);
    nextWords.push({ word: selected, level: level + 1, guessed: false });
  }
  state.round += 1;
  state.activeTeam = (state.round - 1) % state.teams.length;
  const teamTurns = Math.floor((state.round - 1) / state.teams.length);
  state.activePlayer = teamTurns % state.teams[state.activeTeam].players.length;
  state.words = nextWords;
  for (let index = state.words.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [state.words[index], state.words[randomIndex]] = [state.words[randomIndex], state.words[index]];
  }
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
    const word = document.createElement("span");
    word.className = "word-text";
    word.textContent = entry.word;
    button.append(word);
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
  countdownAudio.stop();
  countdownAudio.follow(ROUND_SECONDS);
  state.timerId = setInterval(tick, 200);
}

function tick() {
  if (state.phase !== "playing") return;
  const remaining = (state.deadline - Date.now()) / 1000;
  state.seconds = Math.min(ROUND_SECONDS, Math.max(0, Math.ceil(remaining)));
  countdownAudio.follow(remaining);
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
  elements.roundResultGuessed.textContent = state.guessed;
  elements.roundResultTotal.textContent = state.words.length;
  elements.roundResultTeam.textContent = teamName(state.activeTeam);
  elements.roundFeedback.textContent = "";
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
  elements.timer.style.setProperty("--sand", state.seconds / ROUND_SECONDS);
}

function renderScoreboard() {
  const completedTurns = state.round - (state.phase === "finished" || state.phase === "editing" ? 0 : 1);
  elements.gameScreen.style.setProperty("--team", teamColors[state.activeTeam % teamColors.length]);
  elements.scoreboardTeams.replaceChildren(...state.teams.map((team, index) => {
    const item = document.createElement("li");
    item.className = "score-team";
    item.style.setProperty("--team", teamColors[index % teamColors.length]);
    const dot = document.createElement("span");
    dot.className = "team-dot";
    const name = document.createElement("span");
    name.className = "score-team-name";
    name.textContent = teamName(index);
    const turns = Math.floor(completedTurns / state.teams.length) + (index < completedTurns % state.teams.length ? 1 : 0);
    const turnCount = document.createElement("span");
    turnCount.className = "score-team-turns";
    turnCount.textContent = `${turns} ${turns === 1 ? "turn" : "turns"}`;
    const details = document.createElement("div");
    details.className = "score-team-details";
    details.append(name, turnCount);
    const score = document.createElement("div");
    score.className = "score-value";
    const points = document.createElement("span");
    points.className = "score-number";
    points.textContent = team.score;
    const unit = document.createElement("span");
    unit.className = "score-unit";
    unit.textContent = team.score === 1 ? " point" : " points";
    score.append(points, unit);
    const tally = document.createElement("span");
    tally.className = "score-tally";
    tally.setAttribute("aria-hidden", "true");
    for (let left = team.score; left > 0; left -= 5) {
      const gate = document.createElement("i");
      // Five is drawn as four strokes with a line struck through them.
      gate.classList.toggle("is-struck", left >= 5);
      gate.style.setProperty("--marks", Math.min(left, 4));
      tally.append(gate);
    }
    item.append(dot, details, tally, score);
    return item;
  }));
}

restoreGame();
elements.playerName.value = state.playerDraft;
elements.difficulty.querySelector(`input[name="difficulty"][value="${state.difficulty}"]`).checked = true;
renderRoster();
elements.setupScreen.hidden = state.phase !== "setup";
if (state.phase !== "setup") {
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
