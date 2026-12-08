const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const state = {
  level: 1,
  coins: 500,
  debt: 0,
  bet: 50,
  step: 0
};

const el = {
  level: document.getElementById("level"),
  coins: document.getElementById("coins"),
  debt: document.getElementById("debt"),
  bet: document.getElementById("bet"),
  status: document.getElementById("status")
};

function renderHUD() {
  el.level.textContent = state.level;
  el.coins.textContent = state.coins;
  el.debt.textContent = state.debt;
  el.bet.textContent = state.bet;
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(300, rect.width || window.innerWidth);
  canvas.height = Math.max(240, rect.height || window.innerHeight * 0.7);
  draw3DBoard();
}

function draw3DBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const cx = canvas.width / 2;
  const cy = canvas.height * 0.54;
  const size = Math.min(canvas.width, canvas.height) * 0.55;
  const cells = 8;
  const cell = size / cells;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.58);
  ctx.rotate(-Math.PI / 4);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = -size / 2 + c * cell;
      const y = -size / 2 + r * cell;
      const isDark = (r + c) % 2 === 1;

      ctx.fillStyle = isDark ? "#334155" : "#e2e8f0";
      ctx.fillRect(x, y, cell, cell);

      if (isDark && (r < 2 || r > 5)) {
        const px = x + cell / 2;
        const py = y + cell / 2;
        const radius = cell * 0.32;
        const shift = (r > 5 && state.step % 2 === 1 && r === 5 && c === 2) ? -cell * 0.4 : 0;

        ctx.beginPath();
        ctx.arc(px + shift, py + shift, radius, 0, Math.PI * 2);
        ctx.fillStyle = r < 2 ? "#ef4444" : "#38bdf8";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#0f172a";
        ctx.stroke();
      }
    }
  }

  ctx.restore();
}

document.getElementById("betBtn").addEventListener("click", () => {
  if (state.coins >= state.bet + 50) {
    state.bet += 50;
    el.status.textContent = `Stavka ${state.bet} tangaga oshirildi.`;
    renderHUD();
  } else {
    el.status.textContent = "Stavkani oshirish uchun tanga yetarli emas.";
  }
});

document.getElementById("loanBtn").addEventListener("click", () => {
  state.coins += 200;
  state.debt += 200;
  el.status.textContent = "200 tanga qarz olindi.";
  renderHUD();
});

document.getElementById("repayBtn").addEventListener("click", () => {
  if (state.debt >= 100 && state.coins >= 100) {
    state.debt -= 100;
    state.coins -= 100;
    el.status.textContent = "100 tanga qarz qaytarildi.";
  } else {
    el.status.textContent = "Qarzni to‘lash uchun qarz yoki tanga yetarli emas.";
  }
  renderHUD();
});

document.getElementById("moveBtn").addEventListener("click", () => {
  state.step += 1;
  const won = state.step % 2 === 0;

  if (won) {
    state.coins += state.bet;
    if (state.level < 100) state.level += 1;
    el.status.textContent = `Yurish bajarildi! +${state.bet} tanga yutdingiz. Bosqich: ${state.level}/100`;
  } else {
    state.coins = Math.max(0, state.coins - Math.min(state.bet, 25));
    el.status.textContent = "3D yurish amalga oshirildi. Keyingi yurishda bosqich yopiladi!";
  }

  renderHUD();
  draw3DBoard();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

window.addEventListener("resize", resize);
renderHUD();
resize();
