import { chants as catalog, categories } from "./data/chants.js";

const STORAGE_KEY = "ennverse-v1";
const app = document.querySelector("#app");
const audio = document.querySelector("#audio");
const youtubePlayer = document.querySelector("#youtube-player");
const state = loadState();
let deferredInstallPrompt = null;
let queue = [];
let currentIndex = -1;
let currentTrack = null;
let shuffleEnabled = false;
let repeatEnabled = false;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return {
      custom: Array.isArray(saved.custom) ? saved.custom : [],
      favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
      playlists: Array.isArray(saved.playlists) ? saved.playlists : [],
      recent: Array.isArray(saved.recent) ? saved.recent : [],
      volume: Number.isFinite(saved.volume) ? Math.min(1, Math.max(0, saved.volume)) : 0.8
    };
  } catch (error) {
    console.error("Could not read the saved ENNVERSE library.", error);
    return { custom: [], favorites: [], playlists: [], recent: [], volume: 0.8 };
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    showToast(`Could not save your library: ${error.message}`);
    return false;
  }
}

function allChants() {
  return [...catalog, ...state.custom];
}

function findChant(id) {
  return allChants().find((chant) => chant.id === id);
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("visible"), 3200);
}

function navigate(view) {
  location.hash = view;
}

function getRoute() {
  const [view = "home", id] = location.hash.slice(1).split("?")[0].split("/").map(decodeURIComponent);
  return { view, id };
}

function iconFor(category) {
  return categories.find((item) => item.name === category)?.symbol || "✧";
}

function cardTemplate(chant, compact = false) {
  const custom = chant.source === "custom";
  const favorite = state.favorites.includes(chant.id);
  return `<article class="chant-card${compact ? " compact-card" : ""}">
    <button class="card-art ${escapeHtml(chant.category.toLowerCase().replaceAll(" ", "-"))}" data-action="details" data-id="${escapeHtml(chant.id)}" aria-label="View ${escapeHtml(chant.name)} details">
      <span class="hex-orbit"></span><span class="card-symbol">${iconFor(chant.category)}</span><span class="card-art-index">${custom ? "YOUR CHANT" : "REFERENCE"}</span>
    </button>
    <div class="card-copy">
      <div class="card-meta"><span>${escapeHtml(chant.category)}</span>${custom ? '<span class="custom-tag">CUSTOM</span>' : ""}</div>
      <button class="card-name" data-action="details" data-id="${escapeHtml(chant.id)}">${escapeHtml(chant.name)}</button>
      <p class="card-description">${escapeHtml(chant.description || "A personal chant entry.")}</p>
      <div class="card-footer"><span class="audio-missing">${chant.audioStatus === "Audio Not Available" ? "○ Audio Not Available" : "◉ Audio added"}</span>
        <div class="card-actions">
          <button class="small-icon${favorite ? " is-favorite" : ""}" data-action="favorite" data-id="${escapeHtml(chant.id)}" aria-label="${favorite ? "Remove from" : "Add to"} favorites">${favorite ? "♥" : "♡"}</button>
          ${custom ? `<button class="small-icon" data-action="edit" data-id="${escapeHtml(chant.id)}" aria-label="Edit ${escapeHtml(chant.name)}">✎</button><button class="small-icon danger-icon" data-action="delete" data-id="${escapeHtml(chant.id)}" aria-label="Delete ${escapeHtml(chant.name)}">×</button>` : ""}
          <button class="play-card" data-action="play" data-id="${escapeHtml(chant.id)}" aria-label="Play ${escapeHtml(chant.name)}">▶</button>
        </div>
      </div>
    </div>
  </article>`;
}

function sectionHeading(eyebrow, title, subtitle = "", action = "") {
  return `<div class="section-heading"><div><p class="eyebrow">${escapeHtml(eyebrow)}</p><h1>${escapeHtml(title)}</h1>${subtitle ? `<p class="section-subtitle">${escapeHtml(subtitle)}</p>` : ""}</div>${action}</div>`;
}

function renderHome() {
  const counts = categories.map((item) => ({
    ...item, count: allChants().filter((chant) => item.name === "All Demonic Entities" ?
      chant.category !== "Other Spiritual Chants" : chant.category === item.name).length
  }));
  const recently = state.recent.map(findChant).filter(Boolean).slice(0, 4);
  return `<div class="home-view">
    <section class="hero-panel">
      <div class="hero-grid"></div><div class="hero-copy"><p class="eyebrow"><span class="live-pulse"></span> YOUR PERSONAL SOUND SPACE</p>
        <h1>Find your<br><span>inner frequency.</span></h1>
        <p class="hero-description">A quiet space to collect, organize, and listen to the chants that matter to you.</p>
        <div class="hero-actions"><a class="button button-primary" href="#library">Explore library <span>↗</span></a><a class="button button-ghost" href="#add">＋ Add a chant</a></div>
        <div class="hero-stats"><div><strong>${allChants().length}</strong><span>Library entries</span></div><i></i><div><strong>${state.favorites.length}</strong><span>Saved favorites</span></div><i></i><div><strong>${state.custom.length}</strong><span>Your chants</span></div></div>
      </div><div class="hero-emblem"><div class="emblem-ring ring-one"></div><div class="emblem-ring ring-two"></div><div class="emblem-core">E<span>✧</span></div><span class="emblem-caption">ENNVERSE / 001</span></div>
    </section>
    <div class="home-section-title"><div><p class="eyebrow">DISCOVER YOUR PATH</p><h2>Explore categories</h2></div><a class="text-link" href="#categories">All categories <span>→</span></a></div>
    <div class="category-grid">${counts.map((item) => `<a class="category-tile tone-${item.tone}" href="#library?category=${encodeURIComponent(item.name)}"><span class="category-symbol">${item.symbol}</span><span class="category-count">${item.count} ENTRIES</span><strong>${escapeHtml(item.name)}</strong><span class="tile-arrow">↗</span></a>`).join("")}</div>
    <div class="home-section-title recent-heading"><div><p class="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h2>Recently played</h2></div><a class="text-link" href="#my-library">Your library <span>→</span></a></div>
    ${recently.length ? `<div class="chant-grid">${recently.map((chant) => cardTemplate(chant, true)).join("")}</div>` : `<div class="empty-panel"><span class="empty-symbol">◌</span><strong>Your listening history starts here</strong><p>Choose an entry and press play to see it here.</p><a class="text-link" href="#library">Browse the library →</a></div>`}
    <div class="catalog-note"><span>ⓘ</span><p>Catalog names are reference labels only. No traditional chant text or audio is provided unless you add it yourself.</p></div>
  </div>`;
}

function renderLibrary(route) {
  const query = new URLSearchParams(location.hash.split("?")[1] || "");
  const selected = query.get("category") || "";
  const search = query.get("q") || "";
  return `${sectionHeading("THE COLLECTION", "All chants", "Search the catalog or explore by category.", '<a class="button button-primary" href="#add">＋ New chant</a>')}
    <div class="library-toolbar"><label class="search-box"><span>⌕</span><input id="chant-search" type="search" placeholder="Search names, categories, descriptions..." value="${escapeHtml(search)}"></label>
      <select id="category-filter" aria-label="Filter by category"><option value="">All categories</option>${categories.map((category) => `<option value="${escapeHtml(category.name)}"${selected === category.name ? " selected" : ""}>${escapeHtml(category.name)}</option>`).join("")}</select></div>
    <p class="result-count" id="result-count"></p><div class="chant-grid" id="library-results"></div>`;
}

function fillLibraryResults() {
  const query = new URLSearchParams(location.hash.split("?")[1] || "");
  const searchInput = document.querySelector("#chant-search");
  const categorySelect = document.querySelector("#category-filter");
  if (!searchInput || !categorySelect) return;
  const search = searchInput.value.trim().toLowerCase();
  const category = categorySelect.value;
  const results = allChants().filter((chant) => (!category ||
    (category === "All Demonic Entities" ? chant.category !== "Other Spiritual Chants" : chant.category === category)) &&
    `${chant.name} ${chant.category} ${chant.description}`.toLowerCase().includes(search));
  const container = document.querySelector("#library-results");
  const count = document.querySelector("#result-count");
  count.textContent = `${results.length} ${results.length === 1 ? "entry" : "entries"}`;
  container.innerHTML = results.length ? results.map((chant) => cardTemplate(chant)).join("") :
    '<div class="empty-panel grid-empty"><span class="empty-symbol">⌕</span><strong>No matching chants</strong><p>Try a different search or category.</p></div>';
}

function renderCategories() {
  return `${sectionHeading("FIND YOUR FREQUENCY", "Categories", "Browse the library by collection.")}
    <div class="category-grid category-page-grid">${categories.map((item) => {
      const count = allChants().filter((chant) => item.name === "All Demonic Entities" ?
        chant.category !== "Other Spiritual Chants" : chant.category === item.name).length;
      return `<a class="category-tile tone-${item.tone}" href="#library?category=${encodeURIComponent(item.name)}"><span class="category-symbol">${item.symbol}</span><span class="category-count">${count} ENTRIES</span><strong>${escapeHtml(item.name)}</strong><p>${escapeHtml(item.description)}</p><span class="tile-arrow">↗</span></a>`;
    }).join("")}</div><div class="catalog-note"><span>ⓘ</span><p>Entries without user-added audio are labeled Audio Not Available. Catalog labels do not imply verified texts or recordings.</p></div>`;
}

function renderDetails(id) {
  const chant = findChant(id);
  if (!chant) return `${sectionHeading("NOT FOUND", "Entry unavailable", "This chant may have been removed.")}<a class="button button-primary" href="#library">Back to library</a>`;
  const custom = chant.source === "custom";
  return `<a class="back-link" href="#library">← Back to library</a><section class="detail-panel"><div class="detail-art"><div class="detail-rings"></div><span>${iconFor(chant.category)}</span><small>ENNVERSE / ${custom ? "PERSONAL" : "REFERENCE"}</small></div>
    <div class="detail-copy"><p class="eyebrow">${escapeHtml(chant.category)}</p><h1>${escapeHtml(chant.name)}</h1><p class="detail-description">${escapeHtml(chant.description || "A personal chant entry.")}</p>
      <div class="detail-status">${custom && (chant.audioUrl || chant.youtubeUrl || chant.audioId) ? "◉ AUDIO ADDED" : "○ AUDIO NOT AVAILABLE"}</div><div class="detail-actions"><button class="button button-primary" data-action="play" data-id="${escapeHtml(chant.id)}">▶ Play entry</button><button class="button button-ghost" data-action="favorite" data-id="${escapeHtml(chant.id)}">${state.favorites.includes(chant.id) ? "♥ Saved" : "♡ Save to favorites"}</button>${custom ? `<button class="button button-ghost" data-action="edit" data-id="${escapeHtml(chant.id)}">Edit</button>` : ""}</div>
      <div class="detail-actions">${custom ? `<button class="button button-danger" data-action="delete" data-id="${escapeHtml(chant.id)}">Delete entry</button>` : ""}</div>
      <div class="detail-note"><span>ⓘ</span> Catalog entries contain no invented traditional text or verified audio.</div></div></section>`;
}

function renderMyLibrary() {
  const chants = [...state.custom].reverse();
  return `${sectionHeading("YOUR COLLECTION", "My library", "Chants you have added to this device.", '<a class="button button-primary" href="#add">＋ Add a chant</a>')}
    ${chants.length ? `<div class="chant-grid">${chants.map((chant) => cardTemplate(chant)).join("")}</div>` : `<div class="empty-panel"><span class="empty-symbol">▤</span><strong>Your library is ready for its first entry</strong><p>Add a chant with an audio link or a recording from your device.</p><a class="button button-primary" href="#add">＋ Add a chant</a></div>`}`;
}

function renderFavorites() {
  const favorites = state.favorites.map(findChant).filter(Boolean);
  return `${sectionHeading("KEPT CLOSE", "Favorites", "The entries you have saved for quick access.")}
    ${favorites.length ? `<div class="chant-grid">${favorites.map((chant) => cardTemplate(chant)).join("")}</div>` : `<div class="empty-panel"><span class="empty-symbol">♡</span><strong>No favorites yet</strong><p>Save an entry with the heart button and it will appear here.</p><a class="text-link" href="#library">Explore chants →</a></div>`}`;
}

function renderPlaylists() {
  return `${sectionHeading("MAKE IT YOURS", "Playlists", "Build listening queues from your personal library.", '<button class="button button-primary" data-action="new-playlist">＋ New playlist</button>')}
    ${state.playlists.length ? `<div class="playlist-grid">${state.playlists.map((playlist) => {
      const tracks = playlist.ids.map(findChant).filter(Boolean);
      return `<article class="playlist-card"><div class="playlist-cover"><span>☷</span><small>${tracks.length} ${tracks.length === 1 ? "TRACK" : "TRACKS"}</small></div><div class="playlist-copy"><div class="playlist-title-row"><h2>${escapeHtml(playlist.name)}</h2><button class="small-icon" data-action="delete-playlist" data-id="${escapeHtml(playlist.id)}" aria-label="Delete ${escapeHtml(playlist.name)}">×</button></div><p>${tracks.length ? tracks.map((track) => escapeHtml(track.name)).join(" · ") : "Add tracks from the library."}</p><div class="playlist-actions"><button class="button button-ghost" data-action="add-track" data-id="${escapeHtml(playlist.id)}">＋ Add tracks</button><button class="button button-primary" data-action="play-playlist" data-id="${escapeHtml(playlist.id)}" ${tracks.length ? "" : "disabled"}>▶ Play</button></div></div></article>`;
    }).join("")}</div>` : `<div class="empty-panel"><span class="empty-symbol">☷</span><strong>Your first playlist is one step away</strong><p>Collect your favorite chants into a listening sequence.</p><button class="button button-primary" data-action="new-playlist">＋ Create playlist</button></div>`}`;
}

function renderAddForm(id) {
  const chant = id ? findChant(id) : null;
  if (id && (!chant || chant.source !== "custom")) {
    return `${sectionHeading("YOUR LIBRARY", "Entry unavailable", "Only custom entries can be edited.")}<a class="button button-ghost" href="#my-library">Back to your library</a>`;
  }
  return `<a class="back-link" href="#my-library">← Back to your library</a>${sectionHeading(chant ? "EDIT YOUR ENTRY" : "ADD SOMETHING PERSONAL", chant ? "Edit chant" : "Add a chant", "Your entries and recordings are stored on this device.")}
    <form class="chant-form" id="chant-form" data-id="${chant ? escapeHtml(chant.id) : ""}">
      <label>Chant name <span>*</span><input name="name" required maxlength="100" placeholder="Give this entry a name" value="${escapeHtml(chant?.name || "")}"></label>
      <label>Category <span>*</span><select name="category" required><option value="" disabled ${chant ? "" : "selected"}>Choose a category</option>${categories.map((item) => `<option value="${escapeHtml(item.name)}"${chant?.category === item.name ? " selected" : ""}>${escapeHtml(item.name)}</option>`).join("")}</select></label>
      <label class="form-wide">Description<textarea name="description" rows="4" maxlength="800" placeholder="Add your own notes or context. Avoid unverified historical claims.">${escapeHtml(chant?.description || "")}</textarea></label>
      <div class="form-divider"><span>AUDIO SOURCE</span><i></i></div>
      <label class="form-wide">YouTube URL<input name="youtubeUrl" type="url" placeholder="https://www.youtube.com/watch?v=..." value="${escapeHtml(chant?.youtubeUrl || "")}"><small>YouTube playback uses the embedded player and requires an internet connection.</small></label>
      <label class="form-wide">Direct audio URL<input name="audioUrl" type="url" placeholder="https://example.com/audio.mp3" value="${escapeHtml(chant?.audioUrl || "")}"><small>Use a direct HTTPS audio file URL. Make sure you have permission to use it.</small></label>
      <label class="form-wide upload-field">Upload audio from this device<input name="audioFile" type="file" accept="audio/*"><small>${chant?.audioId ? "A device audio file is already attached; choose a new file to replace it." : "Audio files are kept in this browser on this device."}</small></label>
      <div class="form-submit"><a class="button button-ghost" href="#my-library">Cancel</a><button class="button button-primary" type="submit">${chant ? "Save changes" : "Save chant"}</button></div>
    </form>`;
}

function renderPlayer() {
  const chant = currentTrack || (queue[currentIndex] ? findChant(queue[currentIndex]) : null);
  return `${sectionHeading("NOW PLAYING", "Audio player", chant ? "Playback controls for your current entry." : "Choose an entry that has audio to begin.")}
    <section class="full-player"><div class="player-art"><div class="detail-rings"></div><span>${chant ? iconFor(chant.category) : "✧"}</span></div><div class="full-player-copy">${chant ? `<p class="eyebrow">${escapeHtml(chant.category)}</p><h2>${escapeHtml(chant.name)}</h2><p>${escapeHtml(chant.description || "")}</p>` : `<p class="eyebrow">YOUR LISTENING SPACE</p><h2>Ready when you are.</h2><p>Catalog audio is unavailable until you add a recording or audio link.</p>`}
      <div class="full-player-controls"><button data-player="previous" aria-label="Previous chant">|◀</button><button class="play-button large-play" data-player="toggle" aria-label="Play or pause">${currentTrack && !audio.paused ? "Ⅱ" : "▶"}</button><button data-player="next" aria-label="Next chant">▶|</button><button data-player="shuffle" class="${shuffleEnabled ? "active-control" : ""}" aria-label="Toggle shuffle">⤨</button><button data-player="repeat" class="${repeatEnabled ? "active-control" : ""}" aria-label="Toggle repeat">↻</button></div>
      <div class="full-progress"><span id="full-elapsed">0:00</span><input id="full-progress" type="range" min="0" max="1000" value="0" aria-label="Playback position"><span id="full-duration">0:00</span></div>
      <div class="full-player-actions"><a class="button button-ghost" href="#library">Browse chants</a><a class="button button-ghost" href="#playlists">Your playlists</a></div></div></section>`;
}

function renderSettings() {
  return `${sectionHeading("YOUR DEVICE, YOUR DATA", "Settings", "Manage installation, offline access, and backups.")}
    <div class="settings-grid"><section class="settings-card"><div class="settings-card-icon">⌂</div><div><h2>Install ENNVERSE</h2><p>Add the app to your Android home screen for a full-screen experience. Use your browser's menu if no install prompt is available.</p><button class="button button-ghost" id="settings-install">Install app</button></div></section>
    <section class="settings-card"><div class="settings-card-icon">◉</div><div><h2>Offline access</h2><p>The app interface is cached for offline use. Online audio streams, including YouTube, still require an internet connection.</p><span class="settings-status"><span class="status-dot"></span> Application shell is ready for offline use</span></div></section>
    <section class="settings-card"><div class="settings-card-icon">⇧</div><div><h2>Export a backup</h2><p>Download your custom entries, favorites, playlists, history, and uploaded audio as a JSON backup.</p><button class="button button-ghost" data-action="export">Export backup JSON</button></div></section>
    <section class="settings-card"><div class="settings-card-icon">⇩</div><div><h2>Restore a backup</h2><p>Import an ENNVERSE backup. This replaces the current custom library and preferences.</p><label class="button button-ghost file-button">Choose backup JSON<input id="import-file" type="file" accept="application/json,.json"></label></div></section>
    <section class="settings-card"><div class="settings-card-icon">◈</div><div><h2>About the catalog</h2><p>${catalog.length} reference labels are included. Catalog entries intentionally include no invented chant text, verified recordings, or audio URLs.</p><span class="settings-status">Storage: this browser on this device · No account required</span></div></section></div>`;
}

function render() {
  const { view, id } = getRoute();
  const views = {
    home: renderHome,
    library: () => renderLibrary(),
    categories: renderCategories,
    details: () => renderDetails(id),
    "my-library": renderMyLibrary,
    add: () => renderAddForm(id),
    favorites: renderFavorites,
    playlists: renderPlaylists,
    player: renderPlayer,
    settings: renderSettings
  };
  app.innerHTML = (views[view] || renderHome)();
  document.querySelectorAll("[data-nav]").forEach((link) => link.classList.toggle("active", link.dataset.nav === view || (view === "details" && link.dataset.nav === "library") || (view === "add" && link.dataset.nav === "my-library")));
  const label = view.replaceAll("-", " ").toUpperCase();
  document.querySelector("#breadcrumb").innerHTML = `YOUR SPACE <span>/</span> ${escapeHtml(label)}`;
  document.querySelector("#catalog-count").textContent = String(allChants().length);
  document.querySelectorAll('[data-player="shuffle"]').forEach((button) => button.classList.toggle("active-control", shuffleEnabled));
  document.querySelectorAll('[data-player="repeat"]').forEach((button) => button.classList.toggle("active-control", repeatEnabled));
  if (view === "library") fillLibraryResults();
  syncPlayerUI();
}

function updateLibraryHash() {
  const params = new URLSearchParams();
  const query = document.querySelector("#chant-search")?.value.trim();
  const category = document.querySelector("#category-filter")?.value;
  if (query) params.set("q", query);
  if (category) params.set("category", category);
  const suffix = params.toString();
  history.replaceState(null, "", `#library${suffix ? `?${suffix}` : ""}`);
  fillLibraryResults();
}

function toggleFavorite(id) {
  state.favorites = state.favorites.includes(id) ? state.favorites.filter((item) => item !== id) : [...state.favorites, id];
  if (persist()) {
    render();
    showToast(state.favorites.includes(id) ? "Added to favorites." : "Removed from favorites.");
  }
}

function parseYouTubeId(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    if (url.hostname === "youtu.be") return url.pathname.slice(1).match(/^[\w-]{11}$/)?.[0] || null;
    if (!["youtube.com", "www.youtube.com", "m.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"].includes(url.hostname)) return null;
    const id = url.searchParams.get("v") || url.pathname.match(/^\/(?:embed|shorts)\/([\w-]{11})/)?.[1];
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function validAudioUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "blob:" || (url.protocol === "http:" && url.hostname === location.hostname);
  } catch {
    return false;
  }
}

function playChant(id, list = allChants().map((chant) => chant.id)) {
  const chant = findChant(id);
  if (!chant) return showToast("This entry is no longer available.");
  queue = [...list];
  currentIndex = queue.indexOf(id);
  if (currentIndex < 0) {
    queue.push(id);
    currentIndex = queue.length - 1;
  }
  startTrack(chant);
}

async function startTrack(chant) {
  if (currentTrack?.objectUrl) URL.revokeObjectURL(currentTrack.objectUrl);
  currentTrack = chant;
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  youtubePlayer.innerHTML = "";
  youtubePlayer.classList.add("hidden");
  audio.classList.remove("hidden");
  document.querySelector("#dock-title").textContent = chant.name;
  document.querySelector("#dock-subtitle").textContent = chant.category;
  const youtubeId = chant.youtubeUrl ? parseYouTubeId(chant.youtubeUrl) : null;
  if (chant.youtubeUrl && !youtubeId) {
    syncPlayerUI();
    render();
    return showToast("That YouTube URL is not valid. Edit the entry to correct it.");
  }
  let source = chant.audioUrl || "";
  if (chant.audioId) {
    try {
      const blob = await getAudioBlob(chant.audioId);
      if (blob) {
        source = URL.createObjectURL(blob);
        currentTrack.objectUrl = source;
      } else {
        showToast("The uploaded audio file is missing from this browser.");
      }
    } catch (error) {
      showToast(`Could not load the uploaded audio: ${error.message}`);
    }
  }
  if (source && !validAudioUrl(source)) {
    showToast("This audio URL is invalid or uses an unsupported protocol.");
    source = "";
  }
  if (youtubeId) {
    audio.classList.add("hidden");
    youtubePlayer.classList.remove("hidden");
    youtubePlayer.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&controls=1&rel=0" title="YouTube audio for ${escapeHtml(chant.name)}" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  } else if (source) {
    audio.src = source;
    audio.volume = state.volume;
    try {
      await audio.play();
    } catch (error) {
      showToast(error.name === "NotAllowedError" ? "Press play to start audio." : "Could not play this audio URL.");
    }
  } else {
    showToast("Audio Not Available. Add an audio URL or upload a file to play this entry.");
  }
  state.recent = [chant.id, ...state.recent.filter((item) => item !== chant.id)].slice(0, 30);
  persist();
  syncPlayerUI();
  if (getRoute().view === "player") render();
}

function moveTrack(direction) {
  if (!queue.length) return showToast("Choose a chant to start playback.");
  if (shuffleEnabled && direction > 0 && queue.length > 1) {
    let next;
    do { next = Math.floor(Math.random() * queue.length); } while (next === currentIndex);
    currentIndex = next;
  } else {
    currentIndex = (currentIndex + direction + queue.length) % queue.length;
  }
  const next = findChant(queue[currentIndex]);
  if (next) startTrack(next);
}

function syncPlayerUI() {
  const title = document.querySelector("#dock-title");
  const subtitle = document.querySelector("#dock-subtitle");
  if (title) title.textContent = currentTrack?.name || "Choose a chant";
  if (subtitle) subtitle.textContent = currentTrack?.category || "Your personal sound space";
  const toggle = document.querySelector('[data-player="toggle"]');
  if (toggle && !youtubePlayer.classList.contains("hidden")) toggle.textContent = "Ⅱ";
  else if (toggle) toggle.textContent = audio.paused ? "▶" : "Ⅱ";
  updateProgress();
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function updateProgress() {
  const elapsed = formatTime(audio.currentTime);
  const duration = formatTime(audio.duration);
  for (const id of ["elapsed", "full-elapsed"]) {
    const element = document.getElementById(id);
    if (element) element.textContent = elapsed;
  }
  for (const id of ["duration", "full-duration"]) {
    const element = document.getElementById(id);
    if (element) element.textContent = duration;
  }
  for (const id of ["progress", "full-progress"]) {
    const input = document.getElementById(id);
    if (input) input.value = audio.duration ? String(Math.round(audio.currentTime / audio.duration * 1000)) : "0";
  }
}

function requestInstall() {
  if (!deferredInstallPrompt) {
    showToast("To install, open your browser menu and choose Install app or Add to Home screen.");
    return;
  }
  deferredInstallPrompt.prompt();
  deferredInstallPrompt.userChoice.then(() => { deferredInstallPrompt = null; updateInstallButton(); });
}

function updateInstallButton() {
  const button = document.querySelector("#install-button");
  if (button) button.classList.toggle("hidden", !deferredInstallPrompt);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("ennverse-files", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("audio", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveAudio(id, blob) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction("audio", "readwrite").objectStore("audio").put({ id, blob });
    request.onsuccess = () => { db.close(); resolve(); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

async function getAudioBlob(id) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction("audio").objectStore("audio").get(id);
    request.onsuccess = () => { db.close(); resolve(request.result?.blob || null); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

async function getAllAudio() {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction("audio").objectStore("audio").getAll();
    request.onsuccess = () => { db.close(); resolve(request.result); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

async function deleteAudio(id) {
  if (!id) return;
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction("audio", "readwrite").objectStore("audio").delete(id);
    request.onsuccess = () => { db.close(); resolve(); };
    request.onerror = () => { db.close(); reject(request.error); };
  });
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(content, type) {
  const binary = atob(content);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type });
}

async function exportBackup() {
  try {
    const audioFiles = await getAllAudio();
    const encodedAudio = await Promise.all(audioFiles.map(async ({ id, blob }) => ({
      id, type: blob.type, content: await blobToBase64(blob)
    })));
    const backup = { format: "ennverse-backup", version: 1, data: state, audio: encodedAudio };
    const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `ennverse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Backup exported.");
  } catch (error) {
    showToast(`Could not export backup: ${error.message}`);
  }
}

async function importBackup(file) {
  try {
    const backup = JSON.parse(await file.text());
    if (backup.format !== "ennverse-backup" || backup.version !== 1 || !backup.data ||
        !Array.isArray(backup.data.custom) || !Array.isArray(backup.data.favorites) ||
        !Array.isArray(backup.data.playlists) || !Array.isArray(backup.audio)) {
      throw new Error("This file is not a supported ENNVERSE backup.");
    }
    const validCustom = backup.data.custom.every((item) => item && typeof item.id === "string" && typeof item.name === "string" && categories.some((category) => category.name === item.category));
    if (!validCustom) throw new Error("The backup contains an invalid custom entry.");
    const validPlaylists = backup.data.playlists.every((item) => item && typeof item.id === "string" && typeof item.name === "string" && Array.isArray(item.ids) && item.ids.every((id) => typeof id === "string"));
    if (!validPlaylists || !backup.data.favorites.every((id) => typeof id === "string") ||
        (backup.data.recent !== undefined && (!Array.isArray(backup.data.recent) || !backup.data.recent.every((id) => typeof id === "string")))) {
      throw new Error("The backup contains invalid playlist or history data.");
    }
    for (const item of backup.audio) {
      if (!item || typeof item.id !== "string" || typeof item.content !== "string" || typeof item.type !== "string") throw new Error("The backup contains invalid audio data.");
    }
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction("audio", "readwrite");
      const store = transaction.objectStore("audio");
      store.clear();
      backup.audio.forEach((item) => store.put({ id: item.id, blob: base64ToBlob(item.content, item.type) }));
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    db.close();
    const imported = backup.data;
    state.custom = imported.custom;
    state.favorites = imported.favorites.filter((id) => catalog.some((item) => item.id === id) || imported.custom.some((item) => item.id === id));
    state.playlists = imported.playlists;
    state.recent = imported.recent || [];
    state.volume = Number.isFinite(imported.volume) ? Math.min(1, Math.max(0, imported.volume)) : 0.8;
    if (persist()) {
      render();
      showToast("Backup restored.");
    }
  } catch (error) {
    showToast(`Could not restore backup: ${error.message}`);
  }
}

async function submitChantForm(form) {
  const values = new FormData(form);
  const id = form.dataset.id || `custom-${crypto.randomUUID ? crypto.randomUUID() : Date.now()}`;
  const name = String(values.get("name") || "").trim();
  const category = String(values.get("category") || "");
  const youtubeUrl = String(values.get("youtubeUrl") || "").trim();
  const audioUrl = String(values.get("audioUrl") || "").trim();
  if (!name || !categories.some((item) => item.name === category)) return showToast("Enter a name and choose a category.");
  if (youtubeUrl && !parseYouTubeId(youtubeUrl)) return showToast("Enter a valid HTTPS YouTube video URL.");
  if (audioUrl && !validAudioUrl(audioUrl)) return showToast("Audio URL must use HTTPS.");
  if (youtubeUrl && audioUrl) return showToast("Choose one audio source: YouTube or a direct audio URL.");
  const existing = findChant(id);
  const entry = {
    id, name, category, description: String(values.get("description") || "").trim(),
    source: "custom", youtubeUrl, audioUrl,
    audioId: existing?.audioId && !youtubeUrl && !audioUrl ? existing.audioId : "",
    audioStatus: audioUrl || youtubeUrl || existing?.audioId ? "Audio added" : "Audio Not Available"
  };
  const file = values.get("audioFile");
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith("audio/")) return showToast("Choose a supported audio file.");
    entry.audioId = `${id}-file`;
    entry.audioUrl = "";
    entry.youtubeUrl = "";
    try {
      await saveAudio(entry.audioId, file);
    } catch (error) {
      return showToast(`Could not save audio file: ${error.message}`);
    }
    entry.audioStatus = "Audio added";
  }
  if (existing?.audioId && entry.audioId !== existing.audioId) {
    try {
      await deleteAudio(existing.audioId);
    } catch (error) {
      return showToast(`Could not replace the previous audio file: ${error.message}`);
    }
  }
  if (existing) state.custom = state.custom.map((item) => item.id === id ? entry : item);
  else state.custom.push(entry);
  if (persist()) {
    showToast(existing ? "Chant updated." : "Chant added to your library.");
    navigate("my-library");
  }
}

function deleteChant(id) {
  const chant = findChant(id);
  if (!chant || chant.source !== "custom") return;
  if (!confirm(`Delete "${chant.name}" from your library?`)) return;
  state.custom = state.custom.filter((item) => item.id !== id);
  state.favorites = state.favorites.filter((item) => item !== id);
  state.recent = state.recent.filter((item) => item !== id);
  state.playlists.forEach((playlist) => { playlist.ids = playlist.ids.filter((item) => item !== id); });
  if (currentTrack?.id === id) {
    audio.pause();
    currentTrack = null;
    queue = [];
    currentIndex = -1;
  }
  if (persist()) {
    render();
    showToast("Chant deleted.");
  }
}

async function handleClick(event) {
  const go = event.target.closest("[data-go]");
  if (go) return navigate(go.dataset.go);
  const playerControl = event.target.closest("[data-player]");
  if (playerControl) {
    const action = playerControl.dataset.player;
    if (action === "toggle") {
      if (!currentTrack) return showToast("Choose a chant to start playback.");
      if (youtubePlayer.classList.contains("hidden")) {
        if (audio.paused) audio.play().catch(() => showToast("Could not play this audio URL."));
        else audio.pause();
      } else {
        showToast("Use the YouTube player's controls to pause or resume.");
      }
    } else if (action === "previous") moveTrack(-1);
    else if (action === "next") moveTrack(1);
    else if (action === "shuffle") {
      shuffleEnabled = !shuffleEnabled;
      playerControl.classList.toggle("active-control", shuffleEnabled);
    } else if (action === "repeat") {
      repeatEnabled = !repeatEnabled;
      playerControl.classList.toggle("active-control", repeatEnabled);
    }
    syncPlayerUI();
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  if (action === "play") playChant(id);
  else if (action === "details") navigate(`details/${encodeURIComponent(id)}`);
  else if (action === "favorite") toggleFavorite(id);
  else if (action === "edit") navigate(`add/${encodeURIComponent(id)}`);
  else if (action === "delete") deleteChant(id);
  else if (action === "new-playlist") {
    const name = prompt("Name your playlist:");
    if (name?.trim()) {
      state.playlists.push({ id: `playlist-${Date.now()}`, name: name.trim().slice(0, 80), ids: [] });
      if (persist()) render();
    }
  } else if (action === "delete-playlist") {
    if (confirm("Delete this playlist?")) {
      state.playlists = state.playlists.filter((playlist) => playlist.id !== id);
      if (persist()) render();
    }
  } else if (action === "add-track") {
    const playlist = state.playlists.find((item) => item.id === id);
    if (!playlist) return;
    const choices = allChants().map((chant, index) => `${index + 1}. ${chant.name} [${chant.category}]`).join("\n");
    const answer = prompt(`Enter entry numbers separated by commas:\n${choices}`);
    if (answer === null) return;
    const numbers = answer.split(",").map((value) => Number(value.trim())).filter((number) => Number.isInteger(number) && number > 0 && number <= allChants().length);
    playlist.ids = [...new Set([...playlist.ids, ...numbers.map((number) => allChants()[number - 1].id)])];
    if (persist()) render();
  } else if (action === "play-playlist") {
    const playlist = state.playlists.find((item) => item.id === id);
    const tracks = playlist?.ids.filter((trackId) => findChant(trackId)) || [];
    if (tracks.length) playChant(tracks[0], tracks);
  } else if (action === "export") exportBackup();
}

document.addEventListener("click", handleClick);
document.addEventListener("input", (event) => {
  if (event.target.id === "chant-search") updateLibraryHash();
  const progress = event.target.closest("#progress, #full-progress");
  if (progress && audio.duration) audio.currentTime = Number(progress.value) / 1000 * audio.duration;
  if (event.target.id === "volume") {
    audio.volume = Number(event.target.value);
    state.volume = audio.volume;
    persist();
  }
});
document.addEventListener("change", (event) => {
  if (event.target.id === "category-filter") updateLibraryHash();
  if (event.target.id === "import-file" && event.target.files?.[0]) importBackup(event.target.files[0]);
});
document.addEventListener("submit", (event) => {
  if (event.target.id === "chant-form") {
    event.preventDefault();
    submitChantForm(event.target);
  }
});
document.addEventListener("click", (event) => {
  if (event.target.id === "settings-install") requestInstall();
});

audio.addEventListener("timeupdate", updateProgress);
audio.addEventListener("loadedmetadata", updateProgress);
audio.addEventListener("play", syncPlayerUI);
audio.addEventListener("pause", syncPlayerUI);
audio.addEventListener("ended", () => {
  if (repeatEnabled) {
    audio.currentTime = 0;
    audio.play();
  } else if (queue.length > 1) {
    moveTrack(1);
  }
});
audio.addEventListener("error", () => {
  if (currentTrack && audio.src) showToast("This audio URL could not be played. Check the link or use another audio file.");
});
audio.volume = state.volume;
document.querySelector("#volume").value = String(state.volume);
window.addEventListener("hashchange", render);
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  updateInstallButton();
});
document.querySelector("#install-button").addEventListener("click", requestInstall);
render();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch((error) => {
    console.error("Could not register the ENNVERSE service worker.", error);
  }));
}
