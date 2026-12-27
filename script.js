const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const mainMenu = document.getElementById("mainMenu");
const instructionsModal = document.getElementById("instructionsModal");
const startBtn = document.getElementById("startBtn");
const instructionsBtn = document.getElementById("instructionsBtn");
const closeInstructionsBtn = document.getElementById("closeInstructionsBtn");
const soundBtn = document.getElementById("soundBtn");
const soundIcon = document.getElementById("soundIcon");
const soundLabel = document.getElementById("soundLabel");
const touchControls = document.getElementById("touchControls");
const btnLeft = document.getElementById("btnLeft");
const btnRight = document.getElementById("btnRight");
const btnAccel = document.getElementById("btnAccel");
const btnBrake = document.getElementById("btnBrake");
const btnDrift = document.getElementById("btnDrift");
const finishModal = document.getElementById("finishModal");
const statScore = document.getElementById("statScore");
const statBest = document.getElementById("statBest");
const statMaxCombo = document.getElementById("statMaxCombo");
const statDrifts = document.getElementById("statDrifts");
const statHits = document.getElementById("statHits");
const playAgainBtn = document.getElementById("playAgainBtn");
const finishMenuBtn = document.getElementById("finishMenuBtn");
const level1Modal = document.getElementById("level1Modal");
const lvl1Score = document.getElementById("lvl1Score");
const lvl1Drifts = document.getElementById("lvl1Drifts");
const lvl1UnlockStatus = document.getElementById("lvl1UnlockStatus");
const continueLvl2Btn = document.getElementById("continueLvl2Btn");
const lvl1MenuBtn = document.getElementById("lvl1MenuBtn");
const pauseModal = document.getElementById("pauseModal");
const resumeBtn = document.getElementById("resumeBtn");
const pauseRestartBtn = document.getElementById("pauseRestartBtn");
const pauseMenuBtn = document.getElementById("pauseMenuBtn");
const gameOverModal = document.getElementById("gameOverModal");
const goScore = document.getElementById("goScore");
const goLevel = document.getElementById("goLevel");
const goMaxCombo = document.getElementById("goMaxCombo");
const goRestartBtn = document.getElementById("goRestartBtn");
const goMenuBtn = document.getElementById("goMenuBtn");

const TRACK_CONFIG = {
  lanes: 3,
  maxRoadWidth: 520,
  minRoadWidth: 300,
  roadWidthRatio: 0.46,
  curbWidth: 18,
  raceDistance: 12000, // logical distance to finish line
  baseSpeed: 420,      // px/sec when playing
  minSpeed: 220,
  maxSpeed: 680,
  menuSpeed: 180,      // gentle cruise speed on menu
};

const playerCar = {
  offsetX: 0,      // offset from track center (px)
  yRatio: 0.74,    // vertical screen position ratio
  vx: 0,           // lateral velocity
  angle: 0,        // current tilt angle (rad)
  targetAngle: 0,
  speed: TRACK_CONFIG.baseSpeed,
  steerInput: 0,   // -1, 0, 1 for visual wheel turn
  width: 48,
  height: 86,
};

const keys = {
  left: false,
  right: false,
  up: false,
  down: false,
  drift: false,
};

const driftMarks = [];
const obstacles = [];
const collisionState = {
  invulnTimer: 0,
  shakeTimer: 0,
  shakeIntensity: 0,
  spawnTimer: 1.2,
  hits: 0,
};

const envSwitch = {
  active: false,
  timer: 0,
  pulse: 0,
};

const resource = {
  energy: 100,
  maxEnergy: 100,
  depleted: false,
};
const driftState = {
  active: false,
  onBeat: false,
  duration: 0,
  successfulDrifts: 0,
  sparks: [],
  smoke: [],
};

const RHYTHM_CONFIG = {
  bpm: 120,
  perfectWindow: 0.14, // seconds from exact beat
  goodWindow: 0.24,
};

const rhythm = {
  beatInterval: 60 / RHYTHM_CONFIG.bpm,
  timer: 0,
  beatIndex: 0,
  beatPhase: 0,     // 0 -> 1 between beats
  beatPulse: 0,     // 1 -> 0 spike on each beat
  lastHitBeat: -1,  // prevent double-scoring same beat
  score: 0,
  bestScore: Number(localStorage.getItem("beatRacerBestScore") || 0),
  combo: 0,
  maxCombo: 0,
  multiplier: 1,
  feedbackText: "",
  feedbackColor: "#00f0ff",
  feedbackTimer: 0,
  perfFlash: 0,     // >0 cyan boost flash, <0 red slowdown flash
  audioCtx: null,
};

const gameState = {
  mode: "menu", // "menu" | "playing" | "finished"
  soundEnabled: true,
  scrollY: 0,
  distance: 0,
  elapsedTime: 0,
  level: 1,
  level1Cleared: false,
  level2Unlocked: localStorage.getItem("beatRacerLevel2Unlocked") === "true",
  time: 0,
  stars: [],
  scenery: [],
  speedLines: [],
};

function initAtmosphere() {
  gameState.stars = [];
  for (let i = 0; i < 60; i++) {
    gameState.stars.push({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 1.8 + 0.6,
      alpha: Math.random() * 0.6 + 0.25,
      twinkle: Math.random() * Math.PI * 2,
    });
  }

  gameState.scenery = [];
  const types = ["tree", "lamp", "pylon", "building"];
  for (let i = 0; i < 28; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    gameState.scenery.push({
      side,
      offset: 44 + Math.random() * 160,
      y: Math.random() * 1400,
      type: types[i % types.length],
      scale: 0.8 + Math.random() * 0.55,
      hue: Math.random() > 0.5 ? "#00f0ff" : "#ff2a85",
    });
  }

  gameState.speedLines = [];
  for (let i = 0; i < 22; i++) {
    gameState.speedLines.push({
      x: Math.random(),
      y: Math.random() * 1200,
      len: 40 + Math.random() * 90,
      alpha: 0.08 + Math.random() * 0.18,
    });
  }
}

function getTrackBounds() {
  const w = canvas.width;
  const roadWidth = Math.max(
    TRACK_CONFIG.minRoadWidth,
    Math.min(TRACK_CONFIG.maxRoadWidth, w * TRACK_CONFIG.roadWidthRatio)
  );
  const left = (w - roadWidth) / 2;
  const right = left + roadWidth;
  const laneWidth = roadWidth / TRACK_CONFIG.lanes;
  return { left, right, roadWidth, laneWidth };
}

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function showMenu() {
  gameState.mode = "menu";
  mainMenu.classList.remove("hidden");
  instructionsModal.classList.add("hidden");
  finishModal.classList.add("hidden");
  level1Modal.classList.add("hidden");
  pauseModal.classList.add("hidden");
  gameOverModal.classList.add("hidden");
  touchControls.classList.add("hidden");
}

function togglePause() {
  if (gameState.mode === "playing") {
    gameState.mode = "paused";
    pauseModal.classList.remove("hidden");
    touchControls.classList.add("hidden");
  } else if (gameState.mode === "paused") {
    gameState.mode = "playing";
    pauseModal.classList.add("hidden");
    touchControls.classList.remove("hidden");
  }
}

function triggerGameOver() {
  gameState.mode = "gameover";
  goScore.textContent = String(rhythm.score);
  goLevel.textContent = String(gameState.level);
  goMaxCombo.textContent = `${rhythm.maxCombo}x`;
  touchControls.classList.add("hidden");
  gameOverModal.classList.remove("hidden");
}

function showLevel1Victory() {
  gameState.mode = "level1_complete";
  gameState.level1Cleared = true;
  const scoreOk = rhythm.score >= 300;
  const driftOk = driftState.successfulDrifts >= 1;
  const passed = scoreOk && driftOk;

  if (passed) {
    gameState.level2Unlocked = true;
    try {
      localStorage.setItem("beatRacerLevel2Unlocked", "true");
    } catch (_) {}
  }

  lvl1Score.textContent = `${rhythm.score} / 300 ${scoreOk ? "✓" : "✗"}`;
  lvl1Drifts.textContent = `${driftState.successfulDrifts} / 1 ${driftOk ? "✓" : "✗"}`;
  lvl1UnlockStatus.textContent = passed ? "LEVEL 2 UNLOCKED!" : "TRY AGAIN FOR OBJECTIVES";
  continueLvl2Btn.textContent = passed ? "Start Level 2" : "Continue Anyway";

  touchControls.classList.add("hidden");
  level1Modal.classList.remove("hidden");
}

function continueToLevel2() {
  gameState.mode = "playing";
  gameState.level = 2;
  rhythm.beatInterval = 60 / 132;
  level1Modal.classList.add("hidden");
  touchControls.classList.remove("hidden");
}

function finishRace() {
  gameState.mode = "finished";
  touchControls.classList.add("hidden");
  if (rhythm.score > rhythm.bestScore) {
    rhythm.bestScore = rhythm.score;
    try {
      localStorage.setItem("beatRacerBestScore", String(rhythm.bestScore));
    } catch (_) {}
  }
  statScore.textContent = String(rhythm.score);
  statBest.textContent = String(rhythm.bestScore);
  statMaxCombo.textContent = `${rhythm.maxCombo}x`;
  statDrifts.textContent = String(driftState.successfulDrifts);
  statHits.textContent = String(collisionState.hits);
  finishModal.classList.remove("hidden");
}

function startGame() {
  gameState.mode = "playing";
  gameState.distance = 0;
  gameState.elapsedTime = 0;
  gameState.level = 1;
  gameState.level1Cleared = false;
  gameState.scrollY = 0;
  playerCar.offsetX = 0;
  playerCar.vx = 0;
  playerCar.angle = 0;
  playerCar.speed = TRACK_CONFIG.baseSpeed;
  driftMarks.length = 0;
  driftState.active = false;
  driftState.onBeat = false;
  driftState.duration = 0;
  driftState.successfulDrifts = 0;
  driftState.sparks.length = 0;
  driftState.smoke.length = 0;
  obstacles.length = 0;
  collisionState.invulnTimer = 0;
  collisionState.shakeTimer = 0;
  collisionState.shakeIntensity = 0;
  collisionState.spawnTimer = 1.2;
  collisionState.hits = 0;
  envSwitch.active = false;
  envSwitch.timer = 0;
  envSwitch.pulse = 0;
  resource.energy = 100;
  resource.depleted = false;

  // Reset rhythm state
  rhythm.beatInterval = 60 / RHYTHM_CONFIG.bpm;
  rhythm.timer = 0;
  rhythm.beatIndex = 0;
  rhythm.beatPhase = 0;
  rhythm.beatPulse = 1;
  rhythm.lastHitBeat = -1;
  rhythm.score = 0;
  rhythm.combo = 0;
  rhythm.maxCombo = 0;
  rhythm.multiplier = 1;
  rhythm.feedbackText = "";
  rhythm.feedbackTimer = 0;

  if (!rhythm.audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    rhythm.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (rhythm.audioCtx && rhythm.audioCtx.state === "suspended") {
    rhythm.audioCtx.resume();
  }

  mainMenu.classList.add("hidden");
  instructionsModal.classList.add("hidden");
  finishModal.classList.add("hidden");
  level1Modal.classList.add("hidden");
  pauseModal.classList.add("hidden");
  gameOverModal.classList.add("hidden");
  touchControls.classList.remove("hidden");
}

function playBeatKick() {
  if (!gameState.soundEnabled || !rhythm.audioCtx) return;
  const now = rhythm.audioCtx.currentTime;

  // Kick drum
  const osc = rhythm.audioCtx.createOscillator();
  const gain = rhythm.audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  osc.connect(gain);
  gain.connect(rhythm.audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.13);

  // Synthwave bass note synced to beat (shifts key per level)
  const bassNotesLvl1 = [55, 55, 65.41, 73.42]; // A1, A1, C2, D2
  const bassNotesLvl2 = [65.41, 65.41, 73.42, 82.41]; // C2, C2, D2, E2
  const bassNotesLvl3 = [73.42, 87.31, 82.41, 98.0]; // D2, F2, E2, G2
  const notes = gameState.level === 1 ? bassNotesLvl1 : gameState.level === 2 ? bassNotesLvl2 : bassNotesLvl3;
  const freq = notes[rhythm.beatIndex % notes.length];

  const bass = rhythm.audioCtx.createOscillator();
  const bassGain = rhythm.audioCtx.createGain();
  bass.type = "sawtooth";
  bass.frequency.setValueAtTime(freq, now);
  const filter = rhythm.audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(envSwitch.active ? 520 : 280, now);
  bassGain.gain.setValueAtTime(0.075, now);
  bassGain.gain.exponentialRampToValueAtTime(0.001, now + rhythm.beatInterval * 0.85);
  bass.connect(filter);
  filter.connect(bassGain);
  bassGain.connect(rhythm.audioCtx.destination);
  bass.start(now);
  bass.stop(now + rhythm.beatInterval * 0.9);
}

function playSfx(type) {
  if (!gameState.soundEnabled || !rhythm.audioCtx) return;
  const now = rhythm.audioCtx.currentTime;
  const osc = rhythm.audioCtx.createOscillator();
  const gain = rhythm.audioCtx.createGain();
  osc.connect(gain);
  gain.connect(rhythm.audioCtx.destination);

  if (type === "perfect") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(523.25, now);
    osc.frequency.exponentialRampToValueAtTime(783.99, now + 0.12);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.start(now);
    osc.stop(now + 0.18);
  } else if (type === "good") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(440, now);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.12);
  } else if (type === "miss") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.14);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.start(now);
    osc.stop(now + 0.16);
  } else if (type === "collision") {
    osc.type = "square";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.2);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.start(now);
    osc.stop(now + 0.22);
  } else if (type === "drift") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.1);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

function triggerBeatAction() {
  if (gameState.mode !== "playing") return;

  // Distance to nearest beat in seconds
  const timeIntoBeat = rhythm.beatPhase * rhythm.beatInterval;
  const distToPrev = timeIntoBeat;
  const distToNext = rhythm.beatInterval - timeIntoBeat;
  const nearestBeat = distToPrev <= distToNext ? rhythm.beatIndex : rhythm.beatIndex + 1;
  const error = Math.min(distToPrev, distToNext);

  if (nearestBeat === rhythm.lastHitBeat) return;
  rhythm.lastHitBeat = nearestBeat;

  if (error <= RHYTHM_CONFIG.perfectWindow) {
    rhythm.combo += 1;
    rhythm.maxCombo = Math.max(rhythm.maxCombo, rhythm.combo);
    rhythm.multiplier = Math.min(4, 1 + Math.floor(rhythm.combo / 5));
    const pts = 100 * rhythm.multiplier;
    rhythm.score += pts;
    playerCar.speed = Math.min(TRACK_CONFIG.maxSpeed, playerCar.speed + 90);
    resource.energy = Math.min(resource.maxEnergy, resource.energy + 12);
    rhythm.perfFlash = 1;
    playSfx("perfect");
    rhythm.feedbackText = `PERFECT BOOST! +${pts}`;
    rhythm.feedbackColor = "#00f0ff";
  } else if (error <= RHYTHM_CONFIG.goodWindow) {
    rhythm.combo += 1;
    rhythm.maxCombo = Math.max(rhythm.maxCombo, rhythm.combo);
    rhythm.multiplier = Math.min(4, 1 + Math.floor(rhythm.combo / 5));
    const pts = 50 * rhythm.multiplier;
    rhythm.score += pts;
    playerCar.speed = Math.min(TRACK_CONFIG.maxSpeed, playerCar.speed + 45);
    rhythm.perfFlash = 0.65;
    playSfx("good");
    rhythm.feedbackText = `GOOD +${pts}`;
    rhythm.feedbackColor = "#9effdd";
  } else {
    rhythm.combo = 0;
    rhythm.multiplier = 1;
    playerCar.speed = Math.max(TRACK_CONFIG.minSpeed, playerCar.speed - 75);
    rhythm.perfFlash = -1;
    playSfx("miss");
    rhythm.feedbackText = "MISS -SPEED";
    rhythm.feedbackColor = "#ff4d7d";
  }
  rhythm.feedbackTimer = 0.65;
}

function openInstructions() {
  instructionsModal.classList.remove("hidden");
}

function closeInstructions() {
  instructionsModal.classList.add("hidden");
}

function toggleSound() {
  gameState.soundEnabled = !gameState.soundEnabled;
  soundBtn.setAttribute("aria-pressed", String(gameState.soundEnabled));
  soundBtn.classList.toggle("muted", !gameState.soundEnabled);
  soundIcon.textContent = gameState.soundEnabled ? "🔊" : "🔇";
  soundLabel.textContent = gameState.soundEnabled ? "Sound: ON" : "Sound: OFF";
}

function update(dt) {
  if (gameState.mode === "paused" || gameState.mode === "gameover" || gameState.mode === "level1_complete" || gameState.mode === "finished") {
    return;
  }
  gameState.time += dt;
  const bounds = getTrackBounds();

  let speed = TRACK_CONFIG.menuSpeed;
  if (gameState.mode === "playing") {
    // Advance rhythm beat clock
    rhythm.timer += dt;
    while (rhythm.timer >= rhythm.beatInterval) {
      rhythm.timer -= rhythm.beatInterval;
      rhythm.beatIndex += 1;
      rhythm.beatPulse = 1;
      playBeatKick();
    }
    rhythm.beatPhase = rhythm.timer / rhythm.beatInterval;
    rhythm.beatPulse = Math.max(0, rhythm.beatPulse - dt * 3.8);
    if (rhythm.feedbackTimer > 0) {
      rhythm.feedbackTimer = Math.max(0, rhythm.feedbackTimer - dt);
    }
    if (rhythm.perfFlash !== 0) {
      rhythm.perfFlash = Math.sign(rhythm.perfFlash) * Math.max(0, Math.abs(rhythm.perfFlash) - dt * 2.6);
    }
    if (collisionState.invulnTimer > 0) {
      collisionState.invulnTimer = Math.max(0, collisionState.invulnTimer - dt);
    }
    if (collisionState.shakeTimer > 0) {
      collisionState.shakeTimer = Math.max(0, collisionState.shakeTimer - dt);
    }
    if (envSwitch.active) {
      envSwitch.timer -= dt;
      envSwitch.pulse = Math.max(0, envSwitch.pulse - dt * 2.5);
      if (envSwitch.timer <= 0) {
        envSwitch.active = false;
        envSwitch.timer = 0;
      }
    }

    // Level 2+ strict energy resource management
    const useResource = gameState.level >= 2;
    const drainScale = envSwitch.active ? 0.5 : 1.0;
    const accel = 420;
    if (keys.up && (!useResource || resource.energy > 1)) {
      playerCar.speed = Math.min(TRACK_CONFIG.maxSpeed, playerCar.speed + accel * dt);
      if (useResource) {
        resource.energy = Math.max(0, resource.energy - 14 * drainScale * dt);
      }
    } else if (keys.down) {
      playerCar.speed = Math.max(TRACK_CONFIG.minSpeed, playerCar.speed - accel * dt);
    } else {
      // Gently ease back toward base cruising speed
      playerCar.speed += (TRACK_CONFIG.baseSpeed - playerCar.speed) * Math.min(1, dt * 2.5);
    }

    if (useResource) {
      if (keys.drift && Math.abs((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) > 0 && resource.energy > 1) {
        resource.energy = Math.max(0, resource.energy - 18 * drainScale * dt);
      } else if (!keys.up) {
        // Gentle passive recharge when not boosting/drifting
        resource.energy = Math.min(resource.maxEnergy, resource.energy + 5.5 * dt);
      }
      resource.depleted = resource.energy <= 1;
      if (resource.depleted) {
        playerCar.speed = Math.min(playerCar.speed, TRACK_CONFIG.minSpeed + 70);
      }
    }
    speed = playerCar.speed;

    // Lateral steering with smooth acceleration & damping
    const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    playerCar.steerInput = moveDir;
    const isDrifting = keys.drift && Math.abs(moveDir) > 0;
    const maxLateralSpeed = isDrifting ? 530 : 380;
    const response = isDrifting ? 6.5 : 11;
    const targetVx = moveDir * maxLateralSpeed;
    playerCar.vx += (targetVx - playerCar.vx) * Math.min(1, dt * response);
    playerCar.offsetX += playerCar.vx * dt;

    if (isDrifting) {
      if (!driftState.active) {
        driftState.active = true;
        driftState.duration = 0;
        const timeIntoBeat = rhythm.beatPhase * rhythm.beatInterval;
        const error = Math.min(timeIntoBeat, rhythm.beatInterval - timeIntoBeat);
        driftState.onBeat = error <= RHYTHM_CONFIG.goodWindow;
      }
      driftState.duration += dt;

      // Less speed scrub when drifting on the beat
      const scrub = driftState.onBeat ? 40 : 100;
      playerCar.speed = Math.max(TRACK_CONFIG.minSpeed, playerCar.speed - scrub * dt);

      const carX = bounds.left + bounds.roadWidth / 2 + playerCar.offsetX;
      const carY = canvas.height * playerCar.yRatio + playerCar.height * 0.34;
      driftMarks.push({ x: carX - 18, y: carY, alpha: 0.55 });
      driftMarks.push({ x: carX + 18, y: carY, alpha: 0.55 });
      if (driftMarks.length > 90) driftMarks.splice(0, 2);

      // Drift sparks & smoke animations
      if (Math.random() < 0.75) {
        driftState.sparks.push({
          x: carX + (Math.random() > 0.5 ? 18 : -18),
          y: carY,
          vx: -moveDir * (60 + Math.random() * 120) + (Math.random() - 0.5) * 40,
          vy: 140 + Math.random() * 120,
          life: 0.3 + Math.random() * 0.2,
          color: driftState.onBeat ? "#00f0ff" : "#ff2a85",
        });
      }
      if (Math.random() < 0.5) {
        driftState.smoke.push({
          x: carX + (Math.random() > 0.5 ? 18 : -18),
          y: carY + 4,
          r: 6 + Math.random() * 6,
          alpha: 0.38,
        });
      }
    } else if (driftState.active) {
      // Completing a meaningful drift counts as a successful drift action
      if (driftState.duration >= 0.22) {
        driftState.successfulDrifts += 1;
        const driftBonus = driftState.onBeat ? 150 : 75;
        rhythm.score += driftBonus;
        rhythm.feedbackText = driftState.onBeat
          ? `BEAT DRIFT! +${driftBonus}`
          : `DRIFT! +${driftBonus}`;
        rhythm.feedbackColor = driftState.onBeat ? "#00f0ff" : "#ff8cc0";
        rhythm.feedbackTimer = 0.65;
        if (driftState.onBeat) {
          playerCar.speed = Math.min(TRACK_CONFIG.maxSpeed, playerCar.speed + 60);
          rhythm.perfFlash = 0.8;
        }
      }
      driftState.active = false;
      driftState.duration = 0;
    }

    // Update sparks & smoke
    for (let i = driftState.sparks.length - 1; i >= 0; i--) {
      const sp = driftState.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.life <= 0) driftState.sparks.splice(i, 1);
    }
    for (let i = driftState.smoke.length - 1; i >= 0; i--) {
      const sm = driftState.smoke[i];
      sm.y += speed * dt * 0.65;
      sm.r += dt * 22;
      sm.alpha -= dt * 0.85;
      if (sm.alpha <= 0) driftState.smoke.splice(i, 1);
    }

    // Clamp car within road boundaries (with collision penalty on wall hit)
    const maxOffset = bounds.roadWidth / 2 - playerCar.width / 2 - 12;
    if (playerCar.offsetX < -maxOffset) {
      playerCar.offsetX = -maxOffset;
      if (Math.abs(playerCar.vx) > 90 && collisionState.invulnTimer <= 0) {
        applyCollisionPenalty(90, "WALL HIT!", 0.45, 7);
      }
      playerCar.vx = Math.abs(playerCar.vx) * 0.35;
    } else if (playerCar.offsetX > maxOffset) {
      playerCar.offsetX = maxOffset;
      if (Math.abs(playerCar.vx) > 90 && collisionState.invulnTimer <= 0) {
        applyCollisionPenalty(90, "WALL HIT!", 0.45, 7);
      }
      playerCar.vx = -Math.abs(playerCar.vx) * 0.35;
    }

    // Spawn & update track obstacles (more variety in Level 2+)
    collisionState.spawnTimer -= dt;
    if (collisionState.spawnTimer <= 0 && gameState.distance < TRACK_CONFIG.raceDistance - 800) {
      const lane = Math.floor(Math.random() * TRACK_CONFIG.lanes);
      const roll = Math.random();
      let type = roll > 0.45 ? "barrier" : "cone";
      if (gameState.level >= 2 && roll < 0.22) {
        type = "boost"; // dynamic road boost pad
      } else if (gameState.level >= 2 && roll < 0.34) {
        type = "switch"; // secondary environmental switch
      } else if (gameState.level >= 2 && roll > 0.78) {
        type = "sweeper"; // moving obstacle
      }
      obstacles.push({
        lane,
        offsetX: (lane + 0.5) / TRACK_CONFIG.lanes, // used by sweeper
        dir: Math.random() > 0.5 ? 1 : -1,
        y: -80,
        width: type === "boost" ? 68 : 58,
        height: type === "boost" ? 44 : 28,
        type,
        hit: false,
      });
      const levelRate = gameState.level === 1 ? 1.9 : gameState.level === 2 ? 1.35 : 1.0;
      collisionState.spawnTimer = levelRate + Math.random() * 0.55;
    }

    const carX = bounds.left + bounds.roadWidth / 2 + playerCar.offsetX;
    const carY = canvas.height * playerCar.yRatio;
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const ob = obstacles[i];
      ob.y += speed * dt;
      if (ob.type === "sweeper") {
        ob.offsetX += ob.dir * dt * 0.26;
        if (ob.offsetX < 0.16) { ob.offsetX = 0.16; ob.dir = 1; }
        if (ob.offsetX > 0.84) { ob.offsetX = 0.84; ob.dir = -1; }
      }
      const obX = ob.type === "sweeper"
        ? bounds.left + ob.offsetX * bounds.roadWidth
        : bounds.left + (ob.lane + 0.5) * bounds.laneWidth;

      if (!ob.hit) {
        const dx = Math.abs(carX - obX);
        const dy = Math.abs(carY - ob.y);
        if (dx < (playerCar.width + ob.width) * 0.42 && dy < (playerCar.height + ob.height) * 0.42) {
          if (ob.type === "boost") {
            ob.hit = true;
            playerCar.speed = Math.min(TRACK_CONFIG.maxSpeed, playerCar.speed + 110);
            resource.energy = Math.min(resource.maxEnergy, resource.energy + 20);
            resource.depleted = false;
            rhythm.score += 100 * (envSwitch.active ? 2 : 1);
            rhythm.perfFlash = 1;
            rhythm.feedbackText = "BOOST PAD! +ENERGY";
            rhythm.feedbackColor = "#00ffaa";
            rhythm.feedbackTimer = 0.65;
          } else if (ob.type === "switch") {
            ob.hit = true;
            const timeIntoBeat = rhythm.beatPhase * rhythm.beatInterval;
            const onBeat = Math.min(timeIntoBeat, rhythm.beatInterval - timeIntoBeat) <= RHYTHM_CONFIG.goodWindow;
            envSwitch.active = true;
            envSwitch.timer = onBeat ? 9 : 6;
            envSwitch.pulse = 1;
            resource.energy = Math.min(resource.maxEnergy, resource.energy + 30);
            resource.depleted = false;
            const pts = onBeat ? 200 : 100;
            rhythm.score += pts;
            playerCar.speed = Math.min(TRACK_CONFIG.maxSpeed, playerCar.speed + 70);
            rhythm.perfFlash = 1;
            rhythm.feedbackText = onBeat ? `OVERDRIVE! +${pts}` : `SWITCH ON +${pts}`;
            rhythm.feedbackColor = "#ffd166";
            rhythm.feedbackTimer = 0.85;
          } else if (collisionState.invulnTimer <= 0) {
            ob.hit = true;
            rhythm.score = Math.max(0, rhythm.score - 50);
            applyCollisionPenalty(130, "CRASH! -50", 0.9, 12);
          }
        }
      }

      if (ob.y > canvas.height + 100) {
        obstacles.splice(i, 1);
      }
    }

    // Check environmental objects near the road edge (pylons / lamps)
    if (Math.abs(playerCar.offsetX) > maxOffset - 8 && collisionState.invulnTimer <= 0) {
      for (const item of gameState.scenery) {
        if (item.type !== "lamp" && item.type !== "pylon") continue;
        const itemY = item.y - 100;
        const itemSide = item.side < 0 ? -1 : 1;
        const carSide = playerCar.offsetX < 0 ? -1 : 1;
        if (itemSide === carSide && Math.abs(itemY - carY) < 28) {
          applyCollisionPenalty(70, "GRAZE!", 0.4, 6);
          break;
        }
      }
    }

    // Smooth rotation based on lateral velocity (extra tilt when drifting)
    const maxTilt = isDrifting ? 0.38 : 0.24;
    playerCar.targetAngle = (playerCar.vx / maxLateralSpeed) * maxTilt;
    playerCar.angle += (playerCar.targetAngle - playerCar.angle) * Math.min(1, dt * 12);
  } else {
    playerCar.vx = 0;
    playerCar.angle *= 0.9;
  }

  for (let i = driftMarks.length - 1; i >= 0; i--) {
    driftMarks[i].y += speed * dt;
    driftMarks[i].alpha -= dt * 0.9;
    if (driftMarks[i].alpha <= 0 || driftMarks[i].y > canvas.height + 20) {
      driftMarks.splice(i, 1);
    }
  }

  gameState.scrollY += speed * dt;
  if (gameState.mode === "playing") {
    gameState.elapsedTime += dt;
    gameState.distance = Math.min(TRACK_CONFIG.raceDistance, gameState.distance + speed * dt);
    const prog = gameState.distance / TRACK_CONFIG.raceDistance;
    if (!gameState.level1Cleared && prog >= 0.34) {
      showLevel1Victory();
      return;
    }
    gameState.level = prog < 0.34 ? 1 : prog < 0.67 ? 2 : 3;
    if (gameState.level === 2) {
      rhythm.beatInterval = 60 / 132;
    } else if (gameState.level === 3) {
      rhythm.beatInterval = 60 / 144;
    }
    if (gameState.distance >= TRACK_CONFIG.raceDistance) {
      finishRace();
    }
  }

  const wrapH = canvas.height + 260;
  for (const item of gameState.scenery) {
    item.y += speed * dt * (item.type === "building" ? 0.65 : 1.0);
    if (item.y > wrapH) {
      item.y -= wrapH + 100;
      item.offset = 44 + Math.random() * 160;
    }
  }

  for (const line of gameState.speedLines) {
    line.y += speed * dt * 1.6;
    if (line.y > canvas.height + 120) {
      line.y = -line.len - Math.random() * 100;
      line.x = Math.random();
    }
  }
}

function drawOffRoadBackground(bounds) {
  const w = canvas.width;
  const h = canvas.height;

  // Deep night racing terrain gradient (shifts with level)
  const bgGrad = ctx.createLinearGradient(0, 0, w, 0);
  if (gameState.level === 2) {
    bgGrad.addColorStop(0, "#140924");
    bgGrad.addColorStop(0.3, "#21113b");
    bgGrad.addColorStop(0.5, "#2b1448");
    bgGrad.addColorStop(0.7, "#21113b");
    bgGrad.addColorStop(1, "#140924");
  } else if (gameState.level === 3) {
    bgGrad.addColorStop(0, "#1f0814");
    bgGrad.addColorStop(0.3, "#300d20");
    bgGrad.addColorStop(0.5, "#3b1026");
    bgGrad.addColorStop(0.7, "#300d20");
    bgGrad.addColorStop(1, "#1f0814");
  } else {
    bgGrad.addColorStop(0, "#090d1f");
    bgGrad.addColorStop(0.3, "#101633");
    bgGrad.addColorStop(0.5, "#151a38");
    bgGrad.addColorStop(0.7, "#101633");
    bgGrad.addColorStop(1, "#090d1f");
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle scrolling turf / grid stripes outside the track
  const stripeH = 64;
  const offset = gameState.scrollY % (stripeH * 2);
  ctx.fillStyle = "rgba(0, 240, 255, 0.025)";
  for (let y = offset - stripeH * 2; y < h; y += stripeH * 2) {
    ctx.fillRect(0, y, bounds.left, stripeH);
    ctx.fillRect(bounds.right, y, w - bounds.right, stripeH);
  }

  // Ambient stars / distant lights
  for (const star of gameState.stars) {
    const sx = star.x * w;
    if (sx > bounds.left - 24 && sx < bounds.right + 24) continue;
    const pulse = 0.7 + 0.3 * Math.sin(gameState.time * 2.5 + star.twinkle);
    ctx.fillStyle = `rgba(210, 235, 255, ${star.alpha * pulse})`;
    ctx.beginPath();
    ctx.arc(sx, star.y * h, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSceneryItem(item, bounds) {
  const x = item.side < 0 ? bounds.left - item.offset : bounds.right + item.offset;
  const y = item.y - 100;
  const s = item.scale;

  ctx.save();
  ctx.translate(x, y);

  if (item.type === "tree") {
    // Stylized top-down neon pine/palm bush
    ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
    ctx.beginPath();
    ctx.arc(6, 6, 20 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#10324a";
    ctx.beginPath();
    ctx.arc(0, 0, 19 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#184f6e";
    ctx.beginPath();
    ctx.arc(-2, -2, 12 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(0, 240, 255, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 19 * s, 0, Math.PI * 2);
    ctx.stroke();
  } else if (item.type === "lamp") {
    // Trackside light pole with warm/neon halo
    const poleX = item.side < 0 ? bounds.left - 34 : bounds.right + 34;
    ctx.restore();
    ctx.save();
    ctx.translate(poleX, y);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 48);
    glow.addColorStop(0, "rgba(0, 240, 255, 0.32)");
    glow.addColorStop(1, "rgba(0, 240, 255, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#2b3248";
    ctx.fillRect(-3, -3, 6, 6);
    ctx.fillStyle = "#e8fdff";
    ctx.beginPath();
    ctx.arc(item.side < 0 ? 10 : -10, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === "pylon") {
    // Glowing beat pylon
    const pulse = 0.6 + 0.4 * Math.sin(gameState.time * 6 + item.y * 0.02);
    ctx.fillStyle = "#1a1f36";
    ctx.fillRect(-8 * s, -8 * s, 16 * s, 16 * s);
    ctx.strokeStyle = item.hue;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 2;
    ctx.strokeRect(-8 * s, -8 * s, 16 * s, 16 * s);
  } else if (item.type === "building") {
    // Top-down rooftop block for night-city depth
    const bw = 54 * s;
    const bh = 86 * s;
    ctx.fillStyle = "rgba(0, 0, 0, 0.4)";
    ctx.fillRect(-bw / 2 + 8, -bh / 2 + 8, bw, bh);

    ctx.fillStyle = "#14182e";
    ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
    ctx.strokeStyle = "rgba(255, 42, 133, 0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(-bw / 2, -bh / 2, bw, bh);

    ctx.fillStyle = "rgba(0, 240, 255, 0.14)";
    ctx.fillRect(-bw / 2 + 8, -bh / 2 + 10, bw - 16, 10);
  }

  ctx.restore();
}

function drawTrack(bounds) {
  const h = canvas.height;
  const { left, right, roadWidth, laneWidth } = bounds;
  const curb = TRACK_CONFIG.curbWidth;

  // Guardrail outer shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
  ctx.fillRect(left - curb - 14, 0, roadWidth + (curb + 14) * 2, h);

  // Asphalt surface
  const roadGrad = ctx.createLinearGradient(left, 0, right, 0);
  roadGrad.addColorStop(0, "#1c2030");
  roadGrad.addColorStop(0.5, "#23283b");
  roadGrad.addColorStop(1, "#1c2030");
  ctx.fillStyle = roadGrad;
  ctx.fillRect(left, 0, roadWidth, h);

  // Subtle asphalt edge wear
  ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
  ctx.fillRect(left, 0, 14, h);
  ctx.fillRect(right - 14, 0, 14, h);

  // Shoulder white lines
  ctx.fillStyle = "rgba(245, 248, 255, 0.85)";
  ctx.fillRect(left + 6, 0, 4, h);
  ctx.fillRect(right - 10, 0, 4, h);

  // Dashed lane dividers
  const dashLen = 48;
  const gapLen = 48;
  const cycle = dashLen + gapLen;
  const dashOffset = gameState.scrollY % cycle;

  ctx.fillStyle = "rgba(0, 240, 255, 0.6)";
  for (let lane = 1; lane < TRACK_CONFIG.lanes; lane++) {
    const lx = left + lane * laneWidth;
    for (let y = dashOffset - cycle; y < h; y += cycle) {
      ctx.fillRect(lx - 2.5, y, 5, dashLen);
    }
  }

  // Rumble strip curbs (alternating neon pink & white)
  const segH = 38;
  const curbOffset = gameState.scrollY % (segH * 2);
  for (let y = curbOffset - segH * 2; y < h; y += segH) {
    const idx = Math.floor((y - curbOffset) / segH);
    ctx.fillStyle = idx % 2 === 0 ? "#ff2a85" : "#eef4ff";
    ctx.fillRect(left - curb, y, curb, segH);
    ctx.fillRect(right, y, curb, segH);
  }

  // Metallic guardrails
  ctx.fillStyle = "#48526e";
  ctx.fillRect(left - curb - 6, 0, 6, h);
  ctx.fillRect(right + curb, 0, 6, h);

  // Glowing neon rail trim
  const pulse = 0.55 + 0.35 * Math.sin(gameState.time * 5);
  ctx.fillStyle = `rgba(0, 240, 255, ${pulse})`;
  ctx.fillRect(left - curb - 2, 0, 2, h);
  ctx.fillRect(right + curb, 0, 2, h);
}

function drawCheckeredBanner(bounds, y, label, accentColor) {
  if (y < -120 || y > canvas.height + 120) return;

  const { left, right, roadWidth } = bounds;
  const rows = 2;
  const cols = 16;
  const cellW = roadWidth / cols;
  const cellH = 14;

  // Checkered strip
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? "#ffffff" : "#111320";
      ctx.fillRect(left + c * cellW, y + r * cellH, cellW, cellH);
    }
  }

  // Overhead gantry shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fillRect(left - 18, y + rows * cellH, roadWidth + 36, 10);

  // Gantry arch pillars & label
  ctx.fillStyle = "#181d33";
  ctx.fillRect(left - 24, y - 6, 20, rows * cellH + 12);
  ctx.fillRect(right + 4, y - 6, 20, rows * cellH + 12);

  ctx.save();
  ctx.fillStyle = "rgba(10, 12, 24, 0.9)";
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  const signW = 160;
  const signH = 26;
  const signX = left + (roadWidth - signW) / 2;
  const signY = y + (rows * cellH - signH) / 2;
  ctx.fillRect(signX, signY, signW, signH);
  ctx.strokeRect(signX, signY, signW, signH);

  ctx.fillStyle = accentColor;
  ctx.font = "bold 14px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, signX + signW / 2, signY + signH / 2 + 1);
  ctx.restore();
}

function drawStartAndFinishLines(bounds) {
  if (gameState.mode !== "playing") return;

  const baseAnchorY = canvas.height * 0.72;
  // Start line scrolls down and off-screen as distance increases
  const startLineY = baseAnchorY + gameState.distance;
  drawCheckeredBanner(bounds, startLineY, "START LINE", "#00f0ff");

  // Finish line approaches from the top as distance nears raceDistance
  const finishLineY = baseAnchorY - (TRACK_CONFIG.raceDistance - gameState.distance);
  drawCheckeredBanner(bounds, finishLineY, "FINISH LINE", "#ff2a85");
}

function drawAtmosphere(bounds) {
  const w = canvas.width;
  const h = canvas.height;

  // Subtle edge speed lines during gameplay
  if (gameState.mode === "playing") {
    ctx.strokeStyle = "rgba(0, 240, 255, 0.3)";
    ctx.lineWidth = 1.5;
    for (const line of gameState.speedLines) {
      const lx = line.x * w;
      if (lx > bounds.left - 40 && lx < bounds.right + 40) continue;
      ctx.globalAlpha = line.alpha;
      ctx.beginPath();
      ctx.moveTo(lx, line.y);
      ctx.lineTo(lx, line.y + line.len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Soft vignette for racing atmosphere (golden glow in Overdrive)
  if (envSwitch.active) {
    ctx.strokeStyle = `rgba(255, 209, 102, ${0.35 + 0.25 * Math.sin(gameState.time * 8)})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }
  const vig = ctx.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
  vig.addColorStop(0, "rgba(0, 0, 0, 0)");
  vig.addColorStop(1, "rgba(4, 5, 12, 0.58)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

function drawBeatIndicator() {
  if (gameState.mode !== "playing") return;

  const w = canvas.width;
  const h = canvas.height;
  const barW = Math.min(340, w - 40);
  const cx = w / 2;
  const cy = h - 38;

  ctx.save();
  ctx.fillStyle = "rgba(10, 12, 24, 0.82)";
  ctx.strokeStyle = `rgba(0, 240, 255, ${0.35 + rhythm.beatPulse * 0.6})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cx - barW / 2 - 14, cy - 18, barW + 28, 36, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fillRect(cx - barW / 2, cy - 2, barW, 4);

  const beatsToShow = 2;
  for (let i = 0; i < beatsToShow; i++) {
    const progress = (rhythm.beatPhase + (beatsToShow - 1 - i)) / beatsToShow;
    const dx = (1 - progress) * (barW / 2);
    const alpha = 0.35 + progress * 0.65;
    ctx.fillStyle = `rgba(255, 42, 133, ${alpha})`;

    for (const side of [-1, 1]) {
      const bx = cx + side * dx;
      ctx.beginPath();
      ctx.moveTo(bx, cy - 8);
      ctx.lineTo(bx + 6, cy);
      ctx.lineTo(bx, cy + 8);
      ctx.lineTo(bx - 6, cy);
      ctx.closePath();
      ctx.fill();
    }
  }

  const ringR = 10 + rhythm.beatPulse * 5;
  ctx.strokeStyle = "#00f0ff";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = `rgba(0, 240, 255, ${0.25 + rhythm.beatPulse * 0.55})`;
  ctx.fill();
  ctx.restore();
}

function drawBeatFeedback(bounds) {
  if (gameState.mode !== "playing" || rhythm.feedbackTimer <= 0) return;

  const alpha = Math.min(1, rhythm.feedbackTimer * 2);
  const rise = (0.65 - rhythm.feedbackTimer) * 45;
  const cx = bounds.left + bounds.roadWidth / 2 + playerCar.offsetX;
  const cy = canvas.height * playerCar.yRatio - 68 - rise;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = rhythm.feedbackColor;
  ctx.font = "900 20px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = rhythm.feedbackColor;
  ctx.shadowBlur = 12;
  ctx.fillText(rhythm.feedbackText, cx, cy);
  ctx.restore();
}

function drawPlayingHUD() {
  if (gameState.mode !== "playing") return;

  const progress = Math.min(1, gameState.distance / TRACK_CONFIG.raceDistance);
  const barW = 220;
  const barH = 10;
  const x = (canvas.width - barW) / 2;
  const y = 24;

  ctx.save();
  ctx.fillStyle = "rgba(10, 12, 24, 0.78)";
  ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.fillRect(x - 16, y - 14, barW + 32, 68);
  ctx.strokeRect(x - 16, y - 14, barW + 32, 68);

  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fillRect(x, y, barW, barH);

  const fillGrad = ctx.createLinearGradient(x, 0, x + barW, 0);
  fillGrad.addColorStop(0, "#00f0ff");
  fillGrad.addColorStop(1, "#ff2a85");
  ctx.fillStyle = fillGrad;
  ctx.fillRect(x, y, barW * progress, barH);

  const mins = Math.floor(gameState.elapsedTime / 60);
  const secs = Math.floor(gameState.elapsedTime % 60);
  const tenths = Math.floor((gameState.elapsedTime % 1) * 10);
  const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;

  ctx.fillStyle = "#eaf6ff";
  ctx.font = "bold 12px 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `LVL ${gameState.level}   •   ${timeStr}   •   ${RHYTHM_CONFIG.bpm} BPM`,
    canvas.width / 2,
    y + 24
  );

  ctx.fillStyle = "#00f0ff";
  ctx.font = "bold 13px 'Segoe UI', sans-serif";
  ctx.fillText(
    `SCORE: ${rhythm.score}   •   COMBO: ${rhythm.combo}x   •   DRIFTS: ${driftState.successfulDrifts}`,
    canvas.width / 2,
    y + 44
  );
  ctx.restore();

  // Live Score panel (top-left)
  const scW = 166;
  const scH = 74;
  const scX = 20;
  const scY = 20;

  ctx.save();
  ctx.fillStyle = "rgba(10, 12, 24, 0.8)";
  ctx.strokeStyle = "rgba(255, 42, 133, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.fillRect(scX, scY, scW, scH);
  ctx.strokeRect(scX, scY, scW, scH);

  ctx.fillStyle = "rgba(234, 246, 255, 0.65)";
  ctx.font = "bold 10px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("TOTAL SCORE", scX + 12, scY + 16);

  ctx.fillStyle = "#00f0ff";
  ctx.font = "900 22px 'Segoe UI', sans-serif";
  ctx.fillText(`${rhythm.score}`, scX + 12, scY + 40);

  ctx.fillStyle = "#ff8cc0";
  ctx.font = "bold 11px 'Segoe UI', sans-serif";
  ctx.fillText(`${rhythm.multiplier}x MULT  •  BEST ${Math.max(rhythm.bestScore, rhythm.score)}`, scX + 12, scY + 60);
  ctx.restore();

  // Live Speedometer panel (top-right)
  const kmh = Math.round(playerCar.speed * 0.42);
  const speedRatio = Math.max(
    0,
    Math.min(1, (playerCar.speed - TRACK_CONFIG.minSpeed) / (TRACK_CONFIG.maxSpeed - TRACK_CONFIG.minSpeed))
  );
  const spW = 148;
  const spH = 68;
  const spX = canvas.width - spW - 20;
  const spY = 20;
  const spBorder =
    rhythm.perfFlash > 0
      ? "rgba(0, 240, 255, 0.95)"
      : rhythm.perfFlash < 0
      ? "rgba(255, 77, 125, 0.95)"
      : "rgba(0, 240, 255, 0.4)";

  ctx.save();
  ctx.fillStyle = "rgba(10, 12, 24, 0.8)";
  ctx.strokeStyle = spBorder;
  ctx.lineWidth = 1.5;
  ctx.fillRect(spX, spY, spW, spH);
  ctx.strokeRect(spX, spY, spW, spH);

  ctx.fillStyle =
    rhythm.perfFlash < 0 ? "#ff4d7d" : speedRatio > 0.72 ? "#00f0ff" : "#eaf6ff";
  ctx.font = "900 24px 'Segoe UI', sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(`${kmh}`, spX + spW - 52, spY + 32);

  ctx.fillStyle = "rgba(234, 246, 255, 0.65)";
  ctx.font = "bold 11px 'Segoe UI', sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("KM/H", spX + spW - 46, spY + 30);

  // Speed bar
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  ctx.fillRect(spX + 12, spY + 48, spW - 24, 8);
  const spGrad = ctx.createLinearGradient(spX + 12, 0, spX + spW - 12, 0);
  spGrad.addColorStop(0, "#ff4d7d");
  spGrad.addColorStop(0.5, "#00ffaa");
  spGrad.addColorStop(1, "#00f0ff");
  ctx.fillStyle = spGrad;
  ctx.fillRect(spX + 12, spY + 48, (spW - 24) * speedRatio, 8);
  ctx.restore();

  // Level 2+ Energy Resource Cap Bar (below speedometer)
  if (gameState.level >= 2) {
    const enY = spY + spH + 10;
    const enRatio = Math.max(0, Math.min(1, resource.energy / resource.maxEnergy));
    ctx.save();
    ctx.fillStyle = "rgba(10, 12, 24, 0.8)";
    ctx.strokeStyle = resource.depleted ? "rgba(255, 77, 125, 0.9)" : "rgba(255, 209, 102, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(spX, enY, spW, 38);
    ctx.strokeRect(spX, enY, spW, 38);

    ctx.fillStyle = resource.depleted ? "#ff4d7d" : "#ffd166";
    ctx.font = "bold 10px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      resource.depleted ? "LOW ENERGY!" : `ENERGY ${Math.round(resource.energy)}/${resource.maxEnergy}`,
      spX + 12,
      enY + 14
    );

    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.fillRect(spX + 12, enY + 22, spW - 24, 7);
    ctx.fillStyle = resource.depleted ? "#ff4d7d" : "#ffd166";
    ctx.fillRect(spX + 12, enY + 22, (spW - 24) * enRatio, 7);
    ctx.restore();
  }
}

function drawPlayerCar(bounds) {
  if (gameState.mode !== "playing") return;

  const centerX = bounds.left + bounds.roadWidth / 2 + playerCar.offsetX;
  const bob = Math.sin(gameState.time * 18) * 1.1;
  const centerY = canvas.height * playerCar.yRatio + bob;
  const w = playerCar.width;
  const h = playerCar.height;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(playerCar.angle);

  // Soft headlight beams
  const beamGrad = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 - 150);
  beamGrad.addColorStop(0, "rgba(0, 240, 255, 0.28)");
  beamGrad.addColorStop(1, "rgba(0, 240, 255, 0)");
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.36, -h / 2 + 4);
  ctx.lineTo(-w * 0.95, -h / 2 - 150);
  ctx.lineTo(w * 0.95, -h / 2 - 150);
  ctx.lineTo(w * 0.36, -h / 2 + 4);
  ctx.closePath();
  ctx.fill();

  // Drop shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 4, -h / 2 + 6, w, h, 14);
  ctx.fill();

  // Exhaust flames (scaled with speed)
  const boostFactor = (playerCar.speed - TRACK_CONFIG.minSpeed) / (TRACK_CONFIG.maxSpeed - TRACK_CONFIG.minSpeed);
  const flameLen = 10 + boostFactor * 22 + Math.random() * 7;
  const flameGrad = ctx.createLinearGradient(0, h / 2, 0, h / 2 + flameLen);
  flameGrad.addColorStop(0, "#ffffff");
  flameGrad.addColorStop(0.35, "#00f0ff");
  flameGrad.addColorStop(1, "rgba(255, 42, 133, 0)");
  ctx.fillStyle = flameGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.28, h / 2 - 2);
  ctx.lineTo(-w * 0.2, h / 2 + flameLen);
  ctx.lineTo(-w * 0.12, h / 2 - 2);
  ctx.moveTo(w * 0.12, h / 2 - 2);
  ctx.lineTo(w * 0.2, h / 2 + flameLen);
  ctx.lineTo(w * 0.28, h / 2 - 2);
  ctx.fill();

  // Wheels (front wheels subtly turn with steering)
  ctx.fillStyle = "#0e111a";
  const wheelW = 8;
  const wheelH = 18;
  // Rear wheels
  ctx.fillRect(-w / 2 - 3, h * 0.14, wheelW, wheelH);
  ctx.fillRect(w / 2 - 5, h * 0.14, wheelW, wheelH);
  // Front wheels
  const wheelTurn = playerCar.steerInput * 0.22;
  for (const wx of [-w / 2 + 1, w / 2 - 1]) {
    ctx.save();
    ctx.translate(wx, -h * 0.26);
    ctx.rotate(wheelTurn);
    ctx.fillRect(-wheelW / 2, -wheelH / 2, wheelW, wheelH);
    ctx.restore();
  }

  // Main chassis
  const bodyGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  bodyGrad.addColorStop(0, "#0099c2");
  bodyGrad.addColorStop(0.5, "#00f0ff");
  bodyGrad.addColorStop(1, "#0099c2");
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 14);
  ctx.fill();

  // Center racing stripe
  ctx.fillStyle = "rgba(255, 42, 133, 0.9)";
  ctx.fillRect(-5, -h / 2 + 2, 10, h - 6);

  // Dark outline
  ctx.strokeStyle = "#092130";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 14);
  ctx.stroke();

  // Cockpit windshield & roof
  ctx.fillStyle = "#0e1729";
  ctx.beginPath();
  ctx.roundRect(-w * 0.34, -h * 0.18, w * 0.68, h * 0.42, 8);
  ctx.fill();

  // Windshield highlight
  ctx.fillStyle = "rgba(180, 245, 255, 0.35)";
  ctx.beginPath();
  ctx.moveTo(-w * 0.26, -h * 0.14);
  ctx.lineTo(w * 0.26, -h * 0.14);
  ctx.lineTo(w * 0.2, -h * 0.01);
  ctx.lineTo(-w * 0.2, -h * 0.01);
  ctx.closePath();
  ctx.fill();

  // Rear spoiler
  ctx.fillStyle = "#161b2e";
  ctx.beginPath();
  ctx.roundRect(-w * 0.54, h * 0.34, w * 1.08, 10, 4);
  ctx.fill();
  ctx.strokeStyle = "#ff2a85";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-w * 0.5, h * 0.36, w, 6);

  // Headlights
  ctx.fillStyle = "#f2feff";
  ctx.fillRect(-w * 0.38, -h / 2 + 2, 10, 5);
  ctx.fillRect(w * 0.38 - 10, -h / 2 + 2, 10, 5);

  // Taillights
  ctx.fillStyle = "#ff2a5f";
  ctx.fillRect(-w * 0.38, h / 2 - 5, 11, 4);
  ctx.fillRect(w * 0.38 - 11, h / 2 - 5, 11, 4);

  ctx.restore();
}

function drawDriftMarks() {
  for (const m of driftMarks) {
    ctx.fillStyle = `rgba(255, 42, 133, ${m.alpha})`;
    ctx.fillRect(m.x - 3, m.y - 6, 6, 12);
  }
  for (const sm of driftState.smoke) {
    ctx.fillStyle = `rgba(210, 225, 255, ${sm.alpha})`;
    ctx.beginPath();
    ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const sp of driftState.sparks) {
    ctx.fillStyle = sp.color;
    ctx.globalAlpha = Math.min(1, sp.life * 3);
    ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

function applyCollisionPenalty(speedLoss, label, invulnSec, shakePx) {
  playerCar.speed = Math.max(TRACK_CONFIG.minSpeed, playerCar.speed - speedLoss);
  rhythm.combo = 0;
  rhythm.perfFlash = -1;
  playSfx("collision");
  rhythm.feedbackText = label;
  rhythm.feedbackColor = "#ff4d7d";
  rhythm.feedbackTimer = 0.75;
  collisionState.invulnTimer = invulnSec;
  collisionState.shakeTimer = 0.25;
  collisionState.shakeIntensity = shakePx;
  collisionState.hits += 1;
  if (collisionState.hits >= 5) {
    triggerGameOver();
  }
}

function drawObstacles(bounds) {
  if (gameState.mode !== "playing") return;
  for (const ob of obstacles) {
    const x = ob.type === "sweeper"
      ? bounds.left + ob.offsetX * bounds.roadWidth
      : bounds.left + (ob.lane + 0.5) * bounds.laneWidth;
    const y = ob.y;
    ctx.save();
    ctx.translate(x, y);
    if (ob.hit) ctx.globalAlpha = 0.35;

    if (ob.type === "boost") {
      // Glowing green/cyan chevron boost pad
      ctx.fillStyle = "rgba(0, 255, 170, 0.16)";
      ctx.strokeStyle = "#00ffaa";
      ctx.lineWidth = 2;
      ctx.fillRect(-ob.width / 2, -ob.height / 2, ob.width, ob.height);
      ctx.strokeRect(-ob.width / 2, -ob.height / 2, ob.width, ob.height);
      ctx.beginPath();
      for (const cy of [-8, 8]) {
        ctx.moveTo(-18, cy + 6);
        ctx.lineTo(0, cy - 6);
        ctx.lineTo(18, cy + 6);
      }
      ctx.stroke();
    } else if (ob.type === "switch") {
      // Glowing golden environmental switch diamond
      ctx.fillStyle = "rgba(255, 209, 102, 0.22)";
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -ob.height * 0.65);
      ctx.lineTo(ob.width * 0.45, 0);
      ctx.lineTo(0, ob.height * 0.65);
      ctx.lineTo(-ob.width * 0.45, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff3cc";
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (ob.type === "sweeper") {
      // Moving amber hazard drone
      ctx.fillStyle = "#1b1428";
      ctx.strokeStyle = "#ffb830";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-ob.width / 2, -ob.height / 2, ob.width, ob.height, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffb830";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (ob.type === "barrier") {
      // Striped neon road barrier
      ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
      ctx.fillRect(-ob.width / 2 + 4, -ob.height / 2 + 5, ob.width, ob.height);

      ctx.fillStyle = "#1c1228";
      ctx.fillRect(-ob.width / 2, -ob.height / 2, ob.width, ob.height);

      ctx.fillStyle = "#ff2a5f";
      for (let sx = -ob.width / 2; sx < ob.width / 2; sx += 16) {
        ctx.fillRect(sx, -ob.height / 2, 8, ob.height);
      }

      ctx.strokeStyle = "#ff8ca8";
      ctx.lineWidth = 2;
      ctx.strokeRect(-ob.width / 2, -ob.height / 2, ob.width, ob.height);
    } else {
      // Glowing hazard cone cluster
      for (const ox of [-16, 0, 16]) {
        ctx.fillStyle = "#ff7a18";
        ctx.beginPath();
        ctx.arc(ox, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff5e6";
        ctx.beginPath();
        ctx.arc(ox, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawLevel1Guide() {
  if (gameState.mode !== "playing") return;

  const prog = gameState.distance / TRACK_CONFIG.raceDistance;
  let tip = "";
  if (gameState.level === 1) {
    if (prog < 0.09) {
      tip = "STAGE 1  •  WATCH THE BEAT BAR AT THE BOTTOM";
    } else if (prog < 0.19) {
      tip = "TIP: PRESS ▲ / W ON THE BEAT TO BOOST SPEED";
    } else if (prog < 0.27) {
      tip = "TIP: HOLD SPACE + ◀ / ▶ TO DRIFT ON BEAT";
    } else {
      tip = "CHALLENGE: DODGE BARRIERS & KEEP YOUR COMBO";
    }
  } else if (gameState.level === 2 && prog < 0.42) {
    tip = "LEVEL 2  •  HIT SWITCHES & MANAGE ENERGY (132 BPM)";
  } else if (gameState.level === 3 && prog < 0.74) {
    tip = "LEVEL 3  •  FINAL SPRINT OVERDRIVE (144 BPM)";
  } else {
    return;
  }

  ctx.save();
  ctx.font = "bold 13px 'Segoe UI', sans-serif";
  const textW = ctx.measureText(tip).width;
  const cx = canvas.width / 2;
  const cy = 112;
  const boxW = textW + 32;

  ctx.fillStyle = "rgba(10, 12, 24, 0.78)";
  ctx.strokeStyle = "rgba(0, 240, 255, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(cx - boxW / 2, cy - 16, boxW, 32, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#eaf6ff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(tip, cx, cy + 1);
  ctx.restore();
}

function draw() {
  const bounds = getTrackBounds();
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  if (collisionState.shakeTimer > 0) {
    const s = collisionState.shakeIntensity * (collisionState.shakeTimer / 0.25);
    ctx.translate((Math.random() - 0.5) * s * 2, (Math.random() - 0.5) * s * 2);
  }

  drawOffRoadBackground(bounds);
  for (const item of gameState.scenery) {
    drawSceneryItem(item, bounds);
  }
  drawTrack(bounds);
  drawDriftMarks();
  drawObstacles(bounds);
  drawStartAndFinishLines(bounds);
  drawPlayerCar(bounds);
  drawBeatFeedback(bounds);
  ctx.restore();

  drawAtmosphere(bounds);
  drawPlayingHUD();
  drawLevel1Guide();
  drawBeatIndicator();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

startBtn.addEventListener("click", startGame);
playAgainBtn.addEventListener("click", startGame);
finishMenuBtn.addEventListener("click", showMenu);
continueLvl2Btn.addEventListener("click", continueToLevel2);
lvl1MenuBtn.addEventListener("click", showMenu);
resumeBtn.addEventListener("click", togglePause);
pauseRestartBtn.addEventListener("click", startGame);
pauseMenuBtn.addEventListener("click", showMenu);
goRestartBtn.addEventListener("click", startGame);
goMenuBtn.addEventListener("click", showMenu);
instructionsBtn.addEventListener("click", openInstructions);
closeInstructionsBtn.addEventListener("click", closeInstructions);
soundBtn.addEventListener("click", toggleSound);

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!instructionsModal.classList.contains("hidden")) {
      closeInstructions();
    } else if (gameState.mode === "playing" || gameState.mode === "paused") {
      togglePause();
    }
  }
  if ((e.key === "p" || e.key === "P") && (gameState.mode === "playing" || gameState.mode === "paused")) {
    togglePause();
  }
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
    if (!keys.left) triggerBeatAction();
    keys.left = true;
  }
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
    if (!keys.right) triggerBeatAction();
    keys.right = true;
  }
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
    if (!keys.up) triggerBeatAction();
    keys.up = true;
  }
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.down = true;
  if (e.key === " " || e.key === "Shift") {
    if (!keys.drift) triggerBeatAction();
    keys.drift = true;
    if (e.key === " " && gameState.mode === "playing") e.preventDefault();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.up = false;
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") keys.down = false;
  if (e.key === " " || e.key === "Shift") keys.drift = false;
});

function bindTouchButton(el, keyName) {
  const activate = (e) => {
    e.preventDefault();
    keys[keyName] = true;
    el.classList.add("active");
  };
  const deactivate = (e) => {
    e.preventDefault();
    keys[keyName] = false;
    el.classList.remove("active");
  };
  el.addEventListener("pointerdown", activate);
  el.addEventListener("pointerup", deactivate);
  el.addEventListener("pointercancel", deactivate);
  el.addEventListener("pointerleave", deactivate);
}

bindTouchButton(btnLeft, "left");
bindTouchButton(btnRight, "right");
bindTouchButton(btnAccel, "up");
bindTouchButton(btnBrake, "down");
bindTouchButton(btnDrift, "drift");

window.addEventListener("resize", resizeCanvas);
initAtmosphere();
resizeCanvas();
requestAnimationFrame(loop);
