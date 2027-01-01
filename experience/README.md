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

## Interaction (v3)

- **Orbit** — drag the scene (mouse or touch) to rotate the diorama with inertia; pitch is clamped so the horizon never breaks.
- **Zoom** — mouse wheel or two-finger pinch dollies the camera. Settings are mirrored into `body.dataset.camYaw / camPitch / camDist` for smoke tests.
- **Click to poke** — every click or tap lands a stardust burst and a world-specific reaction:
  - Maple — click the tree to shake it: the canopy wobbles and a pool of 28 maple leaves bursts out and falls.
  - New Year / Spring Festival / National Day — click the sky to fire a user burst on top of the autonomous rocket show. **Hold for ~0.9s before releasing** to charge a heavier shell (×1.0 → ×2.4): a conic charging ring follows the pointer, charged shells fire more sparks, add a second layered burst and report `body.dataset.burstPower`. Consecutive user shells cycle a five-tone palette (gold, amber, red, teal, violet) so a salvo reads as different flowers.
  - Christmas — click the tree for a snow shower; click one of the three wrapped gifts to pop it with a chime, sparkle burst and bounce.
  - Lantern / Dragon Boat / Mid-Autumn — click the water for expanding ripples (Dragon Boat also bounces on the waves).
  - May Day — click to spin the gear train faster for a moment.
- **Procedural sound** — the whole soundscape is synthesized in WebAudio (`audio.mjs`): rocket whistles, multi-stage explosions with stereo panning and a crackle tail, leaf and snow rushes, water ripples, gear ratchets, gift chimes, card open/close tones and world-switch whooshes. Audio only starts after the first real gesture, and the `SOUND ON / SOUND OFF` button in the top bar mutes it with the choice persisted in `localStorage`.
- **Cursor trail** — pointer movement emits warm stardust along the view plane.
- **Works constellation** — seven featured projects orbit a central star, scaled up and spaced out for mobile so the hint pill no longer overlaps the lowest stars. Hovering a star reveals its name and tagline; clicking opens a project card (summary, four facts, live demo / source / issues links). The card has `← PREV / NEXT →` buttons with a `1 / 7` counter; ←/→ steps through projects while the card is open, Escape or clicking the backdrop closes it.
- **Keyboard** — ←/→ cycles worlds (or steps project cards while one is open), Escape closes the card.

All project-card content lives in `works-data.mjs` and is unit-tested against the profile README links.

## Runtime design

- Three.js ES module loaded from jsDelivr (`0.180.0`); no model or texture downloads are required.
- Geometry and textures are generated locally (gradient sky-dome shader, radial glow sprite, spark DataTexture, five-lobed maple-leaf canvas texture); scene resources are disposed when switching worlds.
- Instancing keeps dense scenes cheap: maple leaf canopy, New Year buildings/windows, Christmas bulbs, far horizon silhouette.
- Additive glow sprites stand in for a bloom pass so mobile GPUs stay fast without post-processing.
- Particle counts and device pixel ratio are bounded; the frame clock is capped at ~45 fps.
- Reduced-motion preference is respected; a static fallback is shown if WebGL initialization fails.
- Visibility changes suspend rendering while the page is hidden.

## Tests

```bash
node --test scripts/experience.test.mjs scripts/fireworks.test.mjs
PW_CHANNEL=msedge node scripts/experience-smoke.mjs   # local Edge; CI uses bundled Chromium
```

`experience-smoke.mjs` boots all ten worlds at desktop (1440×900) and mobile (390×844), saves 20 screenshots and exercises the desktop interactions: orbit drag, wheel zoom, click-to-firework, sound unlock after the first gesture, hold-to-charge firework (ring + `burstPower`), sound mute/unmute toggle, maple tree shake, Christmas gift pop, works-star hover, project-card open, next-project button, previous-project ArrowLeft and Escape close.

## Deployment

This directory is a static site deployed to GitHub Pages by `.github/workflows/deploy-experience.yml`. The README hero banner remains a GitHub-compatible static preview; GitHub does not execute this page's JavaScript inside README content.

## Known limitations

- Lunar festival auto-detection uses the browser's Chinese calendar implementation. Verify against an authoritative lunar calendar table if exact-date guarantees matter.
- This is a procedural 3D scene, not a photorealistic asset pack.
- External module delivery depends on jsDelivr availability; the HTML has a reduced-mode fallback, but production could self-host a pinned Three.js build.
- Visual smoke screenshots are stored as workflow artifacts and expire after 14 days.
