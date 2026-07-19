/* ============================================================
   《老巷弹珠》 audio.js — Web Audio API 音效引擎
   全套原生合成音效，无需外部音频文件
   ============================================================ */

const AudioEngine = (() => {
  let ctx = null;
  let sfxEnabled = true;
  let bgmEnabled = true;
  let masterGain = null;
  let sfxGain = null;
  let bgmGain = null;
  let bgmNodes = null; // for ambient background

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.7;
    masterGain.connect(ctx.destination);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = 1.0;
    sfxGain.connect(masterGain);

    bgmGain = ctx.createGain();
    bgmGain.gain.value = 0.25;
    bgmGain.connect(masterGain);
  }

  function ensureCtx() {
    if (!ctx) init();
    if (ctx.state === 'suspended') ctx.resume();
  }

  // --- Utility: play a tone ---
  function playTone(freq, duration, type, gainVal, dest, detune) {
    ensureCtx();
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    if (detune) osc.detune.value = detune;
    g.gain.setValueAtTime(gainVal || 0.3, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(g);
    g.connect(dest || sfxGain);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  // --- Utility: noise burst ---
  function playNoise(duration, gainVal, filterFreq, dest) {
    ensureCtx();
    const bufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gainVal || 0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 3000;
    filter.Q.value = 1.5;
    src.connect(filter);
    filter.connect(g);
    g.connect(dest || sfxGain);
    src.start();
  }

  // ======== 碰撞音效 ========

  /** 玻璃珠碰撞：清脆 "叮！" */
  function glassHit(intensity) {
    if (!sfxEnabled) return;
    ensureCtx();
    const vol = 0.15 + Math.min(intensity || 0.5, 1) * 0.25;
    const base = 2200 + (intensity || 0.5) * 1200;
    playTone(base, 0.15, 'sine', vol);
    playTone(base * 1.5, 0.1, 'sine', vol * 0.5);
    playTone(base * 2.2, 0.08, 'sine', vol * 0.25);
    // subtle shimmer
    playTone(base * 3, 0.06, 'sine', vol * 0.1);
  }

  /** 瓷白珠碰撞：厚重 "啪！" */
  function ceramicHit(intensity) {
    if (!sfxEnabled) return;
    ensureCtx();
    const vol = 0.2 + Math.min(intensity || 0.5, 1) * 0.2;
    const base = 800 + (intensity || 0.5) * 400;
    playTone(base, 0.18, 'triangle', vol);
    playTone(base * 1.2, 0.12, 'sine', vol * 0.4);
    playNoise(0.06, vol * 0.3, 2000);
  }

  /** 铁弹珠碰撞：沉重金属 "铛！" */
  function metalHit(intensity) {
    if (!sfxEnabled) return;
    ensureCtx();
    const vol = 0.2 + Math.min(intensity || 0.5, 1) * 0.25;
    const base = 400 + (intensity || 0.5) * 200;
    playTone(base, 0.4, 'sine', vol);
    playTone(base * 2.756, 0.3, 'sine', vol * 0.3);
    playTone(base * 5.404, 0.2, 'sine', vol * 0.15);
    // metallic brightness
    playTone(base * 8.5, 0.12, 'sine', vol * 0.06);
  }

  /** 彩虹炫光珠碰撞：梦幻音效 */
  function rainbowHit(intensity) {
    if (!sfxEnabled) return;
    ensureCtx();
    const vol = 0.15 + Math.min(intensity || 0.5, 1) * 0.2;
    // arpeggio shimmer
    const notes = [523, 659, 784, 1047]; // C5 E5 G5 C6
    notes.forEach((f, i) => {
      setTimeout(() => {
        playTone(f, 0.25, 'sine', vol * (1 - i * 0.2));
      }, i * 40);
    });
  }

  /** 撞击墙壁/砖头 */
  function wallHit(intensity) {
    if (!sfxEnabled) return;
    ensureCtx();
    const vol = 0.15 + Math.min(intensity || 0.5, 1) * 0.15;
    playNoise(0.1, vol, 1500);
    playTone(200, 0.12, 'triangle', vol * 0.5);
  }

  /** 根据弹珠类型选择碰撞音效 */
  function marbleCollision(marbleType, intensity) {
    switch (marbleType) {
      case 'glass':   glassHit(intensity);   break;
      case 'ceramic': ceramicHit(intensity); break;
      case 'metal':   metalHit(intensity);   break;
      case 'rainbow': rainbowHit(intensity); break;
      default:        glassHit(intensity);   break;
    }
  }

  // ======== 操作交互音效 ========

  /** 拉线蓄力：随拉伸力度变调 */
  let chargingOsc = null;
  let chargingGain = null;

  function startCharge() {
    if (!sfxEnabled) return;
    ensureCtx();
    chargingOsc = ctx.createOscillator();
    chargingGain = ctx.createGain();
    chargingOsc.type = 'sawtooth';
    chargingOsc.frequency.value = 120;
    chargingGain.gain.value = 0.04;
    chargingOsc.connect(chargingGain);
    chargingGain.connect(sfxGain);
    chargingOsc.start();
  }

  function updateCharge(power01) {
    if (!chargingOsc || !sfxEnabled) return;
    // pitch rises with power
    chargingOsc.frequency.value = 120 + power01 * 400;
    chargingGain.gain.value = 0.03 + power01 * 0.07;
  }

  function stopCharge() {
    if (chargingOsc) {
      try { chargingOsc.stop(); } catch (e) { /* already stopped */ }
      chargingOsc = null;
      chargingGain = null;
    }
  }

  /** 发射 "嗒！" */
  function shoot() {
    if (!sfxEnabled) return;
    ensureCtx();
    playNoise(0.05, 0.2, 4000);
    playTone(600, 0.08, 'square', 0.1);
  }

  /** 泥地滚动摩擦声 — 调用频率随速度变化 */
  let rollNode = null;
  let rollGainNode = null;
  let rollFilterNode = null;

  function startRoll() {
    if (!sfxEnabled) return;
    ensureCtx();
    // continuous noise filtered for rolling texture
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) d[i] = Math.random() * 2 - 1;
    rollNode = ctx.createBufferSource();
    rollNode.buffer = buf;
    rollNode.loop = true;
    rollFilterNode = ctx.createBiquadFilter();
    rollFilterNode.type = 'bandpass';
    rollFilterNode.frequency.value = 600;
    rollFilterNode.Q.value = 2;
    rollGainNode = ctx.createGain();
    rollGainNode.gain.value = 0;
    rollNode.connect(rollFilterNode);
    rollFilterNode.connect(rollGainNode);
    rollGainNode.connect(sfxGain);
    rollNode.start();
  }

  function updateRoll(speed01) {
    if (!rollNode || !sfxEnabled) return;
    rollGainNode.gain.value = Math.min(speed01 * 0.12, 0.12);
    rollFilterNode.frequency.value = 400 + speed01 * 1200;
  }

  function stopRoll() {
    if (rollNode) {
      try { rollNode.stop(); } catch (e) { /* ok */ }
      rollNode = null;
      rollGainNode = null;
      rollFilterNode = null;
    }
  }

  /** 进坑 "哧咚！" */
  function pitFall() {
    if (!sfxEnabled) return;
    ensureCtx();
    // swoosh down
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(500, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.25);
    g.gain.setValueAtTime(0.25, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    // thud
    setTimeout(() => {
      playNoise(0.12, 0.2, 400);
      playTone(80, 0.2, 'sine', 0.2);
    }, 120);
  }

  // ======== 情绪与胜利音效 ========

  /** 精彩进球口哨 "好球！" */
  function greatShot() {
    if (!sfxEnabled) return;
    ensureCtx();
    // rising whistle
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(1600, ctx.currentTime + 0.2);
    osc.frequency.setValueAtTime(1600, ctx.currentTime + 0.2);
    osc.frequency.linearRampToValueAtTime(2000, ctx.currentTime + 0.35);
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.setValueAtTime(0.15, ctx.currentTime + 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  }

  /** 关卡胜利 — 手风琴/口琴怀旧旋律 */
  function victory() {
    if (!sfxEnabled) return;
    ensureCtx();
    // simple pentatonic victory melody
    const melody = [
      { f: 523, d: 0.15 },  // C5
      { f: 587, d: 0.15 },  // D5
      { f: 659, d: 0.15 },  // E5
      { f: 784, d: 0.15 },  // G5
      { f: 1047, d: 0.4 },  // C6 (hold)
    ];
    let time = ctx.currentTime + 0.1;
    melody.forEach(note => {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.value = note.f;
      osc2.type = 'sine';
      osc2.frequency.value = note.f * 1.002; // slight detuning for warmth
      g.gain.setValueAtTime(0.12, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + note.d + 0.1);
      osc1.connect(g);
      osc2.connect(g);
      g.connect(sfxGain);
      osc1.start(time);
      osc1.stop(time + note.d + 0.1);
      osc2.start(time);
      osc2.stop(time + note.d + 0.1);
      time += note.d;
    });
  }

  /** 解锁弹珠/图鉴 — 八音盒清脆旋律 */
  function unlock() {
    if (!sfxEnabled) return;
    ensureCtx();
    const notes = [1047, 1319, 1568, 2093]; // C6 E6 G6 C7
    let time = ctx.currentTime;
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.12, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.3);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(time);
      osc.stop(time + 0.35);
      time += 0.12;
    });
  }

  /** 失败/超出步数 — 柔和下行音 */
  function fail() {
    if (!sfxEnabled) return;
    ensureCtx();
    const notes = [440, 392, 330, 262]; // A4 G4 E4 C4
    let time = ctx.currentTime;
    notes.forEach((f) => {
      playTone(f, 0.25, 'triangle', 0.1, sfxGain);
      time += 0.2;
    });
  }

  /** UI按钮点击音 */
  function uiClick() {
    if (!sfxEnabled) return;
    ensureCtx();
    playTone(1200, 0.06, 'sine', 0.08);
  }

  // ======== 背景氛围音（蝉鸣+微风+自行车铃铛） ========

  function startAmbient() {
    if (!bgmEnabled) return;
    ensureCtx();
    stopAmbient();
    bgmNodes = {};

    // 蝉鸣 — 高频振荡噪音
    const cicadaBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const cd = cicadaBuf.getChannelData(0);
    for (let i = 0; i < cd.length; i++) {
      cd[i] = Math.sin(i * 0.3) * (Math.random() * 0.5 + 0.5) * 0.3;
    }
    const cicadaSrc = ctx.createBufferSource();
    cicadaSrc.buffer = cicadaBuf;
    cicadaSrc.loop = true;
    const cicadaFilter = ctx.createBiquadFilter();
    cicadaFilter.type = 'bandpass';
    cicadaFilter.frequency.value = 5000;
    cicadaFilter.Q.value = 5;
    const cicadaGain = ctx.createGain();
    cicadaGain.gain.value = 0.03;
    cicadaSrc.connect(cicadaFilter);
    cicadaFilter.connect(cicadaGain);
    cicadaGain.connect(bgmGain);
    cicadaSrc.start();
    bgmNodes.cicada = cicadaSrc;

    // 微风 — 低频噪音
    const windBuf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const wd = windBuf.getChannelData(0);
    for (let i = 0; i < wd.length; i++) {
      wd[i] = (Math.random() * 2 - 1) * 0.2;
    }
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = windBuf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 600;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.04;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(bgmGain);
    windSrc.start();
    bgmNodes.wind = windSrc;

    bgmNodes.active = true;
  }

  function stopAmbient() {
    if (bgmNodes) {
      if (bgmNodes.cicada) try { bgmNodes.cicada.stop(); } catch (e) {}
      if (bgmNodes.wind) try { bgmNodes.wind.stop(); } catch (e) {}
      bgmNodes = null;
    }
  }

  // ======== 控制 ========

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    if (sfxGain) sfxGain.gain.value = sfxEnabled ? 1.0 : 0;
    return sfxEnabled;
  }

  function toggleBgm() {
    bgmEnabled = !bgmEnabled;
    if (bgmEnabled) {
      if (bgmGain) bgmGain.gain.value = 0.25;
      startAmbient();
    } else {
      if (bgmGain) bgmGain.gain.value = 0;
      stopAmbient();
    }
    return bgmEnabled;
  }

  function isSfxEnabled() { return sfxEnabled; }
  function isBgmEnabled() { return bgmEnabled; }

  return {
    init,
    // 碰撞
    glassHit, ceramicHit, metalHit, rainbowHit, wallHit, marbleCollision,
    // 操作
    startCharge, updateCharge, stopCharge,
    shoot,
    startRoll, updateRoll, stopRoll,
    pitFall,
    // 情绪
    greatShot, victory, unlock, fail, uiClick,
    // 背景
    startAmbient, stopAmbient,
    // 控制
    toggleSfx, toggleBgm, isSfxEnabled, isBgmEnabled,
  };
})();
