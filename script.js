const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const state = {
  level: 1,
  coins: 500,
  debt: 0,
  bet: 50,
  turn: "player", // "player" (ko'k) yoki "ai" (qizil)
  board: [],
  selected: null,
  validMoves: [],
  boardGeom: null
};

const el = {
  level: document.getElementById("level"),
  coins: document.getElementById("coins"),
  debt: document.getElementById("debt"),
  bet: document.getElementById("bet"),
  status: document.getElementById("status")
};

// 0: bo'sh, 1: ko'k (siz), 2: ko'k damka, 3: qizil (AI), 4: qizil damka
function initBoard() {
  const b = Array.from({ length: 8 }, () => Array(8).fill(0));
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = 3;
        else if (r > 4) b[r][c] = 1;
      }
    }
  }
  state.board = b;
  state.turn = "player";
  state.selected = null;
  state.validMoves = [];
}

function renderHUD() {
  if (el.level) el.level.textContent = state.level;
  if (el.coins) el.coins.textContent = state.coins;
  if (el.debt) el.debt.textContent = state.debt;
  if (el.bet) el.bet.textContent = state.bet;
}

function isPlayerPiece(val) {
  return val === 1 || val === 2;
}

function isAiPiece(val) {
  return val === 3 || val === 4;
}

function isKing(val) {
  return val === 2 || val === 4;
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function getMovesForPiece(r, c, board = state.board) {
  const piece = board[r][c];
  if (!piece) return [];

  const moves = [];
  const jumps = [];
  const isP = isPlayerPiece(piece);
  const dirs = isKing(piece)
    ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
    : isP
    ? [[-1, -1], [-1, 1]]
    : [[1, -1], [1, 1]];

  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    const jr = r + dr * 2;
    const jc = c + dc * 2;

    if (inBounds(jr, jc) && board[jr][jc] === 0 && inBounds(nr, nc) && board[nr][nc] !== 0) {
      const mid = board[nr][nc];
      if ((isP && isAiPiece(mid)) || (!isP && isPlayerPiece(mid))) {
        jumps.push({ r: jr, c: jc, capture: { r: nr, c: nc } });
      }
    }

    if (inBounds(nr, nc) && board[nr][nc] === 0) {
      moves.push({ r: nr, c: nc, capture: null });
    }
  }

  return jumps.length > 0 ? jumps : moves;
}

function getAllValidMoves(side, board = state.board) {
  const all = [];
  const hasAnyJump = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const val = board[r][c];
      if ((side === "player" && isPlayerPiece(val)) || (side === "ai" && isAiPiece(val))) {
        const ms = getMovesForPiece(r, c, board);
        for (const m of ms) {
          const item = { from: { r, c }, to: { r: m.r, c: m.c }, capture: m.capture };
          all.push(item);
          if (m.capture) hasAnyJump.push(item);
        }
      }
    }
  }

  return hasAnyJump.length > 0 ? hasAnyJump : all;
}

function applyMove(move) {
  const { from, to, capture } = move;
  let piece = state.board[from.r][from.c];
  state.board[from.r][from.c] = 0;
  if (capture) {
    state.board[capture.r][capture.c] = 0;
  }
  if (piece === 1 && to.r === 0) piece = 2;
  if (piece === 3 && to.r === 7) piece = 4;
  state.board[to.r][to.c] = piece;
}

function checkGameEnd() {
  let pCount = 0;
  let aCount = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (isPlayerPiece(state.board[r][c])) pCount++;
      if (isAiPiece(state.board[r][c])) aCount++;
    }
  }

  if (aCount === 0 || getAllValidMoves("ai").length === 0) {
    state.coins += state.bet;
    if (state.level < 100) state.level += 1;
    if (el.status) el.status.textContent = `G'alaba! +${state.bet} tanga. ${state.level}-bosqich!`;
    renderHUD();
    initBoard();
    draw3DBoard();
    return true;
  }

  if (pCount === 0 || getAllValidMoves("player").length === 0) {
    state.coins = Math.max(0, state.coins - state.bet);
    if (el.status) el.status.textContent = `Mag'lubiyat! -${state.bet} tanga. Qayta boshlandi.`;
    renderHUD();
    initBoard();
    draw3DBoard();
    return true;
  }

  return false;
}

function runAiTurn() {
  const moves = getAllValidMoves("ai");
  if (!moves.length) {
    checkGameEnd();
    return;
  }

  const captureMoves = moves.filter(m => m.capture);
  const pool = captureMoves.length > 0 ? captureMoves : moves;
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  applyMove(chosen);
  if (el.status) {
    el.status.textContent = chosen.capture
      ? "Raqib donangizni urdi! Endi sizning navbatingiz."
      : "Raqib yurdi. Endi sizning navbatingiz.";
  }
  state.turn = "player";
  state.selected = null;
  state.validMoves = [];
  draw3DBoard();
  checkGameEnd();
}

function boardToScreen(r, c, geom) {
  const lx = -geom.size / 2 + (c + 0.5) * geom.cell;
  const ly = -geom.size / 2 + (r + 0.5) * geom.cell;
  const cos = Math.cos(-Math.PI / 4);
  const sin = Math.sin(-Math.PI / 4);
  const rx = lx * cos - ly * sin;
  const ry = (lx * sin + ly * cos) * 0.58;
  return {
    x: geom.cx + rx,
    y: geom.cy + ry
  };
}

function draw3DBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const cx = canvas.width / 2;
  const cy = canvas.height * 0.54;
  const size = Math.min(canvas.width * 0.88, canvas.height * 0.82);
  const cells = 8;
  const cell = size / cells;

  const geom = { cx, cy, size, cells, cell };
  state.boardGeom = geom;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, 0.58);
  ctx.rotate(-Math.PI / 4);

  // 3D qalinlik effekti
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(-size / 2 + 8, -size / 2 + 12, size, size);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = -size / 2 + c * cell;
      const y = -size / 2 + r * cell;
      const isDark = (r + c) % 2 === 1;

      ctx.fillStyle = isDark ? "#334155" : "#e2e8f0";
      ctx.fillRect(x, y, cell, cell);

      const isSelected = state.selected && state.selected.r === r && state.selected.c === c;
      const isValidTarget = state.validMoves.some(m => m.r === r && m.c === c);

      if (isSelected) {
        ctx.fillStyle = "rgba(250, 204, 21, 0.55)";
        ctx.fillRect(x, y, cell, cell);
      } else if (isValidTarget) {
        ctx.fillStyle = "rgba(34, 197, 94, 0.55)";
        ctx.fillRect(x, y, cell, cell);
      }

      const piece = state.board[r][c];
      if (piece !== 0) {
        const px = x + cell / 2;
        const py = y + cell / 2;
        const radius = cell * 0.34;

        // Dona tagidagi soya (3D hajm)
        ctx.beginPath();
        ctx.arc(px + 2, py + 4, radius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(2, 6, 23, 0.55)";
        ctx.fill();

        // Dona
        ctx.beginPath();
        ctx.arc(px, py - 2, radius, 0, Math.PI * 2);
        ctx.fillStyle = isPlayerPiece(piece) ? "#38bdf8" : "#ef4444";
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#0f172a";
        ctx.stroke();

        // Damka belgisi
        if (isKing(piece)) {
          ctx.beginPath();
          ctx.arc(px, py - 2, radius * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = "#facc15";
          ctx.fill();
        }
      }
    }
  }

  ctx.restore();
}

function handleBoardTap(clientX, clientY) {
  if (state.turn !== "player" || !state.boardGeom) return;
  const rect = canvas.getBoundingClientRect();
  const sx = clientX - rect.left;
  const sy = clientY - rect.top;

  let bestCell = null;
  let bestDist = Infinity;
  const threshold = state.boardGeom.cell * 0.65;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const pt = boardToScreen(r, c, state.boardGeom);
      const d = Math.hypot(sx - pt.x, sy - pt.y);
      if (d < bestDist && d <= threshold) {
        bestDist = d;
        bestCell = { r, c };
      }
    }
  }

  if (!bestCell) return;

  const chosenMove = state.validMoves.find(m => m.r === bestCell.r && m.c === bestCell.c);
  if (chosenMove && state.selected) {
    applyMove({
      from: state.selected,
      to: { r: chosenMove.r, c: chosenMove.c },
      capture: chosenMove.capture
    });
    state.selected = null;
    state.validMoves = [];
    draw3DBoard();

    if (!checkGameEnd()) {
      state.turn = "ai";
      if (el.status) el.status.textContent = "Raqib yuryapti...";
      setTimeout(runAiTurn, 350);
    }
    return;
  }

  const val = state.board[bestCell.r][bestCell.c];
  if (isPlayerPiece(val)) {
    const allTurnMoves = getAllValidMoves("player");
    const mustJump = allTurnMoves.some(m => m.capture);
    let pieceMoves = getMovesForPiece(bestCell.r, bestCell.c);
    if (mustJump) {
      pieceMoves = pieceMoves.filter(m => m.capture);
    }

    state.selected = bestCell;
    state.validMoves = pieceMoves;
    if (el.status) {
      el.status.textContent = pieceMoves.length
        ? "Yashil katakni bosib yuring."
        : "Bu dona uchun hozir yurish yo'q.";
    }
    draw3DBoard();
  }
}

function resize() {
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(320, Math.floor(rect.width || window.innerWidth - 24));
  canvas.height = Math.max(320, Math.floor(rect.height || 420));
  draw3DBoard();
}

canvas.addEventListener("pointerdown", (e) => {
  handleBoardTap(e.clientX, e.clientY);
});

const betBtn = document.getElementById("betBtn");
if (betBtn) {
  betBtn.addEventListener("click", () => {
    if (state.coins >= state.bet + 50) {
      state.bet += 50;
      if (el.status) el.status.textContent = `Stavka ${state.bet} tangaga oshirildi.`;
      renderHUD();
    } else {
      if (el.status) el.status.textContent = "Stavkani oshirish uchun tanga yetarli emas.";
    }
  });
}

const loanBtn = document.getElementById("loanBtn");
if (loanBtn) {
  loanBtn.addEventListener("click", () => {
    state.coins += 200;
    state.debt += 200;
    if (el.status) el.status.textContent = "200 tanga qarz olindi.";
    renderHUD();
  });
}

const repayBtn = document.getElementById("repayBtn");
if (repayBtn) {
  repayBtn.addEventListener("click", () => {
    if (state.debt >= 100 && state.coins >= 100) {
      state.debt -= 100;
      state.coins -= 100;
      if (el.status) el.status.textContent = "100 tanga qarz qaytarildi.";
    } else {
      if (el.status) el.status.textContent = "Qarzni to'lash uchun kamida 100 tanga va qarz kerak.";
    }
    renderHUD();
  });
}

const moveBtn = document.getElementById("moveBtn");
if (moveBtn) {
  moveBtn.addEventListener("click", () => {
    if (state.turn !== "player") return;
    const moves = getAllValidMoves("player");
    if (!moves.length) {
      checkGameEnd();
      return;
    }
    const captureMoves = moves.filter(m => m.capture);
    const pool = captureMoves.length > 0 ? captureMoves : moves;
    const autoMove = pool[0];

    applyMove(autoMove);
    state.selected = null;
    state.validMoves = [];
    draw3DBoard();

    if (!checkGameEnd()) {
      state.turn = "ai";
      if (el.status) el.status.textContent = "Avto yurish bajarildi. Raqib yuryapti...";
      setTimeout(runAiTurn, 350);
    }
  });
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

window.addEventListener("resize", resize);
initBoard();
renderHUD();
resize();
