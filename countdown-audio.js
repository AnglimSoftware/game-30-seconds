// Plays countdown.mp3 alongside the round timer. A plain audio file sounds the same on
// every device; generating the sound in the browser did not work reliably on iPhones.
window.countdownAudio = (() => {
  const LENGTH = 30;
  const MUTE_KEY = "30-seconds-muted";
  const player = new Audio();
  player.preload = "auto";
  // Downloaded whole, so it can jump to any point even on a server that can't send part of a file.
  fetch(`countdown.mp3${new URL(document.currentScript.src).search}`)
    .then((response) => {
      if (!response.ok) throw new Error("Countdown sound could not be loaded.");
      return response.blob();
    })
    .then((clip) => { player.src = URL.createObjectURL(clip); })
    .catch((error) => console.error(error));
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === "true";
  } catch {
    // Sound stays on when storage is unavailable.
  }

  function stop() {
    player.pause();
    player.currentTime = 0;
  }

  // Call on every timer tick: starts the track, or realigns it after a refresh or interruption.
  function follow(remaining) {
    if (!player.src) return;
    const position = LENGTH - remaining;
    if (remaining <= 0) {
      // Let the buzzer finish, unless the track has fallen behind.
      if (player.currentTime < LENGTH - 1.5) player.pause();
      return;
    }
    if (muted) return;
    // Seeking breaks up the sound, so only do it to start or after a real gap.
    if (player.paused || Math.abs(player.currentTime - position) > 1.5) player.currentTime = position;
    // Browsers only allow this to succeed once the player has tapped something that calls it.
    if (player.paused) player.play().catch(() => {});
  }

  function setMuted(value) {
    muted = value;
    if (muted) player.pause();
    try {
      localStorage.setItem(MUTE_KEY, String(muted));
    } catch {
      // The choice still applies until the page is closed.
    }
  }

  return { follow, stop, setMuted, isMuted: () => muted };
})();
