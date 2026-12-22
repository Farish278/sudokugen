(function () {
    'use strict';

    const state = {
        difficulty: 'easy',
        quantityMode: 'puzzles',
        totalPuzzles: 4,
        puzzlesPerPage: 4,
        solutionsMultiplier: 5,
        format: 'a4',
        puzzles: [],
        sessionHistory: new Set(),
        currentPage: 0
    };

    function getLogicalPageCount(count = state.totalPuzzles) {
        const puzzlePages = Math.ceil(count / state.puzzlesPerPage);
        const solutionsPerPage = state.puzzlesPerPage * state.solutionsMultiplier;
        const solutionPages = Math.ceil(count / solutionsPerPage);
        return puzzlePages + solutionPages;
    }

    function getTotalPages() {
        const count = state.puzzles.length > 0 ? state.puzzles.length : state.totalPuzzles;
        const logicalTotal = getLogicalPageCount(count);
        if (state.format === 'a5-booklet') {
            return Math.max(4, Math.ceil(logicalTotal / 4) * 4) / 2;
        }
        return logicalTotal;
    }

    function getPuzzlePageCount() {
        const count = state.puzzles.length > 0 ? state.puzzles.length : state.totalPuzzles;
        return Math.ceil(count / state.puzzlesPerPage);
    }

    const $ = (id) => document.getElementById(id);

    const puzzlesDecBtn = $('puzzles-dec');
    const puzzlesIncBtn = $('puzzles-inc');
    const puzzlesValue = $('puzzles-value');
    const quantityModeGroup = document.querySelector('.qty-mode-group');
    const pageCountInfo = $('page-count-info');
    const puzzleCountInfo = $('puzzle-count-info');
    const bookletSheetInfo = $('booklet-sheet-info');
    const sheetCountInfo = $('sheet-count-info');
    const sheetLabel = $('sheet-label');
    const bookletSheetLabel = $('booklet-sheet-label');
    const bookletHelpBtn = $('booklet-help-btn');
    const bookletHelpModal = $('booklet-help-modal');
    const bookletModalClose = $('booklet-modal-close');
    const guideAnimStage = $('guide-anim-stage');
    const guideAnimBadge = $('guide-anim-badge');
    const guideAnimViewport = $('guide-anim-viewport');
    const guideProgressDots = $('guide-progress-dots');
    const guideStepsList = $('guide-steps-list');
    const guidePrevBtn = $('guide-prev-btn');
    const guideNextBtn = $('guide-next-btn');
    const guidePlayBtn = $('guide-play-btn');
    const cinemaEggBtn = $('cinema-egg-btn');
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
        setupFormat();
        setupBookletHelp();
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
                
                updateSummary();
                if (state.puzzles.length > 0) {
                    const total = getTotalPages();
                    if (state.currentPage >= total) {
                        state.currentPage = total - 1;
                    }
                    renderPreview();
                    updateNav();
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

                updateSummary();
                if (state.puzzles.length > 0) {
                    const total = getTotalPages();
                    if (state.currentPage >= total) {
                        state.currentPage = total - 1;
                    }
                    renderPreview();
                    updateNav();
                }
            });
        });
    }

    function setupFormat() {
        document.querySelectorAll('.format-btn[data-format]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.format-btn[data-format]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                state.format = btn.dataset.format;

                updateSummary();
                if (state.puzzles.length > 0) {
                    const total = getTotalPages();
                    if (state.currentPage >= total) {
                        state.currentPage = total - 1;
                    }
                    renderPreview();
                    updateNav();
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

        if (state.format === 'a5-booklet') {
            const logicalTotal = getLogicalPageCount(state.totalPuzzles);
            const sheets = Math.max(1, Math.ceil(logicalTotal / 4));
            sheetCountInfo.textContent = sheets;
            sheetLabel.textContent = sheets === 1 ? 'A4 sheet' : 'A4 sheets';
            bookletSheetInfo.hidden = false;
            bookletHelpBtn.hidden = false;
        } else {
            bookletSheetInfo.hidden = true;
            bookletHelpBtn.hidden = true;
        }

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
            window.SudokuPDF.export(state.puzzles, state.difficulty, state.puzzlesPerPage, state.solutionsMultiplier, state.format);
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

    function buildLogicalPages() {
        const N = state.puzzles.length;
        const ppc = Math.ceil(N / state.puzzlesPerPage);
        const solutionsPerPage = state.puzzlesPerPage * state.solutionsMultiplier;
        const spc = Math.ceil(N / solutionsPerPage);
        const totalLogical = ppc + spc;

        const pages = [];
        for (let i = 0; i < ppc; i++) {
            pages.push({
                isSolution: false,
                pageIdx: i,
                pageNum: i + 1,
                totalLogical,
                totalSectionPages: ppc
            });
        }
        for (let i = 0; i < spc; i++) {
            pages.push({
                isSolution: true,
                pageIdx: i,
                pageNum: ppc + i + 1,
                totalLogical,
                totalSectionPages: spc
            });
        }
        return pages;
    }

    function updateNav() {
        const total = getTotalPages();
        const cur = state.currentPage;
        navPrev.disabled = cur === 0;
        navNext.disabled = cur === total - 1;

        navDots.innerHTML = '';
        if (state.format === 'a5-booklet') {
            const logicalPages = buildLogicalPages();
            const spreads = window.SudokuPDF.getBookletSpreads(logicalPages);
            spreads.forEach((spread, i) => {
                const dot = document.createElement('button');
                dot.className = 'nav-dot';
                if (i === cur) dot.classList.add('active');
                const hasSolution = (spread.left && spread.left.isSolution) || (spread.right && spread.right.isSolution);
                const hasPuzzle = (spread.left && !spread.left.isSolution) || (spread.right && !spread.right.isSolution);
                if (hasSolution && !hasPuzzle) dot.classList.add('solution');
                const sideLabel = spread.side === 'front' ? 'Front' : 'Back';
                dot.title = `Sheet ${spread.sheetNumber} · ${sideLabel}`;
                dot.addEventListener('click', () => {
                    state.currentPage = i;
                    renderPreview();
                    updateNav();
                });
                navDots.appendChild(dot);
            });
        } else {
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
    }

    function buildLogicalPageHTML(pageSpec) {
        if (!pageSpec) {
            return '<div class="booklet-blank">Blank page</div>';
        }

        const N = state.puzzles.length;
        const diffText = state.difficulty.charAt(0).toUpperCase() + state.difficulty.slice(1);
        const { isSolution, pageIdx, pageNum, totalLogical, totalSectionPages } = pageSpec;

        const solutionsPerPage = state.puzzlesPerPage * state.solutionsMultiplier;
        const currentPerPage = isSolution ? solutionsPerPage : state.puzzlesPerPage;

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

        const isA5Mode = state.format === 'a5' || state.format === 'a5-booklet';
        const layout = window.SudokuPDF.getLayout(currentPerPage, 210, isA5Mode);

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
        return ''
            + '<div class="page-header">'
            + '<div class="page-title">' + sectionLabel + '</div>'
            + '<div class="page-subtitle">' + diffText + ' · Page ' + (pageIdx + 1) + ' of ' + totalSectionPages + '</div>'
            + '</div>'
            + slotsHTML
            + '<div class="page-footer">'
            + '<span>' + pageNum + ' / ' + totalLogical + '</span>'
            + '</div>';
    }

    function renderPreview() {
        previewStage.innerHTML = '';

        if (state.puzzles.length === 0) return;

        const logicalPages = buildLogicalPages();
        const pageEl = document.createElement('div');

        if (state.format === 'a5-booklet') {
            const spreads = window.SudokuPDF.getBookletSpreads(logicalPages);
            const spread = spreads[state.currentPage];
            pageEl.className = 'preview-page layout-dynamic format-a5-booklet';
            pageEl.innerHTML = ''
                + '<div class="booklet-half">' + buildLogicalPageHTML(spread.left) + '</div>'
                + '<div class="booklet-half">' + buildLogicalPageHTML(spread.right) + '</div>';

            const sideLabel = spread.side === 'front' ? 'Front' : 'Back';
            bookletSheetLabel.textContent = `Sheet ${spread.sheetNumber} · ${sideLabel}`;
            bookletSheetLabel.hidden = false;
        } else {
            pageEl.className = 'preview-page layout-dynamic' + (state.format === 'a5' ? ' format-a5' : '');
            pageEl.innerHTML = buildLogicalPageHTML(logicalPages[state.currentPage]);
            bookletSheetLabel.hidden = true;
        }

        previewStage.appendChild(pageEl);
    }

    /* === A5 BOOKLET PRINT GUIDE MODAL === */

    function buildMiniHalf(pageNum, tag, isCover = false) {
        return ''
            + '<div class="mini-half">'
            + '<div class="mini-page-num' + (isCover ? ' is-cover' : '') + '">' + pageNum + '</div>'
            + '<div class="mini-grid" aria-hidden="true"></div>'
            + '<div class="mini-half-tag">' + tag + '</div>'
            + '</div>';
    }

    function buildFoldScene() {
        return ''
            + '<div class="scene">'
            +   '<div class="fold-booklet">'
            +     '<div class="fold-half fold-half-left">'
            +       '<div class="fold-face front">'
            +         '<div class="mini-page-num">4</div>'
            +         '<div class="mini-grid" aria-hidden="true"></div>'
            +         '<div class="mini-half-tag">Back cover</div>'
            +       '</div>'
            +       '<div class="fold-face back">'
            +         '<div class="mini-page-num">2</div>'
            +         '<div class="mini-grid" aria-hidden="true"></div>'
            +         '<div class="mini-half-tag">Inside left</div>'
            +       '</div>'
            +     '</div>'
            +     '<div class="fold-half fold-half-right">'
            +       '<div class="fold-face front">'
            +         '<div class="mini-page-num is-cover">1</div>'
            +         '<div class="mini-grid" aria-hidden="true"></div>'
            +         '<div class="mini-half-tag">Front cover</div>'
            +       '</div>'
            +       '<div class="fold-face back">'
            +         '<div class="mini-page-num">3</div>'
            +         '<div class="mini-grid" aria-hidden="true"></div>'
            +         '<div class="mini-half-tag">Inside right</div>'
            +       '</div>'
            +     '</div>'
            +     '<div class="spine-staples" aria-hidden="true">'
            +       '<span class="spine-staple"></span>'
            +       '<span class="spine-staple"></span>'
            +     '</div>'
            +   '</div>'
            + '</div>';
    }

    const GUIDE_MODES = {
        duplex: [
            {
                badge: 'Print dialog · Flip on short edge',
                duration: 4200,
                title: 'Choose Landscape & Short-Edge Duplex',
                desc: 'Open your PDF print dialog and select <strong>Landscape</strong>, <strong>100% / Actual size</strong>, and <strong>Two-sided → Flip on short edge</strong>.',
                render: () => ''
                    + '<div class="scene scene-duplex-settings">'
                    +   '<div class="mini-printer">'
                    +     '<div class="mini-printer-top">'
                    +       '<span class="mini-printer-label">Duplex Printer</span>'
                    +       '<span class="mini-printer-led"></span>'
                    +     '</div>'
                    +     '<div class="mini-printer-slot"></div>'
                    +   '</div>'
                    +   '<div class="mini-sheet sheet-feed-duplex">'
                    +     '<div class="mini-sheet-face">'
                    +       buildMiniHalf('4', 'Back')
                    +       buildMiniHalf('1', 'Cover', true)
                    +     '</div>'
                    +   '</div>'
                    +   '<div class="settings-pills">'
                    +     '<span class="setting-chip">Landscape</span>'
                    +     '<span class="setting-chip">100%</span>'
                    +     '<span class="setting-chip is-key">⇄ Flip on short edge</span>'
                    +   '</div>'
                    + '</div>'
            },
            {
                badge: 'Automatic flip · Both sides upright',
                duration: 4400,
                title: 'Printer flips along the short edge',
                desc: 'Pages <strong>4 | 1</strong> print on the front, then the sheet flips left-to-right so pages <strong>2 | 3</strong> print right-side-up on the back.',
                render: () => ''
                    + '<div class="scene">'
                    +   '<div class="flip-axis-line" aria-hidden="true"></div>'
                    +   '<div class="mini-sheet sheet-flip-short">'
                    +     '<div class="mini-sheet-face">'
                    +       '<span class="top-edge-marker">▲ TOP</span>'
                    +       buildMiniHalf('4', 'Front L')
                    +       buildMiniHalf('1', 'Front R', true)
                    +     '</div>'
                    +     '<div class="mini-sheet-face is-back">'
                    +       '<span class="top-edge-marker">▲ TOP</span>'
                    +       buildMiniHalf('2', 'Back L')
                    +       buildMiniHalf('3', 'Back R')
                    +     '</div>'
                    +   '</div>'
                    +   '<span class="flip-axis-label">⇄ Short-edge axis</span>'
                    + '</div>'
            },
            {
                badge: 'Finished · A5 Booklet ready',
                badgeSuccess: true,
                duration: 4600,
                title: 'Fold in half along the center crease',
                desc: 'Keep all printed sheets stacked in order, fold along the <strong>dashed center line</strong> with <strong>Page 1</strong> on the outside, and staple the spine if desired.',
                render: buildFoldScene
            }
        ],
        manual: [
            {
                badge: 'Pass 1 · Odd pages only (1, 3, 5…)',
                duration: 4000,
                title: 'Print Odd pages first',
                desc: 'In your print dialog, set <strong>Landscape</strong>, <strong>100% scale</strong>, and print <strong>Odd pages only</strong> (these are all the front sides: <strong>4 | 1</strong>, etc.).',
                render: () => ''
                    + '<div class="scene">'
                    +   '<div class="mini-printer">'
                    +     '<div class="mini-printer-top">'
                    +       '<span class="mini-printer-label">Pass 1 · Odd Pages</span>'
                    +       '<span class="mini-printer-led"></span>'
                    +     '</div>'
                    +     '<div class="mini-printer-slot"></div>'
                    +   '</div>'
                    +   '<div class="sheet-stack-ghost" aria-hidden="true"></div>'
                    +   '<div class="mini-sheet sheet-eject-odd">'
                    +     '<div class="mini-sheet-face">'
                    +       buildMiniHalf('4', 'Front L')
                    +       buildMiniHalf('1', 'Front R', true)
                    +       '<div class="print-sweep" aria-hidden="true"></div>'
                    +     '</div>'
                    +   '</div>'
                    + '</div>'
            },
            {
                badge: 'Flip left-to-right · Keep top edge up',
                duration: 4600,
                title: 'Flip stack on the short edge & reload',
                desc: 'Take the printed stack, flip it <strong>left-to-right</strong> (keep the <strong>▲ TOP</strong> edge at the top), and place it back in the tray so Sheet 1 feeds first.',
                render: () => ''
                    + '<div class="scene scene-manual-reload">'
                    +   '<div class="flip-axis-line" aria-hidden="true"></div>'
                    +   '<div class="mini-sheet sheet-manual-reload">'
                    +     '<div class="mini-sheet-face">'
                    +       '<span class="top-edge-marker">▲ TOP</span>'
                    +       buildMiniHalf('4', 'Printed')
                    +       buildMiniHalf('1', 'Printed', true)
                    +     '</div>'
                    +     '<div class="mini-sheet-face is-back is-blank">'
                    +       '<span class="top-edge-marker">▲ TOP</span>'
                    +       '<span class="mini-blank-label">Blank back side</span>'
                    +       '<span class="mini-blank-sub">Ready for Pass 2</span>'
                    +     '</div>'
                    +   '</div>'
                    +   '<div class="tray-slot">Paper input tray</div>'
                    + '</div>'
            },
            {
                badge: 'Pass 2 · Even pages only (2, 4, 6…)',
                duration: 4000,
                title: 'Print Even pages on the reverse',
                desc: 'Print <strong>Even pages only</strong> (pages <strong>2 | 3</strong>, etc.). If your printer outputs pages face-up in reverse stack order, also enable <strong>Reverse order</strong>.',
                render: () => ''
                    + '<div class="scene">'
                    +   '<div class="mini-printer">'
                    +     '<div class="mini-printer-top">'
                    +       '<span class="mini-printer-label">Pass 2 · Even Pages</span>'
                    +       '<span class="mini-printer-led"></span>'
                    +     '</div>'
                    +     '<div class="mini-printer-slot"></div>'
                    +   '</div>'
                    +   '<div class="sheet-stack-ghost" aria-hidden="true"></div>'
                    +   '<div class="mini-sheet sheet-eject-even">'
                    +     '<div class="mini-sheet-face">'
                    +       '<div class="mini-half even-ink-reveal">'
                    +         '<div class="mini-page-num">2</div>'
                    +         '<div class="mini-grid" aria-hidden="true"></div>'
                    +         '<div class="mini-half-tag">Back L</div>'
                    +       '</div>'
                    +       '<div class="mini-half even-ink-reveal">'
                    +         '<div class="mini-page-num">3</div>'
                    +         '<div class="mini-grid" aria-hidden="true"></div>'
                    +         '<div class="mini-half-tag">Back R</div>'
                    +       '</div>'
                    +       '<div class="print-sweep" aria-hidden="true"></div>'
                    +     '</div>'
                    +   '</div>'
                    + '</div>'
            },
            {
                badge: 'Finished · A5 Booklet ready',
                badgeSuccess: true,
                duration: 4600,
                title: 'Fold in half into your A5 booklet',
                desc: 'Align the sheets in order and fold along the <strong>dashed center line</strong> so <strong>Page 1</strong> is your front cover.',
                render: buildFoldScene
            }
        ]
    };

    const guideState = {
        mode: 'duplex',
        step: 0,
        isPlaying: true,
        timerId: null
    };

    function prefersReducedMotion() {
        return typeof window !== 'undefined'
            && typeof window.matchMedia === 'function'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function clearGuideTimer() {
        if (guideState.timerId !== null) {
            clearTimeout(guideState.timerId);
            guideState.timerId = null;
        }
    }

    function scheduleNextGuideStep() {
        clearGuideTimer();
        if (!guideState.isPlaying || bookletHelpModal.hidden) return;
        const steps = GUIDE_MODES[guideState.mode];
        const duration = steps[guideState.step].duration || 4200;
        guideState.timerId = setTimeout(() => {
            guideState.step = (guideState.step + 1) % steps.length;
            renderGuideStep();
        }, duration);
    }

    function updatePlayButton() {
        guideAnimStage.classList.toggle('is-paused', !guideState.isPlaying);
        guidePlayBtn.textContent = guideState.isPlaying ? '❚❚' : '▶';
        guidePlayBtn.setAttribute('aria-label', guideState.isPlaying ? 'Pause animation' : 'Play animation');
    }

    function renderGuideMode() {
        const steps = GUIDE_MODES[guideState.mode];

        document.querySelectorAll('.guide-tab[data-guide-mode]').forEach(tab => {
            const active = tab.dataset.guideMode === guideState.mode;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        guideStepsList.innerHTML = steps.map((s, idx) => ''
            + '<li class="guide-step' + (idx === guideState.step ? ' active' : '') + '" data-step-idx="' + idx + '" tabindex="0" role="button">'
            +   '<span class="guide-step-num">' + (idx + 1) + '</span>'
            +   '<div class="guide-step-content">'
            +     '<div class="guide-step-title">' + s.title + '</div>'
            +     '<div class="guide-step-desc">' + s.desc + '</div>'
            +   '</div>'
            + '</li>'
        ).join('');

        guideStepsList.querySelectorAll('.guide-step').forEach(item => {
            const jump = () => {
                guideState.step = parseInt(item.dataset.stepIdx, 10);
                renderGuideStep();
            };
            item.addEventListener('click', jump);
            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    jump();
                }
            });
        });

        renderGuideStep();
    }

    function renderGuideStep() {
        const steps = GUIDE_MODES[guideState.mode];
        const current = steps[guideState.step];

        guideAnimStage.dataset.mode = guideState.mode;
        guideAnimStage.dataset.step = String(guideState.step);
        guideAnimStage.style.setProperty('--step-duration', (current.duration || 4200) + 'ms');

        guideAnimBadge.innerHTML = ''
            + '<span class="anim-badge-dot' + (current.badgeSuccess ? ' is-success' : '') + '"></span>'
            + '<span>' + current.badge + '</span>';

        guideAnimViewport.innerHTML = current.render();

        guideProgressDots.innerHTML = steps.map((s, idx) => ''
            + '<button class="anim-dot' + (idx === guideState.step ? ' active' : '') + '" type="button" '
            + 'data-dot-idx="' + idx + '" aria-label="Step ' + (idx + 1) + ': ' + s.title + '"></button>'
        ).join('');

        guideProgressDots.querySelectorAll('.anim-dot').forEach(dot => {
            dot.addEventListener('click', () => {
                guideState.step = parseInt(dot.dataset.dotIdx, 10);
                renderGuideStep();
            });
        });

        guideStepsList.querySelectorAll('.guide-step').forEach((item, idx) => {
            item.classList.toggle('active', idx === guideState.step);
        });

        updatePlayButton();
        scheduleNextGuideStep();
    }

    function openBookletHelp() {
        bookletHelpModal.hidden = false;
        guideState.step = 0;
        guideState.isPlaying = !prefersReducedMotion();
        renderGuideMode();
        bookletModalClose.focus();
    }

    function closeBookletHelp() {
        if (bookletHelpModal.hidden) return;
        bookletHelpModal.hidden = true;
        clearGuideTimer();
        if (!bookletHelpBtn.hidden) {
            bookletHelpBtn.focus();
        }
    }

    function setupBookletHelp() {
        bookletHelpBtn.addEventListener('click', openBookletHelp);
        bookletModalClose.addEventListener('click', closeBookletHelp);

        bookletHelpModal.addEventListener('click', (e) => {
            if (e.target === bookletHelpModal) {
                closeBookletHelp();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !bookletHelpModal.hidden) {
                if (window.BookletCinema && window.BookletCinema.isOpen()) return;
                closeBookletHelp();
            }
        });

        if (cinemaEggBtn) {
            cinemaEggBtn.addEventListener('click', () => {
                if (!window.BookletCinema) return;
                const wasPlaying = guideState.isPlaying;
                clearGuideTimer();
                guideState.isPlaying = false;
                updatePlayButton();
                window.BookletCinema.open(guideState.mode, state.puzzles, () => {
                    if (!bookletHelpModal.hidden && wasPlaying) {
                        guideState.isPlaying = true;
                        updatePlayButton();
                        scheduleNextGuideStep();
                    }
                    cinemaEggBtn.focus();
                });
            });
        }

        document.querySelectorAll('.guide-tab[data-guide-mode]').forEach(tab => {
            tab.addEventListener('click', () => {
                const nextMode = tab.dataset.guideMode;
                if (nextMode === guideState.mode) return;
                guideState.mode = nextMode;
                guideState.step = 0;
                renderGuideMode();
            });
        });

        guidePrevBtn.addEventListener('click', () => {
            const len = GUIDE_MODES[guideState.mode].length;
            guideState.step = (guideState.step - 1 + len) % len;
            renderGuideStep();
        });

        guideNextBtn.addEventListener('click', () => {
            const len = GUIDE_MODES[guideState.mode].length;
            guideState.step = (guideState.step + 1) % len;
            renderGuideStep();
        });

        guidePlayBtn.addEventListener('click', () => {
            guideState.isPlaying = !guideState.isPlaying;
            updatePlayButton();
            if (guideState.isPlaying) {
                scheduleNextGuideStep();
            } else {
                clearGuideTimer();
            }
        });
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
