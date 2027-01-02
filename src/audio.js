/* Thunder Reef • original 6/8 score and sound effects. No samples or external files. */
(() => {
  'use strict';

  let ctx, master, music, fx, surf, noise, waves;
  let volume = 0.6, mode = 'menu', timer = null, nextBeat = 0, step = 0;
  let hushUntil = 0;
  const voices = { score: 0, effects: 0, cues: 0 };
  const limits = { score: 18, effects: 26, cues: 14 };
  const last = Object.create(null);
  const random = (a, b) => a + Math.random() * (b - a);
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function gain(level, output) {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(output);
    return node;
  }

  function panTo(node, pan, output) {
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      node.connect(p);
      p.connect(output);
    } else {
      node.connect(output);
    }
  }

  function timbre(partials) {
    const imag = new Float32Array([0, ...partials]);
    return ctx.createPeriodicWave(new Float32Array(imag.length), imag);
  }

  function mix() {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.knee.value = 9;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.004;
    limiter.release.value = 0.23;
    limiter.connect(ctx.destination);
    master = gain(0, limiter);
    music = gain(1, master);
    fx = gain(1, master);
    surf = gain(0, master);
    // Two quiet, dark reflections give the instruments room without trailing the cannon fire.
    const room = ctx.createBiquadFilter();
    room.frequency.value = 1800;
    music.connect(room);
    for (const [seconds, level, pan] of [[0.119, 0.14, -0.74], [0.267, 0.09, 0.74]]) {
      const echo = ctx.createDelay(0.5);
      echo.delayTime.value = seconds;
      room.connect(echo);
      const send = ctx.createGain();
      send.gain.value = level;
      echo.connect(send);
      panTo(send, pan, master);
    }
    waves = {
      bow: timbre([1, .52, .26, .09, .12, .06, .033, .012]),
      horn: timbre([1, .62, .47, .18, .045, .022]),
      lute: timbre([1, .35, .56, .11, .18, .07, .03, .022, .034]),
      pipe: timbre([1, .17, .12, .028, .038]),
    };
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 5.3), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; ++i) data[i] = random(-1, 1);
    // Independent offshore swell and foam, each with its own drift.
    for (const [cut, pan, depth, rate] of [[440, -.5, .079, .094], [910, .55, .044, .132], [2600, .1, .014, .057]]) {
      const air = ctx.createBufferSource();
      air.buffer = noise;
      air.loop = true;
      air.playbackRate.value = random(.91, 1.07);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = cut;
      filter.Q.value = .76;
      air.connect(filter);
      const tide = ctx.createGain();
      tide.gain.value = depth;
      filter.connect(tide);
      panTo(tide, pan, surf);
      const drift = ctx.createOscillator();
      drift.frequency.value = rate;
      drift.connect(gain(depth * .7, tide.gain));
      drift.start();
      air.start(0, random(0, 5));
    }
    applyLevels();
  }

  function applyLevels() {
    if (!master) return;
    master.gain.setTargetAtTime(volume, ctx.currentTime, .022);
    surf.gain.setTargetAtTime(mode === 'battle' ? .64 : 1, ctx.currentTime, .5);
  }

  // Reserve a voice before allocating nodes. Even a full broadside leaves room for the score and cues.
  function voice(group, type, at, from, to, duration, level, pan, attack = .006, hold = 0) {
    if (voices[group] >= limits[group]) return;
    const isNoise = type === 'lowpass' || type === 'bandpass' || type === 'highpass';
    const source = isNoise ? ctx.createBufferSource() : ctx.createOscillator();
    let sound = source;
    if (isNoise) {
      source.buffer = noise;
      sound = ctx.createBiquadFilter();
      sound.type = type;
      sound.Q.value = .85;
      source.connect(sound);
    } else if (waves[type]) {
      source.setPeriodicWave(waves[type]);
    } else {
      source.type = type;
    }
    sound.frequency.setValueAtTime(from, at);
    if (to !== from) sound.frequency.exponentialRampToValueAtTime(to, at + duration);
    const env = ctx.createGain();
    const a = env.gain;
    a.setValueAtTime(0, at);
    a.linearRampToValueAtTime(level, at + attack);
    const release = at + attack + hold;
    if (hold) a.linearRampToValueAtTime(level * .78, release);
    a.exponentialRampToValueAtTime(level * .15, release + (at + duration - release) * .62);
    a.exponentialRampToValueAtTime(.0001, at + duration);
    sound.connect(env);
    panTo(env, pan, group === 'score' ? music : fx);
    voices[group]++;
    source.onended = () => {
      voices[group]--;
      source.disconnect();
      env.disconnect();
    };
    if (isNoise) source.start(at, random(0, noise.duration - duration));
    else source.start(at);
    source.stop(at + duration + .005);
  }

  // Each row is one bar: bass, three close voices, then six melody steps.
  // A positive number attacks a new note, zero ties, a dash rests.
  const score = [
    [38, 57, 62, 65,  69, 0, 72, 74, 0, 76],
    [34, 58, 62, 65,  77, 0, 0, 74, 0, 69],
    [41, 57, 60, 65,  72, 0, 69, 65, 0, 67],
    [36, 55, 60, 64,  67, 0, 0, -1, 64, 67],
    [43, 55, 58, 62,  70, 0, 69, 67, 0, 62],
    [38, 57, 62, 65,  65, 0, 69, 74, 0, 72],
    [34, 58, 62, 65,  70, 0, 65, 67, 0, 70],
    [33, 57, 61, 64,  69, 0, 0, -1, 64, 67],
    [38, 57, 62, 65,  69, 0, 72, 74, 0, 77],
    [36, 55, 60, 64,  76, 0, 72, 67, 0, 69],
    [34, 58, 62, 65,  70, 0, 74, 77, 0, 0],
    [41, 57, 60, 65,  72, 0, 0, -1, 69, 72],
    [43, 55, 58, 62,  74, 0, 70, 67, 0, 65],
    [33, 57, 61, 64,  64, 0, 67, 69, 0, 73],
    [38, 57, 62, 65,  74, 0, 0, 69, 0, 65],
    [38, 57, 62, 65,  62, 0, 0, -1, -1, -1],
    [41, 57, 60, 65,  65, 0, 67, 69, 0, 72],
    [36, 55, 60, 64,  67, 0, 0, 64, 0, 60],
    [38, 57, 62, 65,  62, 0, 65, 69, 72, 74],
    [34, 58, 62, 65,  70, 0, 0, -1, 0, 65],
    [43, 55, 58, 62,  67, 70, 74, 79, 0, 77],
    [38, 57, 62, 65,  77, 0, 74, 69, 0, 65],
    [33, 57, 61, 64,  64, 0, 67, 73, 0, 76],
    [38, 57, 62, 65,  74, 0, 0, -1, 0, 0],
  ];

  function beat(t, unit) {
    const i = step % 6, bar = Math.floor(step / 6);
    const row = score[bar % score.length];
    const battle = mode === 'battle', menu = mode === 'menu';
    const interlude = (bar + (menu ? 8 : 0)) % 16 >= 12;
    const pulse = i % 3 === 0;
    const note = (type, pitch, length, power, pan, attack, sustain) => {
      const f = hz(pitch);
      voice('score', type, t, f * random(.996, 1.002), f, unit * length,
        power * random(.92, 1.03), pan, attack, sustain * unit);
    };
    if (!i) {
      note('bow', row[0], battle ? 2.4 : 5.8, .095, -.12, .035, battle ? .6 : 2.7);
      note('bow', row[2] - 12, 6.3, .039, .28, .19, 3);
      note('pipe', row[3], 6.4, .023, -.4, .24, 2.9);
    } else if (i === 3 || (battle && (i === 2 || i === 5))) {
      note('bow', row[0] + (i === 3 ? 12 : 0), 1.35, i === 3 ? .064 : .045, .08, .014, .24);
    }
    if (!menu || interlude || pulse || i === 2 || i === 5) {
      const pattern = bar % 2 ? [2, 3, 1, 2, 1, 3] : [1, 2, 3, 1, 3, 2];
      note('lute', row[pattern[i]] + (i === 3 ? 12 : 0), 2.1,
        (pulse ? .059 : .037) * (interlude ? 1.28 : 1), i % 2 ? -.37 : .34, .008, 0);
    }
    const melody = row[i + 4];
    if (melody > 0 && !interlude) {
      let ticks = 1;
      while (row[i + 4 + ticks] === 0) ++ticks;
      const brass = battle || (menu && bar % 8 < 4);
      note(brass ? 'horn' : 'pipe', melody - (brass ? 12 : 0), ticks + .31,
        battle ? .104 : .068, .06, brass ? .047 : .034, ticks * .53);
    }
    if (battle || (!menu && !interlude && pulse)) {
      if (pulse || (battle && i === 5 && bar % 2)) {
        voice('score', 'sine', t, 121, 46, .29, (pulse ? .145 : .063) * (battle ? 1 : .48), -.1);
        voice('score', 'lowpass', t, 1550, 220, .18, battle ? .11 : .046, .2);
      }
      if (battle && (i === 3 || i === 2 || (bar % 4 === 3 && i > 3))) {
        voice('score', 'bandpass', t, 2900, 1200, .17, i === 3 ? .074 : .029, -.33);
      }
    }
    ++step;
  }

  function schedule() {
    if (!ctx || ctx.state !== 'running' || document.hidden || !volume) return;
    const now = ctx.currentTime;
    if (nextBeat < now) nextBeat = now + .016;
    while (nextBeat < now + .15) {
      const unit = 20 / ({ menu: 63, build: 76, battle: 103 })[mode];
      if (nextBeat >= hushUntil) beat(nextBeat, unit);
      nextBeat += unit;
    }
  }

  function play(name, pan = 0) {
    if (!ctx || !volume || document.hidden || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    const cue = name === 'win' || name === 'loss' || name === 'wave';
    if (now - last[name] < (cue ? .7 : name === 'fire' ? .048 : .035)) return;
    last[name] = now;
    const group = cue ? 'cues' : 'effects';
    const sound = (type, start, end, length, level, delay = 0, rise = .005, hold = 0) =>
      voice(group, type, now + delay, start, end, length, level, pan, rise, hold);
    const chime = (pitch, delay = 0, level = .08, length = .35) =>
      sound('sine', hz(pitch), hz(pitch), length, level, delay);
    const knock = (pitch, delay) => {
      sound('triangle', pitch, pitch * .59, .112, .15, delay);
      sound('bandpass', 2200, 690, .086, .135, delay);
    };
    switch (name) {
      case 'tap': knock(480, 0); break;
      case 'tick': sound('sine', 790, 605, .061, .063); break;
      case 'place': knock(random(220, 250), 0); knock(366, .049); break;
      case 'rotate': sound('bandpass', 900, 3250, .14, .13, 0, .034); chime(78, .052, .042, .12); break;
      case 'error': sound('triangle', 245, 134, .235, .115); knock(145, .087); break;
      case 'repair': knock(269, 0); chime(74, .042); chime(81, .129, .057, .51); break;
      case 'coin': chime(81); chime(86, .087, .069, .55); chime(98, .087, .021, .41); break;
      case 'fire':
      case 'enemy': {
        const near = name === 'fire', p = near ? 1 : .66;
        sound('lowpass', near ? 4900 : 1950, 370, .167, .32 * p, 0, .002);
        sound('sine', random(126, 155) * p, 39, .44, .255 * p);
        sound('lowpass', 630, 112, .99, .5 * p, .021, .035, .038);
        break;
      }
      case 'splash':
        sound('bandpass', 810, 3620, .41, .19, 0, .03);
        sound('lowpass', 3120, 540, .66, .143, .1, .05);
        sound('sine', random(205, 280), 515, .13, .045, .04);
        break;
      case 'hit':
        sound('triangle', 180, 43, .32, .207);
        sound('lowpass', 5420, 290, .41, .31);
        sound('bandpass', 1950, 417, .34, .15, .113);
        break;
      case 'sink':
        sound('bow', 155, 41, 1.41, .118, 0, .09, .08);
        sound('bandpass', 720, 2450, 1.12, .229, .19, .137);
        sound('lowpass', 965, 173, 1.65, .38, .11, .08);
        break;
      case 'thunder':
        sound('lowpass', 1720, 132, 1.6, .47, 0, .012);
        sound('lowpass', 320, 62, 3.24, .63, .14, .21, .26);
        sound('sine', 69, 31, 1.87, .109, .45, .123);
        break;
      case 'wave':
        sound('horn', 143, 147, .59, .113, 0, .06, .22);
        sound('horn', 216, 220, .99, .092, .37, .074, .38);
        break;
      case 'win':
      case 'loss': {
        const win = name === 'win';
        hushUntil = now + 2.52;
        step = 0;
        music.gain.cancelScheduledValues(now);
        music.gain.setTargetAtTime(.16, now, .08);
        music.gain.setTargetAtTime(1, hushUntil - .26, .19);
        const notes = win ? [62, 65, 69, 74, 77, 76, 74] : [69, 65, 64, 62, 57];
        notes.forEach((pitch, i) => {
          const t = i * (win ? .179 : .307);
          const final = i === notes.length - 1;
          sound(win ? 'horn' : 'bow', hz(pitch), hz(pitch), final ? 1.45 : .49,
            .112, t, .023, final ? .64 : .075);
          if (final) {
            chime(pitch + 12, t, .036, 1.34);
            sound('bow', hz(38), hz(38), 1.69, .127, t, .08, .43);
          }
        });
        break;
      }
    }
  }

  function sync() {
    if (!ctx || ctx.state === 'closed') return;
    if (document.hidden || !volume) {
      clearInterval(timer);
      timer = null;
      ctx.suspend().catch(() => {});
    } else {
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (timer === null) timer = setInterval(schedule, 55);
      schedule();
    }
  }

  function unlock() {
    if (!volume) return;
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        ctx = new Audio();
        mix();
        document.addEventListener('visibilitychange', sync);
      } catch (_) {
        if (ctx) ctx.close().catch(() => {});
        ctx = master = null;
        return;
      }
    }
    sync();
  }

  function setVolume(n) {
    if (Number.isFinite(+n)) volume = clamp(+n, 0, 1);
    applyLevels();
    if (!volume) sync();
  }

  function scene(name) {
    mode = name === 'battle' || name === 'build' ? name : 'menu';
    applyLevels();
  }

  window.ReefAudio = { unlock, setVolume, scene, play };
})();
