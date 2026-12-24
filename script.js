
/* ==========================================
   SK CHESS ACADEMY - PLAYABLE CHESS
   Chess.js 0.10.3 Compatible
========================================== */

/* PARTICLES */
const particleArea = document.getElementById("particles");

if (particleArea) {
    for (let i = 0; i < 35; i++) {
        const particle = document.createElement("span");
        particle.className = "particle";
        particle.style.left = Math.random() * 100 + "%";

        const size = 2 + Math.random() * 3;
        particle.style.width = size + "px";
        particle.style.height = size + "px";
        particle.style.animationDuration = (5 + Math.random() * 9) + "s";
        particle.style.animationDelay = (Math.random() * 8) + "s";

        particleArea.appendChild(particle);
    }
}

/* REGISTRATION */
const studentForm = document.getElementById("studentForm");

if (studentForm) {
    studentForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const name = document.getElementById("studentName").value.trim();
        const age = document.getElementById("studentAge").value.trim();
        const parent = document.getElementById("parentName").value.trim();
        const phone = document.getElementById("contactNumber").value.trim();
        const level = document.getElementById("chessLevel").value;

        if (!name || !age || !phone || !level) {
            alert("Please fill all required details.");
            return;
        }

        if (!/^[0-9+\s()-]{7,15}$/.test(phone)) {
            alert("Please enter a valid contact number.");
            return;
        }

        const message =
            "SK CHESS ACADEMY\n" +
            "NEW STUDENT REGISTRATION\n\n" +
            "Student Name: " + name + "\n" +
            "Age: " + age + "\n" +
            "Parent / Guardian: " + (parent || "Not provided") + "\n" +
            "Contact Number: " + phone + "\n" +
            "Chess Level: " + level;

        window.open(
            "https://wa.me/919344198655?text=" +
            encodeURIComponent(message),
            "_blank"
        );
    });
}

/* CHESS GAME */
(function() {

    const board = document.getElementById("chessboard");
    const status = document.getElementById("game-status");
    const restart = document.getElementById("restart-game");

    if (!board || !status || !restart) return;

    const symbols = {
        wK: "♔", wQ: "♕", wR: "♖",
        wB: "♗", wN: "♘", wP: "♙",
        bK: "♚", bQ: "♛", bR: "♜",
        bB: "♝", bN: "♞", bP: "♟"
    };

    let game = null;
    let selected = null;
    let legalMoves = [];
    let thinking = false;
    let computerTimer = null;
    let audioContext = null;
    let gameVersion = 0;
    let resultPlayed = false;

    /* SOUND */
    function playSound(type) {
        try {
            const AudioClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioClass) return;

            if (!audioContext) audioContext = new AudioClass();

            if (audioContext.state === "suspended") {
                audioContext.resume();
            }

            const sounds = {
                move: [500, 0.09],
                capture: [230, 0.18],
                win: [950, 0.40],
                restart: [400, 0.12],
                gameover: [300, 0.30]
            };

            const sound = sounds[type] || sounds.move;
            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();

            oscillator.connect(gain);
            gain.connect(audioContext.destination);

            oscillator.type = "sine";
            oscillator.frequency.value = sound[0];

            gain.gain.setValueAtTime(0.18, audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(
                0.001,
                audioContext.currentTime + sound[1]
            );

            oscillator.start();
            oscillator.stop(audioContext.currentTime + sound[1]);

        } catch (error) {
            console.log("Sound unavailable:", error);
        }
    }

    /* BOARD RENDER */
    function renderBoard() {

        board.innerHTML = "";

        const position = game.board();

        for (let row = 0; row < 8; row++) {

            for (let col = 0; col < 8; col++) {

                const squareName = "abcdefgh"[col] + (8 - row);
                const piece = position[row][col];

                const square = document.createElement("button");

                square.type = "button";
                square.className =
                    "chess-square " +
                    ((row + col) % 2 === 0 ? "light" : "dark");

                square.setAttribute(
                    "aria-label",
                    squareName + (piece
                        ? " " + piece.color + " " + piece.type
                        : "")
                );

                square.dataset.square = squareName;

                if (piece) {
                    const key = piece.color + piece.type.toUpperCase();

                    square.textContent = symbols[key];

                    square.classList.add(
                        piece.color === "w"
                            ? "white-piece"
                            : "black-piece"
                    );
                }

                if (selected === squareName) {
                    square.classList.add("selected");
                }

                const possible = legalMoves.find(
                    move => move.to === squareName
                );

                if (possible) {
                    square.classList.add(
                        possible.captured
                            ? "possible-capture"
                            : "possible-move"
                    );
                }

                square.addEventListener("click", function() {
                    handleSquareClick(squareName);
                });

                board.appendChild(square);
            }
        }
    }

    /* STATUS */
    function updateStatus() {

        if (game.in_checkmate()) {

            status.textContent =
                game.turn() === "w"
                    ? "Checkmate! Computer Wins 🤖"
                    : "Checkmate! You Win 🏆";

            if (!resultPlayed) {
                playSound(
                    game.turn() === "w" ? "gameover" : "win"
                );
                resultPlayed = true;
            }

            return;
        }

        if (game.in_draw()) {
            status.textContent = "Game Draw 🤝";

            if (!resultPlayed) {
                playSound("gameover");
                resultPlayed = true;
            }

            return;
        }

        if (game.in_check()) {
            status.textContent =
                game.turn() === "w"
                    ? "Your King is in Check! ⚠️"
                    : "Computer King is in Check! 👑";

            return;
        }

        status.textContent =
            game.turn() === "w"
                ? "Your Turn – White ♙"
                : "Computer Thinking... 🤖";
    }

    /* PLAYER CLICK */
    function handleSquareClick(squareName) {

        if (
            thinking ||
            game.game_over() ||
            game.turn() !== "w"
        ) return;

        const piece = game.get(squareName);

        /* SELECT WHITE PIECE */
        if (selected === null) {

            if (piece && piece.color === "w") {
                selected = squareName;

                legalMoves = game.moves({
                    square: squareName,
                    verbose: true
                });

                renderBoard();
            }

            return;
        }

        /* SELECT ANOTHER WHITE PIECE */
        if (piece && piece.color === "w") {

            selected = squareName;

            legalMoves = game.moves({
                square: squareName,
                verbose: true
            });

            renderBoard();
            return;
        }

        /* CHECK LEGAL DESTINATION */
        const validMove = legalMoves.find(
            move => move.to === squareName
        );

        if (!validMove) {
            selected = null;
            legalMoves = [];
            renderBoard();
            return;
        }

        /* MAKE PLAYER MOVE */
        const result = game.move({
            from: selected,
            to: squareName,
            promotion: "q"
        });

        selected = null;
        legalMoves = [];

        if (!result) {
            renderBoard();
            return;
        }

        playSound(result.captured ? "capture" : "move");

        renderBoard();
        updateStatus();

        /* COMPUTER TURN */
        if (!game.game_over()) {

            thinking = true;
            const currentVersion = gameVersion;

            computerTimer = setTimeout(function() {

                if (currentVersion !== gameVersion) return;

                makeComputerMove();

            }, 700);
        }
    }

    /* COMPUTER AI */
    function makeComputerMove() {

        computerTimer = null;

        if (game.game_over()) {
            thinking = false;
            updateStatus();
            return;
        }

        const moves = game.moves({ verbose: true });

        if (moves.length === 0) {
            thinking = false;
            updateStatus();
            return;
        }

        const captures = moves.filter(move => move.captured);
        const checks = moves.filter(move => move.san.includes("+"));
        const promotions = moves.filter(move => move.promotion);

        let choices = moves;

        if (promotions.length > 0) {
            choices = promotions;
        } else if (captures.length > 0 && Math.random() > 0.25) {
            choices = captures;
        } else if (checks.length > 0 && Math.random() > 0.4) {
            choices = checks;
        }

        const chosen =
            choices[Math.floor(Math.random() * choices.length)];

        const result = game.move({
            from: chosen.from,
            to: chosen.to,
            promotion: "q"
        });

        if (result) {
            playSound(result.captured ? "capture" : "move");
        }

        thinking = false;

        renderBoard();
        updateStatus();
    }

    /* RESTART */
    function restartGame() {

        gameVersion++;

        if (computerTimer !== null) {
            clearTimeout(computerTimer);
            computerTimer = null;
        }

        game.reset();

        selected = null;
        legalMoves = [];
        thinking = false;
        resultPlayed = false;

        playSound("restart");

        renderBoard();
        updateStatus();
    }

    /* INITIALIZE */
    function initializeGame() {

        if (typeof window.Chess !== "function") {
            board.innerHTML = "";
            status.textContent =
                "Chess library not loaded. Check internet.";
            return;
        }

        try {

            game = new window.Chess();

            renderBoard();
            updateStatus();

        } catch (error) {

            console.error("Chess error:", error);

            board.innerHTML = "";
            status.textContent =
                "Game error: " + error.message;
        }
    }

    restart.addEventListener("click", restartGame);

    initializeGame();

})();
