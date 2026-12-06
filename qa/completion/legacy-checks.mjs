// qa/completion/legacy-checks.ts
import assert from "node:assert/strict";

// ui_chess/src/games/go/utils/liberties.ts
function getGroup(board, r, c, externalVisited) {
  const color = board[r][c];
  if (!color) return { stones: [], liberties: 0 };
  const visited = externalVisited ?? /* @__PURE__ */ new Set();
  const liberties = /* @__PURE__ */ new Set();
  const stack = [[r, c]];
  const stones = [];
  while (stack.length) {
    const [x, y] = stack.pop();
    const k = `${x},${y}`;
    if (visited.has(k)) continue;
    visited.add(k);
    stones.push([x, y]);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= board.length || ny >= board[0].length) continue;
      if (!board[nx]?.[ny]) {
        liberties.add(`${nx},${ny}`);
      } else if (board[nx][ny] === color) {
        stack.push([nx, ny]);
      }
    }
  }
  return { stones, liberties: liberties.size };
}
function removeDeadGroups(board, color) {
  const size = board.length;
  const next = board.map((r) => [...r]);
  const visited = /* @__PURE__ */ new Set();
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (next[r][c] !== color) continue;
      const key = `${r},${c}`;
      if (visited.has(key)) continue;
      const g = getGroup(next, r, c, visited);
      if (g.liberties === 0) {
        for (const [gr, gc] of g.stones) {
          next[gr][gc] = null;
        }
      }
    }
  }
  return next;
}

// ui_chess/src/games/go/utils/rules.ts
function opposite(s) {
  return s === "black" ? "white" : "black";
}

// ui_chess/src/games/go/utils/goPlay.ts
function playMove(board, r, c, color) {
  if (board[r][c] !== null) return null;
  const next = board.map((row) => [...row]);
  next[r][c] = color;
  const enemy = opposite(color);
  const beforeKey = JSON.stringify(next);
  const after = removeDeadGroups(next, enemy);
  const afterKey = JSON.stringify(after);
  const captured = beforeKey !== afterKey;
  const group = getGroup(after, r, c);
  if (!group || group.liberties === 0) {
    return null;
  }
  return {
    board: after,
    captured
  };
}

// ui_chess/src/games/go/utils/boardKey.ts
function boardToKey(board) {
  return board.map((row) => row.map((c) => c === null ? "." : c[0]).join("")).join("/");
}

// ui_chess/src/games/go/utils/goEngine.ts
function applyMove(state, r, c) {
  const { board, turn, history } = state;
  const nextBoard = playMove(board, r, c, turn);
  if (!nextBoard) return { ok: false };
  const key = boardToKey(nextBoard.board);
  return {
    ok: true,
    state: {
      board: nextBoard.board,
      turn: opposite(turn),
      history: [...history, key]
    }
  };
}

// ui_chess/src/games/xiangqi/utils/initialBoard.ts
var initialBoard = [
  // Hàng 10 (đen trên)
  ["r", "h", "e", "a", "g", "a", "e", "h", "r"],
  // Hàng 9
  [null, null, null, null, null, null, null, null, null],
  // Hàng 8
  [null, "c", null, null, null, null, null, "c", null],
  // Hàng 7
  ["s", null, "s", null, "s", null, "s", null, "s"],
  // Hàng 6
  [null, null, null, null, null, null, null, null, null],
  // Hàng 5
  [null, null, null, null, null, null, null, null, null],
  // Hàng 4
  ["S", null, "S", null, "S", null, "S", null, "S"],
  // Hàng 3
  [null, "C", null, null, null, null, null, "C", null],
  // Hàng 2
  [null, null, null, null, null, null, null, null, null],
  // Hàng 1 (đỏ dưới)
  ["R", "H", "E", "A", "G", "A", "E", "H", "R"]
];

// ui_chess/src/games/xiangqi/utils/rules.ts
function squareToCoord(sq) {
  const files = "abcdefghi";
  const file = files.indexOf(sq[0]);
  const rank = Number(sq.slice(1));
  return [10 - rank, file];
}
function coordToSquare(r, c) {
  const files = "abcdefghi";
  return `${files[c]}${10 - r}`;
}
var insideBoard = (r, c) => r >= 0 && r < 10 && c >= 0 && c < 9;
function pieceColor(p) {
  if (!p) return null;
  return p === p.toUpperCase() ? "red" : "black";
}
function generateLegalMoves(board, square, piece) {
  if (!piece) {
    const [rr, cc] = squareToCoord(square);
    piece = board[rr][cc];
    if (!piece) return [];
  }
  if (!piece || typeof piece !== "string") return [];
  const [r, c] = squareToCoord(square);
  const color = pieceColor(piece);
  const moves = [];
  const add = (rr, cc) => {
    if (!insideBoard(rr, cc)) return;
    const target = board[rr][cc];
    if (pieceColor(target) === color) return;
    moves.push(coordToSquare(rr, cc));
  };
  if (piece.toUpperCase() === "G") {
    const palaceCol = [3, 4, 5];
    const palaceRow = color === "red" ? [7, 8, 9] : [0, 1, 2];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    for (const [dr, dc] of dirs) {
      const rr2 = r + dr, cc = c + dc;
      if (palaceCol.includes(cc) && palaceRow.includes(rr2)) add(rr2, cc);
    }
    let blocking = false;
    let rr = r + (color === "red" ? -1 : 1);
    while (rr >= 0 && rr < 10) {
      const p2 = board[rr][c];
      if (p2) {
        if (p2.toUpperCase() === "G" && pieceColor(p2) !== color) {
          if (!blocking) moves.push(coordToSquare(rr, c));
        }
        break;
      }
      rr += color === "red" ? -1 : 1;
    }
  }
  if (piece.toUpperCase() === "A") {
    const palaceCol = [3, 4, 5];
    const palaceRow = color === "red" ? [7, 8, 9] : [0, 1, 2];
    const dirs = [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1]
    ];
    for (const [dr, dc] of dirs) {
      const rr = r + dr, cc = c + dc;
      if (palaceCol.includes(cc) && palaceRow.includes(rr)) add(rr, cc);
    }
  }
  if (piece.toUpperCase() === "E") {
    const dirs = [
      [2, 2],
      [2, -2],
      [-2, 2],
      [-2, -2]
    ];
    for (const [dr, dc] of dirs) {
      const rr = r + dr;
      const cc = c + dc;
      if (!insideBoard(rr, cc)) continue;
      if (color === "red" && rr < 5) continue;
      if (color === "black" && rr > 4) continue;
      const eyeR = r + dr / 2;
      const eyeC = c + dc / 2;
      if (!insideBoard(eyeR, eyeC)) continue;
      if (board[eyeR][eyeC]) continue;
      add(rr, cc);
    }
  }
  if (piece.toUpperCase() === "H") {
    const steps = [
      [-2, -1],
      [-2, 1],
      [2, -1],
      [2, 1],
      [-1, -2],
      [-1, 2],
      [1, -2],
      [1, 2]
    ];
    const blockCheck = [
      [-1, 0],
      // hai nước đầu dùng chân trên/dưới
      [1, 0],
      [0, -1],
      // hai nước tiếp dùng chân trái/phải
      [0, 1]
    ];
    for (let i = 0; i < steps.length; i++) {
      const [dr, dc] = steps[i];
      const rr = r + dr;
      const cc = c + dc;
      const [br, bc] = blockCheck[Math.floor(i / 2)];
      const legR = r + br;
      const legC = c + bc;
      if (!insideBoard(legR, legC)) continue;
      if (board[legR][legC]) continue;
      if (!insideBoard(rr, cc)) continue;
      add(rr, cc);
    }
  }
  if (piece.toUpperCase() === "R") {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      while (insideBoard(rr, cc)) {
        const target = board[rr][cc];
        if (!target) {
          moves.push(coordToSquare(rr, cc));
        } else {
          if (pieceColor(target) !== color)
            moves.push(coordToSquare(rr, cc));
          break;
        }
        rr += dr;
        cc += dc;
      }
    }
  }
  if (piece.toUpperCase() === "C") {
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];
    for (const [dr, dc] of dirs) {
      let rr = r + dr, cc = c + dc;
      let jumped = false;
      while (insideBoard(rr, cc)) {
        const target = board[rr][cc];
        if (!jumped) {
          if (!target) {
            moves.push(coordToSquare(rr, cc));
          } else {
            jumped = true;
          }
        } else {
          if (target) {
            if (pieceColor(target) !== color)
              moves.push(coordToSquare(rr, cc));
            break;
          }
        }
        rr += dr;
        cc += dc;
      }
    }
  }
  if (piece.toUpperCase() === "S") {
    if (color === "red") {
      if (r - 1 >= 0) add(r - 1, c);
      if (r <= 4) {
        if (c - 1 >= 0) add(r, c - 1);
        if (c + 1 < 9) add(r, c + 1);
      }
    } else {
      if (r + 1 < 10) add(r + 1, c);
      if (r >= 5) {
        if (c - 1 >= 0) add(r, c - 1);
        if (c + 1 < 9) add(r, c + 1);
      }
    }
  }
  return moves;
}
function generateAllMoves(board, side) {
  if (!board || !Array.isArray(board) || board.length !== 10) {
    console.warn("generateAllMoves: board invalid!", board);
    return [];
  }
  for (let r = 0; r < 10; r++) {
    if (!Array.isArray(board[r]) || board[r].length !== 9) {
      console.warn("generateAllMoves: row invalid!", r, board[r]);
      return [];
    }
  }
  const moves = [];
  const files = "abcdefghi";
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const p = board[r][c];
      if (!p) continue;
      const color = p === p.toUpperCase() ? "red" : "black";
      if (color !== side) continue;
      const from = files[c] + (10 - r);
      const legal = generateLegalMoves(board, from, p);
      for (const to of legal) {
        moves.push({ from, to });
      }
    }
  }
  return moves;
}

// ui_chess/src/games/xiangqi/utils/moveGenerator.ts
function insideBoard2(r, c) {
  return r >= 0 && r < 10 && c >= 0 && c < 9;
}
function isRed(p) {
  return !!p && p >= "A" && p <= "Z";
}
function sameSide(a, b) {
  if (!a || !b) return false;
  return isRed(a) === isRed(b);
}
function genGeneral(board, r, c, piece) {
  const moves = [];
  const red = isRed(piece);
  const palaceRows = red ? [7, 8, 9] : [0, 1, 2];
  const palaceCols = [3, 4, 5];
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (!insideBoard2(nr, nc)) continue;
    if (!palaceRows.includes(nr) || !palaceCols.includes(nc)) continue;
    const target = board[nr][nc];
    if (!sameSide(piece, target)) {
      moves.push({ from: [r, c], to: [nr, nc] });
    }
  }
  return moves;
}
function genAdvisor(board, r, c, piece) {
  const moves = [];
  const red = isRed(piece);
  const palaceRows = red ? [7, 8, 9] : [0, 1, 2];
  const palaceCols = [3, 4, 5];
  const dirs = [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1]
  ];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (!insideBoard2(nr, nc)) continue;
    if (!palaceRows.includes(nr) || !palaceCols.includes(nc)) continue;
    const target = board[nr][nc];
    if (!sameSide(piece, target)) {
      moves.push({ from: [r, c], to: [nr, nc] });
    }
  }
  return moves;
}
function genElephant(board, r, c, piece) {
  const moves = [];
  const red = isRed(piece);
  const dirs = [
    [2, 2],
    [2, -2],
    [-2, 2],
    [-2, -2]
  ];
  for (const [dr, dc] of dirs) {
    const nr = r + dr;
    const nc = c + dc;
    if (!insideBoard2(nr, nc)) continue;
    if (red && nr < 5) continue;
    if (!red && nr > 4) continue;
    const mr = r + dr / 2;
    const mc = c + dc / 2;
    if (board[mr][mc]) continue;
    const target = board[nr][nc];
    if (!sameSide(piece, target)) {
      moves.push({ from: [r, c], to: [nr, nc] });
    }
  }
  return moves;
}
function genHorse(board, r, c, piece) {
  const moves = [];
  const horseMoves = [
    [-2, -1, -1, 0],
    [-2, 1, -1, 0],
    [2, -1, 1, 0],
    [2, 1, 1, 0],
    [-1, -2, 0, -1],
    [1, -2, 0, -1],
    [-1, 2, 0, 1],
    [1, 2, 0, 1]
  ];
  for (const [dr, dc, br, bc] of horseMoves) {
    const nr = r + dr;
    const nc = c + dc;
    if (!insideBoard2(nr, nc)) continue;
    const blockR = r + br;
    const blockC = c + bc;
    if (board[blockR][blockC]) continue;
    const target = board[nr][nc];
    if (!sameSide(piece, target)) {
      moves.push({ from: [r, c], to: [nr, nc] });
    }
  }
  return moves;
}
function genChariot(board, r, c, piece) {
  const moves = [];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];
  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (insideBoard2(nr, nc)) {
      const target = board[nr][nc];
      if (!target) {
        moves.push({ from: [r, c], to: [nr, nc] });
      } else {
        if (!sameSide(piece, target)) {
          moves.push({ from: [r, c], to: [nr, nc] });
        }
        break;
      }
      nr += dr;
      nc += dc;
    }
  }
  return moves;
}
function genCannon(board, r, c, piece) {
  const moves = [];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];
  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    let jumped = false;
    while (insideBoard2(nr, nc)) {
      const target = board[nr][nc];
      if (!jumped) {
        if (!target) {
          moves.push({ from: [r, c], to: [nr, nc] });
        } else {
          jumped = true;
        }
      } else {
        if (target) {
          if (!sameSide(piece, target)) {
            moves.push({ from: [r, c], to: [nr, nc] });
          }
          break;
        }
      }
      nr += dr;
      nc += dc;
    }
  }
  return moves;
}
function genSoldier(board, r, c, piece) {
  const moves = [];
  const red = isRed(piece);
  const forward = red ? -1 : 1;
  let nr = r + forward;
  let nc = c;
  if (insideBoard2(nr, nc) && !sameSide(piece, board[nr][nc])) {
    moves.push({ from: [r, c], to: [nr, nc] });
  }
  const crossed = red ? r <= 4 : r >= 5;
  if (crossed) {
    for (const dc of [-1, 1]) {
      nr = r;
      nc = c + dc;
      if (insideBoard2(nr, nc) && !sameSide(piece, board[nr][nc])) {
        moves.push({ from: [r, c], to: [nr, nc] });
      }
    }
  }
  return moves;
}
function generateMoves(board, r, c, piece) {
  switch (piece.toLowerCase()) {
    case "g":
      return genGeneral(board, r, c, piece);
    case "a":
      return genAdvisor(board, r, c, piece);
    case "e":
      return genElephant(board, r, c, piece);
    case "h":
      return genHorse(board, r, c, piece);
    case "r":
      return genChariot(board, r, c, piece);
    case "c":
      return genCannon(board, r, c, piece);
    case "s":
      return genSoldier(board, r, c, piece);
    default:
      return [];
  }
}
function getAllAttacks(board, side) {
  const attacks = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const isPieceRed = piece >= "A" && piece <= "Z";
      if (side === "red" && !isPieceRed) continue;
      if (side === "black" && isPieceRed) continue;
      const raw = generateMoves(board, r, c, piece);
      for (const mv of raw) {
        attacks.push({ r: mv.to[0], c: mv.to[1] });
      }
    }
  }
  return attacks;
}

// ui_chess/src/games/xiangqi/utils/isInCheck.ts
function isInCheck(board, side) {
  if (!board || !Array.isArray(board) || board.length !== 10) {
    return false;
  }
  for (let r = 0; r < 10; r++) {
    if (!Array.isArray(board[r]) || board[r].length !== 9) return false;
  }
  const general = side === "red" ? "G" : "g";
  let gr = -1, gc = -1;
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === general) {
        gr = r;
        gc = c;
      }
    }
  }
  if (gr === -1 || gc === -1) return false;
  const attacks = getAllAttacks(board, side === "red" ? "black" : "red");
  if (!Array.isArray(attacks)) return false;
  return attacks.some((a) => a.r === gr && a.c === gc);
}

// ui_chess/src/games/xiangqi/utils/isCheckmate.ts
function isCheckmate(board, side) {
  return isInCheck(board, side) && generateAllMoves(board, side).length === 0;
}

// qa/completion/legacy-checks.ts
assert.equal(getGroup([["black", null, null], [null, null, null], [null, null, null]], 0, 0).liberties, 2);
assert.equal(removeDeadGroups([["black", "white", null], ["white", null, null], [null, null, null]], "black")[0][0], null);
var empty = Array.from({ length: 3 }, () => Array(3).fill(null));
var result = applyMove({ board: empty, turn: "black", history: [] }, 1, 1);
assert.equal(result.ok, true);
assert.ok(Array.isArray(result.state?.board));
assert.equal(result.state?.board[1][1], "black");
assert.ok(generateAllMoves(initialBoard, "red").length > 0);
assert.equal(isCheckmate(initialBoard, "red"), false);
console.log("Legacy Go and Xiangqi utility checks passed");
