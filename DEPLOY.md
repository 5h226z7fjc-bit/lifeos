# Deploy LifeOS on GitHub Pages

This local-only build uses plain HTML, CSS and JavaScript. Hosting on GitHub Pages with GitHub Free requires a public repository. The repository contains the app code. Your notes, check-ins, and other entries are stored in your device’s browser or installed web app. Keep any downloaded JSON backups out of the repository.

## Before you deploy

If you have existing LifeOS entries, open your current copy and choose **Settings → Export backup**. Keep the resulting JSON file somewhere private so you can restore it on your iPhone. The ZIP contains the app, with no personal records from your old browser.

If LifeOS is already on GitHub Pages, upload the extracted files to the root of your existing repository and commit them together. Keep the same Pages URL to retain access to your locally saved records.

## Publish when you’re ready

1. Unzip the download. Use the folder where you can see `index.html`, `app.js`, `sw.js` and `manifest.webmanifest`.
2. Create a **public** GitHub repository named `lifeos`. On the repository page, choose **Add file → Upload files** or the **uploading an existing file** link for an empty repository. Upload the extracted files directly to the repository root. Commit them to `main`. The ZIP itself stays on your computer.
3. Include the hidden, empty `.nojekyll` file from the ZIP. If your file picker hides it, use **Add file → Create new file** in the repository, name it `.nojekyll`, and commit it. This tells Pages to serve the static files directly.
4. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then **main** and **/(root)**. Select **Save**.
5. When the deployment finishes, **Settings → Pages** shows the HTTPS address, usually `https://YOUR-USERNAME.github.io/lifeos/`. Use that address and enable **Enforce HTTPS** if GitHub shows the option.

[GitHub Pages publishing-source guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Add LifeOS to your iPhone

1. Open the HTTPS site in **Safari** while online.
2. Open the page menu or **Share**, then choose **Add to Home Screen**. Enable **Open as Web App** if it appears, then tap **Add**.
3. Open the LifeOS icon from your Home Screen while still online so the installed app can cache the files. From then on, use that same icon.
4. If you exported a backup, restore it inside the installed app via **Settings → Restore backup**, choose the JSON file from **Files**, and confirm. Restore replaces the current workspace, so export it first if it already holds entries you want to keep.

[Apple’s Add to Home Screen instructions](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios)

## Saving and backups

Saved entries and preferences are written to local storage as you use LifeOS. Journal edits, Quick Note drafts and theme changes save as you make them. For record forms with a **Save** button, tap it to commit the entry before closing. Closing the app normally keeps your saved data. Clearing website data, uninstalling the app, or moving to a different site address or browser can make the old workspace inaccessible.

Use **Settings → Export backup** periodically. Save the JSON file in Files or another private location. Import it via **Settings → Restore backup**. That is also how to move your data to a new device or from your current preview to the installed app.

## Checks completed before packaging

- Browser-tested Light, Dark and Blue themes, reload persistence, a Quick Note draft, and a saved note.
- Downloaded a backup and restored it with the file picker. Verified the restored theme and note after reload.
- Verified the custom iPhone icon link, standalone manifest, and an offline relaunch after shutting down the local server.
- The previous LifeOS build was tested at 320, 375, 390 and 430 CSS-pixel iPhone widths. This package retains that responsive layout.
- Ran 11 automated checks covering calendar recurrence, overlap, scoring, workout-note parsing, song release handling, finances, quote rotation inputs, date calculations and PWA paths under a GitHub Pages project URL.
- No live GitHub Pages or physical iPhone installation test was performed. No deployment has been made.

For a desktop smoke test without publishing, run `python3 -m http.server 8000` from the extracted folder and open `http://localhost:8000/`. The first online launch of a new version installs its cached files. Close and reopen LifeOS after future updates. If you modify the app assets later, increment the cache version in `sw.js` so each release gets its own cache.
