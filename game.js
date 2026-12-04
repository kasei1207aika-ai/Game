"use strict";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const coinCount = document.getElementById("coinCount");
const coinTotal = document.getElementById("coinTotal");
const lifeCount = document.getElementById("lifeCount");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startButton = document.getElementById("startButton");

const world = { width: 960, height: 540 };
const keys = {};
let mode = "title";
let lives = 3;
let coinsCollected = 0;
let level = 0;
let particles = [];
let cameraX = 0;

const player = {
  x: 70,
  y: 390,
  width: 34,
  height: 46,
  vx: 0,
  vy: 0,
  speed: 4.2,
  jumpPower: 13,
  grounded: false,
  facing: 1,
};

const levels = [
  {
    width: 960,
    spawn: { x: 70, y: 390 },
    platforms: [
      { x: 0, y: 470, w: 260, h: 70 },
      { x: 300, y: 470, w: 220, h: 70 },
      { x: 570, y: 470, w: 390, h: 70 },
      { x: 180, y: 365, w: 130, h: 24 },
      { x: 390, y: 330, w: 150, h: 24 },
      { x: 620, y: 280, w: 120, h: 24 },
    ],
    coins: [
      { x: 220, y: 330 }, { x: 430, y: 290 }, { x: 650, y: 240 },
      { x: 785, y: 430 }, { x: 330, y: 430 },
    ],
    enemies: [
      { x: 330, y: 438, w: 38, h: 32, min: 300, max: 490, vx: 1.2, alive: true },
      { x: 620, y: 438, w: 38, h: 32, min: 590, max: 850, vx: -1.1, alive: true },
    ],
    goal: { x: 885, y: 420, w: 38, h: 50 },
  },
  {
    width: 1080,
    spawn: { x: 60, y: 390 },
    platforms: [
      { x: 0, y: 470, w: 190, h: 70 },
      { x: 240, y: 470, w: 170, h: 70 },
      { x: 460, y: 470, w: 200, h: 70 },
      { x: 710, y: 470, w: 370, h: 70 },
      { x: 150, y: 360, w: 120, h: 24 },
      { x: 330, y: 300, w: 130, h: 24 },
      { x: 520, y: 245, w: 140, h: 24 },
      { x: 740, y: 330, w: 150, h: 24 },
    ],
    coins: [
      { x: 190, y: 320 }, { x: 375, y: 260 }, { x: 570, y: 205 },
      { x: 790, y: 290 }, { x: 940, y: 430 },
    ],
    enemies: [
      { x: 260, y: 438, w: 38, h: 32, min: 240, max: 390, vx: 1.3, alive: true },
      { x: 560, y: 438, w: 38, h: 32, min: 460, max: 640, vx: -1.2, alive: true },
      { x: 760, y: 298, w: 38, h: 32, min: 740, max: 850, vx: 1.1, alive: true },
    ],
    goal: { x: 1010, y: 420, w: 38, h: 50 },
  },
];

let current = levels[level];
coinTotal.textContent = current.coins.length;

function resetPlayer() {
  player.x = current.spawn.x;
  player.y = current.spawn.y;
  player.vx = 0;
  player.vy = 0;
  cameraX = 0;
}

function startGame() {
  lives = 3;
  level = 0;
  coinsCollected = 0;
  loadLevel();
  mode = "playing";
  overlay.classList.add("hidden");
  lifeCount.textContent = lives;
}

function loadLevel() {
  current = levels[level];
  coinsCollected = 0;
  current.coins.forEach((coin) => { coin.taken = false; });
  current.enemies.forEach((enemy) => { enemy.alive = true; });
  coinCount.textContent = "0";
  coinTotal.textContent = current.coins.length;
  resetPlayer();
}

function showOverlay(title, text, buttonText) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  startButton.textContent = buttonText;
  overlay.classList.remove("hidden");
}

function loseLife() {
  lives -= 1;
  lifeCount.textContent = lives;
  spawnParticles(player.x + player.width / 2, player.y + player.height / 2, "#ff6b77", 12);
  if (lives <= 0) {
    mode = "gameover";
    showOverlay("ゲームオーバー", "もう一度チャレンジしよう。", "もう一度プレイ");
  } else {
    resetPlayer();
  }
}

function completeLevel() {
  if (level < levels.length - 1) {
    level += 1;
    loadLevel();
    showOverlay(`ステージ ${level + 1}`, "次のステージへ進む。", "スタート");
    mode = "paused";
  } else {
    mode = "won";
    showOverlay("クリア！", "全ステージクリア、おめでとう！", "もう一度");
  }
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w &&
    a.x + a.width > b.x &&
    a.y < b.y + b.h &&
    a.y + a.height > b.y;
}

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    particles.push({
      x, y, color,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.8) * 7,
      life: 40,
    });
  }
}

function update() {
  if (mode !== "playing") return;

  if (keys.ArrowLeft || keys.KeyA) {
    player.vx = -player.speed;
    player.facing = -1;
  } else if (keys.ArrowRight || keys.KeyD) {
    player.vx = player.speed;
    player.facing = 1;
  } else {
    player.vx *= 0.72;
  }

  player.vy += 0.72;
  if (player.vy > 16) player.vy = 16;

  player.x += player.vx;
  player.x = Math.max(0, Math.min(current.width - player.width, player.x));
  resolvePlatforms("horizontal");

  player.y += player.vy;
  player.grounded = false;
  resolvePlatforms("vertical");

  if (player.y > world.height + 80) loseLife();

  current.coins.forEach((coin) => {
    if (coin.taken) return;
    const hit = {
      x: coin.x - 12, y: coin.y - 12,
      w: 24, h: 24,
    };
    if (rectsOverlap(player, hit)) {
      coin.taken = true;
      coinsCollected += 1;
      coinCount.textContent = coinsCollected;
      spawnParticles(coin.x, coin.y, "#ffd45c", 8);
    }
  });

  current.enemies.forEach((enemy) => {
    if (!enemy.alive) return;
    enemy.x += enemy.vx;
    if (enemy.x < enemy.min || enemy.x + enemy.w > enemy.max) enemy.vx *= -1;

    if (rectsOverlap(player, enemy)) {
      const stomp = player.vy > 1 && player.y + player.height - enemy.y < 22;
      if (stomp) {
        enemy.alive = false;
        player.vy = -9;
        spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, "#ff9e64", 10);
      } else {
        loseLife();
      }
    }
  });

  const goal = current.goal;
  if (rectsOverlap(player, goal) && coinsCollected === current.coins.length) {
    completeLevel();
  }

  particles.forEach((particle) => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += 0.25;
    particle.life -= 1;
  });
  particles = particles.filter((particle) => particle.life > 0);

  const targetCamera = player.x - world.width * 0.42;
  cameraX += (Math.max(0, Math.min(current.width - world.width, targetCamera)) - cameraX) * 0.1;
}

function resolvePlatforms(axis) {
  current.platforms.forEach((platform) => {
    if (!rectsOverlap(player, platform)) return;
    if (axis === "vertical") {
      if (player.vy >= 0) {
        player.y = platform.y - player.height;
        player.grounded = true;
      } else {
        player.y = platform.y + platform.h;
      }
      player.vy = 0;
    } else {
      if (player.vx > 0) player.x = platform.x - player.width;
      if (player.vx < 0) player.x = platform.x + platform.w;
    }
  });
}

function jump() {
  if (mode === "paused") {
    mode = "playing";
    overlay.classList.add("hidden");
  }
  if (mode === "playing" && player.grounded) {
    player.vy = -player.jumpPower;
    player.grounded = false;
  }
}

function draw() {
  ctx.clearRect(0, 0, world.width, world.height);

  const sky = ctx.createLinearGradient(0, 0, 0, world.height);
  sky.addColorStop(0, "#315a91");
  sky.addColorStop(0.65, "#79abd2");
  sky.addColorStop(1, "#a8cfde");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, world.width, world.height);

  ctx.fillStyle = "rgba(232, 247, 255, 0.72)";
  for (let i = 0; i < 7; i += 1) {
    const x = 100 + i * 150 - (cameraX * 0.12) % 150;
    const y = 80 + (i % 3) * 38;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.arc(x + 28, y - 8, 32, 0, Math.PI * 2);
    ctx.arc(x + 58, y, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(-cameraX, 0);

  ctx.fillStyle = "rgba(35, 79, 89, 0.45)";
  ctx.beginPath();
  ctx.moveTo(0, 470);
  for (let x = 0; x <= current.width; x += 180) {
    ctx.lineTo(x + 90, 360 - (x % 360) * 0.08);
  }
  ctx.lineTo(current.width, 540);
  ctx.closePath();
  ctx.fill();

  current.platforms.forEach((platform) => {
    ctx.fillStyle = "#263f48";
    ctx.fillRect(platform.x, platform.y, platform.w, platform.h);
    ctx.fillStyle = "#72a86b";
    ctx.fillRect(platform.x, platform.y, platform.w, 8);
    ctx.fillStyle = "#99c985";
    ctx.fillRect(platform.x, platform.y, platform.w, 3);
  });

  current.coins.forEach((coin) => {
    if (coin.taken) return;
    ctx.save();
    ctx.translate(coin.x, coin.y);
    ctx.rotate(performance.now() * 0.003);
    ctx.fillStyle = "#ffd45c";
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff0a3";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  current.enemies.forEach((enemy) => {
    if (!enemy.alive) return;
    ctx.fillStyle = "#6f3e54";
    ctx.beginPath();
    ctx.roundRect(enemy.x, enemy.y, enemy.w, enemy.h, 8);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(enemy.x + 8, enemy.y + 8, 7, 7);
    ctx.fillRect(enemy.x + 23, enemy.y + 8, 7, 7);
    ctx.fillStyle = "#253049";
    ctx.fillRect(enemy.x + (enemy.vx > 0 ? 12 : 9), enemy.y + 10, 3, 3);
    ctx.fillRect(enemy.x + (enemy.vx > 0 ? 27 : 24), enemy.y + 10, 3, 3);
  });

  const goal = current.goal;
  ctx.fillStyle = "#24344d";
  ctx.fillRect(goal.x + 15, goal.y - 15, 8, goal.h + 15);
  ctx.fillStyle = coinsCollected === current.coins.length ? "#65e0a3" : "#7f8da1";
  ctx.beginPath();
  ctx.moveTo(goal.x + 23, goal.y - 12);
  ctx.lineTo(goal.x + 55, goal.y);
  ctx.lineTo(goal.x + 23, goal.y + 12);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
  ctx.scale(player.facing, 1);
  ctx.fillStyle = "#eaf3ff";
  ctx.beginPath();
  ctx.roundRect(-17, -23, 34, 46, 8);
  ctx.fill();
  ctx.fillStyle = "#3d72af";
  ctx.fillRect(-17, 6, 34, 17);
  ctx.fillStyle = "#18243a";
  ctx.fillRect(-13, 20, 10, 5);
  ctx.fillRect(5, 20, 10, 5);
  ctx.fillStyle = "#ffd3b0";
  ctx.beginPath();
  ctx.arc(4, -10, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#18243a";
  ctx.fillRect(-2, -12, 3, 3);
  ctx.restore();

  particles.forEach((particle) => {
    ctx.globalAlpha = Math.min(1, particle.life / 20);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.restore();

  if (mode === "paused") {
    ctx.fillStyle = "rgba(8, 17, 31, 0.18)";
    ctx.fillRect(0, 0, world.width, world.height);
  }
}

function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(event.code)) {
    event.preventDefault();
  }
  keys[event.code] = true;
  if (event.code === "KeyR") startGame();
  if (event.code === "ArrowUp" || event.code === "KeyW" || event.code === "Space") jump();
});

window.addEventListener("keyup", (event) => {
  keys[event.code] = false;
});

function bindTouch(buttonId, keyCode, jumpControl = false) {
  const button = document.getElementById(buttonId);
  const press = (event) => {
    event.preventPrevent?.();
    event.preventDefault();
    if (jumpControl) jump();
    else keys[keyCode] = true;
  };
  const release = (event) => {
    event.preventDefault();
    if (!jumpControl) keys[keyCode] = false;
  };
  button.addEventListener("pointerdown", press);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("pointerleave", release);
}

bindTouch("leftButton", "ArrowLeft");
bindTouch("rightButton", "ArrowRight");
bindTouch("jumpButton", "", true);

startButton.addEventListener("click", () => {
  if (mode === "won" || mode === "gameover") startGame();
  else if (mode === "title") startGame();
  else if (mode === "paused") {
    mode = "playing";
    overlay.classList.add("hidden");
  }
});

gameLoop();
