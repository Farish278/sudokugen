(function () {
    'use strict';

    const state = {
        difficulty: 'easy',
        totalPuzzles: 4,
        puzzlesPerPage: 4,
        puzzles: [],
        sessionHistory: new Set(),
        currentPage: 0
    };

    function getTotalPages() {
        const pp = Math.ceil(state.totalPuzzles / state.puzzlesPerPage);
        return pp * 2;
    }

    function getPuzzlePageCount() {
        return Math.ceil(state.totalPuzzles / state.puzzlesPerPage);
    }

    const $ = (id) => document.getElementById(id);

    const puzzlesDecBtn = $('puzzles-dec');
    const puzzlesIncBtn = $('puzzles-inc');
    const puzzlesValue = $('puzzles-value');
    const pageCountInfo = $('page-count-info');
    const puzzleCountInfo = $('puzzle-count-info');
    const generateBtn = $('generate-btn');
    const downloadBtn = $('download-btn');
    const previewStage = $('preview-stage');
    const emptyState = $('empty-state');
    const pageNav = $('page-nav');
    const navDots = $('nav-dots');
    const navPrev = $('nav-prev');
    const navNext = $('nav-next');
    const genOverlay = $('gen-overlay');
    const workspace = $('workspace');

    function init() {
        setupDifficulty();
        setupPuzzlesStepper();
        setupPerPage();
        updateSummary();

        generateBtn.addEventListener('click', handleGenerate);
        downloadBtn.addEventListener('click', handleDownload);

        navPrev.addEventListener('click', () => navigatePage(-1));
        navNext.addEventListener('click', () => navigatePage(1));
    }

    function setupDifficulty() {
        document.querySelectorAll('.pill[data-diff]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.pill[data-diff]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.difficulty = btn.dataset.diff;
            });
        });
    }

    function setupPuzzlesStepper() {
        puzzlesDecBtn.addEventListener('click', () => adjustPuzzles(-1));
        puzzlesIncBtn.addEventListener('click', () => adjustPuzzles(1));
    }

    function adjustPuzzles(delta) {
        let val = state.totalPuzzles + delta;
        val = Math.max(1, Math.min(16, val));
        state.totalPuzzles = val;
        puzzlesValue.textContent = val;
        updateSummary();
    }

    function setupPerPage() {
        document.querySelectorAll('.pp-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.pp-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.puzzlesPerPage = parseInt(btn.dataset.pp, 10);
                updateSummary();
            });
        });
    }

    function updateSummary() {
        const ppc = Math.ceil(state.totalPuzzles / state.puzzlesPerPage);
        const pageText = ppc === 1 ? 'page' : 'pages';
        const puzText = state.totalPuzzles === 1 ? 'puzzle' : 'puzzles';
        pageCountInfo.textContent = ppc;
        document.getElementById('page-label').textContent = pageText;
        document.getElementById('puzzle-label').textContent = puzText;
        puzzleCountInfo.textContent = state.totalPuzzles;
    }

    function handleGenerate() {
        genOverlay.hidden = false;
        generateBtn.disabled = true;

        setTimeout(() => {
            try {
                const newPuzzles = [];
                for (let i = 0; i < state.totalPuzzles; i++) {
                    const puzzleObj = window.Sudoku.generatePuzzle(state.difficulty, state.sessionHistory);
                    newPuzzles.push(puzzleObj);
                }
                state.puzzles = newPuzzles;
                state.currentPage = 0;

                emptyState.hidden = true;
                renderPreview();
                updateNav();
                pageNav.hidden = false;
                downloadBtn.disabled = false;
            } catch (err) {
                console.error(err);
                emptyState.hidden = false;
                pageNav.hidden = true;
            } finally {
                genOverlay.hidden = true;
                generateBtn.disabled = false;
            }
        }, 40);
    }

    function handleDownload() {
        if (state.puzzles.length === 0) return;
        try {
            window.SudokuPDF.export(state.puzzles, state.difficulty, state.puzzlesPerPage);
        } catch (err) {
            console.error(err);
        }
    }

    function navigatePage(dir) {
        const total = getTotalPages();
        const next = state.currentPage + dir;
        if (next < 0 || next >= total) return;
        state.currentPage = next;
        renderPreview();
        updateNav();
    }

    function updateNav() {
        const total = getTotalPages();
        const cur = state.currentPage;
        navPrev.disabled = cur === 0;
        navNext.disabled = cur === total - 1;

        navDots.innerHTML = '';
        const ppc = getPuzzlePageCount();
        for (let i = 0; i < total; i++) {
            const dot = document.createElement('button');
            dot.className = 'nav-dot';
            if (i === cur) dot.classList.add('active');
            if (i >= ppc) dot.classList.add('solution');
            dot.addEventListener('click', () => {
                state.currentPage = i;
                renderPreview();
                updateNav();
            });
            navDots.appendChild(dot);
        }
    }

    function renderPreview() {
        previewStage.innerHTML = '';

        if (state.puzzles.length === 0) return;

        const N = state.puzzles.length;
        const ppc = getPuzzlePageCount();
        const cur = state.currentPage;
        const diffText = state.difficulty.charAt(0).toUpperCase() + state.difficulty.slice(1);
        const total = getTotalPages();

        const isSolution = cur >= ppc;
        const pageIdx = isSolution ? cur - ppc : cur;

        const pageEl = document.createElement('div');
        pageEl.className = 'preview-page layout-' + state.puzzlesPerPage;

        const slots = [];
        for (let g = 0; g < state.puzzlesPerPage; g++) {
            const pIdx = pageIdx * state.puzzlesPerPage + g;
            if (pIdx >= N) break;
            const puzzle = state.puzzles[pIdx];
            const board = isSolution ? puzzle.solution : puzzle.puzzle;
            const givens = puzzle.puzzle;
            const label = isSolution ? 'Solution #' + (pIdx + 1) : 'Puzzle #' + (pIdx + 1);
            slots.push({ label, board, givens, slotIdx: g, isSolution });
        }

        let slotsHTML = '';
        for (const s of slots) {
            let cellsHTML = '';
            for (let i = 0; i < 81; i++) {
                const val = s.board[i];
                if (val > 0) {
                    const isGiven = s.givens[i] > 0;
                    const cls = isGiven ? 'sudoku-cell given' : 'sudoku-cell solved';
                    cellsHTML += '<div class="' + cls + '">' + val + '</div>';
                } else {
                    cellsHTML += '<div class="sudoku-cell"></div>';
                }
            }
            slotsHTML += '<div class="grid-slot slot-' + s.slotIdx + '">'
                + '<div class="grid-slot-label' + (s.isSolution ? ' solution' : '') + '">' + s.label + '</div>'
                + '<div class="sudoku-grid">' + cellsHTML + '</div>'
                + '</div>';
        }

        const sectionLabel = isSolution ? 'Solutions' : 'Puzzles';
        pageEl.innerHTML = ''
            + '<div class="page-header">'
            + '<div class="page-title">' + sectionLabel + '</div>'
            + '<div class="page-subtitle">' + diffText + ' · Page ' + (pageIdx + 1) + ' of ' + ppc + '</div>'
            + '</div>'
            + slotsHTML
            + '<div class="page-footer">'
            + '<span>' + (cur + 1) + ' / ' + total + '</span>'
            + '</div>';

        previewStage.appendChild(pageEl);
    }

    init();

})();
