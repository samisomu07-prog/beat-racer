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

const gameState = {
  mode: "menu", // "menu" | "playing"
  soundEnabled: true,
  gridOffset: 0,
};

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

function showMenu() {
  gameState.mode = "menu";
  mainMenu.classList.remove("hidden");
  instructionsModal.classList.add("hidden");
}

function startGame() {
  gameState.mode = "playing";
  mainMenu.classList.add("hidden");
  instructionsModal.classList.add("hidden");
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

function drawBackground() {
  const w = canvas.width;
  const h = canvas.height;
  const horizonY = h * 0.42;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, "#070914");
  skyGrad.addColorStop(1, "#1e1040");
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, horizonY);

  const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  groundGrad.addColorStop(0, "#120c2b");
  groundGrad.addColorStop(1, "#070914");
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Subtle horizon glow
  ctx.save();
  ctx.strokeStyle = "rgba(255, 42, 133, 0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  ctx.lineTo(w, horizonY);
  ctx.stroke();

  // Animated perspective grid
  ctx.strokeStyle = "rgba(0, 240, 255, 0.22)";
  ctx.lineWidth = 1;

  const centerX = w / 2;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(centerX + i * 24, horizonY);
    ctx.lineTo(centerX + i * 160, h);
    ctx.stroke();
  }

  gameState.gridOffset = (gameState.gridOffset + 0.015) % 1;
  const lines = 12;
  for (let i = 0; i < lines; i++) {
    const t = ((i + gameState.gridOffset) / lines);
    const y = horizonY + Math.pow(t, 2.2) * (h - horizonY);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();

  if (gameState.mode === "playing") {
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 24px 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Game Started — Press Esc for Menu", canvas.width / 2, canvas.height * 0.28);
  }
}

function loop() {
  draw();
  requestAnimationFrame(loop);
}

startBtn.addEventListener("click", startGame);
instructionsBtn.addEventListener("click", openInstructions);
closeInstructionsBtn.addEventListener("click", closeInstructions);
soundBtn.addEventListener("click", toggleSound);

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (!instructionsModal.classList.contains("hidden")) {
      closeInstructions();
    } else if (gameState.mode === "playing") {
      showMenu();
    }
  }
});

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
loop();
