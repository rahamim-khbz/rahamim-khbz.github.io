# מסכת מכות — Hakham José Faur Talmud Study (Daf 2a–3b)

A static, GitHub Pages-ready scholarly web application pairing **Hakham José Faur's** *Makkot* shiurim (Daf 2a–3b, 8 classes across 11 sugyot) with **Mechon Mamre's** Hebrew Talmud text, associated **Miqra** pesuqim, and **Mishneh Torah** halakhot.

## Files
- `index.html` — Main application shell
- `styles.css` — Warm Sephardic/Andalusian scholarly manuscript theme
- `app.js` — Sugya reader, collapsible sources pane, playlist & persistent audio player
- `data/study-data.json` — Segmented sugyot, Mechon Mamre texts, sources, and Drive audio metadata
- `preview-self-contained.html` — Standalone single-file HTML bundle (works offline with zero `fetch` requests)

## Deploying to GitHub Pages
1. Create a GitHub repository (or push this `site/` directory to a branch such as `main` or `gh-pages`).
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select your branch and folder (`/` if the repository root contains `index.html`, or `/docs` if placed in `docs/`), and click **Save**.
4. Your site will be live at `https://<username>.github.io/<repo>/`.

## Audio Hosting Options
- **Default**: Streams directly from Google Drive (`https://drive.google.com/uc?export=download&id=<FILE_ID>`) with a one-click **Open in Drive** fallback.
- **Custom Proxy / Local Folder**: Click the gear icon (⚙) in the bottom audio bar to configure a Faurcast proxy template (e.g. `https://your-proxy/stream?id={id}`) or a local folder (e.g. `audio/` with `makkot_01_cleaned.mp3` / `makkot_01_original.mp3`).
