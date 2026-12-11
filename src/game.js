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

const pawns = {
  white: ["a2", "b2", "c2", "d2", "e2", "f2", "g2", "h2"],
  black: ["a7", "b7", "c7", "d7", "e7", "f7", "g7", "h7"],
};

for (const color of ["white", "black"]) {
  for (const cell of pawns[color]) {
    placePiece(color, "pawn", cell);
  }
}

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

let selected = null;
let turn = "white";

function EndMoveBtn() {
  turn = turn === "white" ? "black" : "white";
  flipBoard();
  updateTurnIndicator();
  clearSelection();
}

EndMoveBtn.addEventListener("click", EndMoveBtn);

board.addEventListener("click", (e) => {
  const square = e.target.closest(".square");
  if (!square) return;
  const cell = square.dataset.cell;
  const piece = getPieceAt(cell);

  if (selected && isLegalMove(selected.cell, cell, selected.color)) {
    movePiece(selected.cell, cell);

    return;
  }

  if (piece && piece.color === turn) {
    clearSelection();
    selected = { cell, color: piece.color };
    square.classList.add("selected");
    showHints(cell, piece.color);
    return;
  }

  clearSelection();
});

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

function movePiece(fromCell, toCell) {
  const img = getPieceAt(fromCell).el;
  const captured = getPieceAt(toCell);
  if (captured) captured.el.remove();
  board.querySelector(`[data-cell="${toCell}"]`).appendChild(img);
}

function isLegalMove(from, to, color) {
  const a = parseCell(from);
  const b = parseCell(to);
  const dir = color === "white" ? 1 : -1;
  const startRow = color === "white" ? 2 : 7;
  const target = getPieceAt(to);

  if (b.col === a.col && b.row === a.row + dir && !target) return true;

  const middle = cellName(a.col, a.row + dir);
  if (
    b.col === a.col &&
    a.row === startRow &&
    b.row === a.row + 2 * dir &&
    middle &&
    !getPieceAt(middle) &&
    !target
  ) {
    return true;
  }

  if (
    Math.abs(b.col - a.col) === 1 &&
    b.row === a.row + dir &&
    target &&
    target.color !== color
  ) {
    return true;
  }

  return false;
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

updateTurnIndicator();
