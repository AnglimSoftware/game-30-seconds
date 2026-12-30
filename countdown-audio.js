window.countdownAudio = (() => {
  const LENGTH = 30;
  const STEP = 0.25;
  const VOLUME = 0.7;
  const MUTE_KEY = "30-seconds-muted";
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let context;
  let track;
  let muted = false;
  try {
    muted = localStorage.getItem(MUTE_KEY) === "true";
  } catch {
    // Sound stays on when storage is unavailable.
  }

  function compose(play) {
    for (let step = 0; step < LENGTH / STEP; step += 1) {
      const at = step * STEP;
      // The clock doubles its speed every ten seconds.
      const tickEvery = [4, 2, 1][Math.floor(at / 10)];
      if (step % tickEvery === 0) {
        play(at, { from: step % (tickEvery * 2) === 0 ? 1600 : 1200, length: 0.06, volume: 0.45, type: "triangle" });
      }
      // Bass pulse that climbs a semitone and gets brighter every five seconds.
      if (step % 2 === 0) {
        const stage = Math.floor(at / 5);
        play(at, { from: 110 * 2 ** (stage / 12), length: 0.22, volume: 0.25, type: "sawtooth", cutoff: 500 + stage * 350 });
      }
      // Heartbeat
      if (at >= 10 && step % 4 < 2) {
        play(at, { from: 150, to: 45, length: 0.2, volume: 0.6 });
      }
      // Rising alarm
      if (at >= 20) {
        play(at, { from: 440 * 2 ** ((at - 20) / 10), length: 0.14, volume: 0.04 + (at - 20) * 0.009, type: "square", cutoff: 3000 });
      }
    }
    for (let at = LENGTH - 5; at < LENGTH; at += 1) {
      play(at, { from: 1760, length: 0.18, volume: 0.35 });
    }
    // Time's up buzzer
    [147, 156].forEach((from) => {
      play(LENGTH, { from, length: 1.1, volume: 0.4, type: "sawtooth", cutoff: 1800, sustain: true });
    });
  }

  // Schedules everything from `position` seconds into the track, starting at `startAt` on the audio clock.
  function schedule(audio, output, startAt, position) {
    compose((at, { from, to = from, length, volume, type = "sine", cutoff, sustain }) => {
      if (at < position - 0.05) return;
      const time = startAt + Math.max(0, at - position);
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(from, time);
      oscillator.frequency.exponentialRampToValueAtTime(to, time + length);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + 0.005);
      if (sustain) gain.gain.setValueAtTime(volume, time + length - 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + length);
      if (cutoff) {
        const filter = audio.createBiquadFilter();
        filter.frequency.value = cutoff;
        oscillator.connect(filter).connect(gain);
      } else {
        oscillator.connect(gain);
      }
      gain.connect(output);
      oscillator.start(time);
      oscillator.stop(time + length);
    });
  }

  function stop() {
    track?.output.disconnect();
    track = undefined;
  }

  // Call on every timer tick: starts the track, or realigns it after a refresh or interruption.
  function follow(remaining) {
    if (!AudioContextClass || (!context && remaining <= 0)) return;
    context ??= new AudioContextClass();
    const running = context.state === "running";
    // Browsers only allow this to succeed after the player has interacted with the page.
    if (!running) context.resume().catch(() => {});
    const position = LENGTH - remaining;
    const inSync = running && track && Math.abs(context.currentTime - track.startedAt - position) < 0.3;
    if (remaining <= 0) {
      if (!inSync) stop();
      return;
    }
    if (track && (inSync || !running)) return;
    stop();
    const output = context.createGain();
    output.gain.value = muted ? 0 : VOLUME;
    output.connect(context.destination);
    track = { output, startedAt: context.currentTime - position };
    schedule(context, output, context.currentTime, position);
  }

  function setMuted(value) {
    muted = value;
    if (track) track.output.gain.value = muted ? 0 : VOLUME;
    try {
      localStorage.setItem(MUTE_KEY, String(muted));
    } catch {
      // The choice still applies until the page is closed.
    }
  }

  return { follow, stop, schedule, setMuted, isMuted: () => muted };
})();
