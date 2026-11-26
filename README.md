# clipr

Clipr by TribeAWL: a private clipboard history for Chrome. Everything you copy (text, links, code, colours, images and screenshots) is saved, searchable and one keystroke away. Nothing leaves your device.

## Try it

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. Copy something, then press `Alt+Shift+V` (`⌥⇧V` on macOS).

## Develop

```bash
npm install
npm run lint      # ESLint
npm test          # unit tests (node --test)
npm run package   # lint + tests + Chrome Web Store checks → dist/clipr-<version>.zip
```

The extension is plain ES modules with no build step. `npm run package` refuses to build the zip if the manifest, icons, file references or remote-code rules would fail store review.

## How it works

| Part | Where |
| --- | --- |
| Saves copies and cuts on web pages, skipping password fields | `content/capture.js` |
| Catches page "Copy" buttons (`navigator.clipboard.write*`) | `content/page-hook.js` |
| Watches the clipboard for other apps and screenshots | `offscreen/watch.js` |
| Capture rules, storage, menus and badge | `background.js`, `background/`, `store/` |
| Popup: search, filters, preview, keyboard | `popup/` |
| Settings | `options/` |

Fonts: Nunito Sans, under the SIL Open Font License (`fonts/OFL.txt`).
