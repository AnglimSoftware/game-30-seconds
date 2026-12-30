window.countdownAudio = (() => {
  const LENGTH = 30;
  const STEP = 0.25;
  const PEAK = 0.8;
  const SAMPLE_RATE = 44100;
  const MUTE_KEY = "30-seconds-muted";
  const OfflineContextClass = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let player;
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === "true";
  } catch {
    // Sound stays on when storage is unavailable.
  }

  // Phone speakers turn deep bass into crackle, so nothing here goes much below 200 Hz.
  function compose(play) {
    for (let step = 0; step < LENGTH / STEP; step += 1) {
      const at = step * STEP;
      // The clock doubles its speed every ten seconds.
      const tickEvery = [4, 2, 1][Math.floor(at / 10)];
      if (step % tickEvery === 0) {
        play(at, { from: step % (tickEvery * 2) === 0 ? 1600 : 1200, length: 0.06, volume: 0.45, type: "triangle" });
      }
      // Pulse that climbs a semitone every five seconds.
      if (step % 2 === 0) {
        const stage = Math.floor(at / 5);
        play(at, { from: 220 * 2 ** (stage / 12), length: 0.22, volume: 0.2, type: "triangle" });
      }
      // Heartbeat
      if (at >= 10 && step % 4 < 2) {
        play(at, { from: 330, to: 180, length: 0.2, volume: 0.3 });
      }
      // Rising alarm
      if (at >= 20) {
        play(at, { from: 440 * 2 ** ((at - 20) / 10), length: 0.14, volume: 0.08 + (at - 20) * 0.015, type: "triangle" });
      }
    }
    for (let at = LENGTH - 5; at < LENGTH; at += 1) {
      play(at, { from: 1760, length: 0.18, volume: 0.35 });
    }
    // Time's up buzzer
    [294, 312].forEach((from) => {
      play(LENGTH, { from, length: 1.1, volume: 0.3, type: "sawtooth", cutoff: 2000, sustain: true });
    });
  }

  function schedule(audio, output) {
    compose((at, { from, to = from, length, volume, type = "sine", cutoff, sustain }) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, at);
      oscillator.frequency.exponentialRampToValueAtTime(to, at + length);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + 0.005);
      if (sustain) gain.gain.setValueAtTime(volume, at + length - 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      if (cutoff) {
        const filter = audio.createBiquadFilter();
        filter.frequency.value = cutoff;
        oscillator.connect(filter).connect(gain);
      } else {
        oscillator.connect(gain);
      }
      gain.connect(output);
      oscillator.start(at);
      oscillator.stop(at + length);
    });
  }

  // 16-bit mono WAV
  function toWav(samples) {
    const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const text = (offset, value) => [...value].forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
    text(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    text(8, "WAVEfmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, SAMPLE_RATE, true);
    view.setUint32(28, SAMPLE_RATE * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    text(36, "data");
    view.setUint32(40, samples.length * 2, true);
    // Scaled so the loudest moment leaves some headroom.
    const scale = PEAK / samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), PEAK);
    samples.forEach((sample, index) => {
      view.setInt16(44 + index * 2, sample * scale * 32767, true);
    });
    return new Blob([view], { type: "audio/wav" });
  }

  // The track is rendered to a clip and played by an <audio> element, because iPhones
  // often stay silent when Web Audio plays it live.
  if (OfflineContextClass) {
    const offline = new OfflineContextClass(1, Math.ceil((LENGTH + 1.2) * SAMPLE_RATE), SAMPLE_RATE);
    schedule(offline, offline.destination);
    offline.startRendering().then((buffer) => {
      player = new Audio(URL.createObjectURL(toWav(buffer.getChannelData(0))));
      player.preload = "auto";
    });
  }

  function stop() {
    if (!player) return;
    player.pause();
    player.currentTime = 0;
  }

  // Call on every timer tick: starts the track, or realigns it after a refresh or interruption.
  function follow(remaining) {
    if (!player) return;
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
    if (muted) player?.pause();
    try {
      localStorage.setItem(MUTE_KEY, String(muted));
    } catch {
      // The choice still applies until the page is closed.
    }
  }

  return { follow, stop, setMuted, isMuted: () => muted };
})();
