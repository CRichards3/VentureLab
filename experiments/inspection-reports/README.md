# Asfound (working slug: inspection-reports)

A phone-first condition record for small landlords and property managers. Photograph each item at move-in, again at move-out, and get a report that pairs the two. It records what was seen. It does not say who caused anything, whether it counts as ordinary use, or what anyone should pay.

The brief's name "Roomproof" is an existing App Store product in this category, so it was dropped. See RESEARCH.md.

## Try it
Double-click `dist/index.html`. Press **Open the sample comparison**. Everything runs offline from that one file.
On a phone, a file opened from a files app may not run properly. Serve it (`npx http-server dist`) or put it on any static host. Over plain `http://` on a local network it still works, using a built-in SHA-256.

## Develop
```
npm ci
npm run dev        # local server
npm test           # 5 files of unit tests; also writes the sample PDFs to fixtures/pdf
npm run build      # typecheck, dist/index.html, copy to ../../preview/inspection-reports.html
npm run smoke      # drives the built file; needs `playwright` resolvable, plus poppler (pdftotext, pdfimages, pdfinfo)
```
Playwright is not a dependency here; install it globally or set `NODE_PATH`.

## How it is put together
- `src/core`: no browser code. Diffing, statements, completeness, hashing, locking, backup, redaction, EXIF date.
- `src/pdf`: page writer and the two reports (pdf-lib).
- `src/ui`, `src/landing`: React. `src/storage/db.ts`: IndexedDB. `src/media/photo.ts`: downscaling.
- `src/demo`: the sample unit. `fixtures/photos`: its pictures. `fixtures/pdf`: sample reports.
- `scripts/render_scenes.py` models and renders the pictures with Blender's Python module; `finish_photos.py` sizes and labels them; `landing-assets.sh` rebuilds the landing pictures from real output.

## Decisions worth knowing
- **Wording is enforced.** `src/core/statements.ts` holds a list of banned words. Tests check every pair of conditions, and the smoke test checks the finished PDF text. A note typed by a person is never altered, but one that reads as a conclusion gets a hint.
- **Damaged is not red.** Conditions differ by shape, not alarm colour. Yellow means "different", in either direction. Improvements are listed the same way as damage. Nothing is ranked by severity.
- **Gaps are printed.** The report lists what was not checked and what has no photo.
- **A whole-room photo has no condition**, so nothing is claimed about a room in general.
- **Locking** hashes every condition, note, name, photo hash and the address into one code. Later remarks are dated and kept outside it. "Check this record" recomputes everything.
- **Photos** are re-encoded to at most 1600 px. This removes embedded metadata, GPS included; the camera's own date is read first and shown apart from the time the photo was added. The hash covers the stored copy, not the phone's original. The PDF embeds those exact bytes, so `pdfimages -j` followed by `sha256sum` reproduces the printed codes.

## Incomplete / mocked
- **The sample is made up.** Address, people and dates are invented and the pictures are 3D renders, each labelled.
- **Not tested on a real phone**, on Safari or on Firefox. Only Chromium with phone emulation. The camera button uses the standard `capture` attribute.
- **Codes do not prove time.** They show a copy is unchanged since locking. Someone with the device can set its clock, or edit the browser storage before locking. There is no outside timestamp.
- **The lock is a rule in the app**, not encryption. A casual or accidental change is detected. Someone skilled who controls the device could change a record and recompute its code, so the code only means something when the other side already holds a copy with the original one. The report says this.
- **Browser storage can be cleared** by the browser or the user. The app asks for persistent storage and nags about backups. Backups are not encrypted, and there is no sync.
- **No on-screen signature.** The PDF has lines to sign by hand.
- **No cleanliness scale, meter-value fields, video, voice notes or repair-stage photos.** Use notes, or a routine inspection.
- **Redaction** covers the names you entered. It cannot spot nicknames, other people's names, or faces.
- **Text outside Latin scripts** is placed in the PDF as a small picture, so it shows but cannot be searched. Mixed right-to-left lines may be ordered wrongly.
- **Very large records** (several hundred photos) are untested. Thumbnails use the full stored picture, and the PDF is built in memory.
- English only. Not a legal document in any place, and not checked by a lawyer.
- Nothing here can be bought; there is no account, payment or server.

## Licences
Runtime: react, react-dom, pdf-lib, @pdf-lib/fontkit (MIT); Atkinson Hyperlegible Next and Mono via @fontsource (OFL-1.1).
Build and test: vite, @vitejs/plugin-react, vite-plugin-singlefile, vitest, @types/* (MIT); typescript (Apache-2.0).
Pictures: original work, rendered with the `bpy` module (GPL tool, used only to make images; not shipped).
