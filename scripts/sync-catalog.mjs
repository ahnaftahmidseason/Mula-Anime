// Mula Anime — Zero-Key Full-Spectrum Catalog Sync Script (AniList GraphQL API)
// Pulls 9 distinct pools spanning 1960s Retro Classics, Unknown/Obscure Gems,
// Hidden Gems, Latest 2025-2026+ Releases, Trending, Airing, Movies, and OVAs.
// Run locally: node scripts/sync-catalog.mjs

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, '..', 'data', 'catalog.json');

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

const MEDIA_FRAGMENT = `
fragment MediaFields on Media {
  id
  idMal
  title {
    romaji
    english
    native
  }
  coverImage {
    extraLarge
    large
    color
  }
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
  studios(isMain: true) {
    nodes {
      name
    }
  }
  trailer {
    id
    site
  }
  nextAiringEpisode {
    episode
    airingAt
  }
}
`;

const QUERY_PART_1 = `
query CatalogSyncPart1 {
  trending: Page(page: 1, perPage: 25) {
    media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ...MediaFields }
  }
  latest: Page(page: 1, perPage: 25) {
    media(
      type: ANIME,
      isAdult: false,
      countryOfOrigin: "JP",
      startDate_greater: 20250101,
      status_in: [RELEASING, FINISHED],
      format_in: [TV, MOVIE, OVA, ONA],
      sort: [START_DATE_DESC]
    ) { ...MediaFields }
  }
  airing: Page(page: 1, perPage: 20) {
    media(type: ANIME, status: RELEASING, countryOfOrigin: "JP", sort: POPULARITY_DESC, isAdult: false) { ...MediaFields }
  }
  topRated: Page(page: 1, perPage: 20) {
    media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ...MediaFields }
  }
  movies: Page(page: 1, perPage: 25) {
    media(type: ANIME, format: MOVIE, countryOfOrigin: "JP", sort: SCORE_DESC, isAdult: false) { ...MediaFields }
  }
}
${MEDIA_FRAGMENT}
`;

const QUERY_PART_2 = `
query CatalogSyncPart2 {
  hiddenGems: Page(page: 1, perPage: 25) {
    media(
      type: ANIME,
      isAdult: false,
      countryOfOrigin: "JP",
      averageScore_greater: 75,
      popularity_lesser: 65000,
      popularity_greater: 4500,
      format_in: [TV, MOVIE, OVA],
      sort: [SCORE_DESC]
    ) { ...MediaFields }
  }
  obscure: Page(page: 1, perPage: 25) {
    media(
      type: ANIME,
      isAdult: false,
      countryOfOrigin: "JP",
      averageScore_greater: 67,
      popularity_lesser: 12000,
      popularity_greater: 350,
      format_in: [TV, MOVIE, OVA, ONA],
      sort: [SCORE_DESC]
    ) { ...MediaFields }
  }
  classics: Page(page: 1, perPage: 25) {
    media(
      type: ANIME,
      isAdult: false,
      countryOfOrigin: "JP",
      startDate_greater: 19600101,
      startDate_lesser: 20050101,
      format_in: [TV, MOVIE, OVA],
      sort: [SCORE_DESC]
    ) { ...MediaFields }
  }
  ovas: Page(page: 1, perPage: 25) {
    media(
      type: ANIME,
      isAdult: false,
      countryOfOrigin: "JP",
      format_in: [OVA, ONA, SPECIAL],
      averageScore_greater: 71,
      sort: [SCORE_DESC]
    ) { ...MediaFields }
  }
}
${MEDIA_FRAGMENT}
`;

function cleanDescription(text) {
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

function normalizeMedia(m) {
  const title = m.title?.english || m.title?.romaji || m.title?.native || 'Untitled';
  const score100 = typeof m.averageScore === 'number' ? m.averageScore : null;
  const rating5 = score100 ? Number((score100 / 20).toFixed(1)) : null;
  const rating10 = score100 ? Number((score100 / 10).toFixed(1)) : null;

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
    rating5,
    rating10,
    popularity: m.popularity || 0,
    episodes: m.episodes || m.nextAiringEpisode?.episode || null,
    duration: m.duration || null,
    format: m.format || 'TV',
    status: m.status || 'FINISHED',
    season: m.season || null,
    year: m.seasonYear || m.startDate?.year || null,
    genres: Array.isArray(m.genres) ? m.genres : [],
    studio: m.studios?.nodes?.[0]?.name || 'Unknown Studio',
    description: cleanDescription(m.description),
    trailer:
      m.trailer && m.trailer.site === 'youtube' && m.trailer.id
        ? { site: 'youtube', id: m.trailer.id }
        : null,
    nextAiring: m.nextAiringEpisode || null,
  };
}

async function fetchAniList(query) {
  const res = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    throw new Error(`AniList HTTP ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors) {
    throw new Error(`AniList GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

async function main() {
  console.log('Fetching multi-era, full-spectrum anime catalog from AniList (no API key)...');
  const d1 = await fetchAniList(QUERY_PART_1);
  // Brief pause to stay super polite to AniList rate limits
  await new Promise((r) => setTimeout(r, 900));
  const d2 = await fetchAniList(QUERY_PART_2);

  const catalog = {
    updatedAt: new Date().toISOString(),
    source: 'AniList GraphQL API (Public, No API Key — Live 20,000+ Anime Archive)',
    trending: (d1.trending?.media || []).map(normalizeMedia),
    latest: (d1.latest?.media || []).map(normalizeMedia),
    airing: (d1.airing?.media || []).map(normalizeMedia),
    topRated: (d1.topRated?.media || []).map(normalizeMedia),
    movies: (d1.movies?.media || []).map(normalizeMedia),
    hiddenGems: (d2.hiddenGems?.media || []).map(normalizeMedia),
    obscure: (d2.obscure?.media || []).map(normalizeMedia),
    classics: (d2.classics?.media || []).map(normalizeMedia),
    ovas: (d2.ovas?.media || []).map(normalizeMedia),
  };

  const uniqueIds = new Set();
  for (const key of ['trending', 'latest', 'airing', 'topRated', 'movies', 'hiddenGems', 'obscure', 'classics', 'ovas']) {
    catalog[key].forEach((a) => uniqueIds.add(a.id));
  }

  await fs.mkdir(path.dirname(OUT_FILE), { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(catalog, null, 2), 'utf8');
  console.log(
    `Saved ${OUT_FILE} — ${uniqueIds.size} unique anime across 9 pools (trending: ${catalog.trending.length}, latest: ${catalog.latest.length}, hiddenGems: ${catalog.hiddenGems.length}, obscure: ${catalog.obscure.length}, classics: ${catalog.classics.length}, movies: ${catalog.movies.length}, ovas: ${catalog.ovas.length})`
  );
}

main().catch((err) => {
  console.error('Catalog sync failed:', err.message);
  process.exit(1);
});
