# HongMaple Seasonal Worlds

An independently rendered, interactive Three.js experience for the HongMaple GitHub profile.

## Run locally

Serve this directory over HTTP (ES modules do not run reliably from `file://`):

```bash
npx serve experience
```

Open the local URL in a WebGL2-capable browser.

## Worlds

The experience includes a permanent Maple signature world and eight distinct festival worlds: New Year, Christmas, Spring Festival, Lantern Festival, May Day, Dragon Boat, Mid-Autumn and National Day. Users can select a world manually or return to automatic China Standard Time selection.

## Runtime design

- Three.js ES module loaded from jsDelivr; no model or texture downloads are required.
- Geometry is generated locally; scene resources are disposed when switching worlds.
- Particle counts and device pixel ratio are bounded.
- Reduced-motion preference is respected; a static fallback is shown if WebGL initialization fails.
- Visibility changes suspend rendering while the page is hidden.

## Deployment

This directory is a static site. It can be deployed to GitHub Pages or the existing personal-site hosting pipeline. The repository's Pages deployment target must be enabled/configured before a public URL can be promised. The README image remains a GitHub-compatible static preview; GitHub does not execute this page's JavaScript inside README content.

## Known limitations of this first implementation

- Lunar festival auto-detection uses the browser's Chinese calendar implementation. It must be cross-checked against an authoritative lunar calendar table before production date guarantees.
- This is a procedural 3D scene, not a photorealistic asset pack. Festival props are generated from geometry, with distinct composition and motion. Further art-direction and device testing are required before calling it final.
- External module delivery depends on jsDelivr availability. The HTML has a reduced-mode fallback, but production should consider self-hosting a pinned Three.js build.
