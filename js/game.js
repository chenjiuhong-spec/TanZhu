/* ============================================================
   《老巷弹珠》 game.js — 游戏主循环、状态机与UI交互
   ============================================================ */

const Game = (() => {
  // --- Canvas & Rendering ---
  let canvas, ctx;
  let W, H;
  let dpr = 1;

  // --- Game State ---
  const STATE = {
    MENU: 'menu',
    LEVEL_SELECT: 'levelSelect',
    PLAYING: 'playing',
    AIMING: 'aiming',
    ROLLING: 'rolling',
    RESULT: 'result',
    COLLECTION: 'collection',
  };
  let state = STATE.MENU;

  // --- Player Progress (persisted in localStorage) ---
  let progress = {
    unlockedLevel: 1,
    stars: {},        // { levelId: starCount }
    marbles: ['glass'],
    collected: [],    // collected item names
    selectedMarble: 'glass',
  };

  // --- Current Level Runtime ---
  let currentLevel = null;    // level config
  let playerMarble = null;    // { x, y, vx, vy, radius, mass, type }
  let targetMarbles = [];     // [{ x, y, vx, vy, radius, mass }]
  let shotsUsed = 0;
  let isAnimating = false;
  let capturedPits = [];      // pits that have captured a marble
  let targetsCleared = 0;

  // --- Aiming ---
  let aimStart = null;
  let aimCurrent = null;
  let isDragging = false;
  const MAX_POWER = 18;
  const AIM_SCALE = 0.35;

  // --- Particles ---
  let particles = [];

  // --- DOM refs ---
  let menuScreen, levelSelectScreen, resultPanel, collectionScreen;
  let hudShotsEl, hudLevelLabel, hudLevelName, hudStarsEl;
  let hintTextEl;
  let sfxBtn, bgmBtn;
  let powerIndicator, powerFill;

  // ===== INIT =====
  function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');

    // DOM refs
    menuScreen = document.getElementById('menu-screen');
    levelSelectScreen = document.getElementById('level-select-screen');
    resultPanel = document.getElementById('result-panel');
    collectionScreen = document.getElementById('collection-screen');
    hudShotsEl = document.getElementById('hud-shots');
    hudLevelLabel = document.getElementById('hud-level-label');
    hudLevelName = document.getElementById('hud-level-name');
    hudStarsEl = document.getElementById('hud-stars');
    hintTextEl = document.getElementById('hint-text');
    sfxBtn = document.getElementById('btn-sfx');
    bgmBtn = document.getElementById('btn-bgm');
    powerIndicator = document.getElementById('power-indicator');
    powerFill = document.getElementById('power-fill');

    loadProgress();
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Input events
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);

    // Menu buttons
    document.getElementById('btn-start').addEventListener('click', () => {
      AudioEngine.init();
      AudioEngine.uiClick();
      showLevelSelect();
    });
    document.getElementById('btn-collection').addEventListener('click', () => {
      AudioEngine.init();
      AudioEngine.uiClick();
      showCollection();
    });

    // Sound toggles
    sfxBtn.addEventListener('click', () => {
      AudioEngine.init();
      const on = AudioEngine.toggleSfx();
      sfxBtn.textContent = on ? '🔊' : '🔇';
      sfxBtn.classList.toggle('muted', !on);
    });
    bgmBtn.addEventListener('click', () => {
      AudioEngine.init();
      const on = AudioEngine.toggleBgm();
      bgmBtn.textContent = on ? '🎵' : '🎵';
      bgmBtn.classList.toggle('muted', !on);
    });

    showMenu();
    requestAnimationFrame(gameLoop);
  }

  // ===== CANVAS RESIZE =====
  function resizeCanvas() {
    dpr = window.devicePixelRatio || 1;
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ===== PERSISTENCE =====
  function saveProgress() {
    try {
      localStorage.setItem('marbleAlley_progress', JSON.stringify(progress));
    } catch (e) { /* storage full or unavailable */ }
  }

  function loadProgress() {
    try {
      const saved = localStorage.getItem('marbleAlley_progress');
      if (saved) {
        const p = JSON.parse(saved);
        progress = { ...progress, ...p };
      }
    } catch (e) { /* ok */ }
  }

  // ===== SCREENS =====

  function showMenu() {
    state = STATE.MENU;
    menuScreen.style.display = 'flex';
    levelSelectScreen.style.display = 'none';
    resultPanel.style.display = 'none';
    collectionScreen.style.display = 'none';
    document.getElementById('hud').style.display = 'none';
    if (hintTextEl) hintTextEl.style.display = 'none';
    if (powerIndicator) powerIndicator.style.display = 'none';
  }

  function showLevelSelect() {
    state = STATE.LEVEL_SELECT;
    menuScreen.style.display = 'none';
    levelSelectScreen.style.display = 'flex';
    resultPanel.style.display = 'none';
    collectionScreen.style.display = 'none';
    document.getElementById('hud').style.display = 'none';
    if (hintTextEl) hintTextEl.style.display = 'none';
    renderLevelSelect();
  }

  function renderLevelSelect() {
    const grid = document.getElementById('level-grid');
    grid.innerHTML = '';
    Levels.getAllLevels().forEach(lv => {
      const card = document.createElement('div');
      card.className = 'level-card';
      const unlocked = lv.id <= progress.unlockedLevel;
      if (!unlocked) card.classList.add('locked');

      const stars = progress.stars[lv.id] || 0;

      if (unlocked) {
        card.innerHTML = `
          <div class="level-number">${lv.id}</div>
          <div class="level-name">${lv.name}</div>
          <div class="level-stars">
            <span class="level-star ${stars >= 1 ? 'earned' : ''}">★</span>
            <span class="level-star ${stars >= 2 ? 'earned' : ''}">★</span>
            <span class="level-star ${stars >= 3 ? 'earned' : ''}">★</span>
          </div>
        `;
        card.addEventListener('click', () => {
          AudioEngine.uiClick();
          startLevel(lv.id);
        });
      } else {
        card.innerHTML = `
          <div class="lock-icon">🔒</div>
          <div class="level-name">${lv.name}</div>
          <div class="level-stars">
            <span class="level-star">★</span>
            <span class="level-star">★</span>
            <span class="level-star">★</span>
          </div>
        `;
      }
      grid.appendChild(card);
    });

    // Back button
    let backBtn = document.getElementById('level-back-btn');
    if (!backBtn) {
      backBtn = document.createElement('button');
      backBtn.id = 'level-back-btn';
      backBtn.className = 'btn btn-small';
      backBtn.textContent = '◀ 返回主菜单';
      backBtn.style.marginTop = '24px';
      backBtn.addEventListener('click', () => {
        AudioEngine.uiClick();
        showMenu();
      });
      levelSelectScreen.appendChild(backBtn);
    }
  }

  function showCollection() {
    state = STATE.COLLECTION;
    menuScreen.style.display = 'none';
    levelSelectScreen.style.display = 'none';
    resultPanel.style.display = 'none';
    collectionScreen.style.display = 'flex';
    document.getElementById('hud').style.display = 'none';
    if (hintTextEl) hintTextEl.style.display = 'none';

    const grid = document.getElementById('collection-grid');
    grid.innerHTML = '';
    Levels.getCollection().forEach(item => {
      const div = document.createElement('div');
      const unlocked = progress.collected.includes(item.name);
      div.className = 'collection-item ' + (unlocked ? 'unlocked' : 'locked');
      div.innerHTML = `
        <div class="collection-emoji">${unlocked ? item.emoji : '❓'}</div>
        <div class="collection-name">${unlocked ? item.name : '???'}</div>
      `;
      grid.appendChild(div);
    });

    let backBtn = document.getElementById('collection-back-btn');
    if (!backBtn) {
      backBtn = document.createElement('button');
      backBtn.id = 'collection-back-btn';
      backBtn.className = 'btn btn-small';
      backBtn.textContent = '◀ 返回主菜单';
      backBtn.style.marginTop = '24px';
      backBtn.addEventListener('click', () => {
        AudioEngine.uiClick();
        showMenu();
      });
      collectionScreen.appendChild(backBtn);
    }
  }

  // ===== START LEVEL =====
  function startLevel(levelId) {
    const lv = Levels.getLevel(levelId);
    if (!lv) return;
    currentLevel = lv;
    shotsUsed = 0;
    capturedPits = [];
    targetsCleared = 0;
    particles = [];
    isAnimating = false;
    isDragging = false;
    aimStart = null;
    aimCurrent = null;

    // Setup player marble
    const mType = Marbles.TYPES[progress.selectedMarble] || Marbles.TYPES.glass;
    playerMarble = {
      x: lv.playerStart.x * W,
      y: lv.playerStart.y * H,
      vx: 0, vy: 0,
      radius: mType.radius,
      mass: mType.mass,
      type: mType.id,
      restitution: mType.restitution,
      friction: lv.friction,
      audioType: mType.audioType,
      colors: mType.colors,
    };

    // Setup targets
    targetMarbles = lv.targets.map(t => ({
      x: t.x * W,
      y: t.y * H,
      vx: 0, vy: 0,
      radius: Marbles.TARGET_MARBLE.radius,
      mass: Marbles.TARGET_MARBLE.mass,
      restitution: Marbles.TARGET_MARBLE.restitution,
      friction: lv.friction,
      audioType: Marbles.TARGET_MARBLE.audioType,
      colors: Marbles.TARGET_MARBLE.colors,
      captured: false,
      cleared: false,
    }));

    // Show HUD
    menuScreen.style.display = 'none';
    levelSelectScreen.style.display = 'none';
    resultPanel.style.display = 'none';
    collectionScreen.style.display = 'none';
    document.getElementById('hud').style.display = 'flex';
    if (powerIndicator) powerIndicator.style.display = 'none';

    hudLevelLabel.textContent = `第 ${lv.id} 关`;
    hudLevelName.textContent = lv.name;
    updateHudShots();
    updateHudStars(0);

    if (hintTextEl) {
      hintTextEl.textContent = '← 点击弹珠向后拖拽瞄准，松手发射 →';
      hintTextEl.style.display = 'block';
    }

    state = STATE.PLAYING;
    AudioEngine.init();
    AudioEngine.startAmbient();
  }

  function updateHudShots() {
    if (!hudShotsEl || !currentLevel) return;
    hudShotsEl.innerHTML = '';
    for (let i = 0; i < currentLevel.maxShots; i++) {
      const dot = document.createElement('div');
      dot.className = 'shot-dot' + (i < shotsUsed ? ' used' : '');
      hudShotsEl.appendChild(dot);
    }
  }

  function updateHudStars(count) {
    if (!hudStarsEl) return;
    hudStarsEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const span = document.createElement('span');
      span.className = 'star' + (i < count ? ' earned' : '');
      span.textContent = '★';
      hudStarsEl.appendChild(span);
    }
  }

  // ===== INPUT =====
  function getPointerPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  function onPointerDown(e) {
    if (state !== STATE.PLAYING || isAnimating) return;
    const pos = getPointerPos(e);
    const dx = pos.x - playerMarble.x;
    const dy = pos.y - playerMarble.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Must click near marble (generous radius for touch)
    if (dist < playerMarble.radius * 3) {
      isDragging = true;
      aimStart = { x: playerMarble.x, y: playerMarble.y };
      aimCurrent = pos;
      state = STATE.AIMING;
      AudioEngine.startCharge();
      if (hintTextEl) hintTextEl.style.display = 'none';
      if (powerIndicator) powerIndicator.style.display = 'block';
      canvas.setPointerCapture(e.pointerId);
    }
  }

  function onPointerMove(e) {
    if (state !== STATE.AIMING || !isDragging) return;
    aimCurrent = getPointerPos(e);
    // Update charge sound
    const power = getAimPower();
    AudioEngine.updateCharge(power / MAX_POWER);
    if (powerFill) {
      powerFill.style.width = (power / MAX_POWER * 100) + '%';
    }
  }

  function onPointerUp(e) {
    if (state !== STATE.AIMING || !isDragging) return;
    isDragging = false;
    AudioEngine.stopCharge();
    if (powerIndicator) powerIndicator.style.display = 'none';

    const power = getAimPower();
    if (power < 1) {
      // Too weak, cancel
      state = STATE.PLAYING;
      aimStart = null;
      aimCurrent = null;
      return;
    }

    // Launch!
    const angle = getAimAngle();
    playerMarble.vx = Math.cos(angle) * power * 30;
    playerMarble.vy = Math.sin(angle) * power * 30;

    shotsUsed++;
    updateHudShots();
    AudioEngine.shoot();
    AudioEngine.startRoll();

    state = STATE.ROLLING;
    isAnimating = true;
    aimStart = null;
    aimCurrent = null;
  }

  function getAimPower() {
    if (!aimStart || !aimCurrent) return 0;
    const dx = aimStart.x - aimCurrent.x;
    const dy = aimStart.y - aimCurrent.y;
    return Math.min(Math.sqrt(dx * dx + dy * dy) * AIM_SCALE, MAX_POWER);
  }

  function getAimAngle() {
    if (!aimStart || !aimCurrent) return 0;
    // Direction: from drag to marble (reversed)
    return Math.atan2(aimStart.y - aimCurrent.y, aimStart.x - aimCurrent.x);
  }

  // ===== PARTICLES =====
  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 2 + Math.random() * 3,
        color: color,
        life: 1.0,
        decay: 0.015 + Math.random() * 0.02,
      });
    }
  }

  function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05; // gravity
      p.life -= p.decay;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    });
  }

  // ===== PHYSICS UPDATE =====
  function updatePhysics() {
    if (!isAnimating || !currentLevel) return;

    const lv = currentLevel;
    const allMarbles = [playerMarble, ...targetMarbles.filter(t => !t.captured && !t.cleared)];

    // Move
    allMarbles.forEach(m => {
      m.x += m.vx;
      m.y += m.vy;
    });

    // Friction
    allMarbles.forEach(m => {
      Physics.applyFriction(m, m.friction);
    });

    // Wall bounce
    allMarbles.forEach(m => {
      const intensity = Physics.wallBounce(m, W, H);
      if (intensity !== null) {
        AudioEngine.wallHit(intensity);
        spawnParticles(m.x, m.y, '#c4a246', 3);
      }
    });

    // Brick collisions
    lv.bricks.forEach(b => {
      const brickRect = { x: b.x * W, y: b.y * H, w: b.w, h: b.h };
      allMarbles.forEach(m => {
        const intensity = Physics.circleRectCollision(m, brickRect, 0.7);
        if (intensity !== null) {
          AudioEngine.wallHit(intensity);
          spawnParticles(m.x, m.y, '#a0522d', 4);
        }
      });
    });

    // Marble-marble collisions
    for (let i = 0; i < allMarbles.length; i++) {
      for (let j = i + 1; j < allMarbles.length; j++) {
        const intensity = Physics.circleCollision(allMarbles[i], allMarbles[j], 0.82);
        if (intensity !== null) {
          AudioEngine.marbleCollision(playerMarble.audioType, intensity);
          spawnParticles(
            (allMarbles[i].x + allMarbles[j].x) / 2,
            (allMarbles[i].y + allMarbles[j].y) / 2,
            '#f5e6c8', 5
          );
        }
      }
    }

    // Puddle slow
    lv.puddles.forEach(p => {
      const puddle = { x: p.x * W, y: p.y * H, radius: p.radius };
      allMarbles.forEach(m => Physics.puddleSlow(m, puddle, 0.96));
    });

    // Slope gravity
    if (lv.slope) {
      allMarbles.forEach(m => Physics.slopeGravity(m, lv.slope));
    }

    // Pit gravity & capture
    lv.pits.forEach((p, pi) => {
      const pit = { x: p.x * W, y: p.y * H, radius: p.radius };

      // Check player marble
      const pResult = Physics.pitGravity(playerMarble, pit, 0.15);
      if (pResult === 'captured' && !capturedPits.includes(pi)) {
        // Player marble entered pit
        capturedPits.push(pi);
        playerMarble.vx = 0;
        playerMarble.vy = 0;
        playerMarble.x = pit.x;
        playerMarble.y = pit.y;
        AudioEngine.pitFall();
        spawnParticles(pit.x, pit.y, '#d4a843', 12);
      }

      // Check target marbles
      targetMarbles.forEach(t => {
        if (t.captured) return;
        const tResult = Physics.pitGravity(t, pit, 0.15);
        if (tResult === 'captured') {
          t.captured = true;
          t.vx = 0;
          t.vy = 0;
          t.x = pit.x;
          t.y = pit.y;
          AudioEngine.pitFall();
          spawnParticles(pit.x, pit.y, '#cd853f', 10);
        }
      });
    });

    // Circle strike clear check
    if (lv.ring) {
      const ring = { x: lv.ring.x * W, y: lv.ring.y * H, radius: lv.ring.radius };
      targetMarbles.forEach(t => {
        if (t.cleared) return;
        if (Physics.isOutsideCircle(t, ring)) {
          t.cleared = true;
          targetsCleared++;
          spawnParticles(t.x, t.y, '#ffd93d', 8);
        }
      });
    }

    // Update roll sound
    const speed = Physics.speed(playerMarble);
    AudioEngine.updateRoll(Math.min(speed / 300, 1));

    // Check if all stopped
    const allStopped = allMarbles.every(m => Physics.speed(m) < 0.3);
    if (allStopped) {
      isAnimating = false;
      AudioEngine.stopRoll();
      checkVictory();
    }
  }

  // ===== VICTORY CHECK =====
  function checkVictory() {
    const lv = currentLevel;
    let won = false;

    if (lv.type === 'pit') {
      // Win condition: player marble or all target marbles in pits
      if (lv.targets.length === 0) {
        // No targets: player must enter a pit
        won = capturedPits.length > 0;
      } else {
        // Has targets: all targets must be captured in pits
        won = targetMarbles.every(t => t.captured);
      }
    } else if (lv.type === 'circle') {
      // All targets must be outside ring
      won = targetMarbles.every(t => t.cleared);
    }

    if (won) {
      // Calculate stars
      const remainingShots = lv.maxShots - shotsUsed;
      let starCount = 1;
      if (shotsUsed <= lv.star3Shots) starCount = 3;
      else if (shotsUsed <= lv.star2Shots) starCount = 2;

      // Update progress
      const prevStars = progress.stars[lv.id] || 0;
      if (starCount > prevStars) {
        progress.stars[lv.id] = starCount;
      }
      if (lv.id >= progress.unlockedLevel) {
        progress.unlockedLevel = Math.min(lv.id + 1, 10);
      }

      // Collect item
      if (lv.collectible && !progress.collected.includes(lv.collectible.name)) {
        progress.collected.push(lv.collectible.name);
      }

      // Unlock marble
      if (lv.unlock && lv.unlock.type === 'marble') {
        if (!progress.marbles.includes(lv.unlock.marbleId)) {
          progress.marbles.push(lv.unlock.marbleId);
        }
      }

      saveProgress();
      updateHudStars(starCount);

      // Play victory sounds
      if (starCount === 3) {
        AudioEngine.greatShot();
        setTimeout(() => AudioEngine.victory(), 400);
      } else {
        AudioEngine.victory();
      }
      if (lv.unlock) {
        setTimeout(() => AudioEngine.unlock(), 800);
      }

      // Show result
      setTimeout(() => showResult(true, starCount), 1200);
    } else if (shotsUsed >= lv.maxShots) {
      // Out of shots
      AudioEngine.fail();
      setTimeout(() => showResult(false, 0), 800);
    } else {
      // Still have shots, reset player marble to start
      playerMarble.x = lv.playerStart.x * W;
      playerMarble.y = lv.playerStart.y * H;
      playerMarble.vx = 0;
      playerMarble.vy = 0;
      state = STATE.PLAYING;
    }
  }

  // ===== RESULT PANEL =====
  function showResult(won, starCount) {
    state = STATE.RESULT;
    resultPanel.style.display = 'flex';

    const lv = currentLevel;
    let html = '';

    if (won) {
      html += `<div class="result-title">🎉 通关成功！</div>`;
      html += `<div class="result-stars">`;
      for (let i = 0; i < 3; i++) {
        html += `<span class="result-star ${i < starCount ? 'earned' : ''}">★</span>`;
      }
      html += `</div>`;

      if (lv.collectible && progress.collected.includes(lv.collectible.name)) {
        html += `<div class="result-unlock">
          <div class="result-unlock-title">📦 收集到新物件！</div>
          <div class="result-unlock-name">${lv.collectible.emoji} ${lv.collectible.name}</div>
        </div>`;
      }

      if (lv.unlock) {
        html += `<div class="result-unlock">
          <div class="result-unlock-title">🔓 解锁新弹珠！</div>
          <div class="result-unlock-name">✨ ${lv.unlock.name}</div>
        </div>`;
      }

      html += `<div class="result-buttons">`;
      if (lv.id < 10) {
        html += `<button class="btn btn-primary btn-small" onclick="Game.nextLevel()">下一关 ▶</button>`;
      }
      html += `<button class="btn btn-small" onclick="Game.retryLevel()">再玩一次</button>`;
      html += `<button class="btn btn-small" onclick="Game.backToLevelSelect()">选关</button>`;
      html += `</div>`;
    } else {
      html += `<div class="result-title" style="color: var(--color-cream-dim);">步数用尽...</div>`;
      html += `<div class="result-stars">
        <span class="result-star">★</span>
        <span class="result-star">★</span>
        <span class="result-star">★</span>
      </div>`;
      html += `<div class="result-buttons">`;
      html += `<button class="btn btn-primary btn-small" onclick="Game.retryLevel()">🔄 再试一次</button>`;
      html += `<button class="btn btn-small" onclick="Game.backToLevelSelect()">选关</button>`;
      html += `</div>`;
    }

    resultPanel.innerHTML = html;
  }

  function nextLevel() {
    AudioEngine.uiClick();
    resultPanel.style.display = 'none';
    const nextId = currentLevel.id + 1;
    if (nextId <= 10) {
      startLevel(nextId);
    } else {
      showLevelSelect();
    }
  }

  function retryLevel() {
    AudioEngine.uiClick();
    resultPanel.style.display = 'none';
    startLevel(currentLevel.id);
  }

  function backToLevelSelect() {
    AudioEngine.uiClick();
    AudioEngine.stopAmbient();
    AudioEngine.stopRoll();
    resultPanel.style.display = 'none';
    showLevelSelect();
  }

  // ===== DRAW =====

  function drawBackground() {
    // Ground texture
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#4a3d30');
    grad.addColorStop(0.3, '#5a4a38');
    grad.addColorStop(0.7, '#6b5a44');
    grad.addColorStop(1, '#5a4a38');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle dirt speckles
    ctx.save();
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 80; i++) {
      const x = (Math.sin(i * 127.1) * 0.5 + 0.5) * W;
      const y = (Math.cos(i * 311.7) * 0.5 + 0.5) * H;
      ctx.beginPath();
      ctx.arc(x, y, 1 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#8b6914' : '#3a2f24';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLevel() {
    if (!currentLevel) return;
    const lv = currentLevel;

    // Draw ring (circle strike)
    if (lv.ring) {
      Marbles.drawRing(ctx, lv.ring.x * W, lv.ring.y * H, lv.ring.radius);
    }

    // Draw puddles
    lv.puddles.forEach(p => {
      Marbles.drawPuddle(ctx, p.x * W, p.y * H, p.radius);
    });

    // Draw pits
    lv.pits.forEach(p => {
      Marbles.drawPit(ctx, p.x * W, p.y * H, p.radius);
    });

    // Draw bricks
    lv.bricks.forEach(b => {
      Marbles.drawBrick(ctx, b.x * W, b.y * H, b.w, b.h);
    });

    // Draw target marbles
    targetMarbles.forEach(t => {
      if (t.captured || t.cleared) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        Marbles.drawMarble(ctx, t.x, t.y, t.radius, t.colors, 'target');
        ctx.restore();
      } else {
        Marbles.drawMarble(ctx, t.x, t.y, t.radius, t.colors, 'target');
      }
    });

    // Draw player marble
    if (playerMarble) {
      Marbles.drawMarble(ctx, playerMarble.x, playerMarble.y, playerMarble.radius, playerMarble.colors, playerMarble.type);
    }
  }

  function drawAimLine() {
    if (state !== STATE.AIMING || !aimStart || !aimCurrent) return;

    const power = getAimPower();
    const angle = getAimAngle();

    // Draw pull line
    ctx.save();
    ctx.strokeStyle = 'rgba(245,230,200,0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(playerMarble.x, playerMarble.y);
    ctx.lineTo(aimCurrent.x, aimCurrent.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw predicted trajectory (dotted line forward)
    const predLen = power * 12;
    const endX = playerMarble.x + Math.cos(angle) * predLen;
    const endY = playerMarble.y + Math.sin(angle) * predLen;

    // Color changes with power
    const powerRatio = power / MAX_POWER;
    let r = Math.round(95 + powerRatio * 160);
    let g = Math.round(162 + (1 - powerRatio) * 60);
    let b = Math.round(70 * (1 - powerRatio));
    ctx.strokeStyle = `rgba(${r},${g},${b},0.7)`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(playerMarble.x, playerMarble.y);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead
    const arrowLen = 10;
    ctx.fillStyle = `rgba(${r},${g},${b},0.8)`;
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(endX - arrowLen * Math.cos(angle - 0.3), endY - arrowLen * Math.sin(angle - 0.3));
    ctx.lineTo(endX - arrowLen * Math.cos(angle + 0.3), endY - arrowLen * Math.sin(angle + 0.3));
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // ===== MAIN LOOP =====
  function gameLoop(timestamp) {
    // Clear
    ctx.clearRect(0, 0, W, H);

    if (state === STATE.PLAYING || state === STATE.AIMING || state === STATE.ROLLING || state === STATE.RESULT) {
      drawBackground();

      if (isAnimating) {
        updatePhysics();
      }
      updateParticles();

      drawLevel();
      drawAimLine();
      drawParticles();
    } else if (state === STATE.MENU) {
      // Animated menu background
      drawMenuBackground(timestamp);
    }

    requestAnimationFrame(gameLoop);
  }

  // Animated marble background for menu
  let menuMarbles = [];
  function initMenuMarbles() {
    menuMarbles = [];
    for (let i = 0; i < 8; i++) {
      menuMarbles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        radius: 15 + Math.random() * 20,
        colors: Object.values(Marbles.TYPES)[i % 4].colors,
        type: Object.keys(Marbles.TYPES)[i % 4],
      });
    }
  }

  function drawMenuBackground(timestamp) {
    drawBackground();
    if (menuMarbles.length === 0) initMenuMarbles();
    ctx.save();
    ctx.globalAlpha = 0.15;
    menuMarbles.forEach(m => {
      m.x += m.vx;
      m.y += m.vy;
      if (m.x < 0 || m.x > W) m.vx *= -1;
      if (m.y < 0 || m.y > H) m.vy *= -1;
      Marbles.drawMarble(ctx, m.x, m.y, m.radius, m.colors, m.type);
    });
    ctx.restore();
  }

  // Public API
  return {
    init,
    nextLevel,
    retryLevel,
    backToLevelSelect,
  };
})();

// Start when DOM ready
document.addEventListener('DOMContentLoaded', Game.init);
