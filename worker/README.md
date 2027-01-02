# HongMaple Studio Edge Worker (`blog-api.hongmaple.top`)

Free-tier Cloudflare Worker powering the **NetEase Cloud Music Edge Proxy (`/api/music/*`)** for `https://blog.hongmaple.top`:

- `GET /api/health` — Edge worker health status.
- `GET /api/music/playlist?id=<playlistId>` — Edge cached 10 min; normalizes tracks + VIP 30s trial flags + automatic Meting fallback.
- `GET /api/music/search?q=<keyword>&limit=12` — Edge cached 5 min; enables full-catalog search directly from the static site without CORS blocks.
- `GET /api/music/song?id=<songId>` — Edge cached 5 min; resolves playable stream URL + trial metadata.
- `GET /api/music/lyric?id=<songId>` — Edge cached 60 min; returns synced LRC & translated lyrics.

> Site visit telemetry uses cookieless dual-source counters (`Vercount` for PV/UV + first-party multi-site Worker `stats.hongmaple.top?site=blog` for live online presence and today UV).

## Deploy Commands

```bash
cd worker
npx wrangler login
npx wrangler deploy
```

Custom domain `blog-api.hongmaple.top` (3rd-level subdomain, natively covered by Cloudflare Free Universal SSL `*.hongmaple.top`) is declared directly in `wrangler.toml`.
