// Mula Anime — Dynamic XML Sitemap Generator
// Generates sitemap.xml with homepage + official free full-series watch pages + featured anime pages.
// Run locally: node scripts/generate-sitemap.mjs

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_URL = 'https://ahnaftahmidseason.github.io/Mula-Anime';
const OUT_FILE = path.join(ROOT, 'sitemap.xml');

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function readJsonSafe(relPath) {
  try {
    const raw = await fs.readFile(path.join(ROOT, relPath), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = [];
  const seen = new Set();

  const addUrl = (loc, changefreq, priority, lastmod = today) => {
    if (seen.has(loc)) return;
    seen.add(loc);
    urls.push({ loc, changefreq, priority, lastmod });
  };

  // Primary Homepage (highest priority for "Mula Anime" brand ranking)
  addUrl(`${SITE_URL}/`, 'daily', '1.0');

  // Official Free Full-Series Watch Pages (high-value direct watch pages)
  const freeLib = await readJsonSafe('data/free-library.json');
  for (const item of freeLib?.items || []) {
    if (!item?.id) continue;
    addUrl(`${SITE_URL}/player.html?id=${encodeURIComponent(item.id)}&ep=1`, 'weekly', '0.85');
  }

  // Featured Multi-Era Anime from catalog.json (Trending, Latest, Hidden Gems, Obscure, Classics, Movies, OVAs)
  const catalog = await readJsonSafe('data/catalog.json');
  const pools = ['trending', 'latest', 'topRated', 'hiddenGems', 'obscure', 'classics', 'movies', 'ovas'];
  let addedCatalog = 0;
  for (const pool of pools) {
    for (const item of catalog?.[pool] || []) {
      if (!item?.id || addedCatalog >= 100) continue;
      const loc = `${SITE_URL}/player.html?id=${encodeURIComponent(item.id)}&ep=1`;
      if (!seen.has(loc)) {
        addUrl(loc, 'weekly', '0.7');
        addedCatalog += 1;
      }
    }
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    ),
    '</urlset>',
    '',
  ].join('\n');

  await fs.writeFile(OUT_FILE, xml, 'utf8');
  console.log(`Generated ${OUT_FILE} with ${urls.length} URLs (lastmod: ${today})`);
}

main().catch((err) => {
  console.error('Sitemap generation failed:', err.message);
  process.exit(1);
});
