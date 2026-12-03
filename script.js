// LÓGICA UNIFICADA (LOGIN Y JUEGO)

        let bgPlayer;
        const musicList = ['Nt27aBceerI', 'njqkg8o4C84', 'RzV7VAeSlcA', 'VbTYnJshTas'];
        let musicIndex = 0;
        let isMuted = false;
        let effectsMuted = false;
        let playerReady = false;

        function onYouTubeIframeAPIReady() {
            bgPlayer = new YT.Player('bg-player', {
                height: '0',
                width: '0',
                videoId: musicList[musicIndex],
                playerVars: { autoplay: 0, loop: 1, playlist: musicList[musicIndex], controls: 0, modestbranding: 1 },
                events: { 'onReady': () => { playerReady = true; } }
            });
        }

        document.addEventListener('DOMContentLoaded', () => {
            const loginWrapper = document.getElementById('login-wrapper');
            const gameWrapper = document.getElementById('game-wrapper');
            const loginForm = document.getElementById("login-form");
            const errorMessage = document.getElementById("error-message"); // Referencia al mensaje de error
            
            const boardEl = document.getElementById('game-board');
            const nextEl = document.getElementById('next-board');
            const scoreEl = document.getElementById('score');
            const levelEl = document.getElementById('level');
            const startBtn = document.getElementById('start-button');
            const highScoreEl = document.getElementById('high-score');
            const changeMusicBtn = document.getElementById('change-music');
            const muteBtn = document.getElementById('mute-button');
            const muteEffectsBtn = document.getElementById('mute-effects-button');

            let errorTimeout; // Para controlar el timeout del mensaje de error

            // --- Lógica del Login ---
            loginForm.addEventListener("submit", function(event) {
                event.preventDefault();
                const user = document.getElementById("user-input").value;
                const pass = document.getElementById("pass-input").value;

                if (user === "Ale" && pass === "123") {
                    loginWrapper.style.display = "none";
                    gameWrapper.style.display = "flex"; // Usamos flex para que el centrado funcione
                    
                    // --- CORRECCIÓN: Aplicamos los estilos correctos al body para la vista del juego ---
                    document.body.style.background = '#222';
                    document.body.style.justifyContent = 'flex-start'; // Ya no centramos verticalmente
                    document.body.style.alignItems = 'center'; // Centramos horizontalmente
                    
                    startGame();
                } else {
                    // --- MEJORA: Mostramos el mensaje de error personalizado ---
                    errorMessage.textContent = "Usuario o contraseña incorrectos";
                    errorMessage.classList.add('show');
                    loginForm.classList.add('shake-animation');

                    // Limpiamos timeouts anteriores si el usuario intenta de nuevo rápidamente
                    clearTimeout(errorTimeout);

                    // Quitamos la clase de animación después de que termine
                    setTimeout(() => {
                        loginForm.classList.remove('shake-animation');
                    }, 500);

                    // Ocultamos el mensaje después de 3 segundos
                    errorTimeout = setTimeout(() => {
                        errorMessage.classList.remove('show');
                    }, 3000);
                }
            });


            // --- LÓGICA DEL JUEGO DE TETRIS (sin cambios, ya era funcional) ---
            let highScore = localStorage.getItem('tetrisHighScore') || 0;
            highScoreEl.textContent = `Récord: ${highScore}`;
            let audioCtx;
            function initAudio() { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); }
            function playBubble() {
              if (effectsMuted || !audioCtx) return; const now = audioCtx.currentTime; const duration = 0.4; const osc1 = audioCtx.createOscillator(); const osc2 = audioCtx.createOscillator(); osc1.frequency.setValueAtTime(800, now); osc1.frequency.exponentialRampToValueAtTime(400, now + duration); osc2.frequency.setValueAtTime(1200, now); osc2.frequency.exponentialRampToValueAtTime(600, now + duration); osc1.type = 'sine'; osc2.type = 'sine'; const gain1 = audioCtx.createGain(); const gain2 = audioCtx.createGain(); const masterGain = audioCtx.createGain(); gain1.gain.setValueAtTime(0, now); gain1.gain.linearRampToValueAtTime(0.1, now + 0.02); gain1.gain.exponentialRampToValueAtTime(0.05, now + 0.1); gain1.gain.exponentialRampToValueAtTime(0.001, now + duration); gain2.gain.setValueAtTime(0, now); gain2.gain.linearRampToValueAtTime(0.05, now + 0.02); gain2.gain.exponentialRampToValueAtTime(0.025, now + 0.1); gain2.gain.exponentialRampToValueAtTime(0.001, now + duration); masterGain.gain.setValueAtTime(0.3, now); const filter = audioCtx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1500; filter.Q.value = 1; osc1.connect(gain1); osc2.connect(gain2); gain1.connect(masterGain); gain2.connect(masterGain); masterGain.connect(filter); filter.connect(audioCtx.destination); osc1.start(now); osc2.start(now); osc1.stop(now + duration); osc2.stop(now + duration);
            }
            function playBomb() {
              if (effectsMuted || !audioCtx) return; const now = audioCtx.currentTime; const duration = 0.3; const sampleRate = audioCtx.sampleRate; const bufferSize = sampleRate * duration; const buffer = audioCtx.createBuffer(1, bufferSize, sampleRate); const data = buffer.getChannelData(0); for (let i = 0; i < bufferSize; i++) { data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize); } const noise = audioCtx.createBufferSource(); noise.buffer = buffer; const filter = audioCtx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 300; const gain = audioCtx.createGain(); gain.gain.setValueAtTime(0.7, now); noise.connect(filter); filter.connect(gain); gain.connect(audioCtx.destination); noise.start(now);
            }
            const WIDTH = 10, HEIGHT = 20, NEXT_SIZE = 4; let cells = [], nextCells = []; let nivel = 1, lineasTotales = 0, velocidadActual = 700; const LINEAS_POR_NIVEL = 10; let timerId = null, score = 0; let currentPos, currentRot, currentTet, nextTet; let gameStarted = false;
            const L = [[1, WIDTH + 1, 2 * WIDTH + 1, 2], [WIDTH, WIDTH + 1, WIDTH + 2, 2 * WIDTH + 2], [1, WIDTH + 1, 2 * WIDTH + 1, 2 * WIDTH], [WIDTH, 2 * WIDTH, 2 * WIDTH + 1, 2 * WIDTH + 2]]; const Z = [[0, WIDTH, WIDTH + 1, 2 * WIDTH + 1], [WIDTH + 1, WIDTH + 2, 2 * WIDTH, 2 * WIDTH + 1], [0, WIDTH, WIDTH + 1, 2 * WIDTH + 1], [WIDTH + 1, WIDTH + 2, 2 * WIDTH, 2 * WIDTH + 1]]; const T = [[1, WIDTH, WIDTH + 1, WIDTH + 2], [1, WIDTH + 1, WIDTH + 2, 2 * WIDTH + 1], [WIDTH, WIDTH + 1, WIDTH + 2, 2 * WIDTH + 1], [1, WIDTH, WIDTH + 1, 2 * WIDTH + 1]]; const O = [[0, 1, WIDTH, WIDTH + 1], [0, 1, WIDTH, WIDTH + 1], [0, 1, WIDTH, WIDTH + 1], [0, 1, WIDTH, WIDTH + 1]]; const I = [[1, WIDTH + 1, 2 * WIDTH + 1, 3 * WIDTH + 1], [WIDTH, WIDTH + 1, WIDTH + 2, WIDTH + 3], [1, WIDTH + 1, 2 * WIDTH + 1, 3 * WIDTH + 1], [WIDTH, WIDTH + 1, WIDTH + 2, WIDTH + 3]]; const theTets = [{ shape: L, className: 'l' }, { shape: Z, className: 'z' }, { shape: T, className: 't' }, { shape: O, className: 'o' }, { shape: I, className: 'i' }]; const previewTets = [{ className: 'l', offsets: [5, 9, 13, 14] }, { className: 'z', offsets: [4, 5, 9, 10] }, { className: 't', offsets: [5, 8, 9, 10] }, { className: 'o', offsets: [5, 6, 9, 10] }, { className: 'i', offsets: [1, 5, 9, 13] }];
            function createBoard(element, arr, w, h) { element.innerHTML = ''; arr.length = 0; for (let i = 0; i < w * h; i++) { const cell = document.createElement('div'); element.appendChild(cell); arr.push(cell); } }
            function draw() { currentTet.shape[currentRot].forEach(off => cells[currentPos + off].classList.add('tetromino', currentTet.className)); }
            function undraw() { currentTet.shape[currentRot].forEach(off => cells[currentPos + off].classList.remove('tetromino', currentTet.className)); }
            function isCollision(pos, shape) { return shape.some(off => { const idx = pos + off; return (idx < 0 || idx >= WIDTH * HEIGHT || (cells[idx] && cells[idx].classList.contains('taken'))); }); }
            function moveHoriz(dir) { undraw(); const atEdge = currentTet.shape[currentRot].some(off => (currentPos + off) % WIDTH === (dir === 1 ? WIDTH - 1 : 0)); if (!atEdge) { const nextPos = currentPos + dir; if (!isCollision(nextPos, currentTet.shape[currentRot])) currentPos = nextPos; } draw(); }
            function rotate() { undraw(); const nextRotation = (currentRot + 1) % currentTet.shape.length; const shape = currentTet.shape[nextRotation]; let kick = 0; if (isCollision(currentPos, shape)) { kick = 1; if (isCollision(currentPos + kick, shape)) { kick = -1; if (isCollision(currentPos + kick, shape)) kick = 0; } } if (!isCollision(currentPos + kick, shape)) { currentPos += kick; currentRot = nextRotation; } draw(); }
            function moveDown() { undraw(); currentPos += WIDTH; if (isCollision(currentPos, currentTet.shape[currentRot])) { currentPos -= WIDTH; draw(); freeze(); } else { draw(); } }
            function freeze() { currentTet.shape[currentRot].forEach(off => cells[currentPos + off].classList.add('taken', currentTet.className)); playBubble(); checkRows(); spawnPiece(); }
            function createParticles(row) { const particlesEl = document.getElementById('particles'); while (particlesEl.firstChild) particlesEl.removeChild(particlesEl.firstChild); for (let x = 0; x < WIDTH; x++) { const cell = cells[row * WIDTH + x]; const color = window.getComputedStyle(cell).backgroundColor; const cellRect = cell.getBoundingClientRect(); const px = cellRect.left + cellRect.width / 2; const py = cellRect.top + cellRect.height / 2; for (let i = 0; i < 8; i++) { const p = document.createElement('div'); p.className = 'particle'; p.style.background = color; p.style.left = px + 'px'; p.style.top = py + 'px'; const angle = Math.random() * 2 * Math.PI; const dist = 24 + Math.random() * 22; p.style.setProperty('--dx', (Math.cos(angle) * dist) + 'px'); p.style.setProperty('--dy', (Math.sin(angle) * dist) + 'px'); particlesEl.appendChild(p); setTimeout(() => p.remove(), 650); } } }
            function checkRows() { let linesCleared = 0; for (let row = 0; row < HEIGHT; row++) { const isFull = [...Array(WIDTH).keys()].every(col => cells[row * WIDTH + col].classList.contains('taken')); if (isFull) { linesCleared++; createParticles(row); for (let y = row; y > 0; y--) { for (let x = 0; x < WIDTH; x++) { cells[y * WIDTH + x].className = cells[(y - 1) * WIDTH + x].className; } } cells.slice(0, WIDTH).forEach(cell => cell.className = ''); } } if (linesCleared > 0) { playBomb(); score += linesCleared * linesCleared * 10; scoreEl.textContent = `Puntaje: ${score}`; lineasTotales += linesCleared; if (Math.floor(lineasTotales / LINEAS_POR_NIVEL) >= nivel) { nivel++; velocidadActual = Math.max(100, 700 - (nivel - 1) * 50); levelEl.textContent = `Nivel: ${nivel}`; resetTimer(); } } }
            function displayNext() { createBoard(nextEl, nextCells, NEXT_SIZE, NEXT_SIZE); if (nextTet) { const p = previewTets.find(p => p.className === nextTet.className); if (p) p.offsets.forEach(i => nextCells[i].classList.add('tetromino', nextTet.className)); } }
            function spawnPiece() { currentTet = nextTet || theTets[Math.floor(Math.random() * theTets.length)]; nextTet = theTets[Math.floor(Math.random() * theTets.length)]; currentPos = 3; currentRot = 0; displayNext(); if (isCollision(currentPos, currentTet.shape[currentRot])) { gameOver(); return; } draw(); }
            const gameControls = {
                ArrowLeft: () => moveHoriz(-1),
                ArrowRight: () => moveHoriz(1),
                ArrowDown: moveDown,
                ArrowUp: rotate
            };
            function control(event) {
                if (!timerId || !Object.hasOwn(gameControls, event.key)) return;
                event.preventDefault();
                gameControls[event.key]();
            }
            function gameOver() { stopDownRepeat(); clearInterval(timerId); timerId = null; if (playerReady) bgPlayer.pauseVideo(); if (score > highScore) { highScore = score; localStorage.setItem('tetrisHighScore', highScore); highScoreEl.textContent = `Récord: ${highScore}`; alert(`¡Nuevo Récord! Puntaje final: ${score}`); } else { alert(`¡Game Over! Puntaje final: ${score}`); } startBtn.textContent = 'Comenzar'; startBtn.classList.remove('activo'); gameStarted = false; }
            function resetTimer() { clearInterval(timerId); timerId = setInterval(moveDown, velocidadActual); }
            function startGame() { initAudio(); if (gameStarted) return; createBoard(boardEl, cells, WIDTH, HEIGHT); score = 0; scoreEl.textContent = `Puntaje: ${score}`; nivel = 1; lineasTotales = 0; velocidadActual = 700; levelEl.textContent = `Nivel: ${nivel}`; gameStarted = true; nextTet = null; spawnPiece(); resetTimer(); startBtn.textContent = 'Pausar'; startBtn.classList.remove('activo'); if (playerReady && !isMuted) { bgPlayer.playVideo(); } }
            function pauseGame() { stopDownRepeat(); clearInterval(timerId); timerId = null; startBtn.textContent = 'Reanudar'; startBtn.classList.add('activo'); if (playerReady) bgPlayer.pauseVideo(); }
            function resumeGame() { resetTimer(); startBtn.textContent = 'Pausar'; startBtn.classList.remove('activo'); if (playerReady && !isMuted) { bgPlayer.playVideo(); } }
            startBtn.addEventListener('click', () => { if (!gameStarted) { startGame(); } else if (timerId) { pauseGame(); } else { resumeGame(); } });
            changeMusicBtn.addEventListener('click', () => { if (!playerReady) return; changeMusicBtn.classList.add('activo'); setTimeout(() => changeMusicBtn.classList.remove('activo'), 1000); musicIndex = (musicIndex + 1) % musicList.length; bgPlayer.loadVideoById({ 'videoId': musicList[musicIndex] }); });
            muteBtn.addEventListener('click', () => { if (!playerReady) return; isMuted = !isMuted; if (isMuted) { bgPlayer.mute(); muteBtn.textContent = 'Activar Música'; muteBtn.classList.add('muted'); } else { bgPlayer.unMute(); muteBtn.textContent = 'Silenciar Música'; muteBtn.classList.remove('muted'); if (timerId) bgPlayer.playVideo(); } });
            muteEffectsBtn.addEventListener('click', () => { effectsMuted = !effectsMuted; muteEffectsBtn.textContent = effectsMuted ? 'Activar Efectos' : 'Silenciar Efectos'; muteEffectsBtn.classList.toggle('muted', effectsMuted); });
            const downButton = document.querySelector('.touch-controls [data-key="ArrowDown"]');
            let downPressId = null;
            let downRepeatTimer;
            let downRepeated = false;

            function stopDownRepeat() {
                clearTimeout(downRepeatTimer);
                downPressId = null;
            }

            function repeatDown() {
                if (!timerId) {
                    stopDownRepeat();
                    return;
                }
                downRepeated = true;
                moveDown();
                if (timerId) downRepeatTimer = setTimeout(repeatDown, 75);
            }

            downButton.addEventListener('pointerdown', event => {
                if (event.button !== 0 || downPressId !== null) return;
                downRepeated = false;
                if (!timerId) return;
                downPressId = event.pointerId;
                downButton.setPointerCapture(downPressId);
                downRepeatTimer = setTimeout(repeatDown, 200);
            });
            for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
                downButton.addEventListener(eventName, event => {
                    if (event.pointerId === downPressId) stopDownRepeat();
                });
            }
            downButton.addEventListener('contextmenu', event => event.preventDefault());
            window.addEventListener('blur', stopDownRepeat);

            document.querySelectorAll('.touch-controls button').forEach(button => {
                button.addEventListener('click', event => {
                    if (button === downButton && downRepeated && event.detail > 0) return;
                    if (timerId) gameControls[button.dataset.key]();
                });
            });
            document.addEventListener('keydown', control);
            createBoard(boardEl, cells, WIDTH, HEIGHT); createBoard(nextEl, nextCells, NEXT_SIZE, NEXT_SIZE);
        });