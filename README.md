# sudokugen

A client-side Sudoku puzzle generator and PDF worksheet creator built with vanilla HTML, CSS, and JavaScript. Generate Sudoku worksheets with matching solutions on demand, completely offline.

---

## Features

- **Difficulty Selection**: Choose between Easy, Medium, and Hard presets, adjusting the number of pre-filled numbers (givens).
- **Custom Layouts**: Select how many puzzles to display per page (1, 2, or 4 grid layouts).
- **Live Preview**: Review the generated puzzles and pages in-browser before export.
- **PDF Export & Print Formats**: Export as **A4** portrait single pages (default), **A5** portrait single pages, or **A5 Booklet** (A4 landscape sheets split in the center with saddle-stitch imposition for double-sided folding).
- **Solutions Page**: All solutions are grouped together and appended at the end of the PDF rather than being interleaved.
- **Privacy and Uniqueness**:
  - **Offline**: Runs entirely in the browser without any network requests or server backend.
  - **Uniqueness**: Compares new boards against previously generated ones in the session to prevent duplicates.
  - **Solvability**: Every generated puzzle is guaranteed to have a single valid solution.

---

## Tech Stack

- **Frontend**: Vanilla HTML5, CSS3, and JavaScript (ES6+).
- **PDF Generation**: [jsPDF](https://github.com/parallax/jsPDF) (bundled locally, offline-ready).

---

## Architecture

The project is structured as follows:

```
sudokugen/
├── index.html        # Main user interface (preview & controls)
├── style.css         # CSS styling
├── script.js         # Main UI logic & page coordination
├── solver.js         # Backtracking Sudoku solver & generator
├── pdf.js            # PDF compilation, page layout, & download routines
├── lib/
│   └── jspdf.umd.min.js  # Vendored offline jsPDF dependency
└── README.md         # Project documentation
```

---

## Getting Started

Since the project is built with vanilla client-side code, it doesn't require any build steps or package installation.

### Running Locally

You can run the application locally in one of the following ways:

#### Option A: Open directly in a browser
Double-click `index.html` (or drag and drop it into a browser tab) to open and run the application directly from your local file system.

#### Option B: Using Node.js
```bash
npx serve .
```

#### Option C: Using Python
```bash
python -m http.server 8080
```

If serving via Node.js or Python, open the server address (e.g., `http://localhost:8080` or `http://localhost:3000`) in your web browser.

---

## Generator & Solving Algorithm

The generator uses a backtracking-based Sudoku algorithm:
1. Generates a fully solved valid Sudoku board using random-fill backtracking.
2. Removes numbers one by one while checking for unique solvability.
3. Sets the number of givens based on the selected difficulty:
   - **Easy**: ~36–40 givens
   - **Medium**: ~28–34 givens
   - **Hard**: ~22–27 givens
4. Checks all previously generated puzzles in the session to ensure every puzzle in your PDF is unique.

---

## License

This project is open-source and available under the [MIT License](LICENSE).
