<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>House of Hazards</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: #14121d;
    color: #fff;
    font-family: system-ui, sans-serif;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100vh;
    user-select: none;
  }
  canvas {
    background: linear-gradient(180deg, #1f1b2e 0%, #2b2440 100%);
    border: 2px solid #e89015;
    border-radius: 10px;
    box-shadow: 0 20px 60px rgba(0,0,0,0.8);
    max-width: 96vw;
    max-height: 82vh;
  }
  #hud {
    width: 900px;
    max-width: 96vw;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    font-weight: 800;
    font-size: 1rem;
  }
  .p1 { color: #38f6ff; }
  .p2 { color: #ff4fd8; }
  #controls {
    margin-top: 8px;
    font-size: 0.82rem;
    color: #b8b5c8;
    text-align: center;
  }
</style>
</head>
<body>
<div id="hud">
  <span class="p1" id="s1">P1 (Blue): 0 / 5 Chores</span>
  <span style="color:#e89015;">HOUSE OF HAZARDS</span>
  <span class="p2" id="s2">P2 (Pink): 0 / 5 Chores</span>
</div>
<canvas id="game" width="900" height="500"></canvas>
<div id="controls">
  <b>P1:</b> A / D Move • W Jump • S Fire Toast Trap &nbsp;&nbsp;|&nbsp;&nbsp;
  <b>P2:</b> ← / → Move • ↑ Jump • ↓ Drop Chandelier &nbsp;&nbsp;|&nbsp;&nbsp;
  <b>R:</b> Restart
</div>

<script>
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const platforms = [
  { x: 0, y: 460, w: 900, h: 40 },
  { x: 70, y: 345, w: 240, h: 16 },
  { x: 590, y: 345, w: 240, h: 16 },
  { x: 310, y: 245, w: 280, h: 16 },
  { x: 90, y: 145, w: 220, h: 16 },
  { x: 590, y: 145, w: 220, h: 16 }
];

const keys = {};
window.addEventListener("keydown", e => {
  keys[e.code] = true;
  if (e.code === "KeyR") resetGame();
});
window.addEventListener("keyup", e => { keys[e.code] = false; });

let p1, p2, hazards, target, winner;

function spawnTarget() {
  const spots = [
    { x: 180, y: 310, label: "☕ Coffee" },
    { x: 710, y: 310, label: "📬 Mail" },
    { x: 450, y: 210, label: "🪴 Water Plant" },
    { x: 190, y: 110, label: "🍳 Breakfast" },
    { x: 700, y: 110, label: "🧹 Sweep" }
  ];
  target = spots[Math.floor(Math.random() * spots.length)];
}

function resetGame() {
  p1 = { x: 120, y: 400, vx: 0, vy: 0, w: 28, h: 42, color: "#38f6ff", score: 0, grounded: false, cd: 0, stun: 0 };
  p2 = { x: 750, y: 400, vx: 0, vy: 0, w: 28, h: 42, color: "#ff4fd8", score: 0, grounded: false, cd: 0, stun: 0 };
  hazards = [];
  winner = "";
  spawnTarget();
  updateHud();
}

function updateHud() {
  document.getElementById("s1").textContent = `P1 (Blue): ${p1.score} / 5 Chores`;
  document.getElementById("s2").textContent = `P2 (Pink): ${p2.score} / 5 Chores`;
}

function triggerTrap(owner) {
  if (owner.cd > 0) return;
  owner.cd = 55;
  if (owner === p1) {
    // Toaster launches flying toast across the room
    const dir = p2.x >= p1.x ? 1 : -1;
    hazards.push({ x: p1.x + 14, y: p1.y + 12, vx: dir * 8.5, vy: -2.2, r: 10, color: "#ffd166", owner: p1 });
  } else {
    // Chandelier drops onto P1's X position
    hazards.push({ x: p1.x + 14, y: 20, vx: 0, vy: 7.5, r: 14, color: "#ff5a5a", owner: p2 });
  }
}

function stepPlayer(p, left, right, jump, trap) {
  if (p.cd > 0) p.cd--;
  if (p.stun > 0) {
    p.stun--;
  } else {
    if (keys[left]) p.vx = -4.6;
    else if (keys[right]) p.vx = 4.6;
    else p.vx *= 0.78;

    if (keys[jump] && p.grounded) {
      p.vy = -11.8;
      p.grounded = false;
    }
    if (keys[trap]) triggerTrap(p);
  }

  p.vy += 0.55;
  p.x = Math.max(0, Math.min(canvas.width - p.w, p.x + p.vx));
  p.y += p.vy;
  p.grounded = false;

  for (const plat of platforms) {
    if (p.vy >= 0 && p.x + p.w > plat.x && p.x < plat.x + plat.w &&
        p.y + p.h >= plat.y && p.y + p.h - p.vy <= plat.y + 10) {
      p.y = plat.y - p.h;
      p.vy = 0;
      p.grounded = true;
    }
  }

  // Chore pickup
  if (Math.hypot((p.x + p.w / 2) - target.x, (p.y + p.h / 2) - target.y) < 34) {
    p.score++;
    updateHud();
    if (p.score >= 5) winner = p === p1 ? "PLAYER 1 (BLUE) WINS!" : "PLAYER 2 (PINK) WINS!";
    else spawnTarget();
  }
}

function loop() {
  requestAnimationFrame(loop);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Platforms
  ctx.fillStyle = "#3a3254";
  for (const plat of platforms) {
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
  }

  // Chore Target
  ctx.fillStyle = "#ffd166";
  ctx.beginPath();
  ctx.arc(target.x, target.y, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 13px system-ui";
  ctx.textAlign = "center";
  ctx.fillText(target.label, target.x, target.y - 24);

  if (!winner) {
    stepPlayer(p1, "KeyA", "KeyD", "KeyW", "KeyS");
    stepPlayer(p2, "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown");
  }

  // Hazards
  for (let i = hazards.length - 1; i >= 0; i--) {
    const h = hazards[i];
    h.x += h.vx;
    h.y += h.vy;
    h.vy += 0.15;

    ctx.fillStyle = h.color;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    ctx.fill();

    const victim = h.owner === p1 ? p2 : p1;
    if (Math.hypot(h.x - (victim.x + victim.w / 2), h.y - (victim.y + victim.h / 2)) < h.r + 18) {
      victim.stun = 55;
      victim.vy = -7;
      victim.vx = (victim.x > h.x ? 1 : -1) * 7;
      hazards.splice(i, 1);
      continue;
    }
    if (h.x < -30 || h.x > 930 || h.y > 530) hazards.splice(i, 1);
  }

  // Players
  for (const p of [p1, p2]) {
    ctx.fillStyle = p.stun > 0 ? "#ff9f1c" : p.color;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = "#14121d";
    ctx.fillRect(p.x + 6, p.y + 10, 5, 5);
    ctx.fillRect(p.x + 17, p.y + 10, 5, 5);
  }

  if (winner) {
    ctx.fillStyle = "rgba(0,0,0,0.75)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#e89015";
    ctx.font = "900 36px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(winner, canvas.width / 2, canvas.height / 2 - 10);
    ctx.fillStyle = "#fff";
    ctx.font = "600 18px system-ui";
    ctx.fillText("Press R to Play Again", canvas.width / 2, canvas.height / 2 + 28);
  }
}

resetGame();
loop();
</script>
</body>
</html>
