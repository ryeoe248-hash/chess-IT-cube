const board = document.querySelector(".board");

const turnIndicator = document.getElementById("turn-indicator");

for (let row = 0; row < 8; row++) {
  for (let col = 0; col < 8; col++) {
    const square = document.createElement("div");
    square.className = "square " + ((row + col) % 2 === 0 ? "light" : "dark");
    square.dataset.cell = `${"abcdefgh"[col]}${8 - row}`;
    board.appendChild(square);
  }
}

const pieces = {
  white: {
    rook: ["a1", "h1"],
    horse: ["b1", "g1"],
    elephant: ["c1", "f1"],
    queen: ["d1"],
    king: ["e1"],
    pawn: ["a2", "b2", "c2", "d2", "e2", "f2", "g2", "h2"],
  },
  black: {
    rook: ["a8", "h8"],
    horse: ["b8", "g8"],
    elephant: ["c8", "f8"],
    queen: ["d8"],
    king: ["e8"],
    pawn: ["a7", "b7", "c7", "d7", "e7", "f7", "g7", "h7"],
  },
};

for (const color of ["white", "black"]) {
  for (const type of Object.keys(pieces[color])) {
    for (const cell of pieces[color][type]) {
      placePiece(color, type, cell);
    }
  }
}

let selected = null;
let turn = "white";
let moved = false;
let gameOver = false;
let castlingBlocked = false;
let promotionPending = false;

function placePiece(color, type, cell) {
  const square = board.querySelector(`[data-cell="${cell}"]`);
  const img = document.createElement("img");
  img.src = `/img/${type}-${color}.png`;
  img.alt = `${color} ${type}`;
  img.className = "piece";
  img.dataset.piece = type;
  img.dataset.color = color;
  square.appendChild(img);
}

function getPieceAt(cell) {
  const square = board.querySelector(`[data-cell="${cell}"]`);
  const img = square.querySelector(".piece");
  return img
    ? { piece: img.dataset.piece, color: img.dataset.color, el: img }
    : null;
}

function parseCell(cell) {
  return { col: "abcdefgh".indexOf(cell[0]), row: Number(cell[1]) };
}

function cellName(col, row) {
  return col < 0 || col > 7 || row < 1 || row > 8
    ? null
    : `${"abcdefgh"[col]}${row}`;
}

function getMoves(from, color) {
  const piece = getPieceAt(from);
  if (!piece) return [];

  const type = piece.piece;
  const { col, row } = parseCell(from);
  const enemy = color === "white" ? "black" : "white";
  const moves = [];

  const ray = (dc, dr) => {
    for (let i = 1; i <= 8; i++) {
      const target = cellName(col + dc * i, row + dr * i);
      if (!target) break;
      const occupant = getPieceAt(target);
      if (!occupant) {
        moves.push(target);
      } else {
        if (occupant.color === enemy) moves.push(target);
        break;
      }
    }
  };

  const jump = (dc, dr) => {
    const target = cellName(col + dc, row + dr);
    if (!target) return;
    const occupant = getPieceAt(target);
    if (!occupant || occupant.color === enemy) moves.push(target);
  };

  if (type === "rook") {
    ray(1, 0);
    ray(-1, 0);
    ray(0, 1);
    ray(0, -1);
  }

  if (type === "elephant") {
    ray(1, 1);
    ray(1, -1);
    ray(-1, 1);
    ray(-1, -1);
  }

  if (type === "queen") {
    ray(1, 0);
    ray(-1, 0);
    ray(0, 1);
    ray(0, -1);
    ray(1, 1);
    ray(1, -1);
    ray(-1, 1);
    ray(-1, -1);
  }

  if (type === "horse") {
    jump(1, 2);
    jump(2, 1);
    jump(-1, 2);
    jump(-2, 1);
    jump(1, -2);
    jump(2, -1);
    jump(-1, -2);
    jump(-2, -1);
  }

  if (type === "king") {
    jump(1, 0);
    jump(-1, 0);
    jump(0, 1);
    jump(0, -1);
    jump(1, 1);
    jump(1, -1);
    jump(-1, 1);
    jump(-1, -1);

    if (!piece.el.dataset.moved && !castlingBlocked) {
      const homeRow = color === "white" ? 1 : 8;

      const tryCastle = (rookCol, emptyCols, kingPath) => {
        const rook = getPieceAt(cellName(rookCol, homeRow));
        if (!rook || rook.piece !== "rook" || rook.color !== color) return;
        if (rook.el.dataset.moved) return;

        for (const c of emptyCols) {
          if (getPieceAt(cellName(c, homeRow))) return;
        }

        castlingBlocked = true;
        const safe = kingPath.every(
          (c) => !isAttacked(cellName(c, homeRow), enemy),
        );
        castlingBlocked = false;

        if (safe) moves.push(cellName(kingPath[kingPath.length - 1], homeRow));
      };

      tryCastle(7, [5, 6], [4, 5, 6]);
      tryCastle(0, [3, 2, 1], [4, 3, 2]);
    }
  }

  if (type === "pawn") {
    const dir = color === "white" ? 1 : -1;
    const startRow = color === "white" ? 2 : 7;

    const ahead = cellName(col, row + dir);
    if (ahead && !getPieceAt(ahead)) {
      moves.push(ahead);
      const double = cellName(col, row + dir * 2);
      if (row === startRow && double && !getPieceAt(double)) moves.push(double);
    }

    for (const dc of [-1, 1]) {
      const target = cellName(col + dc, row + dir);
      if (!target) continue;
      const occupant = getPieceAt(target);
      if (occupant && occupant.color === enemy) moves.push(target);
    }
  }

  return moves;
}

function isLegalMove(from, to, color) {
  if (!getMoves(from, color).includes(to)) return false;

  const mover = getPieceAt(from);
  if (!mover) return false;

  const captured = getPieceAt(to);
  if (captured) captured.el.remove();
  board.querySelector(`[data-cell="${to}"]`).appendChild(mover.el);

  const inCheck = isCheck(color);

  board.querySelector(`[data-cell="${from}"]`).appendChild(mover.el);
  if (captured)
    board.querySelector(`[data-cell="${to}"]`).appendChild(captured.el);

  return !inCheck;
}

function findKing(color) {
  for (const square of board.querySelectorAll(".square")) {
    const p = getPieceAt(square.dataset.cell);
    if (p && p.piece === "king" && p.color === color) {
      return square.dataset.cell;
    }
  }
  return null;
}

function isAttacked(cell, byColor) {
  castlingBlocked = true;
  let result = false;
  for (const square of board.querySelectorAll(".square")) {
    const p = getPieceAt(square.dataset.cell);
    if (p && p.color === byColor) {
      if (getMoves(square.dataset.cell, byColor).includes(cell)) {
        result = true;
        break;
      }
    }
  }
  castlingBlocked = false;
  return result;
}

function isCheck(color) {
  const king = findKing(color);
  if (!king) return false;
  const enemy = color === "white" ? "black" : "white";
  return isAttacked(king, enemy);
}

function canEscapeCheck(color) {
  for (const square of board.querySelectorAll(".square")) {
    const p = getPieceAt(square.dataset.cell);
    if (!p || p.color !== color) continue;
    const from = square.dataset.cell;

    for (const to of getMoves(from, color)) {
      const mover = p.el;
      const captured = getPieceAt(to);

      if (captured) captured.el.remove();
      board.querySelector(`[data-cell="${to}"]`).appendChild(mover);

      const stillCheck = isCheck(color);

      board.querySelector(`[data-cell="${from}"]`).appendChild(mover);
      if (captured)
        board.querySelector(`[data-cell="${to}"]`).appendChild(captured.el);

      if (!stillCheck) return true;
    }
  }
  return false;
}

function movePiece(fromCell, toCell) {
  const mover = getPieceAt(fromCell);
  const img = mover.el;
  const captured = getPieceAt(toCell);
  if (captured) captured.el.remove();
  board.querySelector(`[data-cell="${toCell}"]`).appendChild(img);
  img.dataset.moved = "1";

  const a = parseCell(fromCell);
  const b = parseCell(toCell);
  if (mover.piece === "king" && Math.abs(b.col - a.col) === 2) {
    const homeRow = mover.color === "white" ? 1 : 8;
    const rookFromCol = b.col > a.col ? 7 : 0;
    const rookToCol = b.col > a.col ? 5 : 3;
    const rook = getPieceAt(cellName(rookFromCol, homeRow));
    if (rook) {
      board
        .querySelector(`[data-cell="${cellName(rookToCol, homeRow)}"]`)
        .appendChild(rook.el);
      rook.el.dataset.moved = "1";
    }
  }
}

function checkPromotion(cell, onDone) {
  const p = getPieceAt(cell);
  if (!p || p.piece !== "pawn") {
    onDone();
    return;
  }

  const row = Number(cell[1]);
  const isWhiteEnd = p.color === "white" && row === 8;
  const isBlackEnd = p.color === "black" && row === 1;
  if (!isWhiteEnd && !isBlackEnd) {
    onDone();
    return;
  }

  promotionPending = true;

  const menu = document.createElement("div");
  menu.className = "promotion";

  for (const type of ["queen", "rook", "elephant", "horse"]) {
    const btn = document.createElement("button");
    const img = document.createElement("img");
    img.src = `/img/${type}-${p.color}.png`;
    btn.appendChild(img);
    btn.addEventListener("click", () => {
      p.el.src = `/img/${type}-${p.color}.png`;
      p.el.dataset.piece = type;
      menu.remove();
      promotionPending = false;
      onDone();
    });
    menu.appendChild(btn);
  }

  document.body.appendChild(menu);
}

function clearSelection() {
  selected = null;
  board
    .querySelectorAll(".selected, .hint")
    .forEach((sq) => sq.classList.remove("selected", "hint"));
}

function showHints(fromCell, color) {
  for (const square of board.querySelectorAll(".square")) {
    if (isLegalMove(fromCell, square.dataset.cell, color)) {
      square.classList.add("hint");
    }
  }
}

function updateTurnIndicator() {
  const p1 = localStorage.getItem("player1") || "Игрок 1";
  const p2 = localStorage.getItem("player2") || "Игрок 2";
  turnIndicator.textContent = `Ход: ${turn === "white" ? p1 : p2}`;
}

function flipBoard() {
  board.classList.toggle("flipped");

  for (const coords of document.querySelectorAll(
    ".coords-left, .coords-bottom",
  )) {
    const spans = [...coords.children];
    spans.reverse().forEach((span) => coords.appendChild(span));
  }
}

board.addEventListener("click", (e) => {
  if (gameOver || promotionPending) return;
  const square = e.target.closest(".square");
  if (!square) return;
  const cell = square.dataset.cell;
  const piece = getPieceAt(cell);

  if (selected && !moved && isLegalMove(selected.cell, cell, selected.color)) {
    movePiece(selected.cell, cell);
    moved = true;
    clearSelection();

    checkPromotion(cell, () => {
      const losing = turn === "white" ? "black" : "white";
      if (isCheck(losing)) {
        if (!canEscapeCheck(losing)) {
          gameOver = true;
          const winner =
            turn === "white"
              ? localStorage.getItem("player1") || "Игрок 1"
              : localStorage.getItem("player2") || "Игрок 2";
          turnIndicator.textContent = `Мат! Победил ${winner}`;
        } else {
          turnIndicator.textContent = "Шах!";
        }
      }
    });
    return;
  }

  if (piece && piece.color === turn && !moved) {
    clearSelection();
    selected = { cell, color: piece.color };
    square.classList.add("selected");
    showHints(cell, piece.color);
    return;
  }

  clearSelection();
});

const EndMoveBtn = document.getElementById("End-Move");

EndMoveBtn.addEventListener("click", () => {
  if (gameOver) return;
  turn = turn === "white" ? "black" : "white";
  moved = false;
  flipBoard();
  updateTurnIndicator();
  clearSelection();
});

document.addEventListener("keydown", (e) => {
  if (gameOver || promotionPending) return;
  if ((e.key === "E", "e", "у", "У" || " ")) {
    e.preventDefault();
    turn = turn === "white" ? "black" : "white";
    moved = false;
    flipBoard();
    updateTurnIndicator();
    clearSelection();
  }
});

updateTurnIndicator();
