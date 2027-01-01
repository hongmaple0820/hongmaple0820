# HongMaple Seasonal Worlds

An independently rendered, interactive Three.js experience for the HongMaple GitHub profile.

## Run locally

Serve this directory over HTTP (ES modules do not run reliably from `file://`):

```bash
npx serve experience
```

Open the local URL in a WebGL2-capable browser.

## Worlds

The experience includes a permanent Maple signature world, eight distinct festival worlds (New Year, Christmas, Spring Festival, Lantern Festival, May Day, Dragon Boat, Mid-Autumn, National Day) and a tenth **WORKS** constellation. The `WORKS` world can be opened from the top-right `✦ WORKS` button or `?theme=works`; the seasonal dock keeps manual selection and an `AUTO` mode driven by China Standard Time.

## Interaction (v4)

- **Language** — `?lang=zh|en` or the top-bar `EN / 中文` toggle re-renders every heading, description, countdown label, dock button, hint, footer status, project card, tooltip and the document title. `document.documentElement.lang` switches between `zh-CN` and `en`, and Chinese display type uses a high-contrast Songti stack to match hongmaple.top.
- **Boot + scene transitions** — a branded boot overlay (`正在点亮 3D 世界…`) fades out after the first rendered frame, and world switches cross-fade through `#scene-fade` instead of snapping.
- **Cinematic stage** — every world gets a three-point rig (hemisphere bounce, warm key, back rim, cool fill), a pool of three burst point lights that flare with fireworks, drifting volumetric light beams, an additive floor sheen, and a pointer-driven wind field that nudges drifting particles. Bursts also emit an expanding shockwave ring sprite.

- **Orbit** — drag the scene (mouse or touch) to rotate the diorama with inertia; pitch is clamped so the horizon never breaks.
- **Zoom** — mouse wheel or two-finger pinch dollies the camera. Settings are mirrored into `body.dataset.camYaw / camPitch / camDist` for smoke tests.
- **Click to poke** — every click or tap lands a stardust burst and a world-specific reaction:
  - Maple — click the tree to shake it: the canopy wobbles and a pool of 28 maple leaves bursts out and falls.
  - New Year / Spring Festival / National Day — click the sky to fire a user burst on top of the autonomous rocket show. **Hold for ~0.9s before releasing** to charge a heavier shell (×1.0 → ×2.4): a conic charging ring follows the pointer, charged shells fire more sparks, add a second layered burst and report `body.dataset.burstPower`. Consecutive user shells cycle a five-tone palette (gold, amber, red, teal, violet) so a salvo reads as different flowers.
  - Christmas — click the tree for a snow shower; click one of the three wrapped gifts to pop it with a chime, sparkle burst and bounce.
  - Lantern / Dragon Boat / Mid-Autumn — click the water for expanding ripples (Dragon Boat also bounces on the waves).
  - May Day — click to spin the gear train faster for a moment.
- **Procedural sound** — the whole soundscape is synthesized in WebAudio (`audio.mjs`): rocket whistles, multi-stage explosions with stereo panning and a crackle tail, leaf and snow rushes, water ripples, gear ratchets, gift chimes, card open/close tones and world-switch whooshes. Audio only starts after the first real gesture, and the `音效 开 / 音效 关` (`SOUND ON / SOUND OFF`) button in the top bar mutes it with the choice persisted in `localStorage`.
- **Cursor trail** — pointer movement emits warm stardust along the view plane.
- **Works constellation** — seven featured projects orbit a central star, scaled up and spaced out for mobile so the hint pill no longer overlaps the lowest stars. Hovering a star reveals its name and tagline; clicking opens a project card (summary, four facts, live demo / source / issues links). The card has `← PREV / NEXT →` buttons with a `1 / 7` counter; ←/→ steps through projects while the card is open, Escape or clicking the backdrop closes it.
- **Keyboard** — ←/→ cycles worlds (or steps project cards while one is open), Escape closes the card.

All project-card content lives in `works-data.mjs` and is unit-tested against the profile README links.

## Runtime design

- Three.js `0.180.0` is **self-hosted** under `vendor/` (`three.module.min.js` + `three.core.min.js`) through an import map; no CDN, font or model request is made, so the 3D scene boots even where jsDelivr or Google Fonts are unreachable.
- Geometry and textures are generated locally (gradient sky-dome shader, radial glow sprite, spark DataTexture, five-lobed maple-leaf canvas texture, volumetric beam curtain, shockwave ring, floor sheen); scene resources are disposed when switching worlds.
- Instancing keeps dense scenes cheap: maple leaf canopy, New Year buildings/windows, Christmas bulbs, far horizon silhouette.
- Additive glow sprites stand in for a bloom pass so mobile GPUs stay fast without post-processing.
- Particle counts and device pixel ratio are bounded (2× on desktop, 1.5× on mobile); the frame clock is capped at ~45 fps.
- Reduced-motion preference is respected; a static fallback is shown if WebGL initialization fails.
- Visibility changes suspend rendering while the page is hidden.

## Tests

```bash
node --test scripts/experience.test.mjs scripts/fireworks.test.mjs
PW_CHANNEL=msedge node scripts/experience-smoke.mjs   # local Edge; CI uses bundled Chromium
```

`experience-smoke.mjs` boots all ten worlds at desktop (1440×900) and mobile (390×844), waits for the boot overlay to dismiss, asserts Chinese is the default language, checks the footer is rendered in Chinese, verifies the self-hosted Three.js module is loaded with zero external CDN requests, saves 20 screenshots, and exercises the desktop interactions: orbit drag, wheel zoom, click-to-firework, sound unlock after the first gesture, hold-to-charge firework (ring + `burstPower`), sound mute/unmute toggle, maple tree shake, Christmas gift pop, works-star hover, project-card open, next-project button, previous-project ArrowLeft, Escape close and the `EN → 中文` language round-trip.

## Deployment

This directory is a static site deployed to GitHub Pages by `.github/workflows/deploy-experience.yml` (site root: `https://hongmaple0820.github.io/hongmaple0820/`). GitHub does not execute this page's JavaScript inside README content; the README shows generated, self-contained animated SVG art (seasonal banner, nine portal cards, contribution city, orbital footer) that links into this experience with `?theme=...&lang=zh`.

## Known limitations

- Lunar festival auto-detection uses the browser's Chinese calendar implementation. Verify against an authoritative lunar calendar table if exact-date guarantees matter.
- This is a procedural 3D scene, not a photorealistic asset pack.
- Three.js is vendored locally; upgrading it means replacing both `vendor/three.module.min.js` and `vendor/three.core.min.js` together (the module build imports the core chunk by relative path).
- Visual smoke screenshots are stored as workflow artifacts and expire after 14 days.
