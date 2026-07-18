// Sudoku PDF Export Module
// Exposes `window.SudokuPDF` global object.

(function () {
    'use strict';

    function getLayout(n) {
        let cols, rows, size;
        if (n <= 1) {
            cols = 1; rows = 1; size = 90;
        } else if (n <= 2) {
            cols = 1; rows = 2; size = 75;
        } else if (n <= 4) {
            cols = 2; rows = 2; size = 75;
        } else if (n <= 6) {
            cols = 2; rows = 3; size = 60;
        } else if (n <= 8) {
            cols = 2; rows = 4; size = 55;
        } else if (n <= 10) {
            cols = 2; rows = 5; size = 45;
        } else if (n <= 12) {
            cols = 3; rows = 4; size = 45;
        } else if (n <= 16) {
            cols = 4; rows = 4; size = 36;
        } else if (n <= 20) {
            cols = 4; rows = 5; size = 36;
        } else {
            cols = 4; rows = 6; size = 32;
        }

        let marginX = 20;
        let startY = 35;
        let endY = 275;

        // Fine-tuning to match original hardcoded layouts exactly
        if (cols === 2 && rows === 4 && size === 55) {
            startY = 32;
            endY = 280.5;
        } else if (cols === 1 && rows === 2 && size === 75) {
            startY = 40;
            endY = 210;
        } else if (cols === 2 && rows === 2 && size === 75) {
            startY = 35;
            endY = 220;
        }

        const gapX = cols > 1 ? (210 - 2 * marginX - cols * size) / (cols - 1) : 0;
        const gapY = rows > 1 ? (endY - startY - rows * size) / (rows - 1) : 0;

        const positions = [];
        for (let r = 0; r < rows; r++) {
            const y = startY + r * (size + gapY);
            const startIndex = r * cols;
            const itemsInRow = Math.min(cols, n - startIndex);
            for (let c = 0; c < itemsInRow; c++) {
                let x;
                if (itemsInRow < cols) {
                    const rowWidth = itemsInRow * size + (itemsInRow - 1) * gapX;
                    const startX = (210 - rowWidth) / 2;
                    x = startX + c * (size + gapX);
                } else {
                    x = cols > 1 ? marginX + c * (size + gapX) : (210 - size) / 2;
                }
                positions.push({ x, y });
            }
        }
        return { size, positions };
    }

    function exportToPDF(puzzles, difficulty, puzzlesPerPage = 4, solutionsMultiplier = 5) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const N = puzzles.length;
        const totalPuzzlePages = Math.ceil(N / puzzlesPerPage);

        const solutionsPerPage = puzzlesPerPage * solutionsMultiplier;
        const totalSolutionPages = Math.ceil(N / solutionsPerPage);
        const totalPages = totalPuzzlePages + totalSolutionPages;

        const puzzleLayout = getLayout(puzzlesPerPage);
        const solutionLayout = getLayout(solutionsPerPage);

        function drawHeader(title, pageNum, totalPages) {
            // Header Title
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(20);
            doc.setTextColor(33, 37, 41); // Dark charcoal
            doc.text(title, 20, 18);

            // Subtitle / Info
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(10);
            doc.setTextColor(108, 117, 125); // Muted grey
            const diffText = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
            doc.text(`Difficulty: ${diffText}`, 20, 24);

            // Footer / Page Number
            doc.setFontSize(9);
            doc.setTextColor(140, 140, 140);
            doc.text(`Page ${pageNum} of ${totalPages}`, 190, 285, { align: 'right' });
        }

        function drawSudokuGrid(board, startX, startY, size, givensBoard = null) {
            const cellSize = size / 9;

            // Draw grid lines
            for (let i = 0; i <= 9; i++) {
                const coord = i * cellSize;
                const isThick = (i % 3 === 0);
                
                doc.setLineWidth(isThick ? 0.65 : 0.2);
                doc.setDrawColor(40, 40, 40); // Dark grey lines

                // Horizontal line
                doc.line(startX, startY + coord, startX + size, startY + coord);
                // Vertical line
                doc.line(startX + coord, startY, startX + coord, startY + size);
            }

            // Draw numbers
            const fontSize = size > 80 ? 17 : (size > 60 ? 14 : 11);

            for (let r = 0; r < 9; r++) {
                for (let c = 0; c < 9; c++) {
                    const idx = r * 9 + c;
                    const val = board[idx];
                    if (val > 0) {
                        const isGiven = !givensBoard || givensBoard[idx] > 0;
                        if (isGiven) {
                            doc.setFont("Helvetica", "bold");
                            doc.setFontSize(fontSize);
                            doc.setTextColor(0, 0, 0); // Given numbers: bold black
                        } else {
                            doc.setFont("Helvetica", "normal");
                            doc.setFontSize(fontSize);
                            doc.setTextColor(113, 113, 120); // Solved numbers: regular grey (pencil color)
                        }

                        const text = val.toString();
                        const xPos = startX + (c + 0.5) * cellSize;
                        const yPos = startY + (r + 0.5) * cellSize; // exact cell center vertically
                        doc.text(text, xPos, yPos, { align: 'center', baseline: 'middle' });
                    }
                }
            }
        }

        // 1. Generate Puzzle Pages
        for (let pageIdx = 0; pageIdx < totalPuzzlePages; pageIdx++) {
            if (pageIdx > 0) {
                doc.addPage();
            }
            const pageNum = pageIdx + 1;
            drawHeader("Sudoku Puzzles", pageNum, totalPages);

            // Draw up to puzzlesPerPage puzzles on this page
            for (let gridIdx = 0; gridIdx < puzzlesPerPage; gridIdx++) {
                const puzzleIdx = pageIdx * puzzlesPerPage + gridIdx;
                if (puzzleIdx >= N) break;

                const pos = puzzleLayout.positions[gridIdx];
                const gridHeight = puzzleLayout.size;

                // Draw Puzzle Label
                doc.setFont("Helvetica", "bold");
                doc.setFontSize(12);
                doc.setTextColor(33, 37, 41);
                doc.text(`Puzzle #${puzzleIdx + 1}`, pos.x, pos.y - 4);

                // Draw Puzzle Grid
                drawSudokuGrid(puzzles[puzzleIdx].puzzle, pos.x, pos.y, gridHeight);
            }
        }

        // 2. Generate Solution Pages
        for (let pageIdx = 0; pageIdx < totalSolutionPages; pageIdx++) {
            doc.addPage();
            const pageNum = totalPuzzlePages + pageIdx + 1;
            drawHeader("Sudoku Solutions", pageNum, totalPages);

            // Draw up to solutionsPerPage solutions on this page
            for (let gridIdx = 0; gridIdx < solutionsPerPage; gridIdx++) {
                const puzzleIdx = pageIdx * solutionsPerPage + gridIdx;
                if (puzzleIdx >= N) break;

                const pos = solutionLayout.positions[gridIdx];
                const gridHeight = solutionLayout.size;

                // Draw Solution Label
                doc.setFont("Helvetica", "bold");
                doc.setFontSize(12);
                doc.setTextColor(40, 167, 69); // Green Accent for solutions
                doc.text(`Solution #${puzzleIdx + 1}`, pos.x, pos.y - 4);

                // Draw Solution Grid
                drawSudokuGrid(puzzles[puzzleIdx].solution, pos.x, pos.y, gridHeight, puzzles[puzzleIdx].puzzle);
            }
        }

        // Save PDF
        doc.save(`SudokuGen_${difficulty}_${N}_puzzles.pdf`);
    }

    // Expose to window
    window.SudokuPDF = {
        export: exportToPDF,
        getLayout: getLayout
    };

})();
