// ==========================================================================
// MULA ANIME — Homepage Controller
// Supports:
// - 6 Dynamic Color Themes (Default Emerald + Purple/Yellow/Orange/Blue/Rose)
// - Multi-Category Custom Search & Filter Builder (multiple genres + ep range + rating + format)
// - Top Rated Hub (Top Series & Top Movies organized by Category with #1..#N rank badges)
// - Episode Length Explorer (1-10 Ep through 501-1000+ Ep buckets)
// - Watch Free Full Episodes (23 official full series), Watchlist & Mula AI
// ==========================================================================

import { CONFIG } from './config.js';
import { AnimeAPI } from './api.js';
import { Storage } from './storage.js';
import { initAmbientFX } from './effects.js?v=3.0';
import { initMulaAI } from './mula-ai.js?v=3.0';
import {
  ICONS,
  escapeHtml,
  formatRating,
  formatCardMeta,
  formatCountdown,
  createAnimeCard,
  renderSkeletonGrid,
  openDetailsModal,
  renderProfilePopoverContent,
  showToast,
} from './ui.js';

const state = {
  view: 'home', // 'home' | 'archive' | 'series' | 'movies' | 'topRated' | 'episodes' | 'custom' | 'category' | 'browse' | 'search' | 'watchlist' | 'free'
  activeCategory: null,
  activeArchiveTab: 'all',
  browseConfig: null,
  sort: 'TRENDING_DESC',
  page: 1,
  browseReqSeq: 0,
  lastPageInfo: null,
  loadedBrowseIds: new Set(),
  homeData: null,
  freeItems: [],
  searchTimer: null,
  // Top Rated Hub state
  topFormat: '', // '' | 'TV' | 'MOVIE'
  topGenre: '',
  // Episode Explorer state
  activeEpBucket: null,
  // Custom Multi-Category Filter state
  customFilter: {
    genres: [],
    epBucketId: null,
    epMin: null,
    epMax: null,
    format: '',
    era: '',
    popularity: '',
    status: '',
    minScore: null,
  },
};

let ambientFx = null;

const els = {
  header: document.getElementById('site-header'),
  brandLogoSlot: document.getElementById('brand-logo-slot'),
  footerLogoSlot: document.getElementById('footer-logo-slot'),
  navLinks: document.querySelectorAll('[data-nav]'),
  mobileNavBtns: document.querySelectorAll('[data-mobile-nav]'),
  watchlistBadge: document.getElementById('watchlist-badge'),
  searchInput: document.getElementById('search-input'),
  searchClear: document.getElementById('search-clear'),
  searchDropdown: document.getElementById('search-dropdown'),
  surpriseBtn: document.getElementById('surprise-btn'),
  customFilterBtn: document.getElementById('custom-filter-btn'),
  filterCountDot: document.getElementById('filter-count-dot'),
  customFilterPanel: document.getElementById('custom-filter-panel'),
  cfGenrePills: document.getElementById('cf-genre-pills'),
  cfGenreCount: document.getElementById('cf-genre-count'),
  cfEpPills: document.getElementById('cf-ep-pills'),
  cfFormat: document.getElementById('cf-format'),
  cfEra: document.getElementById('cf-era'),
  cfPopularity: document.getElementById('cf-popularity'),
  cfStatus: document.getElementById('cf-status'),
  cfScore: document.getElementById('cf-score'),
  cfEpMin: document.getElementById('cf-ep-min'),
  cfEpMax: document.getElementById('cf-ep-max'),
  cfResetBtn: document.getElementById('cf-reset-btn'),
  cfApplyBtn: document.getElementById('cf-apply-btn'),
  cfCloseBtn: document.getElementById('cf-close-btn'),
  categoryPills: document.getElementById('category-pills'),
  homeSections: document.getElementById('home-sections'),
  browseSection: document.getElementById('browse-section'),
  continueSection: document.getElementById('continue-section'),
  continueGrid: document.getElementById('continue-grid'),
  trendingGrid: document.getElementById('trending-grid'),
  latestGrid: document.getElementById('latest-grid'),
  freeWatchSection: document.getElementById('free-watch-section'),
  freeWatchGrid: document.getElementById('free-watch-grid'),
  homeEpBuckets: document.getElementById('home-ep-buckets'),
  hiddenGemsGrid: document.getElementById('hidden-gems-grid'),
  obscureGrid: document.getElementById('obscure-grid'),
  classicsGrid: document.getElementById('classics-grid'),
  moviesGrid: document.getElementById('movies-grid'),
  ovasGrid: document.getElementById('ovas-grid'),
  browseTitle: document.getElementById('browse-title'),
  browseCountBadge: document.getElementById('browse-count-badge'),
  browseShuffleBtn: document.getElementById('browse-shuffle-btn'),
  browseGrid: document.getElementById('browse-grid'),
  browseSort: document.getElementById('browse-sort'),
  watchlistPickBtn: document.getElementById('watchlist-pick-btn'),
  archiveHubBar: document.getElementById('archive-hub-bar'),
  archiveTabPills: document.getElementById('archive-tab-pills'),
  topRatedHubBar: document.getElementById('top-rated-hub-bar'),
  topFormatTabs: document.getElementById('top-format-tabs'),
  topGenrePills: document.getElementById('top-genre-pills'),
  epExplorerBar: document.getElementById('ep-explorer-bar'),
  browseEpBuckets: document.getElementById('browse-ep-buckets'),
  activeFiltersBar: document.getElementById('active-filters-bar'),
  browsePagination: document.getElementById('browse-pagination'),
  browseBackBtn: document.getElementById('browse-back-btn'),
  notifBtn: document.getElementById('notif-btn'),
  notifPopover: document.getElementById('notif-popover'),
  notifList: document.getElementById('notif-list'),
  profileBtn: document.getElementById('profile-btn'),
  profilePopover: document.getElementById('profile-popover'),
};

function init() {
  if (els.brandLogoSlot) els.brandLogoSlot.innerHTML = ICONS.mulaLogo;
  if (els.footerLogoSlot) els.footerLogoSlot.innerHTML = ICONS.mulaLogo;
  const avatarInner = els.profileBtn?.querySelector('.avatar-inner');
  if (avatarInner) avatarInner.innerHTML = ICONS.mulaMascot;

  Storage.touchStreak();
  ambientFx = initAmbientFX();

  renderCategoryPills();
  renderEpisodeBucketStrips();
  initArchiveHubControls();
  initCustomFilterBuilder();
  initTopRatedHubControls();
  updateWatchlistBadge();
  bindNavigation();
  bindSearch();
  bindPopovers();
  bindScrollHeader();

  initMulaAI({
    onSelectAnime: (anime) => handleOpenDetails(anime),
  });

  // Support Google Sitelinks SearchBox / direct query links (?q=naruto)
  const initialQuery = new URLSearchParams(window.location.search).get('q')?.trim();
  if (initialQuery && els.searchInput) {
    els.searchInput.value = initialQuery;
    els.searchClear?.classList.remove('hidden');
    runFullSearch(initialQuery);
    loadHome();
  } else {
    loadHome();
  }
}

function bindScrollHeader() {
  window.addEventListener(
    'scroll',
    () => {
      els.header?.classList.toggle('scrolled', window.scrollY > 14);
    },
    { passive: true }
  );
}

function updateWatchlistBadge() {
  const count = Storage.getWatchlist().length;
  if (els.watchlistBadge) {
    els.watchlistBadge.textContent = count;
    els.watchlistBadge.classList.toggle('hidden', count === 0);
  }
}

// ==========================================================================
// Popular Categories + Episode Length Explorer Strips (10 Ep -> 1000+ Ep)
// ==========================================================================
function renderCategoryPills() {
  if (!els.categoryPills) return;
  els.categoryPills.innerHTML = '';

  CONFIG.categories.forEach((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-pill';
    btn.dataset.category = cat.id;
    btn.textContent = cat.label;
    if (state.activeCategory === cat.id) btn.classList.add('active');

    btn.addEventListener('click', () => {
      if (state.activeCategory === cat.id && state.view === 'category') {
        state.activeCategory = null;
        syncCategoryPillState();
        switchToHome();
        return;
      }
      state.activeCategory = cat.id;
      syncCategoryPillState();

      if (cat.type === 'format') {
        openBrowse({ view: 'category', title: 'Anime Movies', format: cat.format, sort: 'POPULARITY_DESC' });
      } else {
        openBrowse({ view: 'category', title: `${cat.label} Anime`, genre: cat.id, sort: 'TRENDING_DESC' });
      }
    });

    els.categoryPills.appendChild(btn);
  });
}

function syncCategoryPillState() {
  document.querySelectorAll('.cat-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.category === state.activeCategory);
  });
}

function renderEpisodeBucketStrips() {
  const fillStrip = (container) => {
    if (!container) return;
    container.innerHTML = '';
    CONFIG.episodeBuckets.forEach((bucket) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ep-bucket-pill';
      btn.dataset.epBucket = bucket.id;
      btn.textContent = bucket.label;
      if (state.activeEpBucket === bucket.id) btn.classList.add('active');
      btn.addEventListener('click', () => openEpisodeExplorer(bucket.id));
      container.appendChild(btn);
    });
  };
  fillStrip(els.homeEpBuckets);
  fillStrip(els.browseEpBuckets);
}

function syncEpBucketState() {
  document.querySelectorAll('.ep-bucket-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.epBucket === state.activeEpBucket);
  });
}

function openEpisodeExplorer(bucketId = '1-10') {
  const bucket = CONFIG.episodeBuckets.find((b) => b.id === bucketId) || CONFIG.episodeBuckets[0];
  state.activeEpBucket = bucket.id;
  state.activeCategory = null;
  syncCategoryPillState();
  syncNavState('episodes');
  syncEpBucketState();

  openBrowse({
    view: 'episodes',
    title: `${bucket.label} Anime`,
    format: 'TV',
    episodesMin: bucket.min,
    episodesMax: bucket.max,
    sort: 'POPULARITY_DESC',
  });
}

// ==========================================================================
// All Anime Full Archive Hub (1960s -> 2026+, Unknown -> Mega Popular, A-Z)
// ==========================================================================
function initArchiveHubControls() {
  if (!els.archiveTabPills) return;
  els.archiveTabPills.innerHTML = '';

  CONFIG.archiveTabs.forEach((tab) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cf-chip ${tab.id === state.activeArchiveTab ? 'active' : ''}`;
    btn.dataset.archiveTab = tab.id;
    btn.textContent = tab.label;
    btn.addEventListener('click', () => openArchiveHub(tab.id));
    els.archiveTabPills.appendChild(btn);
  });

  // Also add an "Episodes (10–1000+)" shortcut chip right inside the Archive bar
  const epChip = document.createElement('button');
  epChip.type = 'button';
  epChip.className = 'cf-chip';
  epChip.textContent = 'By Episodes (10–1000+)';
  epChip.addEventListener('click', () => openEpisodeExplorer('1-10'));
  els.archiveTabPills.appendChild(epChip);

  document.querySelectorAll('[data-open-archive]').forEach((btn) => {
    btn.addEventListener('click', () => openArchiveHub(btn.dataset.openArchive));
  });
}

function openArchiveHub(tabId = 'all') {
  const tab = CONFIG.archiveTabs.find((t) => t.id === tabId) || CONFIG.archiveTabs[0];
  state.activeArchiveTab = tab.id;
  state.activeCategory = null;
  state.activeEpBucket = null;
  syncCategoryPillState();
  syncEpBucketState();
  syncNavState('archive');

  els.archiveTabPills?.querySelectorAll('[data-archive-tab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.archiveTab === tab.id);
  });

  openBrowse({
    view: 'archive',
    title: tab.label,
    yearMin: tab.yearMin || null,
    yearMax: tab.yearMax || null,
    popularityMin: tab.popularityMin || null,
    popularityMax: tab.popularityMax || null,
    minScore: tab.minScore || null,
    formatIn: tab.formatIn || null,
    statusIn: tab.statusIn || null,
    countryOfOrigin: tab.countryOfOrigin || null,
    sort: tab.sort || 'POPULARITY_DESC',
  });
}

// ==========================================================================
// Top Rated Hub (Top Series & Top Movies by Category with #1..#N Rank Badges)
// ==========================================================================
function initTopRatedHubControls() {
  if (!els.topGenrePills || !els.topFormatTabs) return;

  els.topFormatTabs.querySelectorAll('[data-top-format]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.topFormat = btn.dataset.topFormat;
      els.topFormatTabs.querySelectorAll('[data-top-format]').forEach((b) => {
        b.classList.toggle('active', b.dataset.topFormat === state.topFormat);
      });
      refreshTopRatedHub();
    });
  });

  const genres = ['', ...CONFIG.allGenres];
  els.topGenrePills.innerHTML = '';
  genres.forEach((g) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cf-chip ${g === '' ? 'active' : ''}`;
    btn.dataset.topGenre = g;
    btn.textContent = g || 'All Categories';
    btn.addEventListener('click', () => {
      state.topGenre = g;
      els.topGenrePills.querySelectorAll('[data-top-genre]').forEach((b) => {
        b.classList.toggle('active', b.dataset.topGenre === state.topGenre);
      });
      refreshTopRatedHub();
    });
    els.topGenrePills.appendChild(btn);
  });
}

function openTopRatedHub(initialFormat = '', initialGenre = '') {
  state.topFormat = initialFormat;
  state.topGenre = initialGenre;
  state.activeCategory = null;
  syncCategoryPillState();
  syncNavState('topRated');

  els.topFormatTabs?.querySelectorAll('[data-top-format]').forEach((b) => {
    b.classList.toggle('active', b.dataset.topFormat === state.topFormat);
  });
  els.topGenrePills?.querySelectorAll('[data-top-genre]').forEach((b) => {
    b.classList.toggle('active', b.dataset.topGenre === state.topGenre);
  });

  refreshTopRatedHub();
}

function refreshTopRatedHub() {
  const fmtLabel = state.topFormat === 'TV' ? 'Series' : state.topFormat === 'MOVIE' ? 'Movies' : 'Anime';
  const genreLabel = state.topGenre ? `${state.topGenre} ` : '';
  openBrowse({
    view: 'topRated',
    title: `Top Rated ${genreLabel}${fmtLabel}`,
    format: state.topFormat || null,
    genre: state.topGenre || null,
    sort: 'SCORE_DESC',
    showRanks: true,
  });
}

// ==========================================================================
// Multi-Category Custom Search & Filter Builder (Full Customization)
// ==========================================================================
function initCustomFilterBuilder() {
  if (!els.cfGenrePills || !els.cfEpPills) return;

  // 15 Multi-Select Genre Chips
  els.cfGenrePills.innerHTML = '';
  CONFIG.allGenres.forEach((g) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cf-chip';
    btn.dataset.cfGenre = g;
    btn.textContent = g;
    btn.addEventListener('click', () => {
      const idx = state.customFilter.genres.indexOf(g);
      if (idx >= 0) state.customFilter.genres.splice(idx, 1);
      else state.customFilter.genres.push(g);
      syncCustomFilterUI();
    });
    els.cfGenrePills.appendChild(btn);
  });

  // Episode Length Quick Chips inside Custom Filter
  els.cfEpPills.innerHTML = '';
  const anyBtn = document.createElement('button');
  anyBtn.type = 'button';
  anyBtn.className = 'cf-chip active';
  anyBtn.dataset.cfEp = '';
  anyBtn.textContent = 'Any Length';
  anyBtn.addEventListener('click', () => {
    state.customFilter.epBucketId = null;
    state.customFilter.epMin = null;
    state.customFilter.epMax = null;
    els.cfEpMin.value = '';
    els.cfEpMax.value = '';
    syncCustomFilterUI();
  });
  els.cfEpPills.appendChild(anyBtn);

  CONFIG.episodeBuckets.forEach((b) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cf-chip';
    btn.dataset.cfEp = b.id;
    btn.textContent = b.label;
    btn.addEventListener('click', () => {
      state.customFilter.epBucketId = b.id;
      state.customFilter.epMin = b.min;
      state.customFilter.epMax = b.max;
      els.cfEpMin.value = b.min || '';
      els.cfEpMax.value = b.max || '';
      syncCustomFilterUI();
    });
    els.cfEpPills.appendChild(btn);
  });

  // Manual min/max ep inputs override preset selection cleanly
  const onManualEp = () => {
    const minVal = parseInt(els.cfEpMin.value, 10);
    const maxVal = parseInt(els.cfEpMax.value, 10);
    state.customFilter.epBucketId = null;
    state.customFilter.epMin = Number.isFinite(minVal) && minVal > 0 ? minVal : null;
    state.customFilter.epMax = Number.isFinite(maxVal) && maxVal > 0 ? maxVal : null;
    syncCustomFilterUI();
  };
  els.cfEpMin?.addEventListener('input', onManualEp);
  els.cfEpMax?.addEventListener('input', onManualEp);

  els.cfFormat?.addEventListener('change', () => {
    state.customFilter.format = els.cfFormat.value;
    syncCustomFilterUI();
  });
  els.cfEra?.addEventListener('change', () => {
    state.customFilter.era = els.cfEra.value;
    syncCustomFilterUI();
  });
  els.cfPopularity?.addEventListener('change', () => {
    state.customFilter.popularity = els.cfPopularity.value;
    syncCustomFilterUI();
  });
  els.cfStatus?.addEventListener('change', () => {
    state.customFilter.status = els.cfStatus.value;
    syncCustomFilterUI();
  });
  els.cfScore?.addEventListener('change', () => {
    state.customFilter.minScore = els.cfScore.value ? Number(els.cfScore.value) : null;
    syncCustomFilterUI();
  });

  // Toggle Panel Open/Close
  els.customFilterBtn?.addEventListener('click', () => {
    const willOpen = els.customFilterPanel.classList.contains('hidden');
    els.customFilterPanel.classList.toggle('hidden', !willOpen);
    els.customFilterBtn.classList.toggle('open', willOpen);
    els.customFilterBtn.setAttribute('aria-expanded', String(willOpen));
    els.searchDropdown.classList.add('hidden');
  });

  els.cfCloseBtn?.addEventListener('click', () => {
    els.customFilterPanel.classList.add('hidden');
    els.customFilterBtn.classList.remove('open');
    els.customFilterBtn.setAttribute('aria-expanded', 'false');
  });

  els.cfResetBtn?.addEventListener('click', () => {
    resetCustomFilters();
    showToast('Custom filters cleared');
  });

  els.cfApplyBtn?.addEventListener('click', () => {
    applyCustomSearch();
  });
}

function getActiveCustomFilterCount() {
  const cf = state.customFilter;
  let n = cf.genres.length;
  if (cf.format) n += 1;
  if (cf.era) n += 1;
  if (cf.popularity) n += 1;
  if (cf.status) n += 1;
  if (cf.minScore) n += 1;
  if (cf.epMin || cf.epMax) n += 1;
  return n;
}

function syncCustomFilterUI() {
  const cf = state.customFilter;
  els.cfGenrePills?.querySelectorAll('[data-cf-genre]').forEach((b) => {
    b.classList.toggle('active', cf.genres.includes(b.dataset.cfGenre));
  });
  if (els.cfGenreCount) {
    els.cfGenreCount.textContent = cf.genres.length ? `${cf.genres.length} selected` : '0 selected';
  }
  els.cfEpPills?.querySelectorAll('[data-cf-ep]').forEach((b) => {
    const id = b.dataset.cfEp;
    const isAny = id === '' && !cf.epMin && !cf.epMax;
    b.classList.toggle('active', isAny || (id !== '' && cf.epBucketId === id));
  });
  if (els.cfFormat) els.cfFormat.value = cf.format;
  if (els.cfEra) els.cfEra.value = cf.era;
  if (els.cfPopularity) els.cfPopularity.value = cf.popularity;
  if (els.cfStatus) els.cfStatus.value = cf.status;
  if (els.cfScore) els.cfScore.value = cf.minScore ? String(cf.minScore) : '';

  const totalCount = getActiveCustomFilterCount();
  els.customFilterBtn?.classList.toggle('has-filters', totalCount > 0);
  if (els.filterCountDot) {
    els.filterCountDot.textContent = String(totalCount);
    els.filterCountDot.classList.toggle('hidden', totalCount === 0);
  }
}

function resetCustomFilters() {
  state.customFilter = {
    genres: [],
    epBucketId: null,
    epMin: null,
    epMax: null,
    format: '',
    era: '',
    popularity: '',
    status: '',
    minScore: null,
  };
  if (els.cfEpMin) els.cfEpMin.value = '';
  if (els.cfEpMax) els.cfEpMax.value = '';
  syncCustomFilterUI();
}

function applyCustomSearch() {
  const cf = state.customFilter;
  const queryText = els.searchInput.value.trim();

  if (!queryText && getActiveCustomFilterCount() === 0) {
    showToast('Select at least one category, era, popularity tier, or search keyword');
    return;
  }

  els.customFilterPanel.classList.add('hidden');
  els.customFilterBtn.classList.remove('open');
  els.customFilterBtn.setAttribute('aria-expanded', 'false');
  state.activeCategory = null;
  syncCategoryPillState();

  const eraObj = cf.era ? CONFIG.eraPresets[cf.era] : null;
  const popObj = cf.popularity ? CONFIG.popularityTiers[cf.popularity] : null;

  const titleParts = [];
  if (queryText) titleParts.push(`"${queryText}"`);
  if (cf.genres.length) titleParts.push(cf.genres.join(' + '));
  if (eraObj) titleParts.push(eraObj.label);
  if (popObj) titleParts.push(popObj.label.split(' (')[0]);
  if (cf.epMin || cf.epMax) {
    titleParts.push(cf.epMax ? `${cf.epMin || 1}–${cf.epMax} Ep` : `${cf.epMin}+ Ep`);
  }
  const title = titleParts.length ? titleParts.join(' • ') : 'Custom Filtered Anime';

  let defaultSort = 'POPULARITY_DESC';
  if (cf.popularity === 'underground') defaultSort = 'POPULARITY';
  else if (cf.popularity === 'obscure' || cf.popularity === 'hidden' || cf.minScore) defaultSort = 'SCORE_DESC';
  else if (cf.era === 'latest') defaultSort = 'START_DATE_DESC';

  openBrowse({
    view: 'custom',
    title,
    search: queryText || null,
    genres: cf.genres.length ? [...cf.genres] : null,
    format: cf.format || null,
    status: cf.status || null,
    minScore: cf.minScore || null,
    episodesMin: cf.epMin || null,
    episodesMax: cf.epMax || null,
    yearMin: eraObj?.yearMin || null,
    yearMax: eraObj?.yearMax || null,
    popularityMin: popObj?.popularityMin || null,
    popularityMax: popObj?.popularityMax || null,
    countryOfOrigin: cf.popularity === 'obscure' || cf.popularity === 'underground' || cf.popularity === 'hidden' ? 'JP' : null,
    sort: defaultSort,
  });
}

function renderActiveFilterChips() {
  if (state.view !== 'custom') {
    els.activeFiltersBar.classList.add('hidden');
    return;
  }

  const cf = state.customFilter;
  const chips = [];
  cf.genres.forEach((g) =>
    chips.push({
      label: g,
      onRemove: () => {
        cf.genres = cf.genres.filter((x) => x !== g);
        syncCustomFilterUI();
        getActiveCustomFilterCount() || els.searchInput.value.trim() ? applyCustomSearch() : switchToHome();
      },
    })
  );
  if (cf.epMin || cf.epMax) {
    chips.push({
      label: cf.epMax ? `${cf.epMin || 1}–${cf.epMax} Ep` : `${cf.epMin}+ Ep`,
      onRemove: () => {
        cf.epBucketId = null;
        cf.epMin = null;
        cf.epMax = null;
        els.cfEpMin.value = '';
        els.cfEpMax.value = '';
        syncCustomFilterUI();
        getActiveCustomFilterCount() || els.searchInput.value.trim() ? applyCustomSearch() : switchToHome();
      },
    });
  }
  if (cf.format) {
    chips.push({
      label: cf.format,
      onRemove: () => {
        cf.format = '';
        syncCustomFilterUI();
        getActiveCustomFilterCount() || els.searchInput.value.trim() ? applyCustomSearch() : switchToHome();
      },
    });
  }
  if (cf.era && CONFIG.eraPresets[cf.era]) {
    chips.push({
      label: CONFIG.eraPresets[cf.era].label,
      onRemove: () => {
        cf.era = '';
        syncCustomFilterUI();
        getActiveCustomFilterCount() || els.searchInput.value.trim() ? applyCustomSearch() : switchToHome();
      },
    });
  }
  if (cf.popularity && CONFIG.popularityTiers[cf.popularity]) {
    chips.push({
      label: CONFIG.popularityTiers[cf.popularity].label,
      onRemove: () => {
        cf.popularity = '';
        syncCustomFilterUI();
        getActiveCustomFilterCount() || els.searchInput.value.trim() ? applyCustomSearch() : switchToHome();
      },
    });
  }
  if (cf.status) {
    chips.push({
      label: cf.status === 'RELEASING' ? 'Airing' : cf.status === 'FINISHED' ? 'Completed' : 'Upcoming',
      onRemove: () => {
        cf.status = '';
        syncCustomFilterUI();
        getActiveCustomFilterCount() || els.searchInput.value.trim() ? applyCustomSearch() : switchToHome();
      },
    });
  }
  if (cf.minScore) {
    chips.push({
      label: `★ ${(cf.minScore / 10).toFixed(1)}+`,
      onRemove: () => {
        cf.minScore = null;
        syncCustomFilterUI();
        getActiveCustomFilterCount() || els.searchInput.value.trim() ? applyCustomSearch() : switchToHome();
      },
    });
  }

  if (!chips.length) {
    els.activeFiltersBar.classList.add('hidden');
    return;
  }

  els.activeFiltersBar.classList.remove('hidden');
  els.activeFiltersBar.innerHTML = '';
  chips.forEach((c) => {
    const el = document.createElement('span');
    el.className = 'active-filter-chip';
    el.innerHTML = `<span>${escapeHtml(c.label)}</span><button type="button" aria-label="Remove ${escapeHtml(c.label)}">×</button>`;
    el.querySelector('button').addEventListener('click', c.onRemove);
    els.activeFiltersBar.appendChild(el);
  });

  const editBtn = document.createElement('button');
  editBtn.type = 'button';
  editBtn.className = 'mini-btn';
  editBtn.textContent = '+ Edit Filters';
  editBtn.addEventListener('click', () => {
    els.customFilterPanel.classList.remove('hidden');
    els.customFilterBtn.classList.add('open');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  els.activeFiltersBar.appendChild(editBtn);
}

// ==========================================================================
// Navigation & View Switching
// ==========================================================================
function syncNavState(activeKey) {
  els.navLinks.forEach((a) => a.classList.toggle('active', a.dataset.nav === activeKey));
  els.mobileNavBtns.forEach((b) => b.classList.toggle('active', b.dataset.mobileNav === activeKey));
}

function bindNavigation() {
  const handleNav = (key) => {
    state.activeCategory = null;
    state.activeEpBucket = null;
    syncCategoryPillState();
    syncEpBucketState();

    if (key === 'home') {
      switchToHome();
    } else if (key === 'archive') {
      openArchiveHub('all');
    } else if (key === 'series') {
      syncNavState('series');
      openBrowse({ view: 'series', title: 'TV Series', format: 'TV', sort: 'POPULARITY_DESC' });
    } else if (key === 'movies') {
      syncNavState('movies');
      openBrowse({ view: 'movies', title: 'Anime Movies', format: 'MOVIE', sort: 'POPULARITY_DESC' });
    } else if (key === 'topRated') {
      openTopRatedHub('', '');
    } else if (key === 'episodes') {
      openEpisodeExplorer('1-10');
    } else if (key === 'watchlist') {
      syncNavState('watchlist');
      renderWatchlistView();
    }
  };

  els.navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      handleNav(link.dataset.nav);
    });
  });

  els.mobileNavBtns.forEach((btn) => {
    btn.addEventListener('click', () => handleNav(btn.dataset.mobileNav));
  });

  document.getElementById('brand-home-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    handleNav('home');
  });

  document.querySelectorAll('[data-view-all]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.viewAll;
      if (target === 'trending') openBrowse({ view: 'browse', title: 'Trending Anime', sort: 'TRENDING_DESC' });
      else if (target === 'latest') openArchiveHub('latest');
      else if (target === 'free') renderFreeLibraryView();
      else if (target === 'episodes') openEpisodeExplorer('1-10');
      else if (target === 'hiddenGems') openArchiveHub('hiddenGems');
      else if (target === 'obscure') openArchiveHub('obscure');
      else if (target === 'classics') openArchiveHub('90s');
      else if (target === 'ovas') openArchiveHub('ovas');
      else if (target === 'airing') openBrowse({ view: 'browse', title: 'Currently Airing', status: 'RELEASING', sort: 'POPULARITY_DESC' });
      else if (target === 'topRated') openTopRatedHub('', '');
      else if (target === 'movies') {
        syncNavState('movies');
        openBrowse({ view: 'movies', title: 'Anime Movies', format: 'MOVIE', sort: 'POPULARITY_DESC' });
      }
    });
  });

  els.browseShuffleBtn?.addEventListener('click', () => {
    if (!state.browseConfig) return;
    const rawLast = state.lastPageInfo?.lastPage || 20;
    const safeMax = rawLast > 3 ? Math.min(rawLast - 2, 60) : Math.max(1, rawLast);
    let nextPage = 1 + Math.floor(Math.random() * Math.max(2, safeMax));
    if (nextPage === state.page && safeMax > 1) nextPage = (nextPage % safeMax) + 1;
    state.page = nextPage;
    showToast(`Shuffled to Page ${nextPage} — discovering fresh anime!`);
    fetchBrowseResults(false);
    window.scrollTo({ top: 140, behavior: 'smooth' });
  });

  els.browseBackBtn?.addEventListener('click', () => {
    state.activeCategory = null;
    state.activeEpBucket = null;
    syncCategoryPillState();
    syncEpBucketState();
    switchToHome();
  });

  els.browseSort?.addEventListener('change', () => {
    if (!state.browseConfig) return;
    state.sort = els.browseSort.value;
    state.page = 1;
    state.browseConfig.sort = state.sort;
    fetchBrowseResults(false);
  });

  // True Live Universe Randomizer (picks across eras, obscure gems, classics, movies & latest!)
  els.surpriseBtn?.addEventListener('click', async () => {
    els.surpriseBtn.disabled = true;
    showToast('Discovering a random anime across the 20,000+ archive...');
    try {
      const pick = await AnimeAPI.getRandomAnime();
      if (pick) {
        showToast(`Random Discovery: ${pick.title}${pick.year ? ` (${pick.year})` : ''}`);
        handleOpenDetails(pick);
        return;
      }
    } catch {
      // Fallback to static pool below
    } finally {
      els.surpriseBtn.disabled = false;
    }
    const pool = [
      ...(state.homeData?.hiddenGems || []),
      ...(state.homeData?.obscure || []),
      ...(state.homeData?.classics || []),
      ...(state.homeData?.latest || []),
      ...(state.homeData?.movies || []),
    ];
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    showToast(`Surprise Pick: ${pick.title}`);
    handleOpenDetails(pick);
  });

  els.watchlistPickBtn?.addEventListener('click', () => {
    const list = Storage.getWatchlist();
    if (!list.length) return;
    const pick = list[Math.floor(Math.random() * list.length)];
    showToast(`Tonight's Watchlist Pick: ${pick.title}`);
    handleOpenDetails(pick);
  });
}

function switchToHome() {
  state.view = 'home';
  syncNavState('home');
  document.title = 'Mula Anime — Watch Free Anime & Explore 20,000+ Series, Movies & OVAs';
  els.browseSection.classList.add('hidden');
  els.homeSections.classList.remove('hidden');
  renderContinueWatching();
  if (!state.homeData) loadHome();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const cardCallbacks = {
  onOpen: (anime) => handleOpenDetails(anime),
  onWatch: (anime) => {
    window.location.href = `./player.html?id=${encodeURIComponent(anime.id)}&ep=1`;
  },
  onToggleSave: (anime) => {
    const saved = Storage.toggleWatchlist(anime);
    updateWatchlistBadge();
    showToast(saved ? `Added "${anime.title}" to Watchlist` : `Removed "${anime.title}" from Watchlist`);
    if (state.view === 'watchlist') renderWatchlistView();
    return saved;
  },
};

async function handleOpenDetails(anime) {
  const modal = openDetailsModal(anime, {
    onSelectGenre: (genre) => {
      state.activeCategory = CONFIG.categories.some((c) => c.id === genre) ? genre : null;
      syncCategoryPillState();
      openBrowse({ view: 'category', title: `${genre} Anime`, genre, sort: 'TRENDING_DESC' });
    },
    onWatchlistChange: () => {
      updateWatchlistBadge();
      if (state.view === 'watchlist') renderWatchlistView();
    },
    onSelectAnime: (nextAnime) => handleOpenDetails(nextAnime),
    onSwitchSeason: async (targetId) => await AnimeAPI.getDetails(targetId),
  });

  try {
    const full = await AnimeAPI.getDetails(anime.id);
    if (full) modal.updateDetails(full);
  } catch {
    // Non-critical
  }
}

async function loadHome() {
  const rowSize = window.innerWidth <= 720 ? 6 : 10;
  renderContinueWatching();
  renderSkeletonGrid(els.trendingGrid, rowSize);
  renderSkeletonGrid(els.latestGrid, rowSize);
  renderSkeletonGrid(els.hiddenGemsGrid, rowSize);
  renderSkeletonGrid(els.obscureGrid, rowSize);
  renderSkeletonGrid(els.classicsGrid, rowSize);
  renderSkeletonGrid(els.moviesGrid, rowSize);
  renderSkeletonGrid(els.ovasGrid, rowSize);

  try {
    const [data, freeLib] = await Promise.all([AnimeAPI.getHomeData(), AnimeAPI.getFreeLibrary()]);
    state.homeData = data;
    state.freeItems = freeLib?.items || [];

    // Strict cross-section deduplicator so the SAME famous anime NEVER repeat across homepage rows!
    const seen = new Set();
    const pickUnique = (arr, limit) => {
      const out = [];
      for (const item of arr || []) {
        if (!item?.id || seen.has(item.id)) continue;
        seen.add(item.id);
        out.push(item);
        if (out.length >= limit) break;
      }
      return out;
    };

    renderCardGrid(els.trendingGrid, pickUnique(data.trending, rowSize));
    renderCardGrid(els.latestGrid, pickUnique(data.latest, rowSize));

    if (state.freeItems.length && els.freeWatchSection && els.freeWatchGrid) {
      els.freeWatchSection.classList.remove('hidden');
      const freeSlice = state.freeItems.slice(0, rowSize);
      freeSlice.forEach((a) => seen.add(a.id));
      renderCardGrid(els.freeWatchGrid, freeSlice);
      const freeBtn = els.freeWatchSection.querySelector('[data-view-all="free"] span');
      if (freeBtn) freeBtn.textContent = `View All (${state.freeItems.length})`;
    }

    renderCardGrid(els.hiddenGemsGrid, pickUnique(data.hiddenGems, rowSize));
    renderCardGrid(els.obscureGrid, pickUnique(data.obscure, rowSize));
    renderCardGrid(els.classicsGrid, pickUnique(data.classics, rowSize));
    renderCardGrid(els.moviesGrid, pickUnique(data.movies, rowSize));
    renderCardGrid(els.ovasGrid, pickUnique(data.ovas, rowSize));

    populateNotifications(data.airing || data.latest || data.trending || []);
  } catch (err) {
    console.error(err);
    els.trendingGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3>Could not load anime catalog</h3>
        <p>Check your internet connection and refresh to fetch live posters from AniList.</p>
        <button type="button" class="btn-primary" onclick="location.reload()">Retry</button>
      </div>
    `;
  }
}

function renderCardGrid(container, list, { showRanks = false, rankOffset = 0, append = false } = {}) {
  if (!container) return;
  if (!append) container.innerHTML = '';
  if (!list || list.length === 0) {
    if (!append) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <h3>No anime matched these filters</h3>
          <p>Try removing one category or widening the era, episode, or rating range.</p>
        </div>
      `;
    }
    return;
  }
  const frag = document.createDocumentFragment();
  list.forEach((anime, idx) => {
    frag.appendChild(
      createAnimeCard(anime, {
        ...cardCallbacks,
        rank: showRanks ? rankOffset + idx + 1 : null,
      })
    );
  });
  container.appendChild(frag);
}

function renderContinueWatching() {
  const items = Storage.getContinueWatching();
  if (!items.length) {
    els.continueSection.classList.add('hidden');
    return;
  }
  els.continueSection.classList.remove('hidden');
  els.continueGrid.innerHTML = '';

  items.slice(0, 4).forEach((item) => {
    const card = document.createElement('div');
    card.className = 'cw-card';
    card.innerHTML = `
      <div class="cw-thumb-wrap">
        <img class="cw-thumb" src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)}" referrerpolicy="no-referrer" />
      </div>
      <div class="cw-body">
        <div class="cw-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</div>
        <div class="cw-ep">Episode ${item.episode}${item.totalEpisodes ? ` / ${item.totalEpisodes}` : ''}</div>
        <div class="cw-progress-track">
          <div class="cw-progress-fill" style="width: ${item.progress}%"></div>
        </div>
      </div>
      <button type="button" class="cw-remove" title="Remove from Continue Watching" aria-label="Remove">×</button>
    `;

    card.addEventListener('click', (e) => {
      if (e.target.closest('.cw-remove')) {
        e.stopPropagation();
        Storage.removeContinueWatching(item.id);
        renderContinueWatching();
        return;
      }
      window.location.href = `./player.html?id=${encodeURIComponent(item.id)}&ep=${item.episode}`;
    });

    els.continueGrid.appendChild(card);
  });
}

function openBrowse(config) {
  state.view = config.view || 'browse';
  state.browseConfig = { ...config };
  state.sort = config.sort || 'TRENDING_DESC';
  state.page = 1;
  state.lastPageInfo = null;
  state.loadedBrowseIds = new Set();

  els.homeSections.classList.add('hidden');
  els.browseSection.classList.remove('hidden');
  els.browseTitle.innerHTML = `${escapeHtml(config.title)}<span class="section-dot"></span>`;
  document.title = `${config.title} — Mula Anime`;

  const isArchive = state.view === 'archive';
  const isTopHub = state.view === 'topRated';
  const isEpView = state.view === 'episodes';

  els.archiveHubBar?.classList.toggle('hidden', !isArchive);
  els.topRatedHubBar.classList.toggle('hidden', !isTopHub);
  els.epExplorerBar.classList.toggle('hidden', !isEpView);
  els.browseSort.classList.toggle('hidden', isTopHub);
  els.browseShuffleBtn?.classList.toggle('hidden', isTopHub);
  els.watchlistPickBtn?.classList.add('hidden');
  els.browseSort.value = state.sort;
  els.browsePagination.classList.remove('hidden');

  renderActiveFilterChips();
  fetchBrowseResults(false);
}

async function fetchBrowseResults(append = false) {
  const perPage = 30;
  const reqSeq = ++state.browseReqSeq;
  if (!append) {
    state.loadedBrowseIds = new Set();
    renderSkeletonGrid(els.browseGrid, 12);
    els.browsePagination.innerHTML = '';
    els.browseCountBadge?.classList.add('hidden');
  }

  const cfg = state.browseConfig;
  let result = await AnimeAPI.browse({
    genre: cfg.genre || null,
    genres: cfg.genres || null,
    format: cfg.format || null,
    formatIn: cfg.formatIn || null,
    status: cfg.status || null,
    statusIn: cfg.statusIn || null,
    countryOfOrigin: cfg.countryOfOrigin || null,
    search: cfg.search || null,
    minScore: cfg.minScore || null,
    episodesMin: cfg.episodesMin || null,
    episodesMax: cfg.episodesMax || null,
    yearMin: cfg.yearMin || null,
    yearMax: cfg.yearMax || null,
    popularityMin: cfg.popularityMin || null,
    popularityMax: cfg.popularityMax || null,
    sort: cfg.sort || 'TRENDING_DESC',
    page: state.page,
    perPage,
  });

  // Ignore stale responses if the user switched tabs rapidly
  if (reqSeq !== state.browseReqSeq) return;

  // If an estimated high page came back empty (e.g. from Shuffle), bounce back cleanly to a populated page
  if (!append && state.page > 1 && (!result.items || result.items.length === 0)) {
    state.page = Math.max(1, Math.floor(state.page / 2));
    result = await AnimeAPI.browse({
      genre: cfg.genre || null,
      genres: cfg.genres || null,
      format: cfg.format || null,
      formatIn: cfg.formatIn || null,
      status: cfg.status || null,
      statusIn: cfg.statusIn || null,
      countryOfOrigin: cfg.countryOfOrigin || null,
      search: cfg.search || null,
      minScore: cfg.minScore || null,
      episodesMin: cfg.episodesMin || null,
      episodesMax: cfg.episodesMax || null,
      yearMin: cfg.yearMin || null,
      yearMax: cfg.yearMax || null,
      popularityMin: cfg.popularityMin || null,
      popularityMax: cfg.popularityMax || null,
      sort: cfg.sort || 'TRENDING_DESC',
      page: state.page,
      perPage,
    });
    if (reqSeq !== state.browseReqSeq) return;
  }

  state.lastPageInfo = result.pageInfo;

  const freshItems = (result.items || []).filter((a) => {
    if (state.loadedBrowseIds.has(a.id)) return false;
    state.loadedBrowseIds.add(a.id);
    return true;
  });

  renderCardGrid(els.browseGrid, append ? freshItems : result.items, {
    showRanks: Boolean(cfg.showRanks),
    rankOffset: (state.page - 1) * perPage,
    append,
  });

  if (els.browseCountBadge) {
    const total = result.pageInfo?.total || result.items.length;
    const isFullUnfiltered = state.view === 'archive' && state.activeArchiveTab === 'all';
    const totalLabel = isFullUnfiltered
      ? '20,000+ Anime Archive'
      : total >= 5000
        ? '5,000+ Matches'
        : `${total.toLocaleString()} Anime`;
    els.browseCountBadge.textContent = `${totalLabel} • Page ${state.page}`;
    els.browseCountBadge.classList.remove('hidden');
  }

  renderPagination(result.pageInfo);
}

function renderPagination(pageInfo) {
  els.browsePagination.innerHTML = '';
  if (!pageInfo || (!pageInfo.hasNextPage && state.page <= 1)) return;

  // 1. Primary "Load More (+30 Anime)" button for effortless endless exploration
  if (pageInfo.hasNextPage) {
    const loadMoreBtn = document.createElement('button');
    loadMoreBtn.type = 'button';
    loadMoreBtn.className = 'load-more-btn';
    loadMoreBtn.textContent = `Load More Anime (+30) • Next: Page ${state.page + 1}`;
    loadMoreBtn.addEventListener('click', async () => {
      loadMoreBtn.disabled = true;
      loadMoreBtn.textContent = 'Loading more anime...';
      state.page += 1;
      await fetchBrowseResults(true);
    });
    els.browsePagination.appendChild(loadMoreBtn);
  }

  // 2. Numbered Pages + Prev/Next + Direct Jump-to-Page Form
  const row = document.createElement('div');
  row.className = 'pagination-row';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'page-btn';
  prevBtn.textContent = '← Prev';
  prevBtn.disabled = state.page <= 1;
  prevBtn.addEventListener('click', () => {
    state.page -= 1;
    fetchBrowseResults(false);
    window.scrollTo({ top: 150, behavior: 'smooth' });
  });
  row.appendChild(prevBtn);

  const last = Math.max(state.page, pageInfo.lastPage || state.page);
  const startP = Math.max(1, state.page - 2);
  const endP = Math.min(last, state.page + 2);

  for (let p = startP; p <= endP; p++) {
    const pBtn = document.createElement('button');
    pBtn.type = 'button';
    pBtn.className = `page-btn ${p === state.page ? 'active' : ''}`;
    pBtn.textContent = String(p);
    pBtn.addEventListener('click', () => {
      if (p === state.page) return;
      state.page = p;
      fetchBrowseResults(false);
      window.scrollTo({ top: 150, behavior: 'smooth' });
    });
    row.appendChild(pBtn);
  }

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'page-btn';
  nextBtn.textContent = 'Next →';
  nextBtn.disabled = !pageInfo.hasNextPage;
  nextBtn.addEventListener('click', () => {
    state.page += 1;
    fetchBrowseResults(false);
    window.scrollTo({ top: 150, behavior: 'smooth' });
  });
  row.appendChild(nextBtn);

  if (last > 3) {
    const jumpForm = document.createElement('form');
    jumpForm.className = 'page-jump-form';
    jumpForm.innerHTML = `
      <span>Go to</span>
      <input type="number" min="1" max="${last}" class="page-jump-input" placeholder="1–${last}" aria-label="Jump to page number" />
      <button type="submit" class="page-jump-go">Go</button>
    `;
    jumpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = parseInt(jumpForm.querySelector('input').value, 10);
      if (!Number.isFinite(raw) || raw < 1) return;
      state.page = Math.min(last, Math.max(1, raw));
      fetchBrowseResults(false);
      window.scrollTo({ top: 150, behavior: 'smooth' });
    });
    row.appendChild(jumpForm);
  }

  els.browsePagination.appendChild(row);
}

function renderFreeLibraryView() {
  state.view = 'free';
  els.homeSections.classList.add('hidden');
  els.browseSection.classList.remove('hidden');
  els.archiveHubBar?.classList.add('hidden');
  els.topRatedHubBar.classList.add('hidden');
  els.epExplorerBar.classList.add('hidden');
  els.activeFiltersBar.classList.add('hidden');
  els.browseCountBadge?.classList.add('hidden');
  els.browseShuffleBtn?.classList.add('hidden');
  els.browseTitle.innerHTML = `Watch Free Full Episodes<span class="section-dot"></span>`;
  els.browseSort.classList.add('hidden');
  els.watchlistPickBtn?.classList.add('hidden');
  els.browsePagination.classList.add('hidden');
  renderCardGrid(els.browseGrid, state.freeItems);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderWatchlistView() {
  state.view = 'watchlist';
  els.homeSections.classList.add('hidden');
  els.browseSection.classList.remove('hidden');
  els.archiveHubBar?.classList.add('hidden');
  els.topRatedHubBar.classList.add('hidden');
  els.epExplorerBar.classList.add('hidden');
  els.activeFiltersBar.classList.add('hidden');
  els.browseCountBadge?.classList.add('hidden');
  els.browseShuffleBtn?.classList.add('hidden');
  els.browseTitle.innerHTML = `My Watchlist<span class="section-dot"></span>`;
  els.browseSort.classList.add('hidden');
  els.browsePagination.classList.add('hidden');

  const items = Storage.getWatchlist();
  els.watchlistPickBtn?.classList.toggle('hidden', items.length < 2);

  if (!items.length) {
    els.browseGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3>Your Watchlist is empty</h3>
        <p>Hover any anime poster and press the + button to save it here. Saved right in your browser—no login needed.</p>
        <button type="button" class="btn-primary" id="empty-explore-btn">Explore Trending Anime</button>
      </div>
    `;
    document.getElementById('empty-explore-btn')?.addEventListener('click', switchToHome);
    return;
  }

  renderCardGrid(els.browseGrid, items);
}

function bindSearch() {
  const input = els.searchInput;
  const dropdown = els.searchDropdown;
  const hideDropdown = () => dropdown.classList.add('hidden');

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      input.focus();
      input.select();
    } else if (e.key === 'Escape' && document.activeElement === input) {
      hideDropdown();
      input.blur();
    }
  });

  input.addEventListener('input', () => {
    const q = input.value.trim();
    els.searchClear.classList.toggle('hidden', q.length === 0);

    clearTimeout(state.searchTimer);
    if (q.length < 2) {
      hideDropdown();
      return;
    }

    dropdown.classList.remove('hidden');
    dropdown.innerHTML = `<div style="padding: 18px; color: var(--text-secondary); font-size: 0.86rem;">Searching "${escapeHtml(q)}"...</div>`;

    state.searchTimer = setTimeout(async () => {
      const cf = state.customFilter;
      const eraObj = cf.era ? CONFIG.eraPresets[cf.era] : null;
      const popObj = cf.popularity ? CONFIG.popularityTiers[cf.popularity] : null;
      const res = await AnimeAPI.browse({
        search: q,
        genres: cf.genres.length ? cf.genres : null,
        format: cf.format || null,
        status: cf.status || null,
        minScore: cf.minScore || null,
        episodesMin: cf.epMin || null,
        episodesMax: cf.epMax || null,
        yearMin: eraObj?.yearMin || null,
        yearMax: eraObj?.yearMax || null,
        popularityMin: popObj?.popularityMin || null,
        popularityMax: popObj?.popularityMax || null,
        sort: 'POPULARITY_DESC',
        perPage: 8,
      });
      if (input.value.trim() !== q) return;

      if (!res.items.length) {
        dropdown.innerHTML = `<div style="padding: 18px; color: var(--text-secondary); font-size: 0.86rem;">No anime matched "${escapeHtml(q)}"${cf.genres.length ? ` with ${escapeHtml(cf.genres.join(' + '))}` : ''}.</div>`;
        return;
      }

      dropdown.innerHTML = `
        <div class="search-results-list">
          ${res.items
            .map((a, idx) => {
              const score = formatRating(a);
              return `
                <button type="button" class="search-result-item" data-idx="${idx}">
                  <img class="search-result-thumb" src="${escapeHtml(a.poster)}" alt="${escapeHtml(a.title)}" referrerpolicy="no-referrer" />
                  <div class="search-result-info">
                    <div class="search-result-title">${escapeHtml(a.title)}</div>
                    <div class="search-result-meta">${escapeHtml(formatCardMeta(a))}</div>
                  </div>
                  ${score ? `<span class="search-result-score">★ ${score}</span>` : ''}
                </button>
              `;
            })
            .join('')}
        </div>
        <div class="search-dropdown-footer">
          <span>Press Enter to view all results</span>
          <button type="button" id="search-view-all" style="color: var(--emerald-bright); font-weight: 600;">View All →</button>
        </div>
      `;

      dropdown.querySelectorAll('.search-result-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          hideDropdown();
          handleOpenDetails(res.items[Number(btn.dataset.idx)]);
        });
      });

      dropdown.querySelector('#search-view-all')?.addEventListener('click', () => {
        hideDropdown();
        runFullSearch(q);
      });
    }, 300);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      hideDropdown();
      if (getActiveCustomFilterCount() > 0) {
        applyCustomSearch();
      } else if (input.value.trim().length >= 2) {
        runFullSearch(input.value.trim());
      }
    }
  });

  els.searchClear?.addEventListener('click', () => {
    input.value = '';
    els.searchClear.classList.add('hidden');
    hideDropdown();
    input.focus();
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) hideDropdown();
  });
}

function runFullSearch(query) {
  if (getActiveCustomFilterCount() > 0) {
    applyCustomSearch();
    return;
  }
  state.activeCategory = null;
  syncCategoryPillState();
  openBrowse({ view: 'search', title: `Results for "${query}"`, search: query, sort: 'POPULARITY_DESC' });
}

function populateNotifications(airingList) {
  if (!els.notifList) return;
  const items = airingList.slice(0, 5);
  els.notifList.innerHTML = items
    .map((a, idx) => {
      const cd = a.nextAiring?.airingAt ? formatCountdown(a.nextAiring.airingAt) : null;
      return `
        <div class="notif-item" data-notif-idx="${idx}">
          <img src="${escapeHtml(a.poster)}" alt="${escapeHtml(a.title)}" referrerpolicy="no-referrer" />
          <div style="min-width: 0; flex: 1;">
            <div style="font-size: 0.85rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${escapeHtml(a.title)}</div>
            <div style="font-size: 0.75rem; color: var(--emerald-bright); margin-top: 2px;">
              ${a.nextAiring?.episode && cd ? `Ep ${a.nextAiring.episode} in ${escapeHtml(cd)}` : 'Trending right now'}
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  els.notifList.querySelectorAll('.notif-item').forEach((row) => {
    row.addEventListener('click', () => {
      els.notifPopover.classList.add('hidden');
      handleOpenDetails(items[Number(row.dataset.notifIdx)]);
    });
  });
}

function bindPopovers() {
  els.notifBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    els.profilePopover.classList.add('hidden');
    els.notifPopover.classList.toggle('hidden');
  });

  els.profileBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    els.notifPopover.classList.add('hidden');
    const willShow = els.profilePopover.classList.contains('hidden');
    if (willShow) {
      renderProfilePopoverContent(els.profilePopover, ambientFx, () => {
        updateWatchlistBadge();
        renderContinueWatching();
      });
    }
    els.profilePopover.classList.toggle('hidden');
  });

  els.notifPopover?.addEventListener('click', (e) => e.stopPropagation());
  els.profilePopover?.addEventListener('click', (e) => e.stopPropagation());

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-actions')) {
      els.notifPopover?.classList.add('hidden');
      els.profilePopover?.classList.add('hidden');
    }
  });
}

init();
