const sound = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.26, 739.99, 880];
  let on = !!Audio, paused = false, music = 45, effects = 70;
  let ctx, output, bus, bg, duck, band, brush, timer;
  let voice=90, speechGain, musicBed, playing, request=0;
  const clips=new Map();
  function voiceMix(active){
    if(musicBed)musicBed.gain.setTargetAtTime(active ? .22 : 1,ctx.currentTime,active ? .022 : .18);
    globalThis.onNarration?.(active);
  }
  function stopVoice(){
    request++;
    if(playing){
      playing.onended=null;
      playing.stop();playing.disconnect();playing=null;
    }
    voiceMix(false);
  }
  async function say(id){
    stopVoice();
    if(!on||paused||!voice||typeof voiceBank==='undefined'||!Object.prototype.hasOwnProperty.call(voiceBank,id))return;
    unlock();
    const mark=request, engine=ctx;
    if(!engine)return;
    try{
      if(engine.state!=='running')await engine.resume();
      if(mark!==request||engine!==ctx||engine.state!=='running')return;
      let decoded=clips.get(id);
      if(!decoded){
        const bytes=Uint8Array.from(atob(voiceBank[id]),c=>c.charCodeAt(0));
        decoded=await engine.decodeAudioData(bytes.buffer);
        if(mark!==request||engine!==ctx||paused||engine.state!=='running')return;
        if(clips.size>=10)clips.delete(clips.keys().next().value);
        clips.set(id,decoded);
      }
      if(!speechGain)speechGain=gain(output,voice*.01);
      const current=engine.createBufferSource();
      current.buffer=decoded;
      current.connect(speechGain);
      current.onended=()=>{
        if(mark!==request||playing!==current)return;
        current.disconnect();playing=null;voiceMix(false);
      };
      playing=current;voiceMix(true);
      current.start(engine.currentTime+.045);
    }catch{
      if(mark===request){
        if(playing)playing.disconnect();
        playing=null;voiceMix(false);
      }
    }
  }

  // 《猫爪划水》：D 大调五声，四段各八小节。每格一个八分音符，- 延音，. 休止。
  const score = [
    'D2-35-32.', 'B4-2-0-2.', 'E14-1-02-', 'A3--.231.',
    'D2-35-356', 'B7-5-42-.', 'A3-1-31-2', 'D0---.03.',
    'D5-7-65-3', 'A6-3-1.36', 'B7-54-25-', 'F3---.23.',
    'E4-6-54-1', 'B2-45-42.', 'A1-3-61-3', 'D5---.32.',
    'B4--2.024', 'F3--2.02-', 'E1-41-0-1', 'A3---.31.',
    'B2-4-5-42', 'E1-46-41.', 'A3-1-31-.', 'D0----.02',
    'D3-57-85.', 'B7-5-42-4', 'E6-4-1-46', 'A3---.36.',
    'D7-53-235', 'B4-2-0-24', 'A3-1-63-1', 'D0----.01'
  ];
  // 跑酷用跳音和切分，水道有随波起伏的十六小节，点心时间是一支短小的摇篮曲。
  const carnival = [
    'D355.6765','A32.13.1.','B457-5754','F2.458-5.',
    'E41.24124','B2-4.5-7.','A6353.216','D5-3.03.2',
    'D57.8578.','A65-36-53','E144.5456','A35-6136.',
    'B42.45754','F534-53.4','A36-5.321','D033.5-3.'
  ];
  const current = [
    'E1.4-5.65','A3-1.3-65','D232.5-75','B4.20.24.',
    'E141-4.56','A365.361.','F240.453.','B2---.42.',
    'D3.232.35','F725-85-3','B454.24-5','A6--5.31.',
    'E145-46-4','B207.524.','A31.356-1','D0---.5-2'
  ];
  const sweets = [
    'D25-3--2.','B04-2-4-.','E41-5-4-1','A3---.1-3',
    'D02-3-523','F42-0-2-.','A31-2-3-1','D0----.0.'
  ];
  // 低音与分解和弦，数字为相对于 D4 的半音数。
  const chords = {
    D: [-12, 0, 4, 7], B: [-15, -3, 0, 4], A: [-17, -5, 2, 7],
    E: [-10, -3, 2, 9], F: [-8, -5, 4, 9]
  };
  const scenes = {
    home:   { bpm: 100, bar: 0,  level: 1 },
    map:    { bpm: 112, bar: 8,  level: 1 },
    play:   { bpm: 92,  bar: 16, level: 0.75 },
    reward: { bpm: 116, bar: 24, level: 1 },
    night:  { bpm: 88, bar: 11, level: 0.9 },
    parade: { bpm: 128, bar: 0, level: .84, music: carnival },
    slide:  { bpm: 118, bar: 0, level: .9, music: current },
    bake:   { bpm: 87, bar: 0, level:.85, music:sweets },
    garden: { bpm: 84,  bar: 4,  level: 0.89 }
  };
  let area = 'home', step = 0, next = 0;

  function gain(target, value) {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(target);
    return g;
  }

  function note(t, hz, length, volume, type = 'sine', attack = 0.013) {
    const osc = ctx.createOscillator(), env = gain(band, 0);
    osc.type = type;
    osc.frequency.value = hz;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + attack);
    env.gain.exponentialRampToValueAtTime(volume * 0.48, t + length * 0.48);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(env);
    osc.start(t);
    osc.stop(t + length);
  }

  function beat(t, eighth) {
    const p = step % 8, row = (scenes[area].music||score)[Math.floor(step / 8)];
    const chord = chords[row[0]], key = row[p + 1];
    const calm = area === 'garden' || area === 'play' || area === 'night' || area === 'bake';
    const hz = i => scale[0] * 2 ** (chord[i] / 12);
    if (key !== '.' && key !== '-') {
      let count = 1;
      while (row[p + count + 1] === '-') count++;
      const f = scale[key], length = (count + 0.56) * eighth;
      const accent = p % 4 === 0 ? 0.158 : 0.128;
      note(t, f, length, accent, calm ? 'sine' : 'triangle', calm ? 0.034 : 0.016);
      note(t, f * 2, length * 0.56, accent * (calm ? 0.13 : 0.20));
      if(area==='parade'&&p%2===0)note(t+eighth*.17,f*3,eighth*.33,.019);
      if(area==='slide'&&p%4===0)note(t+eighth*.81,f*1.5,1.22*eighth,.033);
      if (area === 'night') {
        note(t + eighth*0.055, f*3, length*.53, .015);
        if(p===0 || p===4) note(t + eighth*1.92, f*2, eighth*2.5, .039);
      }
      if (area === 'garden' || area === 'home') {
        note(t + eighth * 1.48, f, length * 0.7, 0.019);
      }
    }
    if (p === 0 || p === 4) {
      note(t, hz(0), eighth * (p ? 2.4 : 3.8), p ? 0.071 : 0.10, 'triangle', 0.025);
    }
    const arp = (calm ? '1..2.3..' : '1.23.2.3')[p];
    if (arp !== '.') note(t + 0.011, hz(arp), eighth * 2.8, 0.051);
    // 猫爪轻拍和沙刷。探索时多一层切分，做题时给音效留出空间。
    if (!calm && (p === 0 || p === 4)) note(t, 97, 0.136, 0.074);
    if (brush && (p === 2 || p === 6 || (area === 'map' && p === 7))) {
      const s = ctx.createBufferSource();
      s.buffer = brush;
      s.playbackRate.value = p === 7 ? 1.15 : 0.92;
      s.connect(gain(band, calm ? 0.022 : 0.047));
      s.start(t);
    }
  }

  function tick() {
    if (!band || ctx.state !== 'running') return;
    const now = ctx.currentTime, eighth = 30 / scenes[area].bpm;
    // 系统卡顿时略过等待，不把过期的音符挤在一起。
    if (next < now) next = now + 0.018;
    while (next < now + 0.24) {
      beat(next + (step % 2 ? eighth * 0.065 : 0), eighth);
      step = (step + 1) % ((scenes[area].music||score).length * 8);
      next += eighth;
    }
  }

  function stopBand() {
    clearInterval(timer);
    timer = null;
    if (band) band.gain.setTargetAtTime(0, ctx.currentTime, 0.026);
    band = null;
  }

  function sync() {
    if (!ctx) return;
    const live = on && !paused && ctx.state === 'running';
    if (!live || !effects) {
      if (bus) bus.disconnect();
      bus = null;
    } else {
      if (!bus) bus = gain(output, effects * 0.0078);
      bus.gain.setTargetAtTime(effects * 0.0078, ctx.currentTime, 0.012);
    }
    if (!live || !music) {
      stopBand();
      if (bg) bg.disconnect();
      bg = duck = musicBed = null;
      return;
    }
    if (!bg) {
      bg = gain(output, music * 0.009);
      musicBed = gain(bg,playing ? .22 : 1);
      duck = gain(musicBed, 1);
    }
    bg.gain.setTargetAtTime(music * 0.009, ctx.currentTime, 0.012);
    if (band) return;
    band = gain(duck, scenes[area].level);
    next = ctx.currentTime + 0.025;
    tick();
    timer = setInterval(tick, 80);
  }

  function configure(opts = {}) {
    const clamp = v => Math.max(0, Math.min(100, Math.round(v)));
    if(Number.isFinite(opts.voice)){
      voice=clamp(opts.voice);
      if(!voice)stopVoice();
      if(speechGain)speechGain.gain.setTargetAtTime(voice*.01,ctx.currentTime,.012);
    }
    if (Number.isFinite(opts.music)) music = clamp(opts.music);
    if (Number.isFinite(opts.effects)) effects = clamp(opts.effects);
    sync();
  }

  function scene(name) {
    if (area === name || !Object.prototype.hasOwnProperty.call(scenes, name)) return;
    stopBand();
    area = name;
    step = scenes[area].bar * 8;
    sync();
  }

  function unlock() {
    if (!on || paused) return;
    try {
      if (!ctx || ctx.state === 'closed') {
        sync();
        speechGain=null;
        ctx = new Audio();
        output = ctx.destination;
        if (ctx.createDynamicsCompressor) {
          output = ctx.createDynamicsCompressor();
          output.threshold.value = -8;
          output.knee.value = 6;
          output.ratio.value = 12;
          output.attack.value = 0.003;
          output.release.value = 0.16;
          output.connect(ctx.destination);
        }
        if (ctx.createBuffer && ctx.createBufferSource) {
          brush = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.09), ctx.sampleRate);
          const a = brush.getChannelData(0);
          let v = 0;
          for (let i = 0; i < a.length; i++) {
            v += (Math.random() * 2 - 1 - v) * 0.44;
            a[i] = v * (1 - i / a.length) ** 3;
          }
        }
        ctx.onstatechange = sync;
        sync();
      }
      if (ctx.state !== 'running') ctx.resume().then(sync, () => {});
    } catch {
      on = false;
      sync();
    }
  }

  function pause() {
    paused = true;
    stopVoice();
    sync();
    // WebView may retain the system audio track even when the graph is silent.
    if (ctx?.state === 'running' && ctx.suspend) {
      ctx.suspend().then(() => { if (!paused) unlock(); }, () => {});
    }
  }
  function resume() { paused = false; unlock(); sync(); }
  function toggle() {
    on = !!Audio && !on;
    if (on) unlock();
    sync();
    return on;
  }

  function play(name, n = 0) {
    if (!on || paused || !bus || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (duck) {
      const duration = { wake: 1.05, win: 1.22, bloom: 0.58, meow: 0.48, travel: 0.52 }[name] || 0.18;
      duck.gain.cancelScheduledValues(now);
      duck.gain.setTargetAtTime(0.46, now, 0.019);
      duck.gain.setTargetAtTime(1, now + duration, 0.17);
    }

    function tone(hz, delay, duration, volume, endHz = hz) {
      const t = now + delay;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.frequency.setValueAtTime(hz, t);
      if (endHz !== hz) osc.frequency.exponentialRampToValueAtTime(endHz, t + duration * 0.8);
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(volume, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(env);
      env.connect(bus);
      osc.start(t);
      osc.stop(t + duration);
    }

    function mallet(i, delay = 0, duration = 0.42, volume = 0.24) {
      tone(scale[i], delay, duration, volume);
      tone(scale[i] * 3.01, delay, 0.095, volume * 0.15);
    }
    function meow(delay) {
      // 闭口的“咪”向上滑，张口的“喵”带着泛音回落。
      const t = now + delay;
      [0.17, 0.061, 0.032, 0.014].forEach((v, i) => {
        const osc = ctx.createOscillator(), env = gain(bus, 0), k = i + 1;
        osc.frequency.setValueAtTime(409 * k, t);
        osc.frequency.exponentialRampToValueAtTime(632 * k, t + 0.12);
        osc.frequency.exponentialRampToValueAtTime(564 * k, t + 0.25);
        osc.frequency.exponentialRampToValueAtTime(311 * k, t + 0.49);
        env.gain.setValueAtTime(0, t);
        env.gain.linearRampToValueAtTime(v * (i ? 0.18 : 0.75), t + 0.06);
        env.gain.linearRampToValueAtTime(v, t + 0.158);
        env.gain.exponentialRampToValueAtTime(v * (i ? 0.11 : 0.64), t + 0.33);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.51);
        osc.connect(env);
        osc.start(t);
        osc.stop(t + 0.51);
      });
    }

    switch (name) {
      case 'tap': tone(460, 0, 0.095, 0.16, 350); break;
      case 'drop': mallet(Math.max(0, Math.min(5, (n | 0) - 1))); break;
      case 'escape':
        tone(650,0,.31,.18,240);tone(320,.12,.33,.15,118);
        for(let i=0;i<5;i++)tone(330+i*78,.36+i*.053,.12,.105,568+i*91);
        break;
      case 'purr':
        for(let i=0;i<15;i++){
          const base=125+15*Math.sin(i*.38),v=.082*Math.sin((i+1)*Math.PI/16);
          tone(base,.065*i,.128,v,base*.84);tone(base*2,.065*i,.116,v*.58,base*1.86);
        }
        mallet(4,.64,.6,.072);mallet(6,.87,.7,.068);
        break;
      case 'hop':tone(370,0,.19,.105,820);break;
      case 'rush':tone(170,0,.15,.13,350);break;
      case 'move':{
        const tunes=[[392,494,587,784],[740,494,740,988],[466,587,880,1175],[523,784,1047,1568],
          [330,660,494,988],[659,784,659,1047],[392,587,880,1319]];
        const seq=tunes[n]||tunes[0];
        seq.forEach((f,i)=>tone(n===4?f*.48:f,i*.098,.36,.14,f));
        tone(seq[0]*.5,0,.46,.09,seq[3]*.5);
        break;
      }
      case 'tandem':[523,659,784,1047].forEach((f,i)=>tone(f,.34+i*.068,.54,.095));break;
      case 'back': tone(360, 0, 0.18, 0.16, 205); break;
      case 'hint':
        mallet(1, 0, 0.55, 0.13);
        mallet(3, 0.17, 0.65, 0.12);
        break;
      case 'bloom':
        [0, 2, 3, 5, 6].forEach((i, k) => mallet(i, k * 0.09, 0.78, 0.17));
        break;
      case 'wake':
        [0, 2, 3, 5].forEach((i, k) => mallet(i, k * 0.096, 0.57, 0.147));
        meow(0.425);
        break;
      case 'meow': meow(0); break;
      case 'win':
        [0, 2, 3, 5, 3, 7, 5].forEach((i, k) => mallet(i, k * 0.14, 0.65, 0.2));
        mallet(0, 0.84, 1, 0.19);
        break;
      case 'travel':
        tone(145, 0, 0.56, 0.22, 260);
        [270, 390, 325, 480].forEach((hz, k) => tone(hz, 0.08 + k * 0.105, 0.18, 0.13, hz * 1.8));
        break;
    }
  }

  return { say,stopVoice, unlock, toggle, enabled: () => on, play, configure, scene, pause, resume };
})();
