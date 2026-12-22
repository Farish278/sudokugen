// Sudoku PDF Export Module
// Exposes `window.SudokuPDF` global object.

(function () {
    'use strict';

    function getLayout(n, pageWidth = 210, isA5Mode = false) {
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

        if (isA5Mode) {
            // Maximize puzzle size and minimize wasted space on A5 / A5 Booklet pages
            marginX = 12;
            startY = 30;
            endY = 276;
            const availW = 210 - 2 * marginX;
            const availH = endY - startY;
            const minGapX = cols > 1 ? 8 : 0;
            const minGapY = rows > 1 ? (rows >= 5 ? 7 : 10) : 0;
            const maxByW = (availW - (cols - 1) * minGapX) / cols;
            const maxByH = (availH - (rows - 1) * minGapY) / rows;
            size = Math.max(size, Math.floor(Math.min(maxByW, maxByH)));
            if (n <= 1) {
                size = Math.min(size, 160);
            }
            // Vertically center single-row or 2x2 layouts when there is extra vertical room
            if (rows === 1) {
                startY = startY + (availH - size) / 2;
                endY = startY + size;
            } else if (cols === 2 && rows === 2 && availH - 2 * size > 40) {
                const targetGapY = 28;
                const totalH = 2 * size + targetGapY;
                startY = startY + (availH - totalH) / 2;
                endY = startY + totalH;
            }
        } else if (cols === 2 && rows === 4 && size === 55) {
            // Fine-tuning to match original hardcoded A4 layouts exactly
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

        const scale = pageWidth / 210;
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
                positions.push({ x: x * scale, y: y * scale });
            }
        }
        return { size: size * scale, baseSize: size, positions };
    }

    function getBookletSpreads(logicalPages) {
        const count = logicalPages.length;
        const paddedCount = Math.max(4, Math.ceil(count / 4) * 4);
        const padded = logicalPages.slice();
        while (padded.length < paddedCount) {
            padded.push(null);
        }

        const spreads = [];
        const sheetCount = paddedCount / 4;
        for (let k = 0; k < sheetCount; k++) {
            // Front side of A4 landscape sheet: Left = back-half page, Right = front-half page
            spreads.push({
                left: padded[paddedCount - 1 - 2 * k],
                right: padded[2 * k],
                sheetNumber: k + 1,
                side: 'front'
            });
            // Back side of A4 landscape sheet (duplex, flip on short edge)
            spreads.push({
                left: padded[2 * k + 1],
                right: padded[paddedCount - 2 - 2 * k],
                sheetNumber: k + 1,
                side: 'back'
            });
        }
        return spreads;
    }

    function exportToPDF(puzzles, difficulty, puzzlesPerPage = 4, solutionsMultiplier = 5, format = 'a4') {
        const { jsPDF } = window.jspdf;

        const isBooklet = format === 'a5-booklet';
        const isA5 = format === 'a5';

        const doc = new jsPDF({
            orientation: isBooklet ? 'landscape' : 'portrait',
            unit: 'mm',
            format: isA5 ? 'a5' : 'a4'
        });

        const pageWidth = isBooklet ? 148.5 : (isA5 ? 148 : 210);
        const scale = pageWidth / 210;

        const N = puzzles.length;
        const totalPuzzlePages = Math.ceil(N / puzzlesPerPage);

        const solutionsPerPage = puzzlesPerPage * solutionsMultiplier;
        const totalSolutionPages = Math.ceil(N / solutionsPerPage);
        const totalLogicalPages = totalPuzzlePages + totalSolutionPages;

        const isA5Mode = isA5 || isBooklet;
        const puzzleLayout = getLayout(puzzlesPerPage, pageWidth, isA5Mode);
        const solutionLayout = getLayout(solutionsPerPage, pageWidth, isA5Mode);

        function drawHeader(title, pageNum, totalPages, offsetX) {
            // Header Title
            doc.setFont("Helvetica", "bold");
            doc.setFontSize(20 * scale);
            doc.setTextColor(33, 37, 41); // Dark charcoal
            doc.text(title, offsetX + 20 * scale, 18 * scale);

            // Subtitle / Info
            doc.setFont("Helvetica", "normal");
            doc.setFontSize(10 * scale);
            doc.setTextColor(108, 117, 125); // Muted grey
            const diffText = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
            doc.text(`Difficulty: ${diffText}`, offsetX + 20 * scale, 24 * scale);

            // Footer / Page Number
            doc.setFontSize(9 * scale);
            doc.setTextColor(140, 140, 140);
            doc.text(`Page ${pageNum} of ${totalPages}`, offsetX + 190 * scale, 285 * scale, { align: 'right' });
        }

        function drawSudokuGrid(board, startX, startY, size, baseSize, givensBoard = null) {
            const cellSize = size / 9;

            // Draw grid lines
            for (let i = 0; i <= 9; i++) {
                const coord = i * cellSize;
                const isThick = (i % 3 === 0);

                doc.setLineWidth((isThick ? 0.65 : 0.2) * scale);
                doc.setDrawColor(40, 40, 40); // Dark grey lines

                // Horizontal line
                doc.line(startX, startY + coord, startX + size, startY + coord);
                // Vertical line
                doc.line(startX + coord, startY, startX + coord, startY + size);
            }

            // Draw numbers
            const baseFontSize = baseSize > 80 ? 17 : (baseSize > 60 ? 14 : 11);
            const fontSize = baseFontSize * scale;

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

        function drawFoldLine() {
            doc.setDrawColor(205, 205, 205);
            doc.setLineWidth(0.15);
            if (typeof doc.setLineDashPattern === 'function') {
                doc.setLineDashPattern([2, 2], 0);
            }
            doc.line(148.5, 4, 148.5, 206);
            if (typeof doc.setLineDashPattern === 'function') {
                doc.setLineDashPattern([], 0);
            }
        }

        function renderLogicalPage(pageSpec, offsetX) {
            if (!pageSpec) return;

            const isSolution = pageSpec.type === 'solution';
            const title = isSolution ? "Sudoku Solutions" : "Sudoku Puzzles";
            drawHeader(title, pageSpec.pageNum, totalLogicalPages, offsetX);

            const layout = isSolution ? solutionLayout : puzzleLayout;
            const perPage = isSolution ? solutionsPerPage : puzzlesPerPage;

            for (let gridIdx = 0; gridIdx < perPage; gridIdx++) {
                const puzzleIdx = pageSpec.pageIdx * perPage + gridIdx;
                if (puzzleIdx >= N) break;

                const pos = layout.positions[gridIdx];
                const gridSize = layout.size;
                const drawX = offsetX + pos.x;
                const drawY = pos.y;

                // Draw Label
                doc.setFont("Helvetica", "bold");
                doc.setFontSize(12 * scale);
                if (isSolution) {
                    doc.setTextColor(40, 167, 69); // Green Accent for solutions
                    doc.text(`Solution #${puzzleIdx + 1}`, drawX, drawY - 4 * scale);
                    drawSudokuGrid(puzzles[puzzleIdx].solution, drawX, drawY, gridSize, layout.baseSize, puzzles[puzzleIdx].puzzle);
                } else {
                    doc.setTextColor(33, 37, 41);
                    doc.text(`Puzzle #${puzzleIdx + 1}`, drawX, drawY - 4 * scale);
                    drawSudokuGrid(puzzles[puzzleIdx].puzzle, drawX, drawY, gridSize, layout.baseSize);
                }
            }
        }

        // Build logical pages list (puzzles first, then solutions)
        const logicalPages = [];
        for (let pageIdx = 0; pageIdx < totalPuzzlePages; pageIdx++) {
            logicalPages.push({
                type: 'puzzle',
                pageIdx,
                pageNum: pageIdx + 1
            });
        }
        for (let pageIdx = 0; pageIdx < totalSolutionPages; pageIdx++) {
            logicalPages.push({
                type: 'solution',
                pageIdx,
                pageNum: totalPuzzlePages + pageIdx + 1
            });
        }

        if (isBooklet) {
            const spreads = getBookletSpreads(logicalPages);
            spreads.forEach((spread, idx) => {
                if (idx > 0) {
                    doc.addPage();
                }
                renderLogicalPage(spread.left, 0);
                renderLogicalPage(spread.right, 148.5);
                drawFoldLine();
            });
        } else {
            logicalPages.forEach((pageSpec, idx) => {
                if (idx > 0) {
                    doc.addPage();
                }
                renderLogicalPage(pageSpec, 0);
            });
        }

        // Save PDF
        const suffix = isBooklet ? '_A5_booklet' : (isA5 ? '_A5' : '');
        doc.save(`SudokuGen_${difficulty}_${N}_puzzles${suffix}.pdf`);
    }

    // Expose to window
    window.SudokuPDF = {
        export: exportToPDF,
        getLayout: getLayout,
        getBookletSpreads: getBookletSpreads
    };

})();
