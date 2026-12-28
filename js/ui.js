// ==========================================================================
// MULA ANIME — Shared UI Renderers, Season/Movie Switcher, Profile Cursor FX,
// Countdown & Binge Helpers, Details Modal & Toasts
// ==========================================================================

import { CONFIG } from './config.js';
import { Storage } from './storage.js';
import { CURSOR_STYLES } from './effects.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatRating(anime) {
  if (typeof anime.rating10 === 'number' && anime.rating10 > 0) return anime.rating10.toFixed(1);
  if (typeof anime.score === 'number' && anime.score > 0) return (anime.score / 10).toFixed(1);
  return null;
}

export function formatCardMeta(anime) {
  const parts = [];
  const genres = Array.isArray(anime.genres) ? anime.genres.slice(0, 2) : [];
  if (genres.length) parts.push(...genres);
  if (anime.format === 'MOVIE') {
    parts.push(anime.year ? `Movie • ${anime.year}` : 'Movie');
  } else {
    if (anime.format === 'OVA' || anime.format === 'ONA' || anime.format === 'SPECIAL') {
      parts.push(anime.format);
    }
    if (anime.year) parts.push(String(anime.year));
    if (anime.episodes) {
      parts.push(`Ep ${anime.episodes}`);
    } else if (anime.status === 'RELEASING') {
      parts.push('Airing');
    }
  }
  return parts.join(' • ') || anime.format || 'Anime';
}

export function formatStatus(status) {
  const map = {
    RELEASING: 'Currently Airing',
    FINISHED: 'Completed',
    NOT_YET_RELEASED: 'Upcoming',
    HIATUS: 'On Hiatus',
    CANCELLED: 'Cancelled',
  };
  return map[status] || status || 'Unknown';
}

// Live local-timezone countdown formatter for airing episodes
export function formatCountdown(airingAtSeconds) {
  if (!airingAtSeconds) return null;
  const diffSec = Math.floor(airingAtSeconds - Date.now() / 1000);
  if (diffSec <= 0) return 'Airing now';
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

// Total binge watch duration estimate
export function formatBingeTime(episodes, duration) {
  const eps = Number(episodes);
  if (!eps || eps <= 0) return null;
  const minsPerEp = Number(duration) || 24;
  const totalMins = eps * minsPerEp;
  const hours = Math.floor(totalMins / 60);
  const remMins = totalMins % 60;
  if (hours <= 0) return `~${remMins}m`;
  return remMins > 0 ? `~${hours}h ${remMins}m` : `~${hours}h`;
}

export const ICONS = {
  mulaLogo: `
    <svg class="brand-logo-svg" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="mulaBody" x1="10" y1="34" x2="29" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#d5e4df"/>
          <stop offset="55%" stop-color="#f5fbf8"/>
          <stop offset="100%" stop-color="#ffffff"/>
        </linearGradient>
        <linearGradient id="mulaLeaf" x1="20" y1="16" x2="34" y2="4" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#19b968"/>
          <stop offset="100%" stop-color="#52f7a6"/>
        </linearGradient>
      </defs>
      <path d="M23.5 14.5C23.5 9.2 26.8 5.2 31.8 4.4C31.5 9.6 28.4 13.8 23.5 14.5Z" fill="url(#mulaLeaf)"/>
      <path d="M21.2 13.6C19.5 8.8 21 4.6 24.5 2.5C26 6.4 24.8 11.1 21.2 13.6Z" fill="#2ee58a"/>
      <path d="M25.4 16.5C29.4 13.6 34.4 13.2 37.2 15.6C33.8 18.8 29.2 19.2 25.4 16.5Z" fill="#22c975"/>
      <path d="M25.2 14.8C27.5 17.1 27.2 21.8 23.8 26.1C20.2 30.6 13.8 34.3 8.1 35.4C7.1 35.6 6.3 34.7 6.6 33.7C8.2 28.4 11.7 21.8 15.9 17.5C19.6 13.7 23.1 12.7 25.2 14.8Z" fill="url(#mulaBody)"/>
      <path d="M16.8 21.5C18.1 22.1 19.4 23.1 20.1 24.1" stroke="#b9cec6" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M13.6 25.9C14.8 26.4 15.9 27.1 16.6 28" stroke="#b9cec6" stroke-width="1.2" stroke-linecap="round"/>
    </svg>
  `,
  mulaMascot: `
    <svg class="mula-mascot-svg" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="mmBody" x1="20" y1="20" x2="46" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="72%" stop-color="#e3f7ee"/>
          <stop offset="100%" stop-color="#bdebd7"/>
        </linearGradient>
        <linearGradient id="mmHat" x1="18" y1="12" x2="46" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#19c470"/>
          <stop offset="100%" stop-color="#0c5c39"/>
        </linearGradient>
        <linearGradient id="mmLeaf" x1="26" y1="4" x2="40" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#6dffb7"/>
          <stop offset="100%" stop-color="#1cc471"/>
        </linearGradient>
      </defs>
      <g class="mula-body-group">
        <!-- Emerald Sprout Leaves on Top of Hat -->
        <g class="mula-leaves">
          <path d="M31 15C28 9 22 6 19 8C19 12 24 16 31 16Z" fill="#2ee58a"/>
          <path d="M32 15C33 8 39 5 44 7C43 12 38 16 32 16Z" fill="url(#mmLeaf)"/>
          <path d="M31.5 14.5C30 9.5 31.5 4.5 34 3.5C35.5 7 34.5 11.5 31.5 14.5Z" fill="#7bffbf"/>
        </g>

        <!-- Cute Left Arm & Hand -->
        <g class="mula-arm-left">
          <path d="M20 40C14 40 10.5 36.5 11.5 33.5C12.3 31.2 15.2 31.5 16.5 33.8C17.5 35.5 19.2 36.5 21 36.8" fill="#e8fbf2" stroke="#2ee58a" stroke-width="1.3" stroke-linecap="round"/>
          <circle cx="12.2" cy="34.2" r="2.7" fill="#ffffff" stroke="#2ee58a" stroke-width="1.1"/>
        </g>

        <!-- Cute Right Waving Arm & Hand -->
        <g class="mula-arm-right">
          <path d="M44 39C49.5 37.5 53.5 33 52.8 29.5C52.2 26.8 49.2 27.2 47.8 30C46.8 32 45.2 34 43.2 35.2" fill="#e8fbf2" stroke="#2ee58a" stroke-width="1.3" stroke-linecap="round"/>
          <circle cx="51.8" cy="29.4" r="2.8" fill="#ffffff" stroke="#2ee58a" stroke-width="1.1"/>
        </g>

        <!-- Plump Cute Radish (Mula) Character Body -->
        <path d="M32 19C41.5 19 46.8 26.5 46.2 37C45.6 46.5 39.2 54 32 58.2C24.8 54 18.4 46.5 17.8 37C17.2 26.5 22.5 19 32 19Z" fill="url(#mmBody)" stroke="#2ee58a" stroke-width="1.4"/>

        <!-- Stylish Mini Emerald Hat / Cap -->
        <path d="M20.5 23.2C21.8 16.8 26.5 13.8 32 13.8C37.5 13.8 42.2 16.8 43.5 23.2C39.5 21.8 24.5 21.8 20.5 23.2Z" fill="url(#mmHat)" stroke="#52f7a6" stroke-width="1.1"/>
        <path d="M18.2 23.4C24.5 21.2 39.5 21.2 45.8 23.4C46.8 23.8 46.4 25.4 45.1 25.4C38.5 23.6 25.5 23.6 18.9 25.4C17.6 25.4 17.2 23.8 18.2 23.4Z" fill="#092c1d" stroke="#52f7a6" stroke-width="0.9"/>

        <!-- Cute Animated Blinking Anime Eyes -->
        <g class="mula-eyes">
          <ellipse cx="26.2" cy="35" rx="3.1" ry="3.7" fill="#0a1612"/>
          <circle cx="25.2" cy="33.6" r="1.25" fill="#ffffff"/>
          <circle cx="27.3" cy="36.2" r="0.6" fill="#6dffb7"/>

          <ellipse cx="37.8" cy="35" rx="3.1" ry="3.7" fill="#0a1612"/>
          <circle cx="36.8" cy="33.6" r="1.25" fill="#ffffff"/>
          <circle cx="38.9" cy="36.2" r="0.6" fill="#6dffb7"/>
        </g>

        <!-- Rosy Kawaii Cheeks & Happy Smile -->
        <ellipse cx="22.3" cy="39.2" rx="2.4" ry="1.3" fill="#fb7185" fill-opacity="0.55"/>
        <ellipse cx="41.7" cy="39.2" rx="2.4" ry="1.3" fill="#fb7185" fill-opacity="0.55"/>
        <path d="M29.2 39.6C30.4 41.6 33.6 41.6 34.8 39.6" stroke="#0d291e" stroke-width="1.7" stroke-linecap="round"/>
      </g>
    </svg>
  `,
  star: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z"/></svg>`,
  play: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 001.53.85l10.8-6.86a1 1 0 000-1.7L9.53 4.29A1 1 0 008 5.14z"/></svg>`,
  plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  check: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  chevronDown: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`,
  close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>`,
};

// Toast Notification
export function showToast(message) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="toast-dot"></span><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2600);
}

// Chronological Season / Movie Dropdown Component
export function createSeasonPicker(franchise, currentId, onPick) {
  if (!Array.isArray(franchise) || franchise.length <= 1) return null;

  const activeItem = franchise.find((f) => String(f.id) === String(currentId)) || franchise[0];

  const wrap = document.createElement('div');
  wrap.className = 'season-picker';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'season-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.innerHTML = `<span>${escapeHtml(activeItem.label)}</span><span style="opacity:0.72;font-size:0.75rem;margin-left:3px;">(${franchise.length})</span>${ICONS.chevronDown}`;

  const menu = document.createElement('div');
  menu.className = 'season-menu hidden';
  menu.setAttribute('role', 'listbox');

  franchise.forEach((entry) => {
    const isCurrent = String(entry.id) === String(currentId);
    const opt = document.createElement('button');
    opt.type = 'button';
    opt.className = `season-option ${isCurrent ? 'active' : ''}`;
    opt.setAttribute('role', 'option');
    opt.setAttribute('aria-selected', String(isCurrent));

    const metaBits = [];
    if (entry.year) metaBits.push(entry.year);
    if (entry.format === 'MOVIE') metaBits.push('Movie');
    else if (entry.episodes) metaBits.push(`${entry.episodes} Ep`);

    opt.innerHTML = `
      <img class="season-opt-thumb" src="${escapeHtml(entry.poster)}" alt="${escapeHtml(entry.label)}" referrerpolicy="no-referrer" />
      <div class="season-opt-body">
        <div class="season-opt-head">
          <span>${escapeHtml(entry.label)}</span>
          <span class="season-kind-badge ${entry.kind === 'movie' ? 'movie' : ''}">${entry.kind === 'movie' ? 'Movie' : metaBits.join(' • ') || 'TV'}</span>
        </div>
        <div class="season-opt-title" title="${escapeHtml(entry.title)}">${escapeHtml(entry.title)}</div>
      </div>
    `;

    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      wrap.classList.remove('open');
      menu.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
      if (!isCurrent) onPick?.(entry);
    });

    menu.appendChild(opt);
  });

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = wrap.classList.toggle('open');
    menu.classList.toggle('hidden', !isOpen);
    trigger.setAttribute('aria-expanded', String(isOpen));
  });

  const onOutsideClick = (e) => {
    if (!wrap.contains(e.target)) {
      wrap.classList.remove('open');
      menu.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
    }
  };
  document.addEventListener('click', onOutsideClick);

  wrap.append(trigger, menu);
  return wrap;
}

// Shared Profile Popover Renderer (6 Color Themes + 3 Custom Cursors + Starlight Toggle)
export function renderProfilePopoverContent(container, ambientFx, onDataChange) {
  const streak = Storage.getStreak();
  const watchlistCount = Storage.getWatchlist().length;
  const historyCount = Storage.getContinueWatching().length;
  const prefs = Storage.getPrefs();
  const currentCursor = prefs.cursorMode || 'chrome';
  const currentTheme = prefs.colorTheme || 'emerald';
  const glowOn = prefs.ambientFx !== false;

  container.innerHTML = `
    <div class="popover-head">
      <div style="display: flex; align-items: center; gap: 10px;">
        <div class="profile-mascot-badge">
          <div class="profile-mascot-badge-inner">${ICONS.mulaMascot}</div>
        </div>
        <div>
          <div class="popover-title">Mula Otaku</div>
          <div style="font-size: 0.72rem; color: var(--emerald-bright);">Local Profile • Zero Server</div>
        </div>
      </div>
      <span class="chip emerald">${streak.count}d Streak</span>
    </div>
    <div class="profile-stats">
      <div class="stat-box">
        <div class="stat-num">${watchlistCount}</div>
        <div class="stat-label">Watchlist</div>
      </div>
      <div class="stat-box">
        <div class="stat-num">${historyCount}</div>
        <div class="stat-label">Watching</div>
      </div>
      <div class="stat-box">
        <div class="stat-num">${streak.count}</div>
        <div class="stat-label">Day Streak</div>
      </div>
    </div>

    <div class="theme-picker-block">
      <div class="cursor-mode-label" style="margin-bottom: 4px;">
        <span>Color Theme</span>
        <span style="font-size: 0.72rem; color: var(--emerald-bright);" id="theme-mode-desc">${
          CONFIG.themes.find((t) => t.id === currentTheme)?.desc || 'Default Mula Green'
        }</span>
      </div>
      <div class="theme-swatches">
        ${CONFIG.themes.map(
          (t) => `
          <button
            type="button"
            class="theme-swatch-btn ${currentTheme === t.id ? 'active' : ''}"
            data-color-theme="${t.id}"
            style="--swatch-color: ${t.swatch};"
            title="${escapeHtml(t.label)} — ${escapeHtml(t.desc)}"
            aria-label="${escapeHtml(t.label)} theme"
          ><span class="theme-swatch-dot"></span></button>
        `
        ).join('')}
      </div>
    </div>

    <div class="cursor-mode-block">
      <div class="cursor-mode-label">
        <span>Mouse Cursor</span>
        <span style="font-size: 0.72rem; color: var(--emerald-bright);" id="cursor-mode-desc">${
          CURSOR_STYLES.find((m) => m.id === currentCursor)?.desc || 'Holographic Metal Arrow'
        }</span>
      </div>
      <div class="cursor-mode-grid">
        ${CURSOR_STYLES.map(
          (m) => `
          <button
            type="button"
            class="cursor-mode-btn ${currentCursor === m.id ? 'active' : ''}"
            data-cursor-mode="${m.id}"
            title="${escapeHtml(m.desc)}"
          >
            <span class="cursor-preview-icon">${m.svg}</span>
            <span class="cursor-opt-text">
              <span class="cursor-opt-name">${escapeHtml(m.label)}</span>
              <span class="cursor-opt-sub">${m.id === 'chrome' ? 'Default' : m.id === 'default' ? 'Off' : 'Mula Theme'}</span>
            </span>
          </button>
        `
        ).join('')}
      </div>
    </div>

    <div class="pref-row">
      <span>Starlight &amp; Glow FX</span>
      <button type="button" class="toggle-switch ${glowOn ? 'on' : ''}" id="toggle-glow-btn" aria-label="Toggle Starlight and Glow FX"></button>
    </div>

    <div class="pref-row" style="gap: 8px; padding-top: 12px;">
      <button type="button" class="mini-btn" id="export-data-btn" style="flex: 1; justify-content: center;">Export Backup</button>
      <label class="mini-btn" style="flex: 1; justify-content: center; cursor: pointer;">
        Import
        <input type="file" accept="application/json" id="import-data-input" class="hidden" />
      </label>
    </div>
  `;

  container.querySelectorAll('[data-color-theme]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const themeId = btn.dataset.colorTheme;
      Storage.setPref('colorTheme', themeId);
      ambientFx?.setColorTheme(themeId);
      container.querySelectorAll('[data-color-theme]').forEach((b) => {
        b.classList.toggle('active', b.dataset.colorTheme === themeId);
      });
      const info = CONFIG.themes.find((t) => t.id === themeId);
      const descEl = container.querySelector('#theme-mode-desc');
      if (descEl && info) descEl.textContent = info.desc;
      showToast(`Theme: ${info?.label || themeId}`);
    });
  });

  container.querySelectorAll('[data-cursor-mode]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const mode = btn.dataset.cursorMode;
      Storage.setPref('cursorMode', mode);
      ambientFx?.setMode(mode);
      container.querySelectorAll('[data-cursor-mode]').forEach((b) => {
        b.classList.toggle('active', b.dataset.cursorMode === mode);
      });
      const info = CURSOR_STYLES.find((m) => m.id === mode);
      const descEl = container.querySelector('#cursor-mode-desc');
      if (descEl && info) descEl.textContent = info.desc;
      showToast(mode === 'default' ? 'System default cursor restored' : `Cursor changed to ${info?.label || mode}`);
    });
  });

  container.querySelector('#toggle-glow-btn')?.addEventListener('click', (e) => {
    const next = !(Storage.getPrefs().ambientFx !== false);
    Storage.setPref('ambientFx', next);
    e.currentTarget.classList.toggle('on', next);
    ambientFx?.setAmbientGlow(next);
    showToast(next ? 'Ambient Glow enabled' : 'Ambient Glow off');
  });

  container.querySelector('#export-data-btn')?.addEventListener('click', () => {
    const blob = new Blob([Storage.exportAll()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mula-anime-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup downloaded!');
  });

  container.querySelector('#import-data-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      Storage.importAll(await file.text());
      onDataChange?.();
      renderProfilePopoverContent(container, ambientFx, onDataChange);
      showToast('Backup restored successfully!');
    } catch {
      showToast('Invalid backup JSON file');
    }
  });
}

// Single Anime Poster Card (supports optional Top Rated rank badge)
export function createAnimeCard(anime, { onOpen, onWatch, onToggleSave, rank = null }) {
  const card = document.createElement('article');
  card.className = 'anime-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-label', anime.title);

  const rating = formatRating(anime);
  const saved = Storage.isInWatchlist(anime.id);
  const fallbackPoster = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 430"><rect width="300" height="430" fill="#101720"/><text x="50%" y="50%" fill="#2ee58a" font-family="sans-serif" font-size="18" text-anchor="middle">Mula Anime</text></svg>`
  )}`;

  card.innerHTML = `
    <div class="card-poster-wrap">
      <img
        class="card-poster"
        src="${escapeHtml(anime.poster || fallbackPoster)}"
        alt="${escapeHtml(anime.title)}"
        loading="lazy"
        decoding="async"
        referrerpolicy="no-referrer"
      />
      ${
        rank
          ? `<div class="card-rank-badge" title="Top Rated Rank #${rank}">#${rank}</div>`
          : anime.freeFull
            ? `<div class="card-free-badge" title="Official Free Full Episodes">${
                anime.audioBadges?.length > 1 ? `FREE • ${anime.audioBadges.join('/')}` : 'FREE HD'
              }</div>`
            : ''
      }
      ${rating ? `<div class="card-rating" title="Score ${rating}/10">${ICONS.star}<span>${rating}</span></div>` : ''}
      <div class="card-hover-overlay">
        <button type="button" class="card-play-pill" data-action="watch" aria-label="Watch ${escapeHtml(anime.title)}">
          ${ICONS.play}<span>Watch</span>
        </button>
        <button type="button" class="card-save-btn ${saved ? 'saved' : ''}" data-action="save" title="${saved ? 'In Watchlist' : 'Add to Watchlist'}" aria-label="Toggle Watchlist">
          ${saved ? ICONS.check : ICONS.plus}
        </button>
      </div>
    </div>
    <div class="card-info">
      <h3 class="card-title" title="${escapeHtml(anime.title)}">${escapeHtml(anime.title)}</h3>
      <p class="card-meta" title="${escapeHtml(formatCardMeta(anime))}">${escapeHtml(formatCardMeta(anime))}</p>
    </div>
  `;

  const img = card.querySelector('.card-poster');
  img.addEventListener('error', () => {
    if (img.src !== fallbackPoster) img.src = fallbackPoster;
  });

  card.addEventListener('click', (e) => {
    const watchBtn = e.target.closest('[data-action="watch"]');
    if (watchBtn) {
      e.stopPropagation();
      onWatch?.(anime);
      return;
    }
    const saveBtn = e.target.closest('[data-action="save"]');
    if (saveBtn) {
      e.stopPropagation();
      const nowSaved = onToggleSave?.(anime);
      saveBtn.classList.toggle('saved', Boolean(nowSaved));
      saveBtn.innerHTML = nowSaved ? ICONS.check : ICONS.plus;
      saveBtn.title = nowSaved ? 'In Watchlist' : 'Add to Watchlist';
      return;
    }
    onOpen?.(anime);
  });

  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpen?.(anime);
    }
  });

  return card;
}

// Skeleton Loader Grid
export function renderSkeletonGrid(container, count = 5) {
  container.innerHTML = '';
  for (let i = 0; i < count; i++) {
    const sk = document.createElement('div');
    sk.innerHTML = `
      <div class="skeleton-poster"></div>
      <div class="skeleton-line"></div>
      <div class="skeleton-line short"></div>
    `;
    container.appendChild(sk);
  }
}

// Anime Details Modal (with Direct Season/Movie Switcher, Quick Ep Jump, Binge Time & Countdown)
export function openDetailsModal(initialAnime, { onSelectGenre, onWatchlistChange, onSelectAnime, onSwitchSeason }) {
  const existing = document.getElementById('anime-modal');
  if (existing) existing.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'anime-modal';
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');

  const panel = document.createElement('div');
  panel.className = 'modal-panel';
  backdrop.appendChild(panel);

  const close = () => {
    backdrop.remove();
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onEsc);
  };

  const onEsc = (e) => {
    if (e.key === 'Escape') close();
  };

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.addEventListener('keydown', onEsc);

  function renderPanel(anime) {
    backdrop.setAttribute('aria-label', anime.title);
    const saved = Storage.isInWatchlist(anime.id);
    const rating = formatRating(anime);
    const watchUrl = `./player.html?id=${encodeURIComponent(anime.id)}&ep=1`;
    const countdown = anime.nextAiring?.airingAt ? formatCountdown(anime.nextAiring.airingAt) : null;
    const binge = formatBingeTime(anime.episodes, anime.duration);
    const totalEps = Math.max(1, anime.episodes || (anime.format === 'MOVIE' ? 1 : 12));

    panel.innerHTML = `
      <button type="button" class="modal-close" aria-label="Close modal">${ICONS.close}</button>
      <div class="modal-banner" style="background-image: url('${escapeHtml(anime.banner || anime.poster || '')}')"></div>
      <div class="modal-body">
        <div class="modal-top">
          <img class="modal-poster" src="${escapeHtml(anime.poster || '')}" alt="${escapeHtml(anime.title)}" referrerpolicy="no-referrer" />
          <div class="modal-head-info">
            <h2 class="modal-title">${escapeHtml(anime.title)}</h2>
            ${
              anime.nativeTitle || (anime.romajiTitle && anime.romajiTitle !== anime.title)
                ? `<p class="modal-sub">${escapeHtml(anime.romajiTitle !== anime.title ? anime.romajiTitle : '')}${anime.nativeTitle ? ` • ${escapeHtml(anime.nativeTitle)}` : ''}</p>`
                : ''
            }
            <div class="modal-chips">
              ${rating ? `<span class="chip gold">★ ${rating} / 10</span>` : ''}
              <span class="chip emerald">${escapeHtml(anime.format || 'TV')}</span>
              ${anime.year ? `<span class="chip">${escapeHtml(anime.year)}</span>` : ''}
              <span class="chip">${escapeHtml(formatStatus(anime.status))}</span>
              ${countdown ? `<span class="chip countdown">Ep ${anime.nextAiring.episode} in ${escapeHtml(countdown)}</span>` : ''}
            </div>
          </div>
        </div>

        <div class="modal-actions">
          <div id="modal-season-slot"></div>
          <a href="${watchUrl}" class="btn-primary">
            ${ICONS.play}<span>${anime.format === 'MOVIE' ? 'Watch Movie' : 'Open Watch Room'}</span>
          </a>
          <button type="button" class="btn-secondary ${saved ? 'saved' : ''}" id="modal-save-btn">
            ${saved ? ICONS.check : ICONS.plus}
            <span>${saved ? 'In Watchlist' : 'Add to Watchlist'}</span>
          </button>
          <button type="button" class="btn-secondary" id="modal-share-btn">
            <span>Share</span>
          </button>
        </div>

        <!-- Quick Episodes Preview for Selected Season / Movie -->
        <div class="modal-ep-preview">
          <div class="modal-section-label" style="justify-content: space-between; flex-wrap: wrap;">
            <span style="display: inline-flex; align-items: center; gap: 8px;">
              <span class="section-dot"></span>
              ${anime.format === 'MOVIE' ? 'Full Feature Movie' : `Episodes (${totalEps})`}
            </span>
            ${
              totalEps > 1
                ? `<form class="ep-jump-form" id="modal-ep-jump">
                    <input type="number" inputmode="numeric" min="1" max="${totalEps}" class="ep-jump-input" id="modal-ep-input" placeholder="Ep #" aria-label="Jump to episode" />
                    <button type="submit" class="ep-jump-go" title="Go to episode" aria-label="Go to episode">→</button>
                  </form>`
                : ''
            }
          </div>
          <div class="modal-ep-pills">
            ${Array.from({ length: Math.min(totalEps, 24) }, (_, idx) => {
              const ep = idx + 1;
              return `<a class="modal-ep-pill" href="./player.html?id=${encodeURIComponent(anime.id)}&ep=${ep}">${anime.format === 'MOVIE' ? 'Watch Full' : `Ep ${ep}`}</a>`;
            }).join('')}
            ${
              totalEps > 24
                ? `<a class="modal-ep-pill" style="border-color: rgba(46,229,138,0.4); color: var(--emerald-bright);" href="${watchUrl}">+${totalEps - 24} more →</a>`
                : ''
            }
          </div>
        </div>

        <p class="modal-synopsis">${escapeHtml(anime.description || 'No synopsis available.')}</p>

        ${
          anime.genres?.length
            ? `<div class="modal-genres">${anime.genres
                .map((g) => `<button type="button" class="genre-tag" data-genre="${escapeHtml(g)}">${escapeHtml(g)}</button>`)
                .join('')}</div>`
            : ''
        }

        <div class="modal-meta-grid">
          <div>
            <div class="meta-cell-label">Episodes &amp; Binge</div>
            <div class="meta-cell-val">${anime.episodes ? `${anime.episodes} Ep${binge ? ` • ${binge}` : ''}` : 'Ongoing / TBA'}</div>
          </div>
          <div>
            <div class="meta-cell-label">Duration</div>
            <div class="meta-cell-val">${anime.duration ? `${anime.duration} min / ep` : 'Standard'}</div>
          </div>
          <div>
            <div class="meta-cell-label">Studio</div>
            <div class="meta-cell-val">${escapeHtml(anime.studio || 'Unknown')}</div>
          </div>
          <div>
            <div class="meta-cell-label">Season</div>
            <div class="meta-cell-val">${anime.season ? `${escapeHtml(anime.season)} ${anime.year || ''}` : anime.year || 'N/A'}</div>
          </div>
        </div>

        ${
          anime.streamingLinks?.length
            ? `
            <div style="margin-top: 18px;">
              <div class="modal-section-label"><span class="section-dot"></span> Where to Watch Officially</div>
              <div class="watch-links-row">
                ${anime.streamingLinks
                  .slice(0, 6)
                  .map(
                    (l) => `
                  <a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer" class="stream-link-pill">
                    <span class="stream-link-dot" style="background: ${escapeHtml(l.color || '#2ee58a')};"></span>
                    <span>${escapeHtml(l.site)}${l.language ? ` (${escapeHtml(l.language)})` : ''}</span>
                  </a>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
            : ''
        }

        ${
          anime.trailer?.id
            ? `
            <div class="modal-trailer">
              <div class="modal-section-label">
                <span class="section-dot"></span> Official Trailer
              </div>
              <div class="trailer-frame-wrap">
                <iframe
                  src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(anime.trailer.id)}?rel=0"
                  title="${escapeHtml(anime.title)} Official Trailer"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowfullscreen
                  loading="lazy"
                ></iframe>
              </div>
            </div>
          `
            : ''
        }

        <div id="modal-recs-slot"></div>
      </div>
    `;

    panel.querySelector('.modal-close').addEventListener('click', close);

    // Mount Season / Movie Switcher Dropdown if franchise has 2+ entries
    if (Array.isArray(anime.franchise) && anime.franchise.length > 1) {
      const picker = createSeasonPicker(anime.franchise, anime.id, async (entry) => {
        showToast(`Switching to ${entry.label}...`);
        const nextDetails = await onSwitchSeason?.(entry.id);
        if (nextDetails) {
          // Keep full chronological franchise timeline intact if nextDetails has same or fuller list
          if (!nextDetails.franchise?.length) nextDetails.franchise = anime.franchise;
          renderPanel(nextDetails);
          panel.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
      if (picker) panel.querySelector('#modal-season-slot').appendChild(picker);
    }

    // Modal Episode Jump Form
    panel.querySelector('#modal-ep-jump')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = panel.querySelector('#modal-ep-input');
      const ep = parseInt(input?.value, 10);
      if (!ep || ep < 1 || ep > totalEps) {
        showToast(`Enter an episode between 1 and ${totalEps}`);
        return;
      }
      window.location.href = `./player.html?id=${encodeURIComponent(anime.id)}&ep=${ep}`;
    });

    const saveBtn = panel.querySelector('#modal-save-btn');
    saveBtn.addEventListener('click', () => {
      const nowSaved = Storage.toggleWatchlist(anime);
      saveBtn.classList.toggle('saved', nowSaved);
      saveBtn.innerHTML = `${nowSaved ? ICONS.check : ICONS.plus}<span>${nowSaved ? 'In Watchlist' : 'Add to Watchlist'}</span>`;
      showToast(nowSaved ? `Added "${anime.title}" to Watchlist` : `Removed "${anime.title}" from Watchlist`);
      onWatchlistChange?.();
    });

    panel.querySelector('#modal-share-btn').addEventListener('click', async () => {
      const shareUrl = `${window.location.origin}${window.location.pathname.replace(/index\.html$/, '')}player.html?id=${anime.id}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Watch link copied to clipboard!');
      } catch {
        showToast('Link ready: ' + shareUrl);
      }
    });

    panel.querySelectorAll('.genre-tag').forEach((tag) => {
      tag.addEventListener('click', () => {
        close();
        onSelectGenre?.(tag.dataset.genre);
      });
    });

    if (anime.recommendations?.length) {
      renderRecs(anime.recommendations);
    }
  }

  function renderRecs(recs) {
    const slot = panel.querySelector('#modal-recs-slot');
    if (!slot || !Array.isArray(recs) || recs.length === 0) return;
    slot.innerHTML = `
      <div class="modal-trailer">
        <div class="modal-section-label"><span class="section-dot"></span> You Might Also Like</div>
        <div class="anime-grid" id="modal-recs-grid" style="grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 14px;"></div>
      </div>
    `;
    const grid = slot.querySelector('#modal-recs-grid');
    recs.slice(0, 5).forEach((rec) => {
      grid.appendChild(
        createAnimeCard(rec, {
          onOpen: (item) => {
            close();
            onSelectAnime?.(item);
          },
          onWatch: (item) => {
            window.location.href = `./player.html?id=${encodeURIComponent(item.id)}&ep=1`;
          },
          onToggleSave: (item) => {
            const s = Storage.toggleWatchlist(item);
            showToast(s ? `Saved "${item.title}"` : `Removed "${item.title}"`);
            onWatchlistChange?.();
            return s;
          },
        })
      );
    });
  }

  renderPanel(initialAnime);
  document.body.style.overflow = 'hidden';
  document.body.appendChild(backdrop);

  return {
    close,
    updateDetails(fullAnime) {
      if (!document.body.contains(backdrop) || !fullAnime) return;
      renderPanel(fullAnime);
    },
  };
}
