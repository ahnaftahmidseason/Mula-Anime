// ==========================================================================
// MULA ANIME — Client-Side Persistence Engine (100% Serverless localStorage)
// Watchlist, Continue Watching, Watched Episodes, Streak & Cursor FX Prefs
// ==========================================================================

const KEYS = {
  watchlist: 'mula_anime_watchlist_v1',
  continueWatching: 'mula_anime_continue_v1',
  watchedEps: 'mula_anime_watched_eps_v1',
  streak: 'mula_anime_streak_v1',
  prefs: 'mula_anime_prefs_v1',
};

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const Storage = {
  // --- Watchlist ---
  getWatchlist() {
    return safeRead(KEYS.watchlist, []);
  },

  isInWatchlist(animeId) {
    return this.getWatchlist().some((item) => String(item.id) === String(animeId));
  },

  toggleWatchlist(anime) {
    const list = this.getWatchlist();
    const idx = list.findIndex((item) => String(item.id) === String(anime.id));
    if (idx >= 0) {
      list.splice(idx, 1);
      safeWrite(KEYS.watchlist, list);
      return false;
    }
    list.unshift({
      id: anime.id,
      malId: anime.malId || null,
      slug: anime.slug,
      title: anime.title,
      poster: anime.poster,
      banner: anime.banner,
      score: anime.score,
      rating10: anime.rating10,
      rating5: anime.rating5,
      episodes: anime.episodes,
      duration: anime.duration || null,
      format: anime.format,
      year: anime.year,
      genres: anime.genres || [],
      status: anime.status,
      studio: anime.studio,
      description: anime.description,
      trailer: anime.trailer || null,
      nextAiring: anime.nextAiring || null,
      savedAt: Date.now(),
    });
    safeWrite(KEYS.watchlist, list);
    return true;
  },

  // --- Continue Watching ---
  getContinueWatching() {
    return safeRead(KEYS.continueWatching, []);
  },

  saveContinueWatching(entry) {
    const list = this.getContinueWatching().filter((item) => String(item.id) !== String(entry.id));
    list.unshift({
      id: entry.id,
      slug: entry.slug,
      title: entry.title,
      poster: entry.poster,
      episode: entry.episode || 1,
      totalEpisodes: entry.totalEpisodes || null,
      progress: Math.min(100, Math.max(5, Number(entry.progress) || 15)),
      timestamp: Number(entry.timestamp) || 0,
      updatedAt: Date.now(),
    });
    safeWrite(KEYS.continueWatching, list.slice(0, 12));
  },

  removeContinueWatching(animeId) {
    const list = this.getContinueWatching().filter((item) => String(item.id) !== String(animeId));
    safeWrite(KEYS.continueWatching, list);
  },

  // --- Watched Episodes ---
  getWatchedEpisodes(animeId) {
    const map = safeRead(KEYS.watchedEps, {});
    return Array.isArray(map[String(animeId)]) ? map[String(animeId)] : [];
  },

  markEpisodeWatched(animeId, epNum) {
    const map = safeRead(KEYS.watchedEps, {});
    const key = String(animeId);
    const set = new Set(Array.isArray(map[key]) ? map[key] : []);
    set.add(Number(epNum));
    map[key] = Array.from(set).sort((a, b) => a - b);
    safeWrite(KEYS.watchedEps, map);
    return map[key];
  },

  // --- Daily Visit Streak ---
  touchStreak() {
    const today = todayKey();
    const data = safeRead(KEYS.streak, { count: 0, lastDate: null });
    if (data.lastDate === today) return data;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    const nextCount = data.lastDate === yKey ? data.count + 1 : 1;
    const next = { count: nextCount, lastDate: today };
    safeWrite(KEYS.streak, next);
    return next;
  },

  getStreak() {
    return safeRead(KEYS.streak, { count: 1, lastDate: todayKey() });
  },

  // --- Preferences (Default Cursor: 'chrome', Audio/Sub prefs & Skip Filler) ---
  getPrefs() {
    const raw = safeRead(KEYS.prefs, {});
    const validModes = new Set(['chrome', 'sleek3d', 'pixel', 'default']);
    const validAudio = new Set(['ja', 'en', 'hi']);
    let cursorMode = raw.prefVer >= 3 && validModes.has(raw.cursorMode) ? raw.cursorMode : 'chrome';
    return {
      prefVer: 3,
      cursorMode,
      ambientFx: raw.ambientFx !== false,
      skipFiller: Boolean(raw.skipFiller),
      audioLang: validAudio.has(raw.audioLang) ? raw.audioLang : 'ja',
      subtitlesOn: raw.subtitlesOn !== false,
      playApiServer: ['megaplay', 'vidstream', 'flixcloud'].includes(raw.playApiServer)
        ? raw.playApiServer
        : 'megaplay',
      playApiAudio: raw.playApiAudio === 'dub' ? 'dub' : 'sub',
    };
  },

  setPref(key, value) {
    const prefs = this.getPrefs();
    prefs[key] = value;
    prefs.prefVer = 3;
    safeWrite(KEYS.prefs, prefs);
    return prefs;
  },

  // --- Backup Export / Import ---
  exportAll() {
    return JSON.stringify(
      {
        version: 2,
        exportedAt: new Date().toISOString(),
        watchlist: this.getWatchlist(),
        continueWatching: this.getContinueWatching(),
        watchedEps: safeRead(KEYS.watchedEps, {}),
        streak: this.getStreak(),
        prefs: this.getPrefs(),
      },
      null,
      2
    );
  },

  importAll(rawJson) {
    const parsed = JSON.parse(rawJson);
    if (Array.isArray(parsed.watchlist)) safeWrite(KEYS.watchlist, parsed.watchlist);
    if (Array.isArray(parsed.continueWatching)) safeWrite(KEYS.continueWatching, parsed.continueWatching);
    if (parsed.watchedEps && typeof parsed.watchedEps === 'object') safeWrite(KEYS.watchedEps, parsed.watchedEps);
    if (parsed.prefs && typeof parsed.prefs === 'object') safeWrite(KEYS.prefs, parsed.prefs);
  },
};
