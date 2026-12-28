// ==========================================================================
// MULA ANIME — Homepage Controller
// ==========================================================================

import { CONFIG } from './config.js';
import { AnimeAPI } from './api.js';
import { Storage } from './storage.js';
import { initAmbientFX } from './effects.js';
import { initMulaAI } from './mula-ai.js';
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
  view: 'home',
  activeCategory: null,
  browseConfig: null,
  sort: 'TRENDING_DESC',
  page: 1,
  homeData: null,
  freeItems: [],
  searchTimer: null,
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
  categoryPills: document.getElementById('category-pills'),
  homeSections: document.getElementById('home-sections'),
  browseSection: document.getElementById('browse-section'),
  continueSection: document.getElementById('continue-section'),
  continueGrid: document.getElementById('continue-grid'),
  trendingGrid: document.getElementById('trending-grid'),
  freeWatchSection: document.getElementById('free-watch-section'),
  freeWatchGrid: document.getElementById('free-watch-grid'),
  airingGrid: document.getElementById('airing-grid'),
  topRatedGrid: document.getElementById('top-rated-grid'),
  moviesGrid: document.getElementById('movies-grid'),
  browseTitle: document.getElementById('browse-title'),
  browseGrid: document.getElementById('browse-grid'),
  browseSort: document.getElementById('browse-sort'),
  watchlistPickBtn: document.getElementById('watchlist-pick-btn'),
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
  updateWatchlistBadge();
  bindNavigation();
  bindSearch();
  bindPopovers();
  bindScrollHeader();

  // Launch Mula AI Chat Widget
  initMulaAI({
    onSelectAnime: (anime) => handleOpenDetails(anime),
  });

  loadHome();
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

function syncNavState(activeKey) {
  els.navLinks.forEach((a) => a.classList.toggle('active', a.dataset.nav === activeKey));
  els.mobileNavBtns.forEach((b) => b.classList.toggle('active', b.dataset.mobileNav === activeKey));
}

function bindNavigation() {
  const handleNav = (key) => {
    state.activeCategory = null;
    syncCategoryPillState();

    if (key === 'home') {
      switchToHome();
    } else if (key === 'series') {
      syncNavState('series');
      openBrowse({ view: 'series', title: 'TV Series', format: 'TV', sort: 'POPULARITY_DESC' });
    } else if (key === 'movies') {
      syncNavState('movies');
      openBrowse({ view: 'movies', title: 'Anime Movies', format: 'MOVIE', sort: 'POPULARITY_DESC' });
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
      else if (target === 'free') renderFreeLibraryView();
      else if (target === 'airing') openBrowse({ view: 'browse', title: 'Currently Airing', status: 'RELEASING', sort: 'POPULARITY_DESC' });
      else if (target === 'topRated') openBrowse({ view: 'browse', title: 'Top Rated All Time', sort: 'SCORE_DESC' });
      else if (target === 'movies') {
        syncNavState('movies');
        openBrowse({ view: 'movies', title: 'Anime Movies', format: 'MOVIE', sort: 'POPULARITY_DESC' });
      }
    });
  });

  els.browseBackBtn?.addEventListener('click', () => {
    state.activeCategory = null;
    syncCategoryPillState();
    switchToHome();
  });

  els.browseSort?.addEventListener('change', () => {
    if (!state.browseConfig) return;
    state.sort = els.browseSort.value;
    state.page = 1;
    state.browseConfig.sort = state.sort;
    fetchBrowseResults();
  });

  // 1-Click Surprise Pick button inside Search Pill
  els.surpriseBtn?.addEventListener('click', () => {
    const pool = [
      ...(state.homeData?.trending || []),
      ...(state.homeData?.topRated || []),
      ...(state.homeData?.movies || []),
    ];
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    showToast(`Surprise Pick: ${pick.title}`);
    handleOpenDetails(pick);
  });

  // 1-Click Random Pick inside Watchlist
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
    onSwitchSeason: async (targetId) => {
      return await AnimeAPI.getDetails(targetId);
    },
  });

  // Fetch full details including chronological Seasons/Movies timeline & recommendations
  try {
    const full = await AnimeAPI.getDetails(anime.id);
    if (full) modal.updateDetails(full);
  } catch {
    // Keep initial preview intact
  }
}

async function loadHome() {
  renderContinueWatching();
  renderSkeletonGrid(els.trendingGrid, 5);
  renderSkeletonGrid(els.airingGrid, 5);
  renderSkeletonGrid(els.topRatedGrid, 5);
  renderSkeletonGrid(els.moviesGrid, 5);

  try {
    const [data, freeLib] = await Promise.all([AnimeAPI.getHomeData(), AnimeAPI.getFreeLibrary()]);
    state.homeData = data;
    state.freeItems = freeLib?.items || [];

    renderCardGrid(els.trendingGrid, (data.trending || []).slice(0, 5));
    if (state.freeItems.length && els.freeWatchSection && els.freeWatchGrid) {
      els.freeWatchSection.classList.remove('hidden');
      renderCardGrid(els.freeWatchGrid, state.freeItems.slice(0, 10));
      const freeBtn = els.freeWatchSection.querySelector('[data-view-all="free"] span');
      if (freeBtn) freeBtn.textContent = `View All (${state.freeItems.length})`;
    }
    renderCardGrid(els.airingGrid, (data.airing || []).slice(0, 5));
    renderCardGrid(els.topRatedGrid, (data.topRated || []).slice(0, 5));
    renderCardGrid(els.moviesGrid, (data.movies || []).slice(0, 5));

    populateNotifications(data.airing || data.trending || []);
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

function renderCardGrid(container, list) {
  container.innerHTML = '';
  if (!list || list.length === 0) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3>No anime found</h3>
        <p>Try another category or search term.</p>
      </div>
    `;
    return;
  }
  const frag = document.createDocumentFragment();
  list.forEach((anime) => frag.appendChild(createAnimeCard(anime, cardCallbacks)));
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

  els.homeSections.classList.add('hidden');
  els.browseSection.classList.remove('hidden');
  els.browseTitle.innerHTML = `${escapeHtml(config.title)}<span class="section-dot"></span>`;
  els.browseSort.classList.remove('hidden');
  els.watchlistPickBtn?.classList.add('hidden');
  els.browseSort.value = state.sort;
  els.browsePagination.classList.remove('hidden');

  fetchBrowseResults();
}

async function fetchBrowseResults() {
  renderSkeletonGrid(els.browseGrid, 10);
  els.browsePagination.innerHTML = '';

  const cfg = state.browseConfig;
  const result = await AnimeAPI.browse({
    genre: cfg.genre || null,
    format: cfg.format || null,
    status: cfg.status || null,
    search: cfg.search || null,
    sort: cfg.sort || 'TRENDING_DESC',
    page: state.page,
    perPage: 20,
  });

  renderCardGrid(els.browseGrid, result.items);
  renderPagination(result.pageInfo);
}

function renderPagination(pageInfo) {
  els.browsePagination.innerHTML = '';
  if (!pageInfo || (!pageInfo.hasNextPage && state.page <= 1)) return;

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'page-btn';
  prevBtn.textContent = '← Prev';
  prevBtn.disabled = state.page <= 1;
  prevBtn.addEventListener('click', () => {
    state.page -= 1;
    fetchBrowseResults();
    window.scrollTo({ top: 180, behavior: 'smooth' });
  });

  const curBtn = document.createElement('button');
  curBtn.type = 'button';
  curBtn.className = 'page-btn active';
  curBtn.textContent = `Page ${state.page}`;

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'page-btn';
  nextBtn.textContent = 'Next →';
  nextBtn.disabled = !pageInfo.hasNextPage;
  nextBtn.addEventListener('click', () => {
    state.page += 1;
    fetchBrowseResults();
    window.scrollTo({ top: 180, behavior: 'smooth' });
  });

  els.browsePagination.append(prevBtn, curBtn, nextBtn);
}

function renderFreeLibraryView() {
  state.view = 'free';
  els.homeSections.classList.add('hidden');
  els.browseSection.classList.remove('hidden');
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
      const res = await AnimeAPI.browse({ search: q, sort: 'POPULARITY_DESC', perPage: 6 });
      if (input.value.trim() !== q) return;

      if (!res.items.length) {
        dropdown.innerHTML = `<div style="padding: 18px; color: var(--text-secondary); font-size: 0.86rem;">No anime matched "${escapeHtml(q)}".</div>`;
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
          <span>Press Enter to see all results</span>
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
      const q = input.value.trim();
      if (q.length >= 2) {
        hideDropdown();
        runFullSearch(q);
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

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.header-actions')) {
      els.notifPopover?.classList.add('hidden');
      els.profilePopover?.classList.add('hidden');
    }
  });
}

init();
