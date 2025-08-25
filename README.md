# Snake & Apple (HTML5 Canvas)

A simple 2D Snake game with a green background and a decorative green snake lurking on the right side of the page. Includes a scoring system and persistent local high scores (top 10) using LocalStorage.

## Run

Open `index.html` in a browser.

Or, serve the folder with any static server, for example:

```bash
python3 -m http.server -d /workspace 8080
```

Then visit `http://localhost:8080`.

## Controls

- Arrow Keys or WASD: Move
- R: Restart

## Features

- Snake movement on a grid, apple spawning, growth on eat
- Collision detection with walls and self
- Score increments by 10 per apple
- Top 10 high scores saved in `localStorage`
- Responsive layout, canvas scales with container
- Green background with right-side decorative snake (`assets/snake.svg`)

## Files

- `index.html` — markup and UI structure
- `style.css` — styles and background
- `game.js` — game logic and high scores
- `assets/snake.svg` — decorative background snake

## Note

High scores are stored locally in your browser and will persist across sessions in the same browser/profile.