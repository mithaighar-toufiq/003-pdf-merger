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
