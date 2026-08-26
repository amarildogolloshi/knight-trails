# Knight Trails

A local 2-player or 4-player strategy game made with plain HTML, CSS, and JavaScript.

## Run the game

1. Extract the ZIP file.
2. Open `index.html` in a modern browser.

No installation, build process, npm package, server, or internet connection is required.

## Modes
1. Vs Computer, selected by default
2. 2 Players
3. 4 Players


## Rules

- The game uses a 6 by 6 board.
- Players start in opposite corners for 2-player mode, or all four corners for 4-player mode.
- Each piece moves using the chess knight's L-shaped move.
- The tile a player leaves becomes a permanent trail.
- A player cannot enter a trail tile or a tile occupied by another player.
- Blocked players are automatically skipped.
- The game ends when no player has a legal move.
- The player who visited the most tiles wins.

## Hint rules
- Legal moves are hidden by default.
- Select Show Hint to reveal legal destinations for the current turn.
- The hint disappears immediately after the move.
- Each player's hint uses are shown on the scoreboard.
- Most tiles wins. If tile totals are equal, the tied player with fewer hints wins. If tile and hint totals are equal, the game remains tied.
- The computer does not use hints.

## Hidden-move behavior
Valid destination tiles remain clickable even while hints are hidden. Show Hint only reveals the valid destinations and increments the current player’s hint count.
