// ==========================================================================
// MULA ANIME — Official Free Full-Series Library Builder (2026 lockupViewModel)
// Extracts EXACT per-episode YouTube Video IDs from official licensed channels:
//   - Muse Asia (Japanese Audio + English Sub & English Dub)
//   - Muse India (Official Hindi Dub & Sub)
//   - Ani-One Asia (Official Free Series)
// Zero trailers/PVs, only full multi-episode anime (>= 6 episodes)!
// ==========================================================================

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', 'data');
const EP_DIR = path.resolve(DATA_DIR, 'episodes');

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

const SEED_SHOWS = [
  {
    id: 140960, provider: 'Muse Asia / Muse India', tracks: [
      { lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl1wGMYg5oB3uEns0CZNl6sI' },
      { lang: 'en', label: 'English Dub', playlistId: 'PLwLSw1_eDZl2K50osRye4kFgrJsbBTauM' },
      { lang: 'hi', label: 'Hindi Dub', playlistId: 'PL58yVIn3OxOHznaGPnca9czV3cjAj-gWf' },
    ],
  },
  {
    id: 171018, provider: 'Muse Asia', tracks: [
      { lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl2OF_CmbcBOUk_216rwS1wD' },
      { lang: 'en', label: 'English Dub', playlistId: 'PLwLSw1_eDZl3v7wlTQD5MDi8PFpu3I5Xq' },
    ],
  },
  {
    id: 21087, provider: 'Muse Asia', tracks: [
      { lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl2XdtLhB9NG2Ch050jWFm9G' },
      { lang: 'en', label: 'English Dub', playlistId: 'PLwLSw1_eDZl0YZIflIt1EK0dcjLuMuxLd' },
    ],
  },
  {
    id: 16498, provider: 'Muse Asia / Muse India', tracks: [
      { lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl1Z2OaPWYl4DqhX9GkB-jkR' },
      { lang: 'hi', label: 'Hindi Dub', playlistId: 'PLpm1VVK4UL16H1PewtveOnqL8QIV9F4S9' },
    ],
  },
  { id: 11061, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl2SdSro00Nvg38MQUf-5ZL8' }] },
  { id: 21507, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl1pvIv1fBd3oKkP3XEQpT_G' }] },
  { id: 98659, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl37ONxLQx-mIAJu3hdX-brM' }] },
  { id: 145545, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl2WCY-naAlexgVnI7CHlNNR' }] },
  { id: 108465, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl01_ftoIT3birJWkpxFZkEl' }] },
  { id: 20755, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl1QGs4v-QtvNHpC_N8ZjkEs' }] },
  { id: 14719, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl0CVpnjetepbYfC4ZuePqo6' }] },
  { id: 102883, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl0Hlilj-CAwmciWsIVvFJ0L' }] },
  { id: 21355, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl3RN7t6wesJqlUkSUN6FHKF' }] },
  { id: 6702, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl2VQRIahDF73hnkdPjNRYnu' }] },
  { id: 12189, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl28iypqyY3tsSz7P1BByLiK' }] },
  { id: 101280, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl0eZktsDv3cu78EC0l2qYKI' }] },
  { id: 108511, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl24o1N6adcgGPyIJPfJ21GL' }] },
  {
    id: 156822, provider: 'Muse Asia', tracks: [
      { lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl3_YNRvXA7O89pNPsj1WIkb' },
      { lang: 'en', label: 'English Dub', playlistId: 'PLwLSw1_eDZl0MfIdBzXRl2q4luviKzsxq' },
    ],
  },
  { id: 113813, provider: 'Muse Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLwLSw1_eDZl3rS5lwfx07zxghGRJ6Ckp8' }] },
  { id: 124080, provider: 'Ani-One Asia', tracks: [{ lang: 'ja', label: 'Japanese', playlistId: 'PLxSscENEp7Jj6N-f03w5vA60aXN677p5O' }] },
];

function extractYtInitialData(html) {
  const markers = ['var ytInitialData = ', 'window["ytInitialData"] = '];
  for (const marker of markers) {
    const idx = html.indexOf(marker);
    if (idx === -1) continue;
    const start = idx + marker.length;
    const end = html.indexOf(';</script>', start);
    if (end === -1) continue;
    try {
      return JSON.parse(html.slice(start, end));
    } catch {
      // continue
    }
  }
  return null;
}

function parseDurationText(str) {
  if (!str || !/^\d+:\d{2}(?::\d{2})?$/.test(str.trim())) return null;
  const parts = str.trim().split(':').map(Number);
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function collectVideosFromData(obj, out = []) {
  if (!obj || typeof obj !== 'object') return out;

  // Modern 2026 YouTube lockupViewModel
  if (obj.lockupViewModel && obj.lockupViewModel.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
    const vm = obj.lockupViewModel;
    const videoId = vm.contentId;
    const title = vm.metadata?.lockupMetadataViewModel?.title?.content || '';
    const rawStr = JSON.stringify(vm);
    const isMembers = /Members only|ULTRA/i.test(rawStr);
    const durMatch = rawStr.match(/"text":"(\d{1,2}:\d{2}(?::\d{2})?)"/);
    const durationSec = durMatch ? parseDurationText(durMatch[1]) : null;
    if (videoId && title && !isMembers) {
      out.push({ videoId, title, durationSec });
    }
    return out;
  }

  // Legacy playlistVideoRenderer fallback
  if (obj.playlistVideoRenderer) {
    const r = obj.playlistVideoRenderer;
    const videoId = r.videoId;
    const title = r.title?.runs?.map((x) => x.text).join('') || r.title?.simpleText || '';
    const durationSec = parseInt(r.lengthSeconds, 10) || null;
    const isMembers = /Members only/i.test(JSON.stringify(r.badges || []));
    if (videoId && title && !isMembers) {
      out.push({ videoId, title, durationSec });
    }
    return out;
  }

  if (Array.isArray(obj)) {
    for (const item of obj) collectVideosFromData(item, out);
  } else {
    for (const k of Object.keys(obj)) collectVideosFromData(obj[k], out);
  }
  return out;
}

function collectChannelPlaylists(obj, out = []) {
  if (!obj || typeof obj !== 'object') return out;
  if (obj.lockupViewModel && obj.lockupViewModel.contentType === 'LOCKUP_CONTENT_TYPE_PLAYLIST') {
    const vm = obj.lockupViewModel;
    const playlistId = vm.contentId;
    const title = vm.metadata?.lockupMetadataViewModel?.title?.content || '';
    if (playlistId && title) out.push({ playlistId, title });
    return out;
  }
  if (obj.gridPlaylistRenderer) {
    const r = obj.gridPlaylistRenderer;
    const title = r.title?.runs?.map((x) => x.text).join('') || r.title?.simpleText || '';
    if (r.playlistId && title) out.push({ playlistId: r.playlistId, title });
    return out;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) collectChannelPlaylists(item, out);
  } else {
    for (const k of Object.keys(obj)) collectChannelPlaylists(obj[k], out);
  }
  return out;
}

function parseEpisodeNumber(title, fallbackIdx) {
  if (!title) return null;
  if (/\b(pv|trailer|teaser|preview|cm|opening|ending|op\b|ed\b|highlight|clip|recap|shorts|behind the scenes|commentary|deleted video|private video)\b/i.test(title)) {
    return null;
  }
  const patterns = [
    /\b(?:episode|ep\.?|e)\s*0*(\d{1,4})\b/i,
    /#\s*0*(\d{1,4})\b/,
    /-\s*0*(\d{1,4})\s*(?:\[|\(|\||$)/,
    /\s0*(\d{1,3})\s*(?:\[|\||【)/,
  ];
  for (const p of patterns) {
    const m = title.match(p);
    if (m?.[1]) {
      const n = parseInt(m[1], 10);
      if (n >= 1 && n <= 1500) return n;
    }
  }
  return fallbackIdx;
}

async function fetchPlaylistEpisodes(playlistId) {
  try {
    const res = await fetch(`https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`, {
      headers: HEADERS,
    });
    if (!res.ok) return null;
    const html = await res.text();
    const data = extractYtInitialData(html);
    if (!data) return null;

    const rawVideos = collectVideosFromData(data);
    if (!rawVideos.length) return null;

    const eps = [];
    const seenEp = new Set();
    const seenVid = new Set();
    let seq = 0;

    for (const v of rawVideos) {
      if (seenVid.has(v.videoId)) continue;
      seenVid.add(v.videoId);
      // Require full-episode runtime (>= 8 minutes = 480s) when duration is known
      if (v.durationSec && v.durationSec < 480) continue;

      seq += 1;
      const epNum = parseEpisodeNumber(v.title, seq);
      if (!epNum || seenEp.has(epNum)) continue;
      seenEp.add(epNum);

      eps.push({
        number: epNum,
        videoId: v.videoId,
        title: v.title
          .replace(/\s*[\[\(【][^\]\)】]*(?:Muse|Ani-One|Eng(?:lish)? Sub|Eng(?:lish)? Dub|Hindi Dub|Sub)[^\]\)】]*[\]\)】]/gi, '')
          .trim(),
        durationSec: v.durationSec || 1440,
      });
    }

    eps.sort((a, b) => a.number - b.number);
    return eps.length >= 6 ? eps : null;
  } catch {
    return null;
  }
}

async function discoverChannelPlaylists(handle, providerName, defaultLang) {
  try {
    const res = await fetch(`https://www.youtube.com/${handle}/playlists`, { headers: HEADERS });
    if (!res.ok) return [];
    const html = await res.text();
    const data = extractYtInitialData(html);
    if (!data) return [];
    const raw = collectChannelPlaylists(data);
    const seen = new Set();
    return raw
      .filter((p) => {
        if (seen.has(p.playlistId)) return false;
        seen.add(p.playlistId);
        if (/ULTRA|Members|PV|Trailer|Shorts|Highlights|Clip|Chinese|Thai|Bahasa|Vietnamese|Indonesia|Tagalog|Malay|Tamil|Telugu|Marathon|Live/i.test(p.title)) {
          return false;
        }
        return true;
      })
      .map((p) => {
        let lang = defaultLang;
        let label = defaultLang === 'hi' ? 'Hindi Dub' : 'Japanese';
        if (/Hindi/i.test(p.title)) {
          lang = 'hi';
          label = 'Hindi Dub';
        } else if (/English Dub|Eng Dub/i.test(p.title)) {
          lang = 'en';
          label = 'English Dub';
        } else if (/English Sub|Eng Sub/i.test(p.title)) {
          lang = 'ja';
          label = 'Japanese';
        }
        const cleanName = p.title
          .replace(/\[.*?\]|\(.*?\)|【.*?】/g, '')
          .replace(/\b(English Sub|Eng Sub|English Dub|Eng Dub|Hindi Dub|Hindi|Full Episodes?|Official|Muse Asia|Muse India|Ani-One Asia|Uploads?)\b/gi, '')
          .replace(/[-|–:]+$/g, '')
          .replace(/\s{2,}/g, ' ')
          .trim();
        return { ...p, cleanName, lang, label, provider: providerName };
      })
      .filter((p) => p.cleanName.length >= 3);
  } catch {
    return [];
  }
}

const ANILIST_BY_IDS = `
query FreeShows($ids: [Int]) {
  Page(page: 1, perPage: 50) {
    media(id_in: $ids, type: ANIME) {
      id idMal
      title { romaji english native }
      coverImage { extraLarge large color }
      bannerImage
      averageScore popularity episodes duration format status season seasonYear
      startDate { year month day }
      genres
      description(asHtml: false)
      studios(isMain: true) { nodes { name } }
      trailer { id site }
    }
  }
}
`;

const ANILIST_SEARCH_ONE = `
query SearchOne($search: String) {
  Media(search: $search, type: ANIME, isAdult: false, sort: POPULARITY_DESC) {
    id idMal
    title { romaji english native }
    coverImage { extraLarge large color }
    bannerImage
    averageScore popularity episodes duration format status season seasonYear
    startDate { year month day }
    genres
    description(asHtml: false)
    studios(isMain: true) { nodes { name } }
    trailer { id site }
  }
}
`;

async function queryAniList(query, variables) {
  const res = await fetch('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) return null;
  const json = await res.json();
  return json.data || null;
}

function cleanDesc(t) {
  return (t || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').trim();
}

function slugify(s, id) {
  return `${(s || 'anime').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)}-${id}`;
}

function normalizeAniList(m) {
  const title = m.title?.english || m.title?.romaji || 'Untitled';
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
    episodes: m.episodes || null,
    duration: m.duration || 24,
    format: m.format || 'TV',
    status: m.status || 'FINISHED',
    season: m.season || null,
    year: m.seasonYear || m.startDate?.year || null,
    genres: m.genres || [],
    studio: m.studios?.nodes?.[0]?.name || 'Unknown Studio',
    description: cleanDesc(m.description),
    trailer: m.trailer?.site === 'youtube' && m.trailer?.id ? { site: 'youtube', id: m.trailer.id } : null,
  };
}

async function main() {
  console.log('1) Extracting exact episode IDs from curated iconic official playlists...');
  const showsMap = new Map();

  const seedIds = SEED_SHOWS.map((s) => s.id);
  const seedData = await queryAniList(ANILIST_BY_IDS, { ids: seedIds });
  const mediaById = new Map((seedData?.Page?.media || []).map((m) => [m.id, m]));

  for (const show of SEED_SHOWS) {
    const m = mediaById.get(show.id);
    if (!m) continue;
    const validTracks = new Map();

    for (const t of show.tracks) {
      const eps = await fetchPlaylistEpisodes(t.playlistId);
      if (eps && eps.length >= 6) {
        validTracks.set(t.lang, {
          lang: t.lang,
          label: t.label,
          subIncluded: t.lang === 'ja',
          playlistId: t.playlistId,
          episodes: eps,
        });
        console.log(`  [OK] ${m.title.english || m.title.romaji} (${t.label}): ${eps.length} full eps`);
      }
    }

    if (validTracks.size > 0) {
      showsMap.set(show.id, {
        meta: normalizeAniList(m),
        provider: show.provider,
        tracksByLang: validTracks,
      });
    }
  }

  console.log('\n2) Discovering additional live official playlists from @MuseAsia, @MuseIndiaChannel & @AniOneAsia...');
  const [museAsiaDisc, museIndiaDisc, aniOneDisc] = await Promise.all([
    discoverChannelPlaylists('@MuseAsia', 'Muse Asia', 'ja'),
    discoverChannelPlaylists('@MuseIndiaChannel', 'Muse India', 'hi'),
    discoverChannelPlaylists('@AniOneAsia', 'Ani-One Asia', 'ja'),
  ]);
  const discovered = [...museAsiaDisc.slice(0, 34), ...museIndiaDisc.slice(0, 24), ...aniOneDisc.slice(0, 18)];
  console.log(`  Found ${discovered.length} candidate playlists. Checking live episodes...`);

  const usedPlaylistIds = new Set(SEED_SHOWS.flatMap((s) => s.tracks.map((t) => t.playlistId)));

  for (const cand of discovered) {
    if (showsMap.size >= 45) break;
    if (usedPlaylistIds.has(cand.playlistId)) continue;
    usedPlaylistIds.add(cand.playlistId);

    const eps = await fetchPlaylistEpisodes(cand.playlistId);
    if (!eps || eps.length < 6) continue;

    const found = await queryAniList(ANILIST_SEARCH_ONE, { search: cand.cleanName });
    const m = found?.Media;
    if (!m) continue;
    await new Promise((r) => setTimeout(r, 650));

    if (showsMap.has(m.id)) {
      const existing = showsMap.get(m.id);
      if (!existing.tracksByLang.has(cand.lang)) {
        existing.tracksByLang.set(cand.lang, {
          lang: cand.lang,
          label: cand.label,
          subIncluded: cand.lang === 'ja',
          playlistId: cand.playlistId,
          episodes: eps,
        });
        if (!existing.provider.includes(cand.provider)) existing.provider += ` / ${cand.provider}`;
        console.log(`  [MERGED] ${existing.meta.title} + ${cand.label} (${eps.length} eps)`);
      }
    } else {
      const tracks = new Map();
      tracks.set(cand.lang, {
        lang: cand.lang,
        label: cand.label,
        subIncluded: cand.lang === 'ja',
        playlistId: cand.playlistId,
        episodes: eps,
      });
      showsMap.set(m.id, {
        meta: normalizeAniList(m),
        provider: cand.provider,
        tracksByLang: tracks,
      });
      console.log(`  [ADDED] ${m.title.english || m.title.romaji} (${cand.label}): ${eps.length} full eps`);
    }
  }

  await fs.mkdir(EP_DIR, { recursive: true });
  const existingFiles = await fs.readdir(EP_DIR);
  for (const file of existingFiles) {
    if (file.endsWith('.json') && file !== 'index.json') {
      await fs.unlink(path.join(EP_DIR, file));
    }
  }

  const ordered = Array.from(showsMap.values()).sort((a, b) => {
    const multiDiff = b.tracksByLang.size - a.tracksByLang.size;
    if (multiDiff !== 0) return multiDiff;
    return (b.meta.popularity || 0) - (a.meta.popularity || 0);
  });

  const libraryItems = [];
  const availableIds = [];
  let totalEpisodeCount = 0;

  for (const entry of ordered) {
    const langOrder = ['ja', 'en', 'hi'];
    const audioTracks = langOrder
      .filter((l) => entry.tracksByLang.has(l))
      .map((l) => entry.tracksByLang.get(l));

    const maxEps = Math.max(...audioTracks.map((t) => t.episodes.length));
    totalEpisodeCount += maxEps;

    libraryItems.push({
      ...entry.meta,
      episodes: maxEps,
      freeFull: true,
      audioBadges: audioTracks.map((t) => t.lang.toUpperCase()),
      provider: `${entry.provider} (Official)`,
    });
    availableIds.push(entry.meta.id);

    const manifest = {
      id: entry.meta.id,
      title: entry.meta.title,
      provider: `${entry.provider} (Official)`,
      totalEpisodes: maxEps,
      audioTracks: audioTracks.map((t) => ({
        lang: t.lang,
        label: t.label,
        subIncluded: t.subIncluded,
        type: 'youtube-episodes',
        playlistId: t.playlistId,
        episodes: t.episodes,
      })),
      episodes: [],
    };
    await fs.writeFile(path.join(EP_DIR, `${entry.meta.id}.json`), JSON.stringify(manifest, null, 2), 'utf8');
  }

  await fs.writeFile(
    path.join(EP_DIR, 'index.json'),
    JSON.stringify({ updatedAt: new Date().toISOString(), available: availableIds }, null, 2),
    'utf8'
  );
  await fs.writeFile(
    path.join(DATA_DIR, 'free-library.json'),
    JSON.stringify({ updatedAt: new Date().toISOString(), count: libraryItems.length, totalEpisodes: totalEpisodeCount, items: libraryItems }, null, 2),
    'utf8'
  );

  console.log(`\nDONE! Verified ${libraryItems.length} FULL-SERIES official free anime (${totalEpisodeCount}+ direct full episodes)!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
