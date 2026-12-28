// ==========================================================================
// MULA ANIME — Application Configuration (Zero-Server, Zero API Key)
// ==========================================================================

export const CONFIG = {
  appName: 'Mula Anime',
  tagline: 'Fast, serverless anime discovery & cinema hub built for GitHub Pages.',
  anilistEndpoint: 'https://graphql.anilist.co',
  jikanEndpoint: 'https://api.jikan.moe/v4',
  catalogPath: './data/catalog.json',
  episodesDir: './data/episodes',
  playApiEmbed: 'https://anime.playapi.co/embed',
  playApiDefaultServer: 'megaplay',
  playApiServers: ['megaplay', 'vidstream', 'flixcloud'],
  cacheTtlMs: 20 * 60 * 1000, // 20 minutes client-side cache
  categories: [
    { id: 'Action', label: 'Action', type: 'genre' },
    { id: 'Fantasy', label: 'Fantasy', type: 'genre' },
    { id: 'Romance', label: 'Romance', type: 'genre' },
    { id: 'Sci-Fi', label: 'Sci-Fi', type: 'genre' },
    { id: 'Comedy', label: 'Comedy', type: 'genre' },
    { id: 'Supernatural', label: 'Supernatural', type: 'genre' },
    { id: 'Mystery', label: 'Mystery', type: 'genre' },
    { id: 'Movies', label: 'Movies', type: 'format', format: 'MOVIE' },
  ],
  jikanGenreMap: {
    Action: 1,
    Fantasy: 10,
    Romance: 22,
    'Sci-Fi': 24,
    Comedy: 4,
    Supernatural: 37,
    Mystery: 7,
  },
};
