"use strict";

const BOARD_SIZE = 6;
const KNIGHT_MOVES = [
  [-2, -1], [-2, 1], [-1, -2], [-1, 2],
  [1, -2], [1, 2], [2, -1], [2, 1]
];

const PLAYER_DEFINITIONS = [
  { id: 0, name: "Player 1", mark: "X", cssClass: "player-1" },
  { id: 1, name: "Player 2", mark: "O", cssClass: "player-2" },
  { id: 2, name: "Player 3", mark: "△", cssClass: "player-3" },
  { id: 3, name: "Player 4", mark: "□", cssClass: "player-4" }
];

const boardElement = document.getElementById("board");
const scoreboardElement = document.getElementById("scoreboard");
const statusPanel = document.getElementById("statusPanel");
const statusLabel = document.getElementById("statusLabel");
const statusMessage = document.getElementById("statusMessage");
const turnPiece = document.getElementById("turnPiece");
const restartButton = document.getElementById("restartButton");
const rulesButton = document.getElementById("rulesButton");
const rulesPanel = document.getElementById("rulesPanel");
const modeButtons = [...document.querySelectorAll("[data-player-count]")];
const gameOverModal = document.getElementById("gameOverModal");
const resultTitle = document.getElementById("resultTitle");
const resultMessage = document.getElementById("resultMessage");
const playAgainButton = document.getElementById("playAgainButton");

let playerCount = 2;
let players = [];
let trails = new Map();
let currentTurn = 0;
let gameOver = false;
let message = "";

function positionKey(row, column) {
  return `${row}-${column}`;
}

function createInitialPlayers(count) {
  const corners = count === 2
    ? [[0, 0], [BOARD_SIZE - 1, BOARD_SIZE - 1]]
    : [
        [0, 0],
        [BOARD_SIZE - 1, BOARD_SIZE - 1],
        [0, BOARD_SIZE - 1],
        [BOARD_SIZE - 1, 0]
      ];

  return corners.map(([row, column], index) => ({
    ...PLAYER_DEFINITIONS[index],
    row,
    column,
    score: 1
  }));
}

function getPossibleMoves(player, playerList = players, trailMap = trails) {
  const occupiedPositions = new Set(
    playerList.map((item) => positionKey(item.row, item.column))
  );

  return KNIGHT_MOVES
    .map(([rowOffset, columnOffset]) => ({
      row: player.row + rowOffset,
      column: player.column + columnOffset
    }))
    .filter(({ row, column }) => {
      const isInsideBoard = row >= 0 && row < BOARD_SIZE && column >= 0 && column < BOARD_SIZE;
      const key = positionKey(row, column);
      return isInsideBoard && !occupiedPositions.has(key) && !trailMap.has(key);
    });
}

function getBlockedPlayerIds() {
  return new Set(
    players
      .filter((player) => getPossibleMoves(player).length === 0)
      .map((player) => player.id)
  );
}

function getWinnerIds() {
  if (!gameOver || players.length === 0) return new Set();
  const bestScore = Math.max(...players.map((player) => player.score));
  return new Set(players.filter((player) => player.score === bestScore).map((player) => player.id));
}

function findNextPlayablePlayer(currentIndex, nextPlayers, nextTrails) {
  for (let offset = 1; offset <= nextPlayers.length; offset += 1) {
    const candidateIndex = (currentIndex + offset) % nextPlayers.length;
    const candidate = nextPlayers[candidateIndex];
    if (getPossibleMoves(candidate, nextPlayers, nextTrails).length > 0) {
      return candidateIndex;
    }
  }
  return -1;
}

function resetGame(count = playerCount) {
  playerCount = count;
  players = createInitialPlayers(count);
  trails = new Map();
  currentTurn = 0;
  gameOver = false;
  message = "Player 1 begins. Choose a glowing tile.";
  gameOverModal.hidden = true;

  modeButtons.forEach((button) => {
    const isSelected = Number(button.dataset.playerCount) === count;
    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });

  render();
}

function moveActivePlayer(row, column) {
  if (gameOver) return;

  const activePlayer = players[currentTurn];
  const legalMoveKeys = new Set(
    getPossibleMoves(activePlayer).map((move) => positionKey(move.row, move.column))
  );
  const destinationKey = positionKey(row, column);

  if (!legalMoveKeys.has(destinationKey)) return;

  trails.set(positionKey(activePlayer.row, activePlayer.column), {
    playerId: activePlayer.id,
    mark: activePlayer.mark
  });

  activePlayer.row = row;
  activePlayer.column = column;
  activePlayer.score += 1;

  const previousTurn = currentTurn;
  const nextTurn = findNextPlayablePlayer(previousTurn, players, trails);

  if (nextTurn === -1) {
    finishGame();
    return;
  }

  currentTurn = nextTurn;
  const skippedCount = (nextTurn - previousTurn - 1 + players.length) % players.length;
  message = skippedCount > 0
    ? `${skippedCount} blocked player${skippedCount === 1 ? " was" : "s were"} skipped. ${players[nextTurn].name}'s turn.`
    : `${players[nextTurn].name}'s turn.`;

  render();
}

function finishGame() {
  gameOver = true;
  const bestScore = Math.max(...players.map((player) => player.score));
  const winners = players.filter((player) => player.score === bestScore);

  if (winners.length === 1) {
    message = `${winners[0].name} wins with ${bestScore} visited tiles!`;
    resultTitle.textContent = `${winners[0].name} Wins!`;
    resultMessage.textContent = `${winners[0].name} traveled across ${bestScore} tiles, the longest trail in the game.`;
  } else {
    const winnerNames = winners.map((player) => player.name).join(" and ");
    message = `It is a tie between ${winnerNames} with ${bestScore} visited tiles!`;
    resultTitle.textContent = "It Is a Tie!";
    resultMessage.textContent = `${winnerNames} each traveled across ${bestScore} tiles.`;
  }

  render();
  gameOverModal.hidden = false;
  playAgainButton.focus();
}

function renderBoard() {
  boardElement.replaceChildren();
  const activePlayer = players[currentTurn];
  const legalMoveKeys = gameOver
    ? new Set()
    : new Set(getPossibleMoves(activePlayer).map((move) => positionKey(move.row, move.column)));

  for (let row = 0; row < BOARD_SIZE; row += 1) {
    for (let column = 0; column < BOARD_SIZE; column += 1) {
      const key = positionKey(row, column);
      const tile = document.createElement("button");
      const player = players.find((item) => item.row === row && item.column === column);
      const trail = trails.get(key);
      const isLegalMove = legalMoveKeys.has(key);

      tile.type = "button";
      tile.className = `tile ${(row + column) % 2 === 1 ? "dark" : "light"}`;
      tile.setAttribute("role", "gridcell");
      tile.setAttribute("aria-rowindex", String(row + 1));
      tile.setAttribute("aria-colindex", String(column + 1));

      if (player) {
        const piece = document.createElement("span");
        piece.className = `piece ${player.cssClass}${player.id === activePlayer.id && !gameOver ? " active" : ""}`;
        piece.textContent = "♞";
        tile.append(piece);
        tile.disabled = true;
        tile.setAttribute("aria-label", `${player.name} at row ${row + 1}, column ${column + 1}`);
      } else if (trail) {
        const owner = players[trail.playerId];
        const mark = document.createElement("span");
        mark.className = `trail-mark ${owner.cssClass}`;
        mark.textContent = trail.mark;
        tile.append(mark);
        tile.disabled = true;
        tile.setAttribute("aria-label", `${owner.name} trail at row ${row + 1}, column ${column + 1}`);
      } else if (isLegalMove) {
        const dot = document.createElement("span");
        dot.className = `move-dot ${activePlayer.cssClass}`;
        dot.setAttribute("aria-hidden", "true");
        tile.append(dot);
        tile.classList.add("legal", activePlayer.cssClass);
        tile.setAttribute("aria-label", `Move ${activePlayer.name} to row ${row + 1}, column ${column + 1}`);
        tile.addEventListener("click", () => moveActivePlayer(row, column));
      } else {
        tile.disabled = true;
        tile.setAttribute("aria-label", `Unavailable tile at row ${row + 1}, column ${column + 1}`);
      }

      boardElement.append(tile);
    }
  }
}

function renderScoreboard() {
  scoreboardElement.replaceChildren();
  const blockedPlayerIds = getBlockedPlayerIds();
  const winnerIds = getWinnerIds();

  players.forEach((player, index) => {
    const row = document.createElement("article");
    row.className = `player-score ${player.cssClass}`;
    if (index === currentTurn && !gameOver) row.classList.add("current");
    if (winnerIds.has(player.id)) row.classList.add("winner");

    let state = "In game";
    if (winnerIds.has(player.id)) state = "Winner";
    else if (blockedPlayerIds.has(player.id)) state = "No moves";
    else if (index === currentTurn && !gameOver) state = "Playing now";

    row.innerHTML = `
      <div class="score-symbol">${player.mark}</div>
      <div class="score-info">
        <p class="score-name">${player.name}</p>
        <p class="score-state${blockedPlayerIds.has(player.id) ? " blocked" : ""}">${state}</p>
      </div>
      <div class="score-number">
        <strong>${player.score}</strong>
        <span>tiles</span>
      </div>
    `;

    scoreboardElement.append(row);
  });
}

function renderStatus() {
  const activePlayer = players[currentTurn];
  statusPanel.className = `status-panel ${activePlayer.cssClass}-status`;
  turnPiece.className = `turn-piece ${activePlayer.cssClass}-piece`;
  statusLabel.textContent = gameOver ? "Game finished" : "Current turn";
  statusMessage.textContent = message;
  turnPiece.textContent = gameOver ? "🏆" : "♞";
}

function render() {
  renderStatus();
  renderBoard();
  renderScoreboard();
}

modeButtons.forEach((button) => {
  button.addEventListener("click", () => resetGame(Number(button.dataset.playerCount)));
});

restartButton.addEventListener("click", () => resetGame());
playAgainButton.addEventListener("click", () => resetGame());

rulesButton.addEventListener("click", () => {
  const shouldShow = rulesPanel.hidden;
  rulesPanel.hidden = !shouldShow;
  rulesButton.setAttribute("aria-expanded", String(shouldShow));
  rulesButton.textContent = shouldShow ? "× Close Rules" : "? Rules";
});

document.querySelector("[data-close-modal]").addEventListener("click", () => {
  gameOverModal.hidden = true;
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!gameOverModal.hidden) gameOverModal.hidden = true;
    if (!rulesPanel.hidden) {
      rulesPanel.hidden = true;
      rulesButton.setAttribute("aria-expanded", "false");
      rulesButton.textContent = "? Rules";
    }
  }
});

resetGame(2);
