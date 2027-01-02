# HongMaple Studio Edge Worker (`blog-api.hongmaple.top`)

Free-tier Cloudflare Worker powering two capabilities for `https://blog.hongmaple.top`:

1. **NetEase Cloud Music Edge Proxy (`/api/music/*`)**
   - `GET /api/music/playlist?id=<playlistId>` — Edge cached 10 min; normalizes tracks + VIP 30s trial flags + automatic Meting fallback.
   - `GET /api/music/search?q=<keyword>&limit=12` — Edge cached 5 min; enables full-catalog search directly from the static site without CORS blocks.
   - `GET /api/music/song?id=<songId>` — Edge cached 5 min; resolves playable stream URL + trial metadata.
   - `GET /api/music/lyric?id=<songId>` — Edge cached 60 min; returns synced LRC & translated lyrics.
2. **Umami Analytics Proxy (`/api/stats/overview?range=30d|7d`)**
   - Keeps `UMAMI_API_KEY` & `UMAMI_WEBSITE_ID` strictly on the edge (never exposed to browser bundles) with 5-minute Edge Cache.

## Deploy Commands

```bash
cd worker
npx wrangler login
npx wrangler secret put UMAMI_API_KEY
npx wrangler secret put UMAMI_WEBSITE_ID
npx wrangler deploy
```

Custom domain `blog-api.hongmaple.top` (3rd-level subdomain, natively covered by Cloudflare Free Universal SSL `*.hongmaple.top`) is declared directly in `wrangler.toml`.
