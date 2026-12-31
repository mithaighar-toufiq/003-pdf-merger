<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:050807,50:0a2e22,100:2dffb3&height=220&section=header&text=3%20PDF%20MERGER%20%28BEGINNER%29&fontSize=52&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Merge%20multiple%20PDF%20files%20into%20one%2C%20entirely%20in%20the%20browser.%20Files%20are%20never%20uploaded&descAlignY=60&descSize=16" width="100%"/>

[![Typing SVG](https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=700&size=20&duration=2200&pause=600&color=2DFFB3&center=true&vCenter=true&width=760&lines=Drag-and-drop%20or%20file%20picker%2C%20reorder%20files%20with%20Up%2FDown%2C%20re;Shows%20real%20page%20count%20per%20file%20before%20merging;Custom%20output%20file%20name%2C%20merged%20PDF%20downloads%20directly)](https://github.com/mithaighar-toufiq/003-pdf-merger)

![Language](https://img.shields.io/badge/JavaScript-2dffb3?style=for-the-badge)
![Stars](https://img.shields.io/github/stars/mithaighar-toufiq/003-pdf-merger?style=for-the-badge&color=ffd700)
![Built by](https://img.shields.io/badge/Built%20by-MITHAIGHAR%20TOUFIQ-black?style=for-the-badge)

</div>

---

Merge multiple PDF files into one, entirely in the browser. Files are never uploaded

## Features

| Feature | Details |
|---|---|
| **Feature** | Drag-and-drop or file picker, reorder files with Up/Down, remove files |
| **Feature** | Shows real page count per file before merging |
| **Feature** | Custom output file name, merged PDF downloads directly |

## How It Works

```mermaid
flowchart LR
    A[User] --> B["3 PDF Merger (Beginner)"]
    B --> C[Core Features]
    C --> D[Result]
```

---

## Project Details

# #3 PDF Merger (Beginner)

Built by MITHAIGHAR TOUFIQ

Merge multiple PDF files into one, entirely in the browser. Files are never uploaded.

## Features
- Drag-and-drop or file picker, reorder files with Up/Down, remove files
- Shows real page count per file before merging
- Custom output file name, merged PDF downloads directly
- Real client-side PDF parser/merger written from scratch (no libraries): parses PDF objects and the page tree, copies pages and their resources with renumbered references, inherits MediaBox/Resources/Rotate from page-tree parents, and rebuilds a valid xref table

## How to run
Double-click `index.html`. Works offline via `file://`. No server, no internet, no install.

## Tech
Single self-contained HTML file, inline CSS + vanilla JavaScript. No CDN, no external fonts/images/APIs.

## Honest limitations
- Supports classic, unencrypted PDFs. PDFs using compressed object streams / xref streams (produced by some modern generators), encrypted PDFs, and PDFs with complex interactive forms are detected and rejected with a clear error instead of producing a broken file.
- Bookmarks/outlines and document metadata of the source files are not carried over.
- 50 MB per-file limit. Always open and verify the merged output before relying on it.

---

<div align="center">

### Built by MITHAIGHAR TOUFIQ

Founder, TOUSI — Agentic AI Ecosystem

[GitHub](https://github.com/mithaighar-toufiq) · [X](https://x.com/Toufiq_ts)

</div>
