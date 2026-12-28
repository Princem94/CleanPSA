# CleanPSA

A fast, lightweight Progressive Web App (PWA) code and text editor built for copying, bundling, and exporting project files (`.html`, `.css`, `.js`, `.json`, `.sh`, `.py`) into clean `.txt` resources for AI notebooks.

**Live App:** [princem94.github.io/CleanPSA](https://github.io)

## Key Features

- **AI-Ready `.txt` Export (`🤖 .txt (AI)`):** Automatically wraps code with a `=== FILE: filename ===` header and exports as `filename_ext.txt` so AI notebooks read any code format reliably.
- **Multi-File Bundling (`📂 Open` & `➕ Bundle`):** Select multiple files from storage or append from the clipboard to merge an entire project into a single `project_bundle.txt`.
- **Silent Save & Native Share (`💾 Save` / `📤`):** Uses the File System Access API (`showSaveFilePicker`) to save without browser download banners, plus 1-tap Web Share (`navigator.share`) to send `.txt` bundles straight to other apps.
- **Android System Integration:**
  - **Open With:** Appears in Android's *Open with* menu for `.html`, `.css`, `.js`, `.json`, `.txt`, `.md`, `.sh`, and `.py` files.
  - **Share Sheet Target:** Highlight code in Acode or any browser and tap *Share → CleanPSA*.
- **Offline-First PWA:** Uses a network-first Service Worker for instant updates online and full offline editing when disconnected.
- **Responsive Design:** Adapts from a 5×2 beveled mobile toolbar (`#0E2836` / `#153A4C` dark theme + `#EFEFEF` light theme) to a single-row 10-button layout on tablets, Samsung DeX, and desktops (`>= 768px`).

## Desktop & External Keyboard Shortcuts

| Shortcut (`Ctrl` / `Cmd`) | Action |
| :--- | :--- |
| `Ctrl + S` | Save file (`💾 Save`) |
| `Ctrl + Shift + S` | Export as `.txt` for AI (`🤖 .txt (AI)`) |
| `Ctrl + F` | Open Find & Replace (`🔍`) |
| `Ctrl + O` | Open file(s) (`📂 Open`) |
| `Ctrl + Z` / `Ctrl + Y` | Undo / Redo |
| `Tab` | Insert 2 spaces in editor |

## Local Development (Alpine / Termux)

```sh
./run.sh
```
Starts a local Python HTTP server on `http://localhost:8080`.
