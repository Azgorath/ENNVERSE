# ENNVERSE

ENNVERSE is a static, mobile-first chant library and audio player built with HTML, CSS, and vanilla JavaScript. It has no paid services, account, or backend. Your custom entries, favorites, playlists, and listening history are stored in your browser; uploaded audio is stored in IndexedDB on that device.

## Run locally

Serve this folder over HTTP (service workers and PWA installation do not work from `file://`). For example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. HTTPS is required for PWA installation outside localhost. Audio streams and YouTube embeds require an internet connection.

## Deploy to GitHub Pages

1. Push the project files to the repository's `main` branch.
2. In **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
3. Wait for the Pages deployment and open the HTTPS URL shown in the Pages settings.
4. On Android Chrome, open the URL and choose **Install app** or **Add to Home screen** from the browser menu.

The app uses relative paths and works at the repository Pages URL as well as a custom domain. The included service worker caches the application shell for offline navigation. It does not cache third-party audio or stream URLs.

## Included features

- 100+ reference catalog entries across five categories. Names are catalog labels; descriptions explicitly note that verified chant texts and audio are not included.
- Search and category filters, details, favorites, recently played history, and custom playlists.
- Create, edit, and delete custom entries with a YouTube URL, direct HTTPS audio URL, or uploaded audio file.
- Native audio controls for direct files, YouTube's embedded controls for YouTube videos, shuffle, repeat, and queue navigation.
- Local persistence and JSON backup/restore, including uploaded audio files.
- Installable PWA manifest, custom SVG icon, and offline application-shell cache.

## Data and privacy

The app has no backend and sends no library data to a service. Browser storage can be cleared by device or browser settings; export a backup from **Settings** to keep a copy. Only add recordings and URLs that you have permission to use.
