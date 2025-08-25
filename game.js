(() => {
    'use strict';

    // DOM refs
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = document.getElementById('score');
    const bestEl = document.getElementById('best');
    const highscoresOl = document.getElementById('highscores');
    const modal = document.getElementById('game-over');
    const finalScoreEl = document.getElementById('final-score');
    const form = document.getElementById('save-score-form');
    const nameInput = document.getElementById('player-name');
    const playAgainBtn = document.getElementById('play-again');

    // Game constants
    const cellSize = 24;
    const columns = Math.floor(canvas.width / cellSize);
    const rows = Math.floor(canvas.height / cellSize);
    const tickMsInitial = 140; // lower is faster
    const minTickMs = 70;
    const speedUpEvery = 5; // apples per speed increase

    // Colors
    const boardBg = 'rgba(0,0,0,0)'; // transparent, so page green shows through
    const snakeColor = '#6df4a1';
    const snakeHeadColor = '#b9f3d7';
    const appleColor = '#ff5f57';
    const gridColor = 'rgba(255,255,255,0.06)';

    // State
    let snake = [];
    let direction = { x: 1, y: 0 };
    let nextDirection = { x: 1, y: 0 };
    let apple = null;
    let score = 0;
    let eaten = 0;
    let tickMs = tickMsInitial;
    let timerId = null;
    let isGameOver = false;

    // High scores
    const STORAGE_KEY = 'snake_high_scores_v1';
    function readHighScores() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) return [];
            return parsed.filter(Boolean);
        } catch {
            return [];
        }
    }
    function writeHighScores(scores) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
    }
    function addHighScore(name, value) {
        const entry = { name: String(name || 'Player').slice(0, 20), score: Number(value) || 0, date: Date.now() };
        const all = readHighScores();
        all.push(entry);
        all.sort((a, b) => b.score - a.score || a.date - b.date);
        const top10 = all.slice(0, 10);
        writeHighScores(top10);
        return top10;
    }
    function renderHighScores() {
        const list = readHighScores();
        highscoresOl.innerHTML = '';
        list.forEach((item, i) => {
            const li = document.createElement('li');
            li.textContent = `${i + 1}. ${item.name} — ${item.score}`;
            highscoresOl.appendChild(li);
        });
        const best = list[0]?.score || 0;
        bestEl.textContent = String(best);
    }

    function reset() {
        snake = [
            { x: Math.floor(columns / 2) - 1, y: Math.floor(rows / 2) },
            { x: Math.floor(columns / 2) - 2, y: Math.floor(rows / 2) },
            { x: Math.floor(columns / 2) - 3, y: Math.floor(rows / 2) },
        ];
        direction = { x: 1, y: 0 };
        nextDirection = { x: 1, y: 0 };
        placeApple();
        score = 0;
        eaten = 0;
        tickMs = tickMsInitial;
        isGameOver = false;
        scoreEl.textContent = '0';
        hideModal();
        if (timerId) clearInterval(timerId);
        timerId = setInterval(tick, tickMs);
        draw();
    }

    function placeApple() {
        let x, y, collision;
        do {
            x = Math.floor(Math.random() * columns);
            y = Math.floor(Math.random() * rows);
            collision = snake.some(seg => seg.x === x && seg.y === y);
        } while (collision);
        apple = { x, y };
    }

    function setDirection(dx, dy) {
        // Prevent reversing directly
        if (dx === -direction.x && dy === -direction.y) return;
        nextDirection = { x: dx, y: dy };
    }

    function onKeyDown(e) {
        const key = e.key.toLowerCase();
        if (key === 'arrowup' || key === 'w') setDirection(0, -1);
        else if (key === 'arrowdown' || key === 's') setDirection(0, 1);
        else if (key === 'arrowleft' || key === 'a') setDirection(-1, 0);
        else if (key === 'arrowright' || key === 'd') setDirection(1, 0);
        else if (key === 'r') reset();
    }
    window.addEventListener('keydown', onKeyDown);

    function tick() {
        if (isGameOver) return;
        direction = nextDirection;

        const head = snake[0];
        const newHead = { x: head.x + direction.x, y: head.y + direction.y };

        // Wall collision
        if (newHead.x < 0 || newHead.x >= columns || newHead.y < 0 || newHead.y >= rows) {
            return gameOver();
        }

        // Self collision
        if (snake.some((seg, idx) => idx !== 0 && seg.x === newHead.x && seg.y === newHead.y)) {
            return gameOver();
        }

        snake.unshift(newHead);

        // Apple check
        if (apple && newHead.x === apple.x && newHead.y === apple.y) {
            score += 10;
            eaten += 1;
            scoreEl.textContent = String(score);
            placeApple();
            maybeSpeedUp();
        } else {
            snake.pop();
        }

        draw();
    }

    function maybeSpeedUp() {
        if (eaten > 0 && eaten % speedUpEvery === 0) {
            tickMs = Math.max(minTickMs, tickMs - 10);
            if (timerId) clearInterval(timerId);
            timerId = setInterval(tick, tickMs);
        }
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Board background (transparent to show page green) + optional grid
        ctx.save();
        ctx.fillStyle = boardBg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = gridColor;
        ctx.lineWidth = 1;
        for (let x = 0; x <= columns; x++) {
            ctx.beginPath();
            ctx.moveTo(x * cellSize + 0.5, 0);
            ctx.lineTo(x * cellSize + 0.5, canvas.height);
            ctx.stroke();
        }
        for (let y = 0; y <= rows; y++) {
            ctx.beginPath();
            ctx.moveTo(0, y * cellSize + 0.5);
            ctx.lineTo(canvas.width, y * cellSize + 0.5);
            ctx.stroke();
        }
        ctx.restore();

        // Apple
        if (apple) {
            drawApple(apple.x, apple.y);
        }

        // Snake
        snake.forEach((seg, idx) => {
            const isHead = idx === 0;
            ctx.fillStyle = isHead ? snakeHeadColor : snakeColor;
            const x = seg.x * cellSize;
            const y = seg.y * cellSize;
            ctx.beginPath();
            const r = Math.floor(cellSize / 2) - 2;
            roundRect(ctx, x + 2, y + 2, cellSize - 4, cellSize - 4, r);
            ctx.fill();
        });
    }

    function drawApple(x, y) {
        const cx = x * cellSize + cellSize / 2;
        const cy = y * cellSize + cellSize / 2;
        ctx.save();
        ctx.fillStyle = appleColor;
        ctx.beginPath();
        ctx.arc(cx, cy, cellSize * 0.33, 0, Math.PI * 2);
        ctx.fill();
        // Leaf
        ctx.fillStyle = '#1cc37a';
        ctx.beginPath();
        ctx.ellipse(cx + 6, cy - 10, 6, 3, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function roundRect(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    function gameOver() {
        isGameOver = true;
        if (timerId) clearInterval(timerId);
        finalScoreEl.textContent = String(score);
        showModal();
    }

    function showModal() {
        modal.classList.remove('hidden');
        setTimeout(() => nameInput?.focus(), 0);
    }
    function hideModal() { modal.classList.add('hidden'); }

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = nameInput.value.trim() || 'Player';
        addHighScore(name, score);
        renderHighScores();
        reset();
    });
    playAgainBtn.addEventListener('click', () => {
        reset();
    });

    // Initialize
    renderHighScores();
    reset();
})();

