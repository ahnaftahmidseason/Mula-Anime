// ==========================================================================
// MULA ANIME — Zero-API-Key Data Engine
// - Instant static data/catalog.json + live AniList GraphQL API
// - Chronological Franchise Timeline (Seasons + Movies in exact watch order)
// - Smart Mula AI multi-genre/tag/similarity queries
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

// Build clean chronological Seasons & Movies list from 2-hop AniList relations
function buildFranchiseTimeline(rootMedia) {
  const allowedFormats = new Set(['TV', 'TV_SHORT', 'MOVIE', 'ONA', 'OVA']);
  const map = new Map();

  const addNode = (node) => {
    if (!node || !node.id || node.type !== 'ANIME') return;
    if (!allowedFormats.has(node.format)) return;
    if (!map.has(node.id)) {
      map.set(node.id, node);
    }
  };

  const walk = (media, depth) => {
    if (!media || depth > 2) return;
    const edges = media.relations?.edges || [];
    for (const edge of edges) {
      const rel = edge?.relationType;
      const node = edge?.node;
      if (!node || node.type !== 'ANIME' || !allowedFormats.has(node.format)) continue;

      const isMainline = rel === 'PREQUEL' || rel === 'SEQUEL';
      const isMajorMovie =
        (rel === 'SIDE_STORY' || rel === 'PARENT' || rel === 'ALTERNATIVE') &&
        node.format === 'MOVIE' &&
        (node.popularity || 0) >= 18000;

      if (isMainline || isMajorMovie) {
        addNode(node);
        if (depth < 2 && isMainline) {
          walk(node, depth + 1);
        }
      }
    }
  };

  addNode({ ...rootMedia, type: 'ANIME' });
  walk(rootMedia, 0);

  if (map.size <= 1) return [];

  const sorted = Array.from(map.values()).sort((a, b) => dateSortKey(a) - dateSortKey(b));

  let seasonNum = 0;
  let movieNum = 0;
  const totalMovies = sorted.filter((x) => x.format === 'MOVIE').length;

  return sorted.map((node) => {
    const title = node.title?.english || node.title?.romaji || 'Untitled';
    let label = '';
    let kind = 'season';

    if (node.format === 'MOVIE') {
      movieNum += 1;
      kind = 'movie';
      label = totalMovies > 1 ? `Movie ${movieNum}` : 'Movie';
    } else if (node.format === 'OVA' && (node.episodes || 0) < 6) {
      kind = 'ova';
      label = 'OVA';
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
      catalogPromise = fetch(CONFIG.catalogPath)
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

    const cacheKey = 'home_live';
    const cached = getCache(cacheKey);
    if (cached) return cached;

    try {
      const q = `
        query HomeLive {
          trending: Page(page: 1, perPage: 15) {
            media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ${MEDIA_FIELDS} }
          }
          airing: Page(page: 1, perPage: 10) {
            media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_FIELDS} }
          }
          topRated: Page(page: 1, perPage: 10) {
            media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ${MEDIA_FIELDS} }
          }
          movies: Page(page: 1, perPage: 10) {
            media(type: ANIME, format: MOVIE, sort: POPULARITY_DESC, isAdult: false) { ${MEDIA_FIELDS} }
          }
        }
      `;
      const d = await queryAniList(q);
      const result = {
        trending: (d.trending?.media || []).map(normalizeAniList),
        airing: (d.airing?.media || []).map(normalizeAniList),
        topRated: (d.topRated?.media || []).map(normalizeAniList),
        movies: (d.movies?.media || []).map(normalizeAniList),
      };
      setCache(cacheKey, result);
      return result;
    } catch {
      const res = await fetch(`${CONFIG.jikanEndpoint}/top/anime?filter=airing&limit=15`);
      const json = await res.json();
      const items = (json.data || []).map(normalizeJikan);
      return {
        trending: items,
        airing: items,
        topRated: items,
        movies: items.filter((a) => a.format === 'Movie'),
      };
    }
  },

  async browse({
    genre = null,
    genres = null,
    tags = null,
    format = null,
    status = null,
    sort = 'TRENDING_DESC',
    search = null,
    episodesMax = null,
    episodesMin = null,
    minScore = null,
    page = 1,
    perPage = 20,
  } = {}) {
    const cacheKey = `b_${genre || ''}_${(genres || []).join(',')}_${(tags || []).join(',')}_${format || ''}_${status || ''}_${sort}_${search || ''}_${episodesMax || ''}_${episodesMin || ''}_${minScore || ''}_${page}_${perPage}`;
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
          $status: MediaStatus,
          $sort: [MediaSort],
          $search: String,
          $epLess: Int,
          $epGreater: Int,
          $scoreGreater: Int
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
              status: $status,
              sort: $sort,
              search: $search,
              episodes_lesser: $epLess,
              episodes_greater: $epGreater,
              averageScore_greater: $scoreGreater
            ) {
              ${MEDIA_FIELDS}
            }
          }
        }
      `;

      const variables = { page, perPage, sort: [sort] };
      if (genre) variables.genre = genre;
      if (Array.isArray(genres) && genres.length) variables.genreIn = genres;
      if (Array.isArray(tags) && tags.length) variables.tagIn = tags;
      if (format) variables.format = format;
      if (status) variables.status = status;
      if (search && search.trim()) variables.search = search.trim();
      if (typeof episodesMax === 'number' && episodesMax > 0) variables.epLess = episodesMax + 1;
      if (typeof episodesMin === 'number' && episodesMin > 0) variables.epGreater = episodesMin - 1;
      if (minScore) variables.scoreGreater = minScore;

      const data = await queryAniList(q, variables);
      let items = (data.Page?.media || []).map(normalizeAniList);

      // For 500-1000+ ep range on page 1, also merge ongoing 1000+ legends (e.g. One Piece, Detective Conan)
      // whose AniList `episodes` field is null while still airing!
      if (
        page === 1 &&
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

      const out = {
        items,
        pageInfo: data.Page?.pageInfo || { currentPage: page, hasNextPage: false, lastPage: page },
      };
      setCache(cacheKey, out);
      return out;
    } catch {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(Math.min(perPage, 25)),
          sfw: 'true',
        });
        if (search) params.set('q', search);
        if (format === 'MOVIE') params.set('type', 'movie');
        if (format === 'TV') params.set('type', 'tv');
        const g = genre || genres?.[0];
        if (g && CONFIG.jikanGenreMap[g]) params.set('genres', String(CONFIG.jikanGenreMap[g]));
        if (sort === 'SCORE_DESC') params.set('order_by', 'score');
        else if (sort === 'POPULARITY_DESC') params.set('order_by', 'members');
        params.set('sort', 'desc');

        const res = await fetch(`${CONFIG.jikanEndpoint}/anime?${params.toString()}`);
        if (!res.ok) throw new Error('Jikan failed');
        const json = await res.json();
        return {
          items: (json.data || []).map(normalizeJikan),
          pageInfo: {
            currentPage: page,
            hasNextPage: Boolean(json.pagination?.has_next_page),
            lastPage: json.pagination?.last_visible_page || page,
          },
        };
      } catch {
        const staticData = await this.getStaticCatalog();
        const poolMap = new Map();
        ['trending', 'airing', 'topRated', 'movies'].forEach((k) => {
          (staticData?.[k] || []).forEach((item) => poolMap.set(item.id, item));
        });
        let items = Array.from(poolMap.values());
        if (genre) items = items.filter((a) => a.genres.includes(genre));
        if (format) items = items.filter((a) => String(a.format).toUpperCase() === format);
        if (search) {
          const term = search.toLowerCase();
          items = items.filter(
            (a) =>
              a.title.toLowerCase().includes(term) ||
              a.genres.some((gn) => gn.toLowerCase().includes(term))
          );
        }
        return {
          items,
          pageInfo: { currentPage: 1, hasNextPage: false, lastPage: 1 },
        };
      }
    }
  },

  // Full Anime Details + 2-hop Chronological Franchise + Official Streaming Links
  async getDetails(id) {
    const cacheKey = `details_v3_${id}`;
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
      const data = await queryAniList(q, { id: Number(id) });
      if (data?.Media) {
        const normalized = normalizeAniList(data.Media);
        normalized.franchise = buildFranchiseTimeline(data.Media);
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
      for (const key of ['trending', 'airing', 'topRated', 'movies']) {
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
      const timeout = setTimeout(() => controller.abort(), 7000);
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
