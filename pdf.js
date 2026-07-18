// Sudoku PDF Export Module
// Exposes `window.SudokuPDF` global object.

(function () {
    'use strict';

    function exportToPDF(puzzles, difficulty, puzzlesPerPage = 4) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        const N = puzzles.length;
        const totalPuzzlePages = Math.ceil(N / puzzlesPerPage);

        const layouts = {
            1: {
                size: 90,
                positions: [
                    { x: 60, y: 85 }
                ]
            },
            2: {
                size: 75,
                positions: [
                    { x: 67.5, y: 40 },
                    { x: 67.5, y: 135 }
                ]
            },
            3: {
                size: 75,
                positions: [
                    { x: 20, y: 35 },
                    { x: 115, y: 35 },
                    { x: 67.5, y: 145 }
                ]
            },
            4: {
                size: 75,
                positions: [
                    { x: 20, y: 35 },
                    { x: 115, y: 35 },
                    { x: 20, y: 145 },
                    { x: 115, y: 145 }
                ]
            },
            6: {
                size: 60,
                positions: [
                    { x: 20, y: 35 },
                    { x: 130, y: 35 },
                    { x: 20, y: 110 },
                    { x: 130, y: 110 },
                    { x: 20, y: 185 },
                    { x: 130, y: 185 }
                ]
            },
            8: {
                size: 55,
                positions: [
                    { x: 20, y: 32 },
                    { x: 135, y: 32 },
                    { x: 20, y: 96.5 },
                    { x: 135, y: 96.5 },
                    { x: 20, y: 161 },
                    { x: 135, y: 161 },
                    { x: 20, y: 225.5 },
                    { x: 135, y: 225.5 }
                ]
            }
        };

        const solutionsPerPage = puzzlesPerPage * 2;
        const totalSolutionPages = Math.ceil(N / solutionsPerPage);
        const totalPages = totalPuzzlePages + totalSolutionPages;

        const puzzleLayout = layouts[puzzlesPerPage] || layouts[4];
        const solutionLayout = layouts[solutionsPerPage] || layouts[8];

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
        export: exportToPDF
    };

})();
