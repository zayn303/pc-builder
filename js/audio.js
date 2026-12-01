/*
 * PC Builder 3D – audio.js
 * Sound effects of the assembly, synthesized with the Web Audio API
 * (oscillators and filtered noise, no sound files): clicks, screws,
 * latches, cables, the POST beep and a quiet fan hum while the PC runs.
 * Author:  Andrii Kolomiiets
 * Version: 3.4, 2026-12-01
 */

const MASTER_GAIN = 0.5;       // overall volume, kept modest
const HUM_GAIN = 0.55;         // fan noise before the master gain
const MUTE_KEY = 'pcb-muted';  // localStorage key of the mute state
const TWISTS = [650, 800, 950]; // Hz the noise band of each screwdriver twist starts at
const TWIST_SLIDE = 1.25;       // a twist slides up to this multiple of its start
const TWIST_GAP = 0.1;          // seconds from one twist to the next

// in:  ctx – shared context from main.js
// out: ctx.audio = { play(name), setMuted(b), muted }; also sets ctx.actions.setMuted
export function initAudio(ctx) {
  let ac = null;           // AudioContext, made on the first user gesture
  let master = null;       // GainNode every sound goes through
  let noiseBuffer = null;  // two seconds of white noise, shared by all noise voices
  let hum = null;          // { source, gain } of the running fan loop
  let powered = false;
  let muted = localStorage.getItem(MUTE_KEY) === '1';

  // ============================================================
  // AudioContext: browsers only allow it after a user gesture
  // ============================================================
  // Creates the context with its master gain and the shared noise buffer.
  function unlock() {
    if (!window.AudioContext) return;
    ac = new AudioContext();
    master = new GainNode(ac, { gain: muted ? 0 : MASTER_GAIN });
    master.connect(ac.destination);
    noiseBuffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    setHum(powered);
  }
  // The first pointer or key press creates the context; later ones wake it
  // up if the browser has suspended it.
  for (const type of ['pointerdown', 'keydown']) {
    window.addEventListener(type, () => {
      if (!ac) unlock();
      else if (ac.state === 'suspended') ac.resume();
    }, true);
  }

  // ============================================================
  // Voices: every sound is a few of these, scheduled ahead
  // ============================================================
  // Gain envelope: quick attack, optional hold, exponential fade.
  // in:  start – context time (s), dur – whole length (s), gain – peak,
  //      hold – seconds at the peak before the fade, attack – seconds
  // out: GainNode connected to the master gain
  function envelope(start, dur, gain, hold = 0, attack = 0.004) {
    const node = new GainNode(ac, { gain: 0 });
    node.gain.setValueAtTime(0, start);
    node.gain.linearRampToValueAtTime(gain, start + attack);
    node.gain.setValueAtTime(gain, start + attack + hold);
    node.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    node.connect(master);
    return node;
  }

  // Oscillator voice gliding from one pitch to another.
  // in:  wave – 'sine' | 'triangle' | 'square' | 'sawtooth', from / to – Hz,
  //      at – delay (s), dur, gain, hold – see envelope()
  function tone(wave, from, to, at, dur, gain, hold) {
    const start = ac.currentTime + at;
    const osc = new OscillatorNode(ac, { type: wave, frequency: from });
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + dur);
    osc.connect(envelope(start, dur, gain, hold));
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  // White noise voice through a filter whose frequency sweeps.
  // in:  type – BiquadFilter type, from / to – filter Hz, at – delay (s),
  //      dur, gain, attack – see envelope()
  function noise(type, from, to, at, dur, gain, attack) {
    const start = ac.currentTime + at;
    const source = new AudioBufferSourceNode(ac, { buffer: noiseBuffer, loop: true });
    const filter = new BiquadFilterNode(ac, { type, frequency: from, Q: 1.2 });
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + dur);
    source.connect(filter).connect(envelope(start, dur, gain, 0, attack));
    source.start(start, Math.random()); // random offset: no two clicks sound the same
    source.stop(start + dur + 0.02);
  }

  // ============================================================
  // The sounds
  // ============================================================
  const SOUNDS = {
    // UI button: short high blip
    click() {
      tone('sine', 1500, 1050, 0, 0.045, 0.3);
    },
    // RAM latches: two quick plastic clicks
    latch() {
      for (const at of [0, 0.09]) {
        noise('bandpass', 2600, 1800, at, 0.03, 1.2);
        tone('triangle', 430, 260, at, 0.04, 0.3);
      }
    },
    // CPU socket lever: metallic clack with a short ring
    lever() {
      noise('highpass', 2400, 2400, 0, 0.03, 0.7);
      tone('sine', 240, 150, 0, 0.07, 0.4);
      tone('triangle', 1900, 1780, 0, 0.16, 0.14);
      tone('triangle', 2950, 2840, 0.005, 0.11, 0.1);
    },
    // Hand screwdriver: three soft twists, each a little higher, then the
    // small tick of the screw seating (a third of a second, quieter than the rest)
    screw() {
      TWISTS.forEach((hz, i) => noise('bandpass', hz, hz * TWIST_SLIDE, i * TWIST_GAP, 0.08, 0.7, 0.025));
      noise('bandpass', 2600, 2000, 0.31, 0.012, 0.3);
      tone('triangle', 2300, 2100, 0.31, 0.04, 0.06);
    },
    // A screw comes out: the same twists the other way round, each a little lower, no tick
    unscrew() {
      TWISTS.toReversed().forEach((hz, i) => noise('bandpass', hz * TWIST_SLIDE, hz, i * TWIST_GAP, 0.08, 0.7, 0.025));
    },
    // Thermal paste: soft squish
    paste() {
      noise('lowpass', 1200, 260, 0, 0.4, 0.9, 0.09);
      tone('sine', 300, 170, 0.05, 0.25, 0.12);
    },
    // A heavy part settles: low thump
    thud() {
      tone('sine', 125, 42, 0, 0.22, 0.85);
      noise('lowpass', 520, 120, 0, 0.09, 0.9);
    },
    // Part taken into the hand: soft rising blip
    pickup() {
      tone('sine', 340, 520, 0, 0.09, 0.2);
    },
    // Part put down: soft low knock
    drop() {
      tone('sine', 140, 70, 0, 0.13, 0.36);
      noise('lowpass', 700, 300, 0, 0.045, 0.4);
    },
    // Part flies through the air: short, quiet swish of low air
    whoosh() {
      noise('lowpass', 400, 700, 0, 0.3, 0.3, 0.11);
    },
    // Power connector seats: plastic snap
    cable() {
      noise('highpass', 3200, 3200, 0, 0.02, 0.9);
      tone('square', 950, 520, 0, 0.035, 0.1);
      tone('sine', 190, 120, 0.01, 0.06, 0.35);
    },
    // PSU rocker switch: tick, then the clunk of the rocker landing
    switch() {
      noise('bandpass', 3600, 3000, 0, 0.012, 1.2);
      noise('bandpass', 1700, 1300, 0.035, 0.02, 1);
      tone('sine', 230, 135, 0.035, 0.07, 0.55);
    },
    // Something is wrong: two low buzzes, falling
    error() {
      tone('square', 220, 220, 0, 0.14, 0.11, 0.09);
      tone('square', 165, 165, 0.16, 0.22, 0.11, 0.14);
    },
    // Step done: two soft rising notes
    ok() {
      tone('sine', 660, 660, 0, 0.16, 0.26);
      tone('sine', 990, 990, 0.1, 0.32, 0.26);
    },
    // PC speaker: one POST beep
    beep() {
      tone('square', 1000, 1000, 0, 0.24, 0.09, 0.2);
    },
    // Order paid: drawer tick and a small bright chime
    cash() {
      noise('highpass', 4000, 4000, 0, 0.03, 0.6);
      for (const [hz, at] of [[1319, 0.03], [1976, 0.03], [2637, 0.11]]) tone('sine', hz, hz, at, 0.6, 0.16);
    },
  };

  // Plays one sound; unknown names, a muted game and a context that is
  // not running yet are silently ignored.
  // in:  name – key of SOUNDS
  function play(name) {
    if (ac?.state === 'running' && !muted) SOUNDS[name]?.();
  }

  // ============================================================
  // Fan hum: looped band-passed noise while the PC is on
  // ============================================================
  // in:  on – true fades the hum in (after the POST beep), false fades it out
  function setHum(on) {
    if (!ac || on === Boolean(hum)) return;
    if (on) {
      const source = new AudioBufferSourceNode(ac, { buffer: noiseBuffer, loop: true });
      const filter = new BiquadFilterNode(ac, { type: 'bandpass', frequency: 420, Q: 0.6 });
      const gain = new GainNode(ac, { gain: 0 });
      source.connect(filter).connect(gain).connect(master);
      source.start();
      gain.gain.setTargetAtTime(HUM_GAIN, ac.currentTime + 0.3, 0.5);
      hum = { source, gain };
    } else {
      hum.gain.gain.setTargetAtTime(0, ac.currentTime, 0.2);
      hum.source.stop(ac.currentTime + 1.5);
      hum = null;
    }
  }

  ctx.on('power', on => {
    powered = on;
    if (on) play('beep');
    setHum(on);
  });

  // ============================================================
  // Mute, remembered between visits
  // ============================================================
  // in:  b – true silences everything (the hum keeps running, unheard)
  function setMuted(b) {
    muted = Boolean(b);
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    master?.gain.setTargetAtTime(muted ? 0 : MASTER_GAIN, ac.currentTime, 0.03);
  }

  ctx.audio = { play, setMuted, get muted() { return muted; } };
  ctx.actions.setMuted = setMuted;
  return ctx.audio;
}
