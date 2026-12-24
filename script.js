/* =====================================
   SK CHESS ACADEMY - ROYAL EDITION
===================================== */

/* GOLD PARTICLES */

const particleArea = document.getElementById("particles");

if (particleArea) {
    for (let i = 0; i < 35; i++) {
        const particle = document.createElement("span");
        particle.className = "particle";
        particle.style.left = Math.random() * 100 + "%";
        particle.style.animationDuration = (5 + Math.random() * 9) + "s";
        particle.style.animationDelay = (Math.random() * 8) + "s";
        particle.style.width = (2 + Math.random() * 3) + "px";
        particle.style.height = particle.style.width;
        particleArea.appendChild(particle);
    }
}


/* STUDENT REGISTRATION */

const studentForm = document.getElementById("studentForm");

if (studentForm) {
    studentForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const name = document.getElementById("studentName").value.trim();
        const age = document.getElementById("studentAge").value;
        const parent = document.getElementById("parentName").value.trim();
        const phone = document.getElementById("contactNumber").value.trim();
        const level = document.getElementById("chessLevel").value;

        const message =
`SK CHESS ACADEMY
NEW STUDENT REGISTRATION

Student Name: ${name}
Age: ${age}
Parent / Guardian: ${parent}
Contact Number: ${phone}
Chess Level: ${level}`;

        const whatsappURL =
            "https://wa.me/919344198655?text=" +
            encodeURIComponent(message);

        window.open(whatsappURL, "_blank");
    });
}


/* CHESS GAME */

document.addEventListener("DOMContentLoaded", function() {

    const board = document.getElementById("chessboard");
    const status = document.getElementById("game-status");
    const restart = document.getElementById("restart-game");

    if (!board || !status || !restart) return;

    if (typeof Chess === "undefined") {
        status.textContent = "Chess library not loaded. Check internet.";
        return;
    }

    const game = new Chess();

    const symbols = {
        wK: "♔", wQ: "♕", wR: "♖",
        wB: "♗", wN: "♘", wP: "♙",
        bK: "♚", bQ: "♛", bR: "♜",
        bB: "♝", bN: "♞", bP: "♟"
    };

    let selectedSquare = null;
    let possibleMoves = [];
    let thinking = false;
    let audioContext = null;
    let gameResultPlayed = false;


    /* SOUND EFFECTS */

    function playSound(type) {
        try {
            if (!audioContext) {
                audioContext = new (
                    window.AudioContext ||
                    window.webkitAudioContext
                )();
            }

            if (audioContext.state === "suspended") {
                audioContext.resume();
            }

            const sounds = {
                move: [500, 0.09],
                capture: [230, 0.18],
                check: [780, 0.25],
                win: [950, 0.45],
                restart: [400, 0.12],
                gameover: [300, 0.35]
            };

            const sound = sounds[type] || sounds.move;
            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();

            oscillator.connect(gain);
            gain.connect(audioContext.destination);

            oscillator.type = "sine";
            oscillator.frequency.setValueAtTime(
                sound[0],
                audioContext.currentTime
            );

            gain.gain.setValueAtTime(
                0.22,
                audioContext.currentTime
            );

            gain.gain.exponentialRampToValueAtTime(
                0.001,
                audioContext.currentTime + sound[1]
            );

            oscillator.start();
            oscillator.stop(
                audioContext.currentTime + sound[1]
            );

        } catch (error) {
            console.log("Audio unavailable", error);
        }
    }


    /* BOARD DISPLAY */

    function drawBoard() {
        board.innerHTML = "";

        const position = game.board();

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {

                const square = document.createElement("div");
                const squareName = "abcdefgh"[col] + (8 - row);
                const piece = position[row][col];

                square.classList.add("chess-square");
                square.classList.add(
                    (row + col) % 2 === 0 ? "light" : "dark"
                );

                if (piece) {
                    const key = piece.color + piece.type.toUpperCase();
                    square.textContent = symbols[key];

                    square.classList.add(
                        piece.color === "w"
                        ? "white-piece"
                        : "black-piece"
                    );
                }

                if (selectedSquare === squareName) {
                    square.classList.add("selected");
                }

                if (possibleMoves.some(move => move.to === squareName)) {
                    square.classList.add("possible-move");
                }

                square.addEventListener("click", function() {
                    handleSquareClick(squareName);
                });

                board.appendChild(square);
            }
        }
    }


    /* GAME STATUS */

    function updateStatus() {

        if (game.in_checkmate()) {
            status.textContent =
                game.turn() === "w"
                ? "Checkmate! Computer Wins 🤖"
                : "Checkmate! You Win 🏆";

            if (!gameResultPlayed) {
                playSound("win");
                gameResultPlayed = true;
            }
            return;
        }

        if (game.in_draw()) {
            status.textContent = "Game Draw 🤝";

            if (!gameResultPlayed) {
                playSound("gameover");
                gameResultPlayed = true;
            }
            return;
        }

        if (game.in_check()) {
            status.textContent =
                game.turn() === "w"
                ? "Your King is in Check! ⚠️"
                : "Computer King is in Check! 👑";

            playSound("check");
            return;
        }

        status.textContent =
            game.turn() === "w"
            ? "Your Turn – White ♙"
            : "Computer Thinking... 🤖";
    }


    /* PLAYER MOVE */

    function handleSquareClick(square) {

        if (thinking || game.game_over()) return;
        if (game.turn() !== "w") return;

        const piece = game.get(square);

        if (!selectedSquare) {
            if (piece && piece.color === "w") {
                selectedSquare = square;
                possibleMoves = game.moves({
                    square: square,
                    verbose: true
                });
                drawBoard();
            }
            return;
        }

        if (piece && piece.color === "w") {
            selectedSquare = square;
            possibleMoves = game.moves({
                square: square,
                verbose: true
            });
            drawBoard();
            return;
        }

        const validMove = possibleMoves.find(
            move => move.to === square
        );

        if (validMove) {

            const move = game.move({
                from: selectedSquare,
                to: square,
                promotion: "q"
            });

            selectedSquare = null;
            possibleMoves = [];

            if (move) {
                playSound(move.captured ? "capture" : "move");
            }

            drawBoard();
            updateStatus();

            if (!game.game_over()) {
                thinking = true;
                setTimeout(computerMove, 650);
            }

        } else {
            selectedSquare = null;
            possibleMoves = [];
            drawBoard();
        }
    }


    /* COMPUTER MOVE */

    function computerMove() {

        if (game.game_over()) {
            thinking = false;
            return;
        }

        const moves = game.moves({ verbose: true });

        if (moves.length === 0) {
            thinking = false;
            updateStatus();
            return;
        }

        const captures = moves.filter(move => move.captured);
        const promotions = moves.filter(move => move.promotion);

        let choices = moves;

        if (promotions.length > 0) {
            choices = promotions;
        } else if (captures.length > 0) {
            choices = captures;
        }

        const chosenMove = choices[
            Math.floor(Math.random() * choices.length)
        ];

        const result = game.move({
            from: chosenMove.from,
            to: chosenMove.to,
            promotion: "q"
        });

        if (result) {
            playSound(result.captured ? "capture" : "move");
        }

        thinking = false;
        drawBoard();
        updateStatus();
    }


    /* RESTART */

    restart.addEventListener("click", function() {

        game.reset();

        selectedSquare = null;
        possibleMoves = [];
        thinking = false;
        gameResultPlayed = false;

        playSound("restart");

        drawBoard();
        status.textContent = "Your Turn – White ♙";
    });


    /* START */

    drawBoard();
    updateStatus();

});
