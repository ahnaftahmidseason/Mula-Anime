// ==========================================================================
// MULA ANIME — Custom Cinema Watch Player Controller
// - Direct Episode-by-Episode Playback (Exact Video ID per Episode!)
// - Custom Mula Emerald Cinema HUD over Official YouTube Player API
//   (Hides raw YouTube bar/playlist UI; adds Play/Pause, -10s/+10s,
//    Emerald Seekbar, Volume, Speed 0.75x-2x, Auto-Next Ep, Fullscreen,
//    Keyboard Shortcuts & Real Timestamp Resume!)
// - Multi-Audio (Japanese / English Dub / Hindi Dub) + Independent Subtitles
// ==========================================================================

import { AnimeAPI } from './api.js';
import { Storage } from './storage.js';
import { initAmbientFX } from './effects.js?v=3.0';
import { initMulaAI } from './mula-ai.js?v=3.0';
import {
  ICONS,
  escapeHtml,
  formatRating,
  formatStatus,
  formatCountdown,
  formatBingeTime,
  createSeasonPicker,
  createAnimeCard,
  renderProfilePopoverContent,
  showToast,
} from './ui.js';

const params = new URLSearchParams(window.location.search);
let currentAnimeId = params.get('id');
let currentEp = Math.max(1, Number(params.get('ep')) || 1);
let anime = null;
let cachedFranchise = [];
let customEpisodes = null;
let activeMode = 'trailer'; // 'free' | 'trailer' | 'custom'
let activeAudioLang = Storage.getPrefs().audioLang || 'ja';
let subtitlesOn = Storage.getPrefs().subtitlesOn !== false;
let currentChunk = 1;
let jikanMetaByChunk = {};
let skipFiller = Storage.getPrefs().skipFiller;
let ambientFx = null;

// Custom Cinema YT.Player state
let ytApiPromise = null;
let ytPlayer = null;
let progressTimer = null;
let hudHideTimer = null;
let autoNextTimer = null;
let playbackSpeed = 1;
const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

const CHUNK_SIZE = 100;

const els = {
  brandLogoSlot: document.getElementById('brand-logo-slot'),
  viewport: document.getElementById('video-viewport'),
  sourceTabs: document.getElementById('source-tabs'),
  freeEpTab: document.getElementById('free-ep-tab'),
  audioSubBar: document.getElementById('audio-sub-bar'),
  audioPills: document.getElementById('audio-pills'),
  subToggleBtn: document.getElementById('sub-toggle-btn'),
  subToggleLabel: document.getElementById('sub-toggle-label'),
  providerNote: document.getElementById('provider-note'),
  customBar: document.getElementById('custom-stream-bar'),
  customInput: document.getElementById('custom-stream-input'),
  customSubInput: document.getElementById('custom-sub-input'),
  loadStreamBtn: document.getElementById('load-stream-btn'),
  prevBtn: document.getElementById('prev-ep-btn'),
  nextBtn: document.getElementById('next-ep-btn'),
  lightsBtn: document.getElementById('lights-btn'),
  lightsBackdrop: document.getElementById('lights-off-backdrop'),
  saveBtn: document.getElementById('watch-save-btn'),
  poster: document.getElementById('watch-poster'),
  title: document.getElementById('watch-title'),
  chips: document.getElementById('watch-chips'),
  officialLinksWrap: document.getElementById('watch-official-links'),
  officialLinksRow: document.getElementById('watch-links-row'),
  desc: document.getElementById('watch-desc'),
  watchSeasonSlot: document.getElementById('watch-season-slot'),
  panelSeasonSlot: document.getElementById('panel-season-slot'),
  epJumpForm: document.getElementById('ep-jump-form'),
  epJumpInput: document.getElementById('ep-jump-input'),
  epRangeSelect: document.getElementById('ep-range-select'),
  skipFillerBtn: document.getElementById('skip-filler-btn'),
  epGrid: document.getElementById('ep-grid'),
  epCounter: document.getElementById('ep-counter'),
  relatedSection: document.getElementById('related-section'),
  relatedGrid: document.getElementById('related-grid'),
  profileBtn: document.getElementById('profile-btn'),
  profilePopover: document.getElementById('profile-popover'),
};

function fmtClock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        resolve(window.YT);
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      document.head.appendChild(tag);
    });
  }
  return ytApiPromise;
}

function destroyActivePlayer() {
  clearInterval(progressTimer);
  clearTimeout(hudHideTimer);
  clearInterval(autoNextTimer);
  progressTimer = null;
  autoNextTimer = null;
  if (ytPlayer) {
    try {
      ytPlayer.destroy();
    } catch {
      // Ignore cleanup errors
    }
    ytPlayer = null;
  }
}

async function init() {
  if (els.brandLogoSlot) els.brandLogoSlot.innerHTML = ICONS.mulaLogo;
  const avatarInner = els.profileBtn?.querySelector('.avatar-inner');
  if (avatarInner) avatarInner.innerHTML = ICONS.mulaMascot;
  ambientFx = initAmbientFX();
  bindProfilePopover();
  bindStaticControls();
  bindKeyboardShortcuts();

  initMulaAI({
    onSelectAnime: (picked) => switchToAnime(picked.id, 1),
  });

  if (!currentAnimeId) {
    els.viewport.innerHTML = `
      <div class="player-placeholder">
        <h3>No anime selected</h3>
        <p>Head back to Mula Anime Home or ask Mula AI to find an anime to watch.</p>
        <a href="./index.html" class="btn-primary" style="margin-top: 16px;">Browse Anime</a>
      </div>
    `;
    return;
  }

  await loadAnime(currentAnimeId, currentEp);
}

async function switchToAnime(nextId, startEp = 1) {
  currentAnimeId = String(nextId);
  currentEp = startEp;
  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('id', currentAnimeId);
  nextUrl.searchParams.set('ep', String(currentEp));
  history.replaceState(null, '', nextUrl);
  await loadAnime(currentAnimeId, currentEp);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function hasFreeFullSources() {
  return Boolean(
    (Array.isArray(customEpisodes?.audioTracks) && customEpisodes.audioTracks.length > 0) ||
      (Array.isArray(customEpisodes?.episodes) && customEpisodes.episodes.length > 0)
  );
}

function getActiveAudioTrack() {
  if (!customEpisodes?.audioTracks?.length) return null;
  return (
    customEpisodes.audioTracks.find((t) => t.lang === activeAudioLang) ||
    customEpisodes.audioTracks[0]
  );
}

function getEpisodeDataFromTrack(track, epNum) {
  if (!track?.episodes?.length) return null;
  return track.episodes.find((e) => Number(e.number) === Number(epNum)) || track.episodes[epNum - 1] || null;
}

async function loadAnime(id, ep = 1) {
  destroyActivePlayer();
  jikanMetaByChunk = {};
  els.skipFillerBtn.classList.add('hidden');
  els.title.textContent = 'Loading...';

  const [details, customEpData] = await Promise.all([
    AnimeAPI.getDetails(id),
    AnimeAPI.getCustomEpisodes(id),
  ]);

  anime = details;
  customEpisodes = customEpData;

  if (!anime) {
    els.viewport.innerHTML = `
      <div class="player-placeholder">
        <h3>Anime not found</h3>
        <p>We couldn't load details for ID ${escapeHtml(id)} right now.</p>
        <a href="./index.html" class="btn-primary" style="margin-top: 16px;">Return Home</a>
      </div>
    `;
    return;
  }

  if (anime.franchise?.length > 1) {
    cachedFranchise = anime.franchise;
  } else if (cachedFranchise.some((f) => String(f.id) === String(anime.id))) {
    anime.franchise = cachedFranchise;
  }

  const freeAvailable = hasFreeFullSources();
  els.freeEpTab.classList.toggle('hidden', !freeAvailable);
  activeMode = freeAvailable ? 'free' : 'trailer';
  syncSourceTabs();

  if (freeAvailable && customEpisodes.audioTracks?.length) {
    const hasPref = customEpisodes.audioTracks.some((t) => t.lang === activeAudioLang);
    if (!hasPref) activeAudioLang = customEpisodes.audioTracks[0].lang;
    if (activeAudioLang === 'ja') subtitlesOn = true;
  }

  const total = getTotalEpisodes();
  currentEp = Math.min(total, Math.max(1, ep));
  currentChunk = Math.ceil(currentEp / CHUNK_SIZE);

  document.title = `${anime.title} — Mula Anime`;
  renderAnimeInfo();
  renderAudioSubBar();
  renderSeasonPickers();
  renderRangeSelector();
  renderEpisodes();
  loadCurrentEpisode();
  renderRecommendations();
  loadChunkFillerMeta(currentChunk);
}

function syncSourceTabs() {
  els.sourceTabs.querySelectorAll('.source-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.mode === activeMode);
  });
  els.customBar.classList.toggle('hidden', activeMode !== 'custom');
}

function getTotalEpisodes() {
  const track = getActiveAudioTrack();
  if (activeMode === 'free' && track?.episodes?.length) return track.episodes.length;
  if (customEpisodes?.totalEpisodes) return Number(customEpisodes.totalEpisodes);
  if (customEpisodes?.episodes?.length) return customEpisodes.episodes.length;
  if (anime.format === 'MOVIE') return 1;
  return Math.max(1, anime.episodes || 12);
}

function renderAudioSubBar() {
  const tracks = customEpisodes?.audioTracks || [];
  if (activeMode !== 'free' || !tracks.length) {
    els.audioSubBar.classList.add('hidden');
    return;
  }

  els.audioSubBar.classList.remove('hidden');
  els.audioPills.innerHTML = '<span class="audio-label">Audio</span>';

  tracks.forEach((track) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `audio-pill ${track.lang === activeAudioLang ? 'active' : ''}`;
    btn.textContent = track.label;
    btn.addEventListener('click', () => {
      activeAudioLang = track.lang;
      Storage.setPref('audioLang', activeAudioLang);
      if (activeAudioLang === 'ja') {
        subtitlesOn = true;
        Storage.setPref('subtitlesOn', true);
      }
      const maxForTrack = getTotalEpisodes();
      if (currentEp > maxForTrack) currentEp = 1;
      renderAudioSubBar();
      renderRangeSelector();
      renderEpisodes();
      loadCurrentEpisode(true);
      showToast(
        activeAudioLang === 'ja'
          ? 'Audio: Japanese (Subtitles ON)'
          : `Audio: ${track.label} (Subtitles ${subtitlesOn ? 'ON' : 'OFF'})`
      );
    });
    els.audioPills.appendChild(btn);
  });

  syncSubToggleBtn();
  els.providerNote.textContent = customEpisodes.provider ? `Licensed: ${customEpisodes.provider}` : '';
}

function syncSubToggleBtn() {
  const isJa = activeAudioLang === 'ja';
  const effectiveSub = isJa ? true : subtitlesOn;
  els.subToggleBtn.classList.toggle('on', effectiveSub);
  els.subToggleLabel.textContent = isJa
    ? 'Subtitles: ON (Japanese)'
    : effectiveSub
      ? 'Subtitles: ON'
      : 'Subtitles: OFF';
}

function updatePlayerSeoMeta() {
  if (!anime) return;
  const pageTitle = `Watch ${anime.title} Episode ${currentEp} — Mula Anime`;
  const rawDesc = (anime.description || '').replace(/\s+/g, ' ').trim();
  const shortDesc = rawDesc
    ? `${rawDesc.slice(0, 145)}${rawDesc.length > 145 ? '...' : ''}`
    : `Watch ${anime.title} Episode ${currentEp} with Sub & Dub, complete seasons, movies, and episode guide on Mula Anime.`;
  const canonicalUrl = `https://ahnaftahmidseason.github.io/Mula-Anime/player.html?id=${encodeURIComponent(anime.id)}&ep=${encodeURIComponent(currentEp)}`;

  document.title = pageTitle;
  document.querySelector('meta[name="description"]')?.setAttribute('content', shortDesc);
  document.querySelector('meta[property="og:title"]')?.setAttribute('content', pageTitle);
  document.querySelector('meta[property="og:description"]')?.setAttribute('content', shortDesc);
  if (anime.poster) {
    document.querySelector('meta[property="og:image"]')?.setAttribute('content', anime.poster);
  }
  document.getElementById('canonical-link')?.setAttribute('href', canonicalUrl);

  // Inject structured TVSeries / Movie JSON-LD for Google Rich Results
  const schemaId = 'mula-anime-watch-ld';
  let ld = document.getElementById(schemaId);
  if (!ld) {
    ld = document.createElement('script');
    ld.id = schemaId;
    ld.type = 'application/ld+json';
    document.head.appendChild(ld);
  }
  const schema = {
    '@context': 'https://schema.org',
    '@type': anime.format === 'MOVIE' ? 'Movie' : 'TVSeries',
    name: anime.title,
    url: canonicalUrl,
    image: anime.poster || 'https://ahnaftahmidseason.github.io/Mula-Anime/assets/mula-anime-thumb.png',
    description: shortDesc,
    genre: anime.genres || [],
    datePublished: anime.year ? String(anime.year) : undefined,
    numberOfEpisodes: anime.episodes || undefined,
    aggregateRating: anime.rating10
      ? {
          '@type': 'AggregateRating',
          ratingValue: anime.rating10,
          bestRating: 10,
          worstRating: 1,
          ratingCount: Math.max(100, anime.popularity || 100),
        }
      : undefined,
  };
  ld.textContent = JSON.stringify(schema);
}

function renderAnimeInfo() {
  els.poster.src = anime.poster || '';
  els.poster.alt = anime.title;
  els.title.textContent = anime.title;
  els.desc.textContent = anime.description || 'No synopsis available.';
  updatePlayerSeoMeta();

  const rating = formatRating(anime);
  const countdown = anime.nextAiring?.airingAt ? formatCountdown(anime.nextAiring.airingAt) : null;
  const binge = formatBingeTime(anime.episodes, anime.duration);

  els.chips.innerHTML = `
    ${rating ? `<span class="chip gold">★ ${rating} / 10</span>` : ''}
    <span class="chip emerald">${escapeHtml(anime.format || 'TV')}</span>
    ${anime.year ? `<span class="chip">${anime.year}</span>` : ''}
    <span class="chip">${escapeHtml(formatStatus(anime.status))}</span>
    ${binge ? `<span class="chip">${escapeHtml(binge)} binge</span>` : ''}
    ${countdown ? `<span class="chip countdown">Ep ${anime.nextAiring.episode} in ${escapeHtml(countdown)}</span>` : ''}
  `;

  const links = anime.streamingLinks || [];
  if (links.length) {
    els.officialLinksWrap.classList.remove('hidden');
    els.officialLinksRow.innerHTML = links
      .slice(0, 6)
      .map(
        (l) => `
        <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" class="stream-link-pill">
          <span class="stream-link-dot" style="background: ${escapeHtml(l.color || '#2ee58a')};"></span>
          <span>${escapeHtml(l.site)}${l.language ? ` (${escapeHtml(l.language)})` : ''}</span>
        </a>
      `
      )
      .join('');
  } else {
    els.officialLinksWrap.classList.add('hidden');
  }

  syncSaveButton();
}

function renderSeasonPickers() {
  els.watchSeasonSlot.innerHTML = '';
  els.panelSeasonSlot.innerHTML = '';
  if (!anime.franchise || anime.franchise.length <= 1) return;

  const onPick = (entry) => {
    showToast(`Loading ${entry.label}: ${entry.title}`);
    switchToAnime(entry.id, 1);
  };

  const mainPicker = createSeasonPicker(anime.franchise, anime.id, onPick);
  const sidePicker = createSeasonPicker(anime.franchise, anime.id, onPick);
  if (mainPicker) els.watchSeasonSlot.appendChild(mainPicker);
  if (sidePicker) els.panelSeasonSlot.appendChild(sidePicker);
}

function renderRangeSelector() {
  const total = getTotalEpisodes();
  els.epJumpInput.max = String(total);
  els.epJumpInput.placeholder = total > 1 ? `1–${total}` : 'Ep 1';

  if (total <= CHUNK_SIZE) {
    els.epRangeSelect.classList.add('hidden');
    return;
  }

  const chunkCount = Math.ceil(total / CHUNK_SIZE);
  els.epRangeSelect.innerHTML = '';
  for (let c = 1; c <= chunkCount; c++) {
    const start = (c - 1) * CHUNK_SIZE + 1;
    const end = Math.min(total, c * CHUNK_SIZE);
    const opt = document.createElement('option');
    opt.value = String(c);
    opt.textContent = `Ep ${start}–${end}`;
    if (c === currentChunk) opt.selected = true;
    els.epRangeSelect.appendChild(opt);
  }
  els.epRangeSelect.classList.remove('hidden');
}

async function loadChunkFillerMeta(chunk) {
  if (!anime?.malId || anime.format === 'MOVIE') return;
  if (jikanMetaByChunk[chunk]) {
    applyFillerUi(chunk);
    return;
  }
  const meta = await AnimeAPI.getJikanEpisodes(anime.malId, chunk);
  if (!meta) return;
  jikanMetaByChunk[chunk] = meta;
  applyFillerUi(chunk);
}

function applyFillerUi(chunk) {
  const meta = jikanMetaByChunk[chunk];
  if (!meta) return;
  if (meta.hasFiller) {
    els.skipFillerBtn.classList.remove('hidden');
    els.skipFillerBtn.classList.toggle('active', skipFiller);
  }
  if (chunk === currentChunk) renderEpisodes();
}

function isEpisodeFiller(epNum) {
  const chunk = Math.ceil(epNum / CHUNK_SIZE);
  const info = jikanMetaByChunk[chunk]?.map?.[epNum];
  return Boolean(info?.filler || info?.recap);
}

function renderEpisodes() {
  const total = getTotalEpisodes();
  const watched = new Set(Storage.getWatchedEpisodes(anime.id));
  const chunkMeta = jikanMetaByChunk[currentChunk]?.map || {};
  const track = getActiveAudioTrack();
  els.epGrid.innerHTML = '';

  const start = (currentChunk - 1) * CHUNK_SIZE + 1;
  const end = Math.min(total, currentChunk * CHUNK_SIZE);

  for (let i = start; i <= end; i++) {
    const info = chunkMeta[i];
    const trackEp = getEpisodeDataFromTrack(track, i);
    const filler = Boolean(info?.filler || info?.recap);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ep-btn';
    if (watched.has(i)) btn.classList.add('watched');
    if (filler) btn.classList.add('filler');
    if (filler && skipFiller && i !== currentEp) btn.classList.add('filler-dim');
    if (i === currentEp) btn.classList.add('active');

    btn.textContent = anime.format === 'MOVIE' ? 'Movie' : String(i);
    const epTitle = trackEp?.title || info?.title;
    if (epTitle) btn.title = `${epTitle}${filler ? ' (Filler)' : ''}`;
    else if (filler) btn.title = `Episode ${i} (Filler)`;

    btn.addEventListener('click', () => selectEpisode(i, true));
    els.epGrid.appendChild(btn);
  }

  els.epCounter.textContent = anime.format === 'MOVIE' ? 'Full Movie' : `Ep ${currentEp} / ${total}`;
  els.prevBtn.disabled = currentEp <= 1;
  els.nextBtn.disabled = currentEp >= total;
}

function selectEpisode(ep, autoplay = true) {
  const total = getTotalEpisodes();
  const clamped = Math.min(total, Math.max(1, Number(ep) || 1));
  currentEp = clamped;

  const targetChunk = Math.ceil(currentEp / CHUNK_SIZE);
  if (targetChunk !== currentChunk) {
    currentChunk = targetChunk;
    els.epRangeSelect.value = String(currentChunk);
    loadChunkFillerMeta(currentChunk);
  }

  const nextUrl = new URL(window.location.href);
  nextUrl.searchParams.set('ep', String(currentEp));
  history.replaceState(null, '', nextUrl);
  renderEpisodes();
  loadCurrentEpisode(autoplay);
}

// ==========================================================================
// Custom Mula Emerald Cinema Player (wraps Official YouTube IFrame Player API)
// ==========================================================================
async function mountMulaCinemaYouTube({ videoId, playlistId = null, epIndex = 0, label, epTitle, enableSub, autoplay = false }) {
  destroyActivePlayer();

  const coverImg = anime.banner || anime.poster || '';
  const heading = epTitle || `${anime.title} — Episode ${currentEp}`;

  els.viewport.innerHTML = `
    <div class="cinema-shell paused show-hud ${autoplay ? '' : 'has-cover'}" id="cinema-shell">
      <div class="cinema-yt-wrap"><div id="mula-yt-mount"></div></div>
      <div class="cinema-click-layer" id="cinema-click-layer" title="Click to Play / Pause"></div>

      <div class="cinema-cover ${autoplay ? 'hidden' : ''}" id="cinema-cover" style="background-image: url('${escapeHtml(coverImg)}')">
        <button type="button" class="cinema-big-play" aria-label="Play Episode ${currentEp}">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" style="margin-left: 3px;"><path d="M8 5.14v13.72a1 1 0 001.53.85l10.8-6.86a1 1 0 000-1.7L9.53 4.29A1 1 0 008 5.14z"/></svg>
        </button>
        <div class="cinema-cover-title">${escapeHtml(heading)}</div>
        <div class="cinema-cover-sub">${escapeHtml(label)} • ${enableSub ? 'Subtitles ON' : 'Subtitles OFF'}</div>
      </div>

      <div class="cinema-top-bar">
        <div class="cinema-ep-heading">${escapeHtml(heading)}</div>
        <span class="chip emerald" style="font-size: 0.7rem;">${escapeHtml(label)}</span>
      </div>

      <div class="autonext-overlay hidden" id="autonext-overlay">
        <div>
          <div style="font-size: 0.78rem; font-weight: 700; color: #fff;">Up Next: Episode ${currentEp + 1}</div>
          <div style="font-size: 0.72rem; color: var(--emerald-bright);" id="autonext-count">Starting in 5s...</div>
        </div>
        <button type="button" class="btn-primary" id="autonext-now" style="padding: 6px 12px; font-size: 0.76rem;">Play Now</button>
        <button type="button" class="mini-btn" id="autonext-cancel" style="padding: 5px 10px;">Cancel</button>
      </div>

      <div class="cinema-hud" id="cinema-hud">
        <div class="cinema-seek-wrap" id="cinema-seek-wrap">
          <div class="cinema-seek-track">
            <div class="cinema-seek-buffer" id="cinema-seek-buffer"></div>
            <div class="cinema-seek-fill" id="cinema-seek-fill"><span class="cinema-seek-thumb"></span></div>
          </div>
        </div>

        <div class="cinema-controls-row">
          <div class="cinema-ctrl-group">
            <button type="button" class="cinema-btn" id="c-play" aria-label="Play or Pause" title="Play / Pause (Space)">▶</button>
            <button type="button" class="cinema-btn" id="c-back10" title="Back 10s (←)">-10s</button>
            <button type="button" class="cinema-btn" id="c-fwd10" title="Forward 10s (→)">+10s</button>
            <button type="button" class="cinema-btn" id="c-mute" title="Mute (M)">🔊</button>
            <input type="range" class="cinema-vol-slider" id="c-vol" min="0" max="100" value="100" aria-label="Volume" />
            <span class="cinema-time" id="c-time">0:00 / 0:00</span>
          </div>

          <div class="cinema-ctrl-group">
            <button type="button" class="cinema-btn" id="c-speed" title="Playback Speed">${playbackSpeed}x</button>
            <button type="button" class="cinema-btn" id="c-fs" title="Fullscreen (F)">⛶</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const shell = document.getElementById('cinema-shell');
  const cover = document.getElementById('cinema-cover');
  const clickLayer = document.getElementById('cinema-click-layer');
  const playBtn = document.getElementById('c-play');
  const back10Btn = document.getElementById('c-back10');
  const fwd10Btn = document.getElementById('c-fwd10');
  const muteBtn = document.getElementById('c-mute');
  const volSlider = document.getElementById('c-vol');
  const timeEl = document.getElementById('c-time');
  const seekWrap = document.getElementById('cinema-seek-wrap');
  const seekFill = document.getElementById('cinema-seek-fill');
  const seekBuf = document.getElementById('cinema-seek-buffer');
  const speedBtn = document.getElementById('c-speed');
  const fsBtn = document.getElementById('c-fs');
  const autoNextEl = document.getElementById('autonext-overlay');
  const autoNextCount = document.getElementById('autonext-count');

  const hideCover = () => {
    cover.classList.add('hidden');
    shell.classList.remove('has-cover');
  };

  const wakeHud = () => {
    shell.classList.add('show-hud');
    clearTimeout(hudHideTimer);
    if (!shell.classList.contains('paused')) {
      hudHideTimer = setTimeout(() => shell.classList.remove('show-hud'), 2600);
    }
  };

  shell.addEventListener('pointermove', wakeHud, { passive: true });
  shell.addEventListener('pointerleave', () => {
    if (!shell.classList.contains('paused')) shell.classList.remove('show-hud');
  });

  let ytBooted = false;
  let YTGlobal = null;

  async function bootYouTubePlayer(shouldPlay = true) {
    if (ytBooted) return;
    ytBooted = true;
    const YT = await loadYouTubeApi();
    YTGlobal = YT;
    if (!document.getElementById('mula-yt-mount')) return;

    const playerVars = {
      controls: 0,
      rel: 0,
      modestbranding: 1,
      iv_load_policy: 3,
      playsinline: 1,
      fs: 0,
      disablekb: 1,
      cc_load_policy: enableSub ? 1 : 0,
      cc_lang_pref: 'en',
      hl: 'en',
      autoplay: shouldPlay ? 1 : 0,
    };

    const config = {
      host: 'https://www.youtube-nocookie.com',
      width: '100%',
      height: '100%',
      playerVars,
      events: {
        onReady: (e) => {
          if (playbackSpeed !== 1) e.target.setPlaybackRate(playbackSpeed);
          if (shouldPlay) {
            hideCover();
            e.target.playVideo();
          }
          startProgressLoop();
        },
        onStateChange: (e) => {
          const st = e.data;
          if (st === YT.PlayerState.PLAYING) {
            hideCover();
            shell.classList.remove('paused');
            playBtn.textContent = '❚❚';
            wakeHud();
          } else if (st === YT.PlayerState.PAUSED) {
            shell.classList.add('paused', 'show-hud');
            playBtn.textContent = '▶';
          } else if (st === YT.PlayerState.ENDED) {
            shell.classList.add('paused', 'show-hud');
            playBtn.textContent = '▶';
            triggerAutoNext();
          }
        },
        onError: () => {
          hideCover();
          showToast('Video unavailable in this region — check Official Platforms below');
        },
      },
    };

    if (videoId) {
      config.videoId = videoId;
    } else if (playlistId) {
      config.playerVars.listType = 'playlist';
      config.playerVars.list = playlistId;
      config.playerVars.index = epIndex;
    }

    ytPlayer = new YT.Player('mula-yt-mount', config);
  }

  function togglePlay() {
    if (!ytBooted) {
      hideCover();
      bootYouTubePlayer(true);
      return;
    }
    if (!ytPlayer || typeof ytPlayer.getPlayerState !== 'function') return;
    hideCover();
    const st = ytPlayer.getPlayerState();
    if (YTGlobal && st === YTGlobal.PlayerState.PLAYING) ytPlayer.pauseVideo();
    else ytPlayer.playVideo();
  }

  if (autoplay) {
    bootYouTubePlayer(true);
  }

  cover.addEventListener('click', togglePlay);
  clickLayer.addEventListener('click', togglePlay);
  clickLayer.addEventListener('dblclick', () => toggleFullscreen(shell));
  playBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePlay();
  });

  back10Btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (ytPlayer?.getCurrentTime) ytPlayer.seekTo(Math.max(0, ytPlayer.getCurrentTime() - 10), true);
  });

  fwd10Btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (ytPlayer?.getCurrentTime) ytPlayer.seekTo(ytPlayer.getCurrentTime() + 10, true);
  });

  muteBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!ytPlayer?.isMuted) return;
    if (ytPlayer.isMuted()) {
      ytPlayer.unMute();
      muteBtn.textContent = '🔊';
      volSlider.value = String(ytPlayer.getVolume() || 100);
    } else {
      ytPlayer.mute();
      muteBtn.textContent = '🔇';
      volSlider.value = '0';
    }
  });

  volSlider.addEventListener('input', (e) => {
    e.stopPropagation();
    const v = Number(e.target.value);
    if (!ytPlayer?.setVolume) return;
    ytPlayer.setVolume(v);
    if (v === 0) {
      ytPlayer.mute();
      muteBtn.textContent = '🔇';
    } else {
      ytPlayer.unMute();
      muteBtn.textContent = '🔊';
    }
  });

  seekWrap.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!ytPlayer?.getDuration) return;
    const dur = ytPlayer.getDuration();
    if (!dur) return;
    const rect = seekWrap.getBoundingClientRect();
    const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    ytPlayer.seekTo(pct * dur, true);
    seekFill.style.width = `${(pct * 100).toFixed(2)}%`;
  });

  speedBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const idx = (SPEEDS.indexOf(playbackSpeed) + 1) % SPEEDS.length;
    playbackSpeed = SPEEDS[idx];
    speedBtn.textContent = `${playbackSpeed}x`;
    ytPlayer?.setPlaybackRate?.(playbackSpeed);
    showToast(`Speed: ${playbackSpeed}x`);
  });

  fsBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleFullscreen(shell);
  });

  function startProgressLoop() {
    clearInterval(progressTimer);
    let saveTick = 0;
    progressTimer = setInterval(() => {
      if (!ytPlayer?.getCurrentTime || !ytPlayer?.getDuration) return;
      const cur = ytPlayer.getCurrentTime() || 0;
      const dur = ytPlayer.getDuration() || 0;
      const buf = (ytPlayer.getVideoLoadedFraction?.() || 0) * 100;
      if (dur > 0) {
        const pct = Math.min(100, (cur / dur) * 100);
        seekFill.style.width = `${pct.toFixed(2)}%`;
        seekBuf.style.width = `${Math.min(100, buf).toFixed(1)}%`;
        timeEl.textContent = `${fmtClock(cur)} / ${fmtClock(dur)}`;
        saveTick += 1;
        if (saveTick % 10 === 0 && cur > 5) {
          Storage.saveContinueWatching({
            id: anime.id,
            slug: anime.slug,
            title: anime.title,
            poster: anime.poster,
            episode: currentEp,
            totalEpisodes: getTotalEpisodes(),
            progress: Math.round(pct),
            timestamp: Math.floor(cur),
          });
        }
      }
    }, 500);
  }

  function triggerAutoNext() {
    const total = getTotalEpisodes();
    if (currentEp >= total) return;
    let nextEp = currentEp + 1;
    while (skipFiller && nextEp < total && isEpisodeFiller(nextEp)) nextEp += 1;

    let left = 5;
    autoNextEl.classList.remove('hidden');
    autoNextCount.textContent = `Starting in ${left}s...`;

    clearInterval(autoNextTimer);
    autoNextTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(autoNextTimer);
        autoNextEl.classList.add('hidden');
        selectEpisode(nextEp, true);
      } else {
        autoNextCount.textContent = `Starting in ${left}s...`;
      }
    }, 1000);

    document.getElementById('autonext-now')?.addEventListener(
      'click',
      () => {
        clearInterval(autoNextTimer);
        autoNextEl.classList.add('hidden');
        selectEpisode(nextEp, true);
      },
      { once: true }
    );
    document.getElementById('autonext-cancel')?.addEventListener(
      'click',
      () => {
        clearInterval(autoNextTimer);
        autoNextEl.classList.add('hidden');
      },
      { once: true }
    );
  }
}

function toggleFullscreen(el) {
  if (!document.fullscreenElement) {
    el.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
}

function loadCurrentEpisode(autoplay = false) {
  const total = getTotalEpisodes();
  Storage.markEpisodeWatched(anime.id, currentEp);
  Storage.saveContinueWatching({
    id: anime.id,
    slug: anime.slug,
    title: anime.title,
    poster: anime.poster,
    episode: currentEp,
    totalEpisodes: total,
    progress: Math.round((currentEp / total) * 100),
  });

  // 1. Official Full Episode Mode (Direct Per-Episode Video ID inside Mula Cinema Player!)
  if (activeMode === 'free' && hasFreeFullSources()) {
    const effectiveSub = activeAudioLang === 'ja' ? true : subtitlesOn;

    const perEp = customEpisodes.episodes?.find((e) => Number(e.number) === currentEp);
    if (perEp) {
      const audioSrc = perEp.audio?.[activeAudioLang] || perEp.url;
      const subUrl = perEp.subtitles?.en || perEp.subtitleUrl || null;
      playSource(perEp.type || 'auto', audioSrc, subUrl, effectiveSub);
      return;
    }

    const track = getActiveAudioTrack();
    if (track) {
      const epObj = getEpisodeDataFromTrack(track, currentEp);
      if (epObj?.videoId) {
        mountMulaCinemaYouTube({
          videoId: epObj.videoId,
          label: track.label,
          epTitle: epObj.title || `${anime.title} — Episode ${currentEp}`,
          enableSub: effectiveSub,
          autoplay,
        });
        return;
      }
      if (track.playlistId) {
        mountMulaCinemaYouTube({
          playlistId: track.playlistId,
          epIndex: Math.max(0, currentEp - 1),
          label: track.label,
          epTitle: `${anime.title} — Episode ${currentEp}`,
          enableSub: effectiveSub,
          autoplay,
        });
        return;
      }
      if (track.url) {
        playSource(track.type || 'auto', track.url, track.subtitleUrl || null, effectiveSub);
        return;
      }
    }
  }

  // 2. Official Trailer Mode (also inside Mula Cinema Player!)
  if (activeMode === 'trailer') {
    if (anime.trailer?.id) {
      mountMulaCinemaYouTube({
        videoId: anime.trailer.id,
        label: 'Official Trailer',
        epTitle: `${anime.title} — Official Trailer`,
        enableSub: true,
        autoplay,
      });
    } else {
      destroyActivePlayer();
      els.viewport.innerHTML = `
        <div class="player-placeholder">
          <div class="brand-dot" style="width: 12px; height: 12px;"></div>
          <h3>${anime.format === 'MOVIE' ? 'Movie' : `Episode ${currentEp}`} — Official Platforms Below</h3>
          <p>Check the official platform links below, or switch to <strong>Custom Stream</strong> to load your own MP4/YouTube stream with optional <code>.vtt</code> subtitles.</p>
        </div>
      `;
    }
    return;
  }

  // 3. Custom Stream Mode
  destroyActivePlayer();
  els.viewport.innerHTML = `
    <div class="player-placeholder">
      <div class="brand-dot" style="width: 12px; height: 12px;"></div>
      <h3>Custom Stream + Subtitle Slot (Ep ${currentEp})</h3>
      <p>Paste any direct <code>.mp4</code>, YouTube video/playlist link, or embed URL — plus an optional <code>.vtt</code> subtitle file — below.</p>
    </div>
  `;
}

function extractYouTubeId(url) {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function extractYouTubePlaylist(url) {
  const m = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  return m ? m[1] : null;
}

function playSource(type, url, subtitleUrl = null, enableSub = true) {
  if (!url) return;
  destroyActivePlayer();

  const ytId = extractYouTubeId(url);
  if (type === 'youtube' || ytId) {
    mountMulaCinemaYouTube({
      videoId: ytId || url,
      label: 'Custom Stream',
      epTitle: `${anime.title} — Episode ${currentEp}`,
      enableSub,
      autoplay: true,
    });
    return;
  }

  const listId = extractYouTubePlaylist(url);
  if (listId) {
    mountMulaCinemaYouTube({
      playlistId: listId,
      epIndex: Math.max(0, currentEp - 1),
      label: 'Custom Playlist',
      epTitle: `${anime.title} — Episode ${currentEp}`,
      enableSub,
      autoplay: true,
    });
    return;
  }

  if (type === 'mp4' || /\.(mp4|webm)(\?.*)?$/i.test(url)) {
    els.viewport.innerHTML = `
      <video id="mula-html5-video" controls autoplay playsinline crossorigin="anonymous" poster="${escapeHtml(anime.banner || anime.poster || '')}">
        <source src="${escapeHtml(url)}" />
        ${
          subtitleUrl
            ? `<track kind="subtitles" label="Subtitles" srclang="en" src="${escapeHtml(subtitleUrl)}" ${enableSub ? 'default' : ''} />`
            : ''
        }
      </video>
    `;
    const video = document.getElementById('mula-html5-video');
    if (video && video.textTracks?.length) {
      video.textTracks[0].mode = enableSub ? 'showing' : 'hidden';
    }
    return;
  }

  els.viewport.innerHTML = `<iframe src="${escapeHtml(url)}" allowfullscreen referrerpolicy="no-referrer"></iframe>`;
}

function bindKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, select')) return;
    if (!ytPlayer) return;
    if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.getElementById('c-play')?.click();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      document.getElementById('c-back10')?.click();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      document.getElementById('c-fwd10')?.click();
    } else if (e.key.toLowerCase() === 'm') {
      document.getElementById('c-mute')?.click();
    } else if (e.key.toLowerCase() === 'f') {
      document.getElementById('c-fs')?.click();
    }
  });
}

function syncSaveButton() {
  if (!anime) return;
  const saved = Storage.isInWatchlist(anime.id);
  els.saveBtn.textContent = saved ? '✓ In Watchlist' : '+ Watchlist';
  els.saveBtn.style.borderColor = saved ? 'var(--emerald)' : '';
  els.saveBtn.style.color = saved ? 'var(--emerald-bright)' : '';
}

function setLightsOff(off) {
  document.body.classList.toggle('lights-off', off);
  els.lightsBackdrop.classList.toggle('hidden', !off);
  els.lightsBtn.textContent = off ? 'Lights On' : 'Lights Off';
}

function bindStaticControls() {
  els.sourceTabs.querySelectorAll('.source-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeMode = tab.dataset.mode;
      syncSourceTabs();
      renderAudioSubBar();
      if (anime) loadCurrentEpisode(false);
    });
  });

  els.subToggleBtn?.addEventListener('click', () => {
    if (activeAudioLang === 'ja') {
      showToast('Japanese audio keeps Subtitles ON automatically');
      return;
    }
    subtitlesOn = !subtitlesOn;
    Storage.setPref('subtitlesOn', subtitlesOn);
    syncSubToggleBtn();

    const video = document.getElementById('mula-html5-video');
    if (video && video.textTracks?.length) {
      video.textTracks[0].mode = subtitlesOn ? 'showing' : 'hidden';
    } else {
      loadCurrentEpisode(true);
    }
    showToast(subtitlesOn ? 'Subtitles turned ON for Dub' : 'Subtitles turned OFF');
  });

  els.loadStreamBtn?.addEventListener('click', () => {
    const url = els.customInput.value.trim();
    const subUrl = els.customSubInput?.value.trim() || null;
    if (!url) {
      showToast('Paste a valid MP4, YouTube, or embed URL first');
      return;
    }
    playSource('auto', url, subUrl, true);
    showToast(`Loaded stream for Episode ${currentEp}`);
  });

  els.epJumpForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!anime) return;
    const total = getTotalEpisodes();
    const target = parseInt(els.epJumpInput.value, 10);
    if (!target || target < 1 || target > total) {
      showToast(`Enter an episode number between 1 and ${total}`);
      return;
    }
    els.epJumpInput.value = '';
    els.epJumpInput.blur();
    selectEpisode(target, true);
    showToast(`Started Episode ${target}`);
    if (window.innerWidth <= 1020) {
      els.viewport.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  els.epRangeSelect?.addEventListener('change', () => {
    currentChunk = Number(els.epRangeSelect.value) || 1;
    renderEpisodes();
    loadChunkFillerMeta(currentChunk);
  });

  els.skipFillerBtn?.addEventListener('click', () => {
    skipFiller = !skipFiller;
    Storage.setPref('skipFiller', skipFiller);
    els.skipFillerBtn.classList.toggle('active', skipFiller);
    renderEpisodes();
    showToast(skipFiller ? 'Skip Filler enabled — Next Ep skips filler!' : 'Showing all episodes');
  });

  els.prevBtn?.addEventListener('click', () => {
    if (!anime || currentEp <= 1) return;
    let prev = currentEp - 1;
    while (skipFiller && prev > 1 && isEpisodeFiller(prev)) prev -= 1;
    selectEpisode(prev, true);
  });

  els.nextBtn?.addEventListener('click', () => {
    if (!anime) return;
    const total = getTotalEpisodes();
    if (currentEp >= total) return;
    let next = currentEp + 1;
    while (skipFiller && next < total && isEpisodeFiller(next)) next += 1;
    selectEpisode(next, true);
  });

  els.lightsBtn?.addEventListener('click', () => {
    setLightsOff(!document.body.classList.contains('lights-off'));
  });
  els.lightsBackdrop?.addEventListener('click', () => setLightsOff(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('lights-off')) setLightsOff(false);
  });

  els.saveBtn?.addEventListener('click', () => {
    if (!anime) return;
    const saved = Storage.toggleWatchlist(anime);
    syncSaveButton();
    showToast(saved ? `Added "${anime.title}" to Watchlist` : `Removed "${anime.title}" from Watchlist`);
  });
}

function bindProfilePopover() {
  els.profileBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const willShow = els.profilePopover.classList.contains('hidden');
    if (willShow) {
      renderProfilePopoverContent(els.profilePopover, ambientFx, () => syncSaveButton());
    }
    els.profilePopover.classList.toggle('hidden');
  });

  els.profilePopover?.addEventListener('click', (e) => e.stopPropagation());

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-actions')) els.profilePopover?.classList.add('hidden');
  });
}

function renderRecommendations() {
  if (!anime?.recommendations?.length) {
    els.relatedSection.classList.add('hidden');
    return;
  }
  els.relatedSection.classList.remove('hidden');
  els.relatedGrid.innerHTML = '';

  anime.recommendations.slice(0, 5).forEach((rec) => {
    els.relatedGrid.appendChild(
      createAnimeCard(rec, {
        onOpen: (item) => switchToAnime(item.id, 1),
        onWatch: (item) => switchToAnime(item.id, 1),
        onToggleSave: (item) => {
          const s = Storage.toggleWatchlist(item);
          showToast(s ? `Saved "${item.title}"` : `Removed "${item.title}"`);
          return s;
        },
      })
    );
  });
}

init();
