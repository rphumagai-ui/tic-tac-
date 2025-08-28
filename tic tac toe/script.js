/* Tic Tac Toe — Neon (Single Player with Minimax Bot + Two Players) */

(() => {
  const modeScreen = document.getElementById("mode-screen");
  const gameScreen = document.getElementById("game-screen");
  const btnSingle = document.getElementById("btn-single");
  const btnMulti = document.getElementById("btn-multi");
  const btnBack = document.getElementById("btn-back");
  const btnRestart = document.getElementById("btn-restart");
  const btnClearScore = document.getElementById("btn-clear-score");
  const modeLabel = document.getElementById("mode-label");
  const boardEl = document.getElementById("board");
  const cells = Array.from(document.querySelectorAll(".cell"));
  const turnIndicator = document.getElementById("turn-indicator");
  const overlay = document.getElementById("overlay");
  const resultTitle = document.getElementById("result-title");
  const resultSub = document.getElementById("result-sub");
  const btnPlayAgain = document.getElementById("btn-play-again");
  const btnChangeMode = document.getElementById("btn-change-mode");
  const scoreXEl = document.getElementById("score-x");
  const scoreOEl = document.getElementById("score-o");
  const scoreDEl = document.getElementById("score-d");

  const WIN_LINES = [
    [0,1,2],[3,4,5],[6,7,8], // rows
    [0,3,6],[1,4,7],[2,5,8], // cols
    [0,4,8],[2,4,6]          // diags
  ];

  const MODES = { SINGLE: "Single Player (vs Bot)", MULTI: "Two Players" };
  let mode = null;
  let board = Array(9).fill(null);
  let current = "X"; // X always starts
  let locked = false; // blocks input during bot move or after game over
  let scores = { X: 0, O: 0, D: 0 };

  // --- Navigation ---
  function showModeScreen() {
    modeScreen.classList.add("visible");
    gameScreen.classList.remove("visible");
    overlay.classList.remove("show");
  }

  function showGameScreen(selectedMode) {
    mode = selectedMode;
    modeLabel.textContent = selectedMode;
    modeScreen.classList.remove("visible");
    gameScreen.classList.add("visible");
    resetBoard();
  }

  btnSingle.addEventListener("click", () => showGameScreen(MODES.SINGLE));
  btnMulti.addEventListener("click", () => showGameScreen(MODES.MULTI));
  btnBack.addEventListener("click", showModeScreen);

  // --- Board interactions ---
  cells.forEach(cell => {
    cell.addEventListener("click", () => onCellClick(parseInt(cell.dataset.idx, 10)));
  });

  btnRestart.addEventListener("click", () => resetBoard());
  btnClearScore.addEventListener("click", () => {
    scores = { X: 0, O: 0, D: 0 };
    renderScores();
  });

  btnPlayAgain.addEventListener("click", () => {
    overlay.classList.remove("show");
    resetBoard();
  });

  btnChangeMode.addEventListener("click", () => {
    overlay.classList.remove("show");
    showModeScreen();
  });

  // --- Core game logic ---
  function resetBoard() {
    board = Array(9).fill(null);
    current = "X";
    locked = false;
    cells.forEach(c => {
      c.textContent = "";
      c.classList.remove("x", "o", "win");
      c.disabled = false;
    });
    updateTurnIndicator();
    if (mode === MODES.SINGLE && current === "O") botMove();
  }

  function onCellClick(idx) {
    if (locked || board[idx]) return;
    makeMove(idx, current);
    const result = evaluateBoard(board);
    if (result.done) return handleGameOver(result);

    // Bot turn in single-player
    if (mode === MODES.SINGLE) {
      locked = true;
      setTimeout(() => {
        botMove();
        const r2 = evaluateBoard(board);
        locked = false;
        if (r2.done) handleGameOver(r2);
      }, 280); // tiny delay for UX
    }
  }

  function makeMove(idx, player) {
    board[idx] = player;
    const cell = cells[idx];
    cell.textContent = player;
    cell.classList.add(player.toLowerCase());
    cell.disabled = true;
    current = player === "X" ? "O" : "X";
    updateTurnIndicator();
  }

  function updateTurnIndicator() {
    if (locked) return;
    turnIndicator.textContent = `${current} to move`;
  }

  function evaluateBoard(b) {
    // Check wins
    for (const [a,b1,c] of WIN_LINES) {
      if (b[a] && b[a] === b[b1] && b[a] === b[c]) {
        return { done: true, winner: b[a], line: [a,b1,c] };
      }
    }
    // Check draw
    if (b.every(x => x)) {
      return { done: true, winner: null };
    }
    return { done: false };
  }

  function highlightWin(line) {
    if (!line) return;
    line.forEach(i => cells[i].classList.add("win"));
  }

  function handleGameOver(result) {
    // Lock board
    cells.forEach(c => c.disabled = true);

    let title = "";
    let sub = "";

    if (result.winner) {
      highlightWin(result.line);
      if (mode === MODES.SINGLE) {
        const human = "X"; // human is X in single-player
        if (result.winner === human) {
          title = "You Win!";
          sub   = "Unstoppable energy ✨";
        } else {
          title = "You Lose!";
          sub   = "The bot played perfectly.";
        }
      } else {
        title = `${result.winner} Wins!`;
        sub   = "GG! Play another?";
      }
      scores[result.winner] += 1;
    } else {
      title = "Draw!";
      sub   = "Balanced as all things should be.";
      scores.D += 1;
    }

    renderScores();
    resultTitle.textContent = title;
    resultSub.textContent = sub;

    overlay.classList.add("show");
    overlay.setAttribute("aria-hidden", "false");
  }

  function renderScores() {
    scoreXEl.textContent = String(scores.X);
    scoreOEl.textContent = String(scores.O);
    scoreDEl.textContent = String(scores.D);
  }

  // --- Bot (Minimax, unbeatable) ---
  function botMove() {
    if (mode !== MODES.SINGLE) return;
    const bot = "O";
    const human = "X";

    // If first bot move and center empty, take center for speed.
    if (!board.some(Boolean) && board[4] === null) {
      makeMove(4, bot);
      return;
    }

    const best = minimax(board.slice(), bot, bot, human);
    makeMove(best.index, bot);
  }

  function availableMoves(b) {
    const res = [];
    for (let i=0; i<9; i++) if (!b[i]) res.push(i);
    return res;
  }

  function minimax(b, player, bot, human) {
    const evalRes = evaluateBoard(b);
    if (evalRes.done) {
      if (evalRes.winner === bot)   return { score: 10 };
      if (evalRes.winner === human) return { score: -10 };
      return { score: 0 };
    }

    const moves = [];
    for (const idx of availableMoves(b)) {
      b[idx] = player;
      const next = minimax(b, player === "X" ? "O" : "X", bot, human);
      moves.push({ index: idx, score: next.score });
      b[idx] = null;
    }

    // Choose max for bot, min for human
    if (player === bot) {
      let bestScore = -Infinity, bestMove = moves[0];
      for (const m of moves) if (m.score > bestScore) { bestScore = m.score; bestMove = m; }
      return bestMove;
    } else {
      let bestScore = Infinity, bestMove = moves[0];
      for (const m of moves) if (m.score < bestScore) { bestScore = m.score; bestMove = m; }
      return bestMove;
    }
  }

  // Keyboard accessibility (1-9 keys)
  window.addEventListener("keydown", (e) => {
    if (!gameScreen.classList.contains("visible")) return;
    const map = { "1":0,"2":1,"3":2,"4":3,"5":4,"6":5,"7":6,"8":7,"9":8 };
    if (map[e.key] !== undefined) onCellClick(map[e.key]);
  });

})();
