// Mula Anime — Zero-Key Catalog Sync Script (AniList GraphQL API)
// Run locally: node scripts/sync-catalog.mjs
// Also runs automatically on GitHub Actions to keep data/catalog.json fresh.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, '..', 'data', 'catalog.json');

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

const CATALOG_QUERY = `
query CatalogSync {
  trending: Page(page: 1, perPage: 20) {
    media(type: ANIME, sort: TRENDING_DESC, isAdult: false) { ...MediaFields }
  }
  airing: Page(page: 1, perPage: 15) {
    media(type: ANIME, status: RELEASING, sort: POPULARITY_DESC, isAdult: false) { ...MediaFields }
  }
  topRated: Page(page: 1, perPage: 15) {
    media(type: ANIME, sort: SCORE_DESC, isAdult: false) { ...MediaFields }
  }
  movies: Page(page: 1, perPage: 15) {
    media(type: ANIME, format: MOVIE, sort: POPULARITY_DESC, isAdult: false) { ...MediaFields }
  }
}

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
    year: m.seasonYear || null,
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

async function main() {
  console.log('Fetching latest anime catalog from AniList (no API key required)...');
  const res = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ query: CATALOG_QUERY }),
  });

  if (!res.ok) {
    throw new Error(`AniList HTTP ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(`AniList GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  const d = json.data;
  const catalog = {
    updatedAt: new Date().toISOString(),
    source: 'AniList GraphQL API (Public, No API Key)',
    trending: (d.trending?.media || []).map(normalizeMedia),
    airing: (d.airing?.media || []).map(normalizeMedia),
    topRated: (d.topRated?.media || []).map(normalizeMedia),
    movies: (d.movies?.media || []).map(normalizeMedia),
  };

  await fs.mkdir(path.dirname(OUT_FILE), { recursive: true });
  await fs.writeFile(OUT_FILE, JSON.stringify(catalog, null, 2), 'utf8');
  console.log(
    `Saved ${OUT_FILE} (trending: ${catalog.trending.length}, airing: ${catalog.airing.length}, topRated: ${catalog.topRated.length}, movies: ${catalog.movies.length})`
  );
}

main().catch((err) => {
  console.error('Catalog sync failed:', err.message);
  process.exit(1);
});
