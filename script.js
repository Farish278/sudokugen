(function () {
    'use strict';

    const state = {
        difficulty: 'easy',
        quantityMode: 'puzzles',
        totalPuzzles: 4,
        puzzlesPerPage: 4,
        solutionsMultiplier: 5,
        puzzles: [],
        sessionHistory: new Set(),
        currentPage: 0
    };

    function getTotalPages() {
        const puzzlePages = Math.ceil(state.totalPuzzles / state.puzzlesPerPage);
        const solutionsPerPage = state.puzzlesPerPage * state.solutionsMultiplier;
        const solutionPages = Math.ceil(state.totalPuzzles / solutionsPerPage);
        return puzzlePages + solutionPages;
    }

    function getPuzzlePageCount() {
        return Math.ceil(state.totalPuzzles / state.puzzlesPerPage);
    }

    const $ = (id) => document.getElementById(id);

    const puzzlesDecBtn = $('puzzles-dec');
    const puzzlesIncBtn = $('puzzles-inc');
    const puzzlesValue = $('puzzles-value');
    const quantityModeGroup = document.querySelector('.qty-mode-group');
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
        setupQuantityMode();
        setupPuzzlesStepper();
        setupPerPage();
        setupSolutionsPerPage();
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

    function setupQuantityMode() {
        quantityModeGroup.addEventListener('click', (e) => {
            const btn = e.target.closest('.qty-mode');
            if (!btn) return;
            if (btn.classList.contains('active')) return;
            quantityModeGroup.querySelectorAll('.qty-mode').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.quantityMode = btn.dataset.mode;
            if (state.quantityMode === 'pages') {
                let pages = Math.ceil(state.totalPuzzles / state.puzzlesPerPage);
                pages = Math.max(1, pages);
                state.totalPuzzles = pages * state.puzzlesPerPage;
            }
            updateSummary();
        });
    }

    function setupPuzzlesStepper() {
        puzzlesDecBtn.addEventListener('click', () => adjustPuzzles(-1));
        puzzlesIncBtn.addEventListener('click', () => adjustPuzzles(1));

        puzzlesValue.addEventListener('change', handleManualInput);
        puzzlesValue.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                puzzlesValue.blur();
            }
        });
    }

    function handleManualInput() {
        let val = parseInt(puzzlesValue.value, 10);
        if (isNaN(val) || val < 1) {
            val = 1;
        }
        if (state.quantityMode === 'pages') {
            state.totalPuzzles = val * state.puzzlesPerPage;
        } else {
            state.totalPuzzles = val;
        }
        updateSummary();
    }

    function adjustPuzzles(delta) {
        if (state.quantityMode === 'pages') {
            const currentPages = Math.ceil(state.totalPuzzles / state.puzzlesPerPage);
            let val = currentPages + delta;
            val = Math.max(1, val);
            state.totalPuzzles = val * state.puzzlesPerPage;
        } else {
            let val = state.totalPuzzles + delta;
            val = Math.max(1, val);
            state.totalPuzzles = val;
        }
        updateSummary();
    }

    function setupPerPage() {
        document.querySelectorAll('.pp-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const oldPp = state.puzzlesPerPage;
                document.querySelectorAll('.pp-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.puzzlesPerPage = parseInt(btn.dataset.pp, 10);
                
                if (state.quantityMode === 'pages') {
                    let pages = Math.ceil(state.totalPuzzles / oldPp);
                    pages = Math.max(1, pages);
                    state.totalPuzzles = pages * state.puzzlesPerPage;
                }
                
                if (state.puzzles.length > 0) {
                    const total = getTotalPages();
                    if (state.currentPage >= total) {
                        state.currentPage = total - 1;
                    }
                    renderPreview();
                    updateNav();
                } else {
                    updateSummary();
                }
            });
        });
    }

    function setupSolutionsPerPage() {
        document.querySelectorAll('.sol-pp-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.sol-pp-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.solutionsMultiplier = parseInt(btn.dataset.solPp, 10);
                
                if (state.puzzles.length > 0) {
                    const total = getTotalPages();
                    if (state.currentPage >= total) {
                        state.currentPage = total - 1;
                    }
                    renderPreview();
                    updateNav();
                } else {
                    updateSummary();
                }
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

        if (state.quantityMode === 'pages') {
            puzzlesValue.value = ppc;
        } else {
            puzzlesValue.value = state.totalPuzzles;
        }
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
            window.SudokuPDF.export(state.puzzles, state.difficulty, state.puzzlesPerPage, state.solutionsMultiplier);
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
        
        const solutionsPerPage = state.puzzlesPerPage * state.solutionsMultiplier;
        const currentPerPage = isSolution ? solutionsPerPage : state.puzzlesPerPage;

        const pageEl = document.createElement('div');
        pageEl.className = 'preview-page layout-dynamic';

        const slots = [];
        for (let g = 0; g < currentPerPage; g++) {
            const pIdx = pageIdx * currentPerPage + g;
            if (pIdx >= N) break;
            const puzzle = state.puzzles[pIdx];
            const board = isSolution ? puzzle.solution : puzzle.puzzle;
            const givens = puzzle.puzzle;
            const label = isSolution ? 'Solution #' + (pIdx + 1) : 'Puzzle #' + (pIdx + 1);
            slots.push({ label, board, givens, slotIdx: g, isSolution });
        }

        const layout = window.SudokuPDF.getLayout(currentPerPage);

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

            const pos = layout.positions[s.slotIdx];
            const sizePercent = (layout.size / 210) * 100;
            const leftPercent = (pos.x / 210) * 100;
            const topPercent = (pos.y / 210) * 100;

            const fontSizeCqw = (layout.size / 210) * 8.5;
            const labelFontSizeCqw = (layout.size / 210) * 4.8;

            const slotStyle = `width: ${sizePercent}cqw; height: ${sizePercent}cqw; left: ${leftPercent}cqw; top: ${topPercent}cqw;`;
            const gridStyle = `--cell-font-size: ${fontSizeCqw}cqw;`;
            const labelStyle = `font-size: ${labelFontSizeCqw}cqw;`;

            slotsHTML += '<div class="grid-slot" style="' + slotStyle + '">'
                + '<div class="grid-slot-label' + (s.isSolution ? ' solution' : '') + '" style="' + labelStyle + '">' + s.label + '</div>'
                + '<div class="sudoku-grid" style="' + gridStyle + '">' + cellsHTML + '</div>'
                + '</div>';
        }

        const sectionLabel = isSolution ? 'Solutions' : 'Puzzles';
        const totalSectionPages = isSolution ? Math.ceil(N / solutionsPerPage) : ppc;
        pageEl.innerHTML = ''
            + '<div class="page-header">'
            + '<div class="page-title">' + sectionLabel + '</div>'
            + '<div class="page-subtitle">' + diffText + ' · Page ' + (pageIdx + 1) + ' of ' + totalSectionPages + '</div>'
            + '</div>'
            + slotsHTML
            + '<div class="page-footer">'
            + '<span>' + (cur + 1) + ' / ' + total + '</span>'
            + '</div>';

        previewStage.appendChild(pageEl);
    }

    init();

    if (typeof window !== 'undefined' && window.__TEST_HOOK__) {
        window.__TEST_HOOK__({
            state,
            getTotalPages,
            getPuzzlePageCount,
            renderPreview
        });
    }

})();
