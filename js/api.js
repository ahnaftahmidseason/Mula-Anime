// ==========================================================================
// MULA ANIME — Zero-API-Key Full-Archive Data Engine (~20,000+ Anime)
// - Multi-era static data/catalog.json + live AniList GraphQL API
// - Era/Decade (1950s-2026+), Popularity Tier (Mega Popular -> Ultra Unknown),
//   Format (TV, Movie, OVA, ONA, Special, TV Short), A-Z & Shuffle Discovery
// - Deep 4-Hop Chronological Franchise Tree (ALL Seasons, Movies, OVAs, Specials)
// - True Universe Randomizer (never repeats the same 20 famous anime)
// - Jikan v4 backup + real Filler/Canon episode lookup
// ==========================================================================

import { CONFIG } from './config.js';

const memCache = new Map();
let catalogPromise = null;
let freeLibraryPromise = null;
let episodeIndexPromise = null;

function getCache(key) {
  const hit = memCache.get(key);
  if (hit && Date.now() - hit.ts < CONFIG.cacheTtlMs) return hit.data;
  try {
    const raw = sessionStorage.getItem(`mula_cache_${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - parsed.ts < CONFIG.cacheTtlMs) {
      memCache.set(key, parsed);
      return parsed.data;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function setCache(key, data) {
  const entry = { ts: Date.now(), data };
  memCache.set(key, entry);
  try {
    sessionStorage.setItem(`mula_cache_${key}`, JSON.stringify(entry));
  } catch {
    // Ignore sessionStorage full
  }
}

function cleanText(text) {
  if (!text) return 'No synopsis available yet.';
  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function slugify(str, id) {
  const base = (str || 'anime')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'anime'}-${id}`;
}

function dateSortKey(m) {
  const sd = m.startDate;
  if (sd && sd.year) {
    return sd.year * 10000 + (sd.month || 6) * 100 + (sd.day || 15);
  }
  if (m.seasonYear) return m.seasonYear * 10000 + 615;
  return 99999999; // Upcoming / TBA at the end
}

function normalizeAniList(m) {
  const title = m.title?.english || m.title?.romaji || m.title?.native || 'Untitled';
  const score100 = typeof m.averageScore === 'number' ? m.averageScore : null;
  return {
    id: m.id,
    malId: m.idMal || null,
    slug: slugify(title, m.id),
    title,
    romajiTitle: m.title?.romaji || title,
    nativeTitle: m.title?.native || '',
    poster: m.coverImage?.extraLarge || m.coverImage?.large || '',
    banner: m.bannerImage || m.coverImage?.extraLarge || '',
    accentColor: m.coverImage?.color || '#2ee58a',
    score: score100,
    rating5: score100 ? Number((score100 / 20).toFixed(1)) : null,
    rating10: score100 ? Number((score100 / 10).toFixed(1)) : null,
    popularity: m.popularity || 0,
    episodes: m.episodes || m.nextAiringEpisode?.episode || null,
    duration: m.duration || null,
    format: m.format || 'TV',
    status: m.status || 'FINISHED',
    season: m.season || null,
    year: m.seasonYear || m.startDate?.year || null,
    startDate: m.startDate || null,
    genres: Array.isArray(m.genres) ? m.genres : [],
    studio: m.studios?.nodes?.[0]?.name || 'Unknown Studio',
    description: cleanText(m.description),
    trailer:
      m.trailer && m.trailer.site === 'youtube' && m.trailer.id
        ? { site: 'youtube', id: m.trailer.id }
        : null,
    nextAiring: m.nextAiringEpisode || null,
    recommendations: Array.isArray(m.recommendations?.nodes)
      ? m.recommendations.nodes
          .map((n) => n?.mediaRecommendation)
          .filter(Boolean)
          .map(normalizeAniList)
      : [],
    streamingLinks: Array.isArray(m.externalLinks)
      ? m.externalLinks
          .filter((l) => l && l.type === 'STREAMING' && l.url)
          .map((l) => ({
            site: l.site,
            url: l.url,
            color: l.color || '#2ee58a',
            language: l.language || '',
          }))
      : [],
    streamingEpisodes: Array.isArray(m.streamingEpisodes)
      ? m.streamingEpisodes.map((ep) => ({
          title: ep.title,
          thumbnail: ep.thumbnail,
          url: ep.url,
          site: ep.site,
        }))
      : [],
    franchise: [],
  };
}

// Build COMPLETE chronological Seasons, Movies, OVAs & Specials list (zero popularity cutoff!)
function buildFranchiseTimeline(rootMedia, extraNodesById = new Map()) {
  const allowedFormats = new Set(['TV', 'TV_SHORT', 'MOVIE', 'ONA', 'OVA', 'SPECIAL']);
  const allowedRelations = new Set(['PREQUEL', 'SEQUEL', 'PARENT', 'SIDE_STORY', 'SPIN_OFF', 'ALTERNATIVE', 'SUMMARY']);
  const map = new Map();
  const expanded = new Set();

  const addNode = (node) => {
    if (!node || !node.id || node.type !== 'ANIME') return;
    if (!allowedFormats.has(node.format)) return;
    if (!map.has(node.id)) {
      map.set(node.id, node);
    }
  };

  const walk = (media, depth) => {
    if (!media || depth > 4 || expanded.has(media.id)) return;
    expanded.add(media.id);

    const hydrated = extraNodesById.get(media.id) || media;
    const edges = hydrated.relations?.edges || media.relations?.edges || [];

    for (const edge of edges) {
      const rel = edge?.relationType;
      const node = edge?.node;
      if (!node || node.type !== 'ANIME' || !allowedFormats.has(node.format)) continue;
      if (!allowedRelations.has(rel)) continue;

      const isMainline = rel === 'PREQUEL' || rel === 'SEQUEL';
      const isRelatedWork =
        node.format === 'MOVIE' ||
        node.format === 'OVA' ||
        node.format === 'ONA' ||
        node.format === 'SPECIAL' ||
        rel === 'PARENT' ||
        rel === 'SIDE_STORY' ||
        rel === 'SPIN_OFF';

      if (isMainline || isRelatedWork) {
        addNode(node);
        // Keep walking along mainline seasons/prequels/sequels so long franchises (5-10+ seasons) never truncate!
        if (depth < 4 && (isMainline || rel === 'PARENT')) {
          walk(node, depth + 1);
        }
      }
    }
  };

  addNode({ ...rootMedia, type: 'ANIME' });
  walk(rootMedia, 0);

  if (map.size <= 1) return [];

  // Keep chronological order cleanly capped at 40 entries for super massive franchises like Conan/Pokemon
  let sorted = Array.from(map.values()).sort((a, b) => dateSortKey(a) - dateSortKey(b));
  if (sorted.length > 40) {
    const curIdx = sorted.findIndex((x) => x.id === rootMedia.id);
    const start = Math.max(0, Math.min(curIdx - 12, sorted.length - 40));
    sorted = sorted.slice(start, start + 40);
  }

  let seasonNum = 0;
  let movieNum = 0;
  let ovaNum = 0;
  let specialNum = 0;
  const totalMovies = sorted.filter((x) => x.format === 'MOVIE').length;
  const totalOvas = sorted.filter((x) => x.format === 'OVA').length;
  const totalSpecials = sorted.filter((x) => x.format === 'SPECIAL').length;

  return sorted.map((node) => {
    const title = node.title?.english || node.title?.romaji || 'Untitled';
    let label = '';
    let kind = 'season';

    if (node.format === 'MOVIE') {
      movieNum += 1;
      kind = 'movie';
      label = totalMovies > 1 ? `Movie ${movieNum}` : 'Movie';
    } else if (node.format === 'OVA') {
      ovaNum += 1;
      kind = 'ova';
      label = totalOvas > 1 ? `OVA ${ovaNum}` : 'OVA';
    } else if (node.format === 'SPECIAL') {
      specialNum += 1;
      kind = 'ova';
      label = totalSpecials > 1 ? `Special ${specialNum}` : 'Special';
    } else {
      seasonNum += 1;
      kind = 'season';
      label = `Season ${seasonNum}`;
    }

    return {
      id: node.id,
      label,
      kind,
      title,
      format: node.format,
      status: node.status,
      year: node.seasonYear || node.startDate?.year || null,
      episodes: node.episodes || null,
      score: node.averageScore ? Number((node.averageScore / 10).toFixed(1)) : null,
      poster: node.coverImage?.extraLarge || node.coverImage?.large || '',
      isCurrent: node.id === rootMedia.id,
    };
  });
}

function normalizeJikan(item) {
  const title = item.title_english || item.title || 'Untitled';
  const score10 = typeof item.score === 'number' ? Number(item.score.toFixed(1)) : null;
  const trailerId = item.trailer?.youtube_id || null;
  return {
    id: item.mal_id,
    malId: item.mal_id,
    slug: slugify(title, item.mal_id),
    title,
    romajiTitle: item.title || title,
    nativeTitle: item.title_japanese || '',
    poster: item.images?.webp?.large_image_url || item.images?.jpg?.large_image_url || '',
    banner: item.trailer?.images?.maximum_image_url || item.images?.webp?.large_image_url || '',
    accentColor: '#2ee58a',
    score: score10 ? Math.round(score10 * 10) : null,
    rating5: score10 ? Number((score10 / 2).toFixed(1)) : null,
    rating10: score10,
    popularity: item.members || 0,
    episodes: item.episodes || null,
    duration: null,
    format: item.type || 'TV',
    status: item.airing ? 'RELEASING' : 'FINISHED',
    season: item.season ? item.season.toUpperCase() : null,
    year: item.year || null,
    genres: (item.genres || []).map((g) => g.name),
    studio: item.studios?.[0]?.name || 'Unknown Studio',
    description: cleanText(item.synopsis),
    trailer: trailerId ? { site: 'youtube', id: trailerId } : null,
    nextAiring: null,
    recommendations: [],
    franchise: [],
  };
}

const MEDIA_FIELDS = `
  id
  idMal
  title { romaji english native }
  coverImage { extraLarge large color }
  bannerImage
  averageScore
  popularity
  episodes
  duration
  format
  status
  season
  seasonYear
  startDate { year month day }
  genres
  description(asHtml: false)
  studios(isMain: true) { nodes { name } }
  trailer { id site }
  nextAiringEpisode { episode airingAt }
`;

const REL_NODE_FIELDS = `
  id
  type
  title { english romaji }
  format
  status
  episodes
  averageScore
  popularity
  seasonYear
  startDate { year month day }
  coverImage { extraLarge large }
`;

async function queryAniList(query, variables = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9500);
  try {
    const res = await fetch(CONFIG.anilistEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);
    const json = await res.json();
    if (json.errors) throw new Error(json.errors[0]?.message || 'AniList error');
    return json.data;
  } finally {
    clearTimeout(timeout);
  }
}

export const AnimeAPI = {
  async getStaticCatalog() {
    if (!catalogPromise) {
      catalogPromise = fetch(`${CONFIG.catalogPath}?v=3.0`)
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null);
    }
    return catalogPromise;
  },

  async getFreeLibrary() {
    if (!freeLibraryPromise) {
      freeLibraryPromise = fetch('./data/free-library.json')
        .then((res) => (res.ok ? res.json() : { items: [] }))
        .catch(() => ({ items: [] }));
    }
    return freeLibraryPromise;
  },

  async getHomeData() {
    const staticData = await this.getStaticCatalog();
    if (staticData && Array.isArray(staticData.trending) && staticData.trending.length > 0) {
      return staticData;
    }

    const cacheKey = 'home_live_v3';
    const cached = getCache(cacheKey);
    if (cached) return cached;

    try {
      const q = `
        query HomeLive {
          trending: Page(page: 1, perPage: 15) {
            media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${MEDIA_FIELDS} }
          }
          latest: Page(page: 1, perPage: 15) {
            media(type: ANIME, isAdult: false, countryOfOrigin: "JP", startDate_greater: 20250101, status_in: [RELEASING, FINISHED], format_in: [TV, MOVIE, OVA, ONA], sort: [START_DATE_DESC]) { ${MEDIA_FIELDS} }
          }
          airing: Page(page: 1, perPage: 15) {
            media(type: ANIME, status: RELEASING, countryOfOrigin: "JP", sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_FIELDS} }
          }
          hiddenGems: Page(page: 1, perPage: 15) {
            media(type: ANIME, isAdult: false, countryOfOrigin: "JP", averageScore_greater: 75, popularity_lesser: 65000, popularity_greater: 4500, format_in: [TV, MOVIE, OVA], sort: [SCORE_DESC]) { ${MEDIA_FIELDS} }
          }
          obscure: Page(page: 1, perPage: 15) {
            media(type: ANIME, isAdult: false, countryOfOrigin: "JP", averageScore_greater: 67, popularity_lesser: 12000, popularity_greater: 350, format_in: [TV, MOVIE, OVA, ONA], sort: [SCORE_DESC]) { ${MEDIA_FIELDS} }
          }
          classics: Page(page: 1, perPage: 15) {
            media(type: ANIME, isAdult: false, countryOfOrigin: "JP", startDate_greater: 19600101, startDate_lesser: 20050101, format_in: [TV, MOVIE, OVA], sort: [SCORE_DESC]) { ${MEDIA_FIELDS} }
          }
          topRated: Page(page: 1, perPage: 15) {
            media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ${MEDIA_FIELDS} }
          }
          movies: Page(page: 1, perPage: 15) {
            media(type: ANIME, format: MOVIE, countryOfOrigin: "JP", sort: SCORE_DESC, isAdult: false) { ${MEDIA_FIELDS} }
          }
          ovas: Page(page: 1, perPage: 15) {
            media(type: ANIME, isAdult: false, countryOfOrigin: "JP", format_in: [OVA, ONA, SPECIAL], averageScore_greater: 71, sort: [SCORE_DESC]) { ${MEDIA_FIELDS} }
          }
        }
      `;
      const d = await queryAniList(q);
      const result = {
        trending: (d.trending?.media || []).map(normalizeAniList),
        latest: (d.latest?.media || []).map(normalizeAniList),
        airing: (d.airing?.media || []).map(normalizeAniList),
        hiddenGems: (d.hiddenGems?.media || []).map(normalizeAniList),
        obscure: (d.obscure?.media || []).map(normalizeAniList),
        classics: (d.classics?.media || []).map(normalizeAniList),
        topRated: (d.topRated?.media || []).map(normalizeAniList),
        movies: (d.movies?.media || []).map(normalizeAniList),
        ovas: (d.ovas?.media || []).map(normalizeAniList),
      };
      setCache(cacheKey, result);
      return result;
    } catch {
      const res = await fetch(`${CONFIG.jikanEndpoint}/top/anime?filter=airing&limit=15`);
      const json = await res.json();
      const items = (json.data || []).map(normalizeJikan);
      return {
        trending: items,
        latest: items,
        airing: items,
        hiddenGems: items,
        obscure: items,
        classics: items,
        topRated: items,
        movies: items.filter((a) => a.format === 'Movie'),
        ovas: [],
      };
    }
  },

  async browse({
    genre = null,
    genres = null,
    tags = null,
    format = null,
    formatIn = null,
    status = null,
    statusIn = null,
    countryOfOrigin = null,
    sort = 'TRENDING_DESC',
    search = null,
    episodesMax = null,
    episodesMin = null,
    minScore = null,
    yearMin = null,
    yearMax = null,
    popularityMin = null,
    popularityMax = null,
    page = 1,
    perPage = 30,
  } = {}) {
    // Clamp page safely within AniList's 5000-entry depth ceiling
    const maxSafePage = Math.max(1, Math.floor(5000 / perPage));
    const safePage = Math.max(1, Math.min(page, maxSafePage));

    const cacheKey = [
      'b3',
      genre || '',
      (genres || []).join(','),
      (tags || []).join(','),
      format || '',
      (formatIn || []).join(','),
      status || '',
      (statusIn || []).join(','),
      countryOfOrigin || '',
      sort,
      search || '',
      episodesMax || '',
      episodesMin || '',
      minScore || '',
      yearMin || '',
      yearMax || '',
      popularityMin || '',
      popularityMax || '',
      safePage,
      perPage,
    ].join('_');

    const cached = getCache(cacheKey);
    if (cached) return cached;

    try {
      const q = `
        query BrowseAnime(
          $page: Int,
          $perPage: Int,
          $genre: String,
          $genreIn: [String],
          $tagIn: [String],
          $format: MediaFormat,
          $formatIn: [MediaFormat],
          $status: MediaStatus,
          $statusIn: [MediaStatus],
          $countryOfOrigin: CountryCode,
          $sort: [MediaSort],
          $search: String,
          $epLess: Int,
          $epGreater: Int,
          $scoreGreater: Int,
          $startGreater: FuzzyDateInt,
          $startLess: FuzzyDateInt,
          $popGreater: Int,
          $popLess: Int
        ) {
          Page(page: $page, perPage: $perPage) {
            pageInfo { currentPage hasNextPage lastPage total }
            media(
              type: ANIME,
              isAdult: false,
              genre: $genre,
              genre_in: $genreIn,
              tag_in: $tagIn,
              format: $format,
              format_in: $formatIn,
              status: $status,
              status_in: $statusIn,
              countryOfOrigin: $countryOfOrigin,
              sort: $sort,
              search: $search,
              episodes_lesser: $epLess,
              episodes_greater: $epGreater,
              averageScore_greater: $scoreGreater,
              startDate_greater: $startGreater,
              startDate_lesser: $startLess,
              popularity_greater: $popGreater,
              popularity_lesser: $popLess
            ) {
              ${MEDIA_FIELDS}
            }
          }
        }
      `;

      const variables = { page: safePage, perPage, sort: [sort] };
      if (genre) variables.genre = genre;
      if (Array.isArray(genres) && genres.length) variables.genreIn = genres;
      if (Array.isArray(tags) && tags.length) variables.tagIn = tags;
      if (format) variables.format = format;
      if (Array.isArray(formatIn) && formatIn.length && !format) variables.formatIn = formatIn;
      if (status) variables.status = status;
      if (Array.isArray(statusIn) && statusIn.length && !status) variables.statusIn = statusIn;
      if (countryOfOrigin) variables.countryOfOrigin = countryOfOrigin;
      if (search && search.trim()) variables.search = search.trim();
      if (typeof episodesMax === 'number' && episodesMax > 0) variables.epLess = episodesMax + 1;
      if (typeof episodesMin === 'number' && episodesMin > 0) variables.epGreater = episodesMin - 1;
      if (minScore) variables.scoreGreater = minScore;
      if (typeof yearMin === 'number' && yearMin > 0) variables.startGreater = (yearMin - 1) * 10000 + 1231;
      if (typeof yearMax === 'number' && yearMax > 0) variables.startLess = (yearMax + 1) * 10000 + 101;
      if (typeof popularityMin === 'number' && popularityMin > 0) variables.popGreater = popularityMin;
      if (typeof popularityMax === 'number' && popularityMax > 0) variables.popLess = popularityMax;

      const data = await queryAniList(q, variables);
      let items = (data.Page?.media || []).map(normalizeAniList);

      // For 500-1000+ ep range on page 1, merge ongoing 1000+ legends whose AniList `episodes` is null while airing
      if (
        safePage === 1 &&
        typeof episodesMin === 'number' &&
        episodesMin >= 500 &&
        !episodesMax &&
        !search &&
        (!format || format === 'TV') &&
        (!status || status === 'RELEASING')
      ) {
        try {
          const legQ = `query($ids:[Int]) { Page(page:1, perPage:10) { media(id_in:$ids, type:ANIME) { ${MEDIA_FIELDS} } } }`;
          const legData = await queryAniList(legQ, { ids: CONFIG.ongoingLegendIds });
          let legends = (legData?.Page?.media || []).map(normalizeAniList);
          const reqGenres = [...(genres || []), ...(genre ? [genre] : [])];
          if (reqGenres.length) {
            legends = legends.filter((a) => reqGenres.every((g) => a.genres.includes(g)));
          }
          if (minScore) {
            legends = legends.filter((a) => (a.score || 0) > minScore);
          }
          const existingIds = new Set(items.map((x) => x.id));
          items = [...legends.filter((l) => !existingIds.has(l.id)), ...items];
        } catch {
          // Non-critical merge
        }
      }

      const rawPageInfo = data.Page?.pageInfo || { currentPage: safePage, hasNextPage: false, lastPage: safePage, total: items.length };
      const cappedLastPage = Math.min(rawPageInfo.lastPage || safePage, maxSafePage);
      const out = {
        items,
        pageInfo: {
          currentPage: safePage,
          hasNextPage: Boolean(rawPageInfo.hasNextPage) && safePage < maxSafePage,
          lastPage: cappedLastPage,
          total: rawPageInfo.total || items.length,
        },
      };
      setCache(cacheKey, out);
      return out;
    } catch {
      // Offline / network fallback across all 9 static catalog pools
      const staticData = await this.getStaticCatalog();
      const poolMap = new Map();
      ['trending', 'latest', 'airing', 'hiddenGems', 'obscure', 'classics', 'topRated', 'movies', 'ovas'].forEach((k) => {
        (staticData?.[k] || []).forEach((item) => poolMap.set(item.id, item));
      });
      let items = Array.from(poolMap.values());
      if (genre) items = items.filter((a) => a.genres.includes(genre));
      if (Array.isArray(genres) && genres.length) items = items.filter((a) => genres.every((g) => a.genres.includes(g)));
      if (format) items = items.filter((a) => String(a.format).toUpperCase() === format);
      if (Array.isArray(formatIn) && formatIn.length) items = items.filter((a) => formatIn.includes(String(a.format).toUpperCase()));
      if (yearMin) items = items.filter((a) => (a.year || 0) >= yearMin);
      if (yearMax) items = items.filter((a) => (a.year || 9999) <= yearMax);
      if (popularityMax) items = items.filter((a) => (a.popularity || 0) <= popularityMax);
      if (search) {
        const term = search.toLowerCase();
        items = items.filter(
          (a) =>
            a.title.toLowerCase().includes(term) ||
            (a.romajiTitle || '').toLowerCase().includes(term) ||
            a.genres.some((gn) => gn.toLowerCase().includes(term))
        );
      }
      return {
        items,
        pageInfo: { currentPage: 1, hasNextPage: false, lastPage: 1, total: items.length },
      };
    }
  },

  // True Universe Randomizer — picks across eras & popularity tiers so you never get the same 20 famous shows!
  async getRandomAnime() {
    const buckets = [
      { countryOfOrigin: 'JP', minScore: 73, popularityMin: 3000, popularityMax: 60000, sort: 'SCORE_DESC', maxPage: 25 },
      { countryOfOrigin: 'JP', minScore: 66, popularityMin: 300, popularityMax: 15000, sort: 'SCORE_DESC', maxPage: 25 },
      { countryOfOrigin: 'JP', yearMin: 1975, yearMax: 2008, minScore: 70, sort: 'SCORE_DESC', maxPage: 20 },
      { countryOfOrigin: 'JP', yearMin: 2020, minScore: 68, sort: 'POPULARITY_DESC', maxPage: 25 },
      { countryOfOrigin: 'JP', formatIn: ['MOVIE', 'OVA'], minScore: 70, sort: 'SCORE_DESC', maxPage: 18 },
      { countryOfOrigin: 'JP', minScore: 72, sort: 'POPULARITY_DESC', maxPage: 40 },
    ];
    const pickBucket = buckets[Math.floor(Math.random() * buckets.length)];
    const page = 1 + Math.floor(Math.random() * pickBucket.maxPage);
    const res = await this.browse({ ...pickBucket, page, perPage: 20 });
    if (res.items.length) {
      return res.items[Math.floor(Math.random() * res.items.length)];
    }
    const fallback = await this.browse({ sort: 'SCORE_DESC', page: 1 + Math.floor(Math.random() * 15), perPage: 20 });
    return fallback.items[Math.floor(Math.random() * fallback.items.length)] || null;
  },

  // Full Anime Details + Deep 4-Hop Chronological Franchise (ALL Seasons, Movies, OVAs & Specials)
  async getDetails(id) {
    const cacheKey = `details_v4_${id}`;
    const cached = getCache(cacheKey);
    if (cached) return cached;

    try {
      const q = `
        query AnimeFullDetails($id: Int) {
          Media(id: $id, type: ANIME) {
            ${MEDIA_FIELDS}
            externalLinks {
              site
              url
              type
              color
              language
            }
            streamingEpisodes {
              title
              thumbnail
              url
              site
            }
            relations {
              edges {
                relationType
                node {
                  ${REL_NODE_FIELDS}
                  relations {
                    edges {
                      relationType
                      node {
                        ${REL_NODE_FIELDS}
                      }
                    }
                  }
                }
              }
            }
            recommendations(perPage: 8, sort: RATING_DESC) {
              nodes {
                mediaRecommendation {
                  ${MEDIA_FIELDS}
                }
              }
            }
          }
        }
      `;
      const data = await queryAniList(q, { id: Number(id) });
      if (data?.Media) {
        const root = data.Media;
        // Collect depth-2 frontier IDs (prequels/sequels/parents not yet expanded) to expand massive franchises to 4 hops!
        const depth1Ids = new Set([root.id]);
        const frontierIds = new Set();
        for (const e1 of root.relations?.edges || []) {
          if (e1?.node?.id && e1.node.type === 'ANIME') {
            depth1Ids.add(e1.node.id);
            for (const e2 of e1.node.relations?.edges || []) {
              const r2 = e2?.relationType;
              const n2 = e2?.node;
              if (n2?.id && n2.type === 'ANIME' && !depth1Ids.has(n2.id) && (r2 === 'PREQUEL' || r2 === 'SEQUEL' || r2 === 'PARENT')) {
                frontierIds.add(n2.id);
              }
            }
          }
        }

        const extraNodesById = new Map();
        if (frontierIds.size > 0) {
          try {
            const ids = Array.from(frontierIds).slice(0, 14);
            const deepQ = `
              query ExpandFranchise($ids: [Int]) {
                Page(page: 1, perPage: 16) {
                  media(id_in: $ids, type: ANIME) {
                    ${REL_NODE_FIELDS}
                    relations {
                      edges {
                        relationType
                        node {
                          ${REL_NODE_FIELDS}
                          relations {
                            edges {
                              relationType
                              node { ${REL_NODE_FIELDS} }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            `;
            const deepData = await queryAniList(deepQ, { ids });
            for (const node of deepData?.Page?.media || []) {
              if (node?.id) extraNodesById.set(node.id, node);
            }
          } catch {
            // Non-critical extra hops
          }
        }

        const normalized = normalizeAniList(root);
        normalized.franchise = buildFranchiseTimeline(root, extraNodesById);
        setCache(cacheKey, normalized);
        return normalized;
      }
    } catch {
      // Fallback to static catalog or free library match
    }

    const freeLib = await this.getFreeLibrary();
    const freeMatch = (freeLib?.items || []).find((a) => String(a.id) === String(id));
    if (freeMatch) return freeMatch;

    const staticData = await this.getStaticCatalog();
    if (staticData) {
      for (const key of ['trending', 'latest', 'airing', 'hiddenGems', 'obscure', 'classics', 'topRated', 'movies', 'ovas']) {
        const match = (staticData[key] || []).find((a) => String(a.id) === String(id));
        if (match) return match;
      }
    }
    return null;
  },

  // Find similar anime by title (used by Mula AI for "like X" / "X er moto")
  async findSimilarByTitle(titleQuery) {
    const cacheKey = `sim_${titleQuery.toLowerCase().trim()}`;
    const cached = getCache(cacheKey);
    if (cached) return cached;

    try {
      const q = `
        query FindSimilar($search: String) {
          Media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
            id
            title { english romaji }
            genres
            recommendations(perPage: 6, sort: RATING_DESC) {
              nodes {
                mediaRecommendation {
                  ${MEDIA_FIELDS}
                }
              }
            }
          }
        }
      `;
      const data = await queryAniList(q, { search: titleQuery });
      if (!data?.Media) return null;
      const out = {
        matchedTitle: data.Media.title?.english || data.Media.title?.romaji,
        items: (data.Media.recommendations?.nodes || [])
          .map((n) => n?.mediaRecommendation)
          .filter(Boolean)
          .map(normalizeAniList),
      };
      setCache(cacheKey, out);
      return out;
    } catch {
      return null;
    }
  },

  // Free Jikan Episode Metadata (Episode Titles + Canon/Filler/Recap flags!)
  async getJikanEpisodes(malId, page = 1) {
    if (!malId) return null;
    const cacheKey = `jikan_ep_${malId}_${page}`;
    const cached = getCache(cacheKey);
    if (cached) return cached;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(`${CONFIG.jikanEndpoint}/anime/${malId}/episodes?page=${page}`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!res.ok) return null;
      const json = await res.json();
      const map = {};
      let hasFiller = false;
      (json.data || []).forEach((ep) => {
        const num = Number(ep.mal_id);
        if (!num) return;
        const isFiller = Boolean(ep.filler || ep.recap);
        if (isFiller) hasFiller = true;
        map[num] = {
          title: ep.title || `Episode ${num}`,
          filler: Boolean(ep.filler),
          recap: Boolean(ep.recap),
        };
      });
      const out = { map, hasFiller };
      setCache(cacheKey, out);
      return out;
    } catch {
      return null;
    }
  },

  // Optional Custom Episode Sources JSON (checks index.json first -> zero 404 noise)
  async getCustomEpisodes(animeId) {
    try {
      if (!episodeIndexPromise) {
        episodeIndexPromise = fetch(`${CONFIG.episodesDir}/index.json`)
          .then((r) => (r.ok ? r.json() : { available: [] }))
          .catch(() => ({ available: [] }));
      }
      const idx = await episodeIndexPromise;
      const available = Array.isArray(idx?.available) ? idx.available.map(String) : [];
      if (!available.includes(String(animeId))) return null;

      const res = await fetch(`${CONFIG.episodesDir}/${animeId}.json`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },
};
