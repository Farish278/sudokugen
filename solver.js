// Sudoku Solver and Generator Engine
// This file is run in the browser and exposes a global `Sudoku` object.

(function () {
    'use strict';

    class SudokuSolverState {
        constructor() {
            this.rows = new Uint16Array(9);
            this.cols = new Uint16Array(9);
            this.boxes = new Uint16Array(9);
        }

        boxIndex(r, c) {
            return Math.floor(r / 3) * 3 + Math.floor(c / 3);
        }

        clear() {
            this.rows.fill(0);
            this.cols.fill(0);
            this.boxes.fill(0);
        }

        init(board) {
            this.clear();
            for (let i = 0; i < 81; i++) {
                const val = board[i];
                if (val > 0) {
                    const r = Math.floor(i / 9);
                    const c = i % 9;
                    const b = this.boxIndex(r, c);
                    const mask = 1 << val;
                    this.rows[r] |= mask;
                    this.cols[c] |= mask;
                    this.boxes[b] |= mask;
                }
            }
        }

        isValid(r, c, val) {
            const mask = 1 << val;
            const b = this.boxIndex(r, c);
            return (this.rows[r] & mask) === 0 &&
                   (this.cols[c] & mask) === 0 &&
                   (this.boxes[b] & mask) === 0;
        }

        place(r, c, val) {
            const mask = 1 << val;
            const b = this.boxIndex(r, c);
            this.rows[r] |= mask;
            this.cols[c] |= mask;
            this.boxes[b] |= mask;
        }

        remove(r, c, val) {
            const mask = ~(1 << val);
            const b = this.boxIndex(r, c);
            this.rows[r] &= mask;
            this.cols[c] &= mask;
            this.boxes[b] &= mask;
        }
    }

    // Fast solution counter (up to limit)
    function countSolutions(board, limit = 2) {
        const boardCopy = new Uint8Array(board);
        const state = new SudokuSolverState();
        state.init(boardCopy);
        let count = 0;

        function solve(index) {
            if (count >= limit) return;
            if (index === 81) {
                count++;
                return;
            }

            if (boardCopy[index] !== 0) {
                solve(index + 1);
                return;
            }

            const r = Math.floor(index / 9);
            const c = index % 9;

            for (let val = 1; val <= 9; val++) {
                if (state.isValid(r, c, val)) {
                    state.place(r, c, val);
                    boardCopy[index] = val;

                    solve(index + 1);

                    boardCopy[index] = 0;
                    state.remove(r, c, val);
                }
            }
        }

        solve(0);
        return count;
    }

    // Generate a completed valid board
    function generateFullBoard() {
        const board = new Uint8Array(81);
        const state = new SudokuSolverState();
        state.init(board);

        function fill(index) {
            if (index === 81) return true;

            const r = Math.floor(index / 9);
            const col = index % 9;

            const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
            for (let i = nums.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [nums[i], nums[j]] = [nums[j], nums[i]];
            }

            for (let i = 0; i < 9; i++) {
                const val = nums[i];
                if (state.isValid(r, col, val)) {
                    state.place(r, col, val);
                    board[index] = val;

                    if (fill(index + 1)) return true;

                    board[index] = 0;
                    state.remove(r, col, val);
                }
            }
            return false;
        }

        fill(0);
        return board;
    }

    // Helper to get all valid candidates for a cell
    function getCandidates(board, idx) {
        const r = Math.floor(idx / 9);
        const c = idx % 9;
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        const used = new Uint8Array(10);
        for (let i = 0; i < 9; i++) {
            used[board[r * 9 + i]] = 1;
            used[board[i * 9 + c]] = 1;
        }
        for (let dr = 0; dr < 3; dr++) {
            for (let dc = 0; dc < 3; dc++) {
                used[board[(br + dr) * 9 + (bc + dc)]] = 1;
            }
        }
        const candidates = [];
        for (let num = 1; num <= 9; num++) {
            if (used[num] === 0) candidates.push(num);
        }
        return candidates;
    }

    // Helper to check if a specific digit is a candidate for a cell
    function isCandidate(board, idx, num) {
        const r = Math.floor(idx / 9);
        const c = idx % 9;
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        for (let i = 0; i < 9; i++) {
            if (board[r * 9 + i] === num) return false;
            if (board[i * 9 + c] === num) return false;
        }
        for (let dr = 0; dr < 3; dr++) {
            for (let dc = 0; dc < 3; dc++) {
                if (board[(br + dr) * 9 + (bc + dc)] === num) return false;
            }
        }
        return true;
    }

    // Solves a Sudoku puzzle using ONLY Naked Singles and Hidden Singles.
    // Returns { solved: boolean, cellsFilled: number }
    function solveLogical(board) {
        const boardCopy = new Uint8Array(board);
        let changed = true;
        let cellsFilled = 0;
        for (let i = 0; i < 81; i++) {
            if (boardCopy[i] !== 0) cellsFilled++;
        }

        while (changed && cellsFilled < 81) {
            changed = false;

            // 1. Naked Singles
            for (let i = 0; i < 81; i++) {
                if (boardCopy[i] === 0) {
                    const candidates = getCandidates(boardCopy, i);
                    if (candidates.length === 1) {
                        boardCopy[i] = candidates[0];
                        cellsFilled++;
                        changed = true;
                        break;
                    }
                }
            }
            if (changed) continue;

            // 2. Hidden Singles in Rows
            for (let r = 0; r < 9; r++) {
                for (let num = 1; num <= 9; num++) {
                    let hasNum = false;
                    for (let c = 0; c < 9; c++) {
                        if (boardCopy[r * 9 + c] === num) {
                            hasNum = true;
                            break;
                        }
                    }
                    if (hasNum) continue;

                    let possibleCols = [];
                    for (let c = 0; c < 9; c++) {
                        const idx = r * 9 + c;
                        if (boardCopy[idx] === 0 && isCandidate(boardCopy, idx, num)) {
                            possibleCols.push(c);
                        }
                    }
                    if (possibleCols.length === 1) {
                        const idx = r * 9 + possibleCols[0];
                        boardCopy[idx] = num;
                        cellsFilled++;
                        changed = true;
                        break;
                    }
                }
                if (changed) break;
            }
            if (changed) continue;

            // 3. Hidden Singles in Columns
            for (let c = 0; c < 9; c++) {
                for (let num = 1; num <= 9; num++) {
                    let hasNum = false;
                    for (let r = 0; r < 9; r++) {
                        if (boardCopy[r * 9 + c] === num) {
                            hasNum = true;
                            break;
                        }
                    }
                    if (hasNum) continue;

                    let possibleRows = [];
                    for (let r = 0; r < 9; r++) {
                        const idx = r * 9 + c;
                        if (boardCopy[idx] === 0 && isCandidate(boardCopy, idx, num)) {
                            possibleRows.push(r);
                        }
                    }
                    if (possibleRows.length === 1) {
                        const idx = possibleRows[0] * 9 + c;
                        boardCopy[idx] = num;
                        cellsFilled++;
                        changed = true;
                        break;
                    }
                }
                if (changed) break;
            }
            if (changed) continue;

            // 4. Hidden Singles in Boxes
            for (let b = 0; b < 9; b++) {
                const br = Math.floor(b / 3) * 3;
                const bc = (b % 3) * 3;
                for (let num = 1; num <= 9; num++) {
                    let hasNum = false;
                    for (let dr = 0; dr < 3; dr++) {
                        for (let dc = 0; dc < 3; dc++) {
                            if (boardCopy[(br + dr) * 9 + (bc + dc)] === num) {
                                hasNum = true;
                                break;
                            }
                        }
                        if (hasNum) break;
                    }
                    if (hasNum) continue;

                    let possibleCells = [];
                    for (let dr = 0; dr < 3; dr++) {
                        for (let dc = 0; dc < 3; dc++) {
                            const idx = (br + dr) * 9 + (bc + dc);
                            if (boardCopy[idx] === 0 && isCandidate(boardCopy, idx, num)) {
                                possibleCells.push(idx);
                            }
                        }
                    }
                    if (possibleCells.length === 1) {
                        boardCopy[possibleCells[0]] = num;
                        cellsFilled++;
                        changed = true;
                        break;
                    }
                }
                if (changed) break;
            }
        }

        return { solved: cellsFilled === 81, cellsFilled };
    }

    // Remove cells to reach difficulty target while maintaining unique solution
    function generatePuzzle(difficulty, sessionHistory = new Set()) {
        // Target number of remaining cells (givens)
        // Easy: 36-40 (avg 38)
        // Medium: 28-34 (avg 31)
        // Hard: 22-27 (avg 25)
        let targetGivens;
        if (difficulty === 'easy') {
            targetGivens = Math.floor(Math.random() * 5) + 36; // 36 to 40
        } else if (difficulty === 'medium') {
            targetGivens = Math.floor(Math.random() * 7) + 28; // 28 to 34
        } else {
            targetGivens = Math.floor(Math.random() * 6) + 22; // 22 to 27
        }

        const maxBoardAttempts = 10;
        const maxShufflingsPerBoard = 20;

        for (let bAttempt = 0; bAttempt < maxBoardAttempts; bAttempt++) {
            const solution = generateFullBoard();
            const board = new Uint8Array(solution);

            for (let sAttempt = 0; sAttempt < maxShufflingsPerBoard; sAttempt++) {
                // Reset board to solution for a new shuffle path
                board.set(solution);

                // Create shuffled list of indices
                const indices = [];
                for (let i = 0; i < 81; i++) indices.push(i);
                for (let i = indices.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [indices[i], indices[j]] = [indices[j], indices[i]];
                }

                let givensCount = 81;

                for (let i = 0; i < 81; i++) {
                    const idx = indices[i];
                    const temp = board[idx];
                    board[idx] = 0;
                    givensCount--;

                    // If removing it creates more than 1 solution, put it back
                    if (countSolutions(board, 2) !== 1) {
                        board[idx] = temp;
                        givensCount++;
                    }

                    // If we hit our target, stop removing
                    if (givensCount <= targetGivens) {
                        break;
                    }
                }

                // Convert board to string representation for session history tracking
                const boardStr = Array.from(board).join('');
                if (!sessionHistory.has(boardStr)) {
                    const isEasyToSolve = solveLogical(board).solved;

                    let matchesDifficulty = false;
                    if (difficulty === 'easy' && isEasyToSolve) {
                        matchesDifficulty = true;
                    } else if (difficulty !== 'easy' && !isEasyToSolve) {
                        matchesDifficulty = true;
                    }

                    if (matchesDifficulty) {
                        sessionHistory.add(boardStr);
                        return {
                            puzzle: Array.from(board),
                            solution: Array.from(solution),
                            givens: givensCount
                        };
                    }
                }
            }
        }

        // Fallback: just return the last generated board if we exceed attempts
        const solution = generateFullBoard();
        const board = new Uint8Array(solution);
        let givensCount = 81;
        const indices = Array.from({length: 81}, (_, i) => i).sort(() => Math.random() - 0.5);
        for (let i = 0; i < 81; i++) {
            const idx = indices[i];
            const temp = board[idx];
            board[idx] = 0;
            givensCount--;
            if (countSolutions(board, 2) !== 1) {
                board[idx] = temp;
                givensCount++;
            }
            if (givensCount <= targetGivens) {
                break;
            }
        }
        return {
            puzzle: Array.from(board),
            solution: Array.from(solution),
            givens: givensCount
        };
    }

    // Expose Sudoku to window
    window.Sudoku = {
        generatePuzzle: generatePuzzle,
        countSolutions: countSolutions,
        generateFullBoard: generateFullBoard
    };

})();
