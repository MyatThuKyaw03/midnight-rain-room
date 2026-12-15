# Midnight Rain Room

A cozy, atmospheric single-page interactive web app built with **React**, **Vite**, and **Tailwind CSS**, hosted on **Cloudflare Workers**.

## Features

- **100vh Illustrated Bedroom (Rainy Night & Winter Snow):** Toggle seamlessly between *Rainy Night* (multi-depth falling rain, clinging/sliding raindrops, distant lightning) and *Winter Snow* (multi-depth swaying snowflakes, frosted glass corners, windowsill snowdrifts, silver-blue moonlight, richer tea steam, and winter pet blanket accent), alongside a flickering corner fireplace, clickable pale-yellow bedside lamp, steaming mug of tea, and gently breathing sleeping dog & cat.
- **Vintage Mantelpiece Myanmar FM Radio:** Retro walnut tabletop radio sitting above the fireplace with a glowing backlit warm-amber analog dial and animated tuning needle, streaming live HTTPS Myanmar FM stations via the Radio Browser API + built-in fallback presets (*Padamyar FM*, *Cherry FM*, *Mandalay FM*), custom stream URL support, analog tuning static, automatic TV mute balancing, and graceful weak-signal recovery.
- **Playable YouTube TV (`NOCTURNE · 24`):** Integrated YouTube IFrame Player API with 5 curated late-night moods (*Cozy Vlogs*, *Slow Night Walks*, *Rainy Jazz & Lo-Fi*, *Sleepy Stories & Essays*, *Late-Night Comfort Food*), custom YouTube video/playlist URL input, optional CRT scanlines, channel static burst, nostalgic CRT power-off collapse animation, and graceful `Signal Lost` error recovery.
- **Procedural Web Audio Engine:** 100% Web Audio API synthesis (zero external `.mp3` files) crossfading cleanly between rain-on-glass + distant thunder and soft winter night wind + window gusts, plus fireplace crackle, warm analog radio tuning static, and tactile micro-UI sounds.
- **Sleep Timer & Shareable Vibes:** Gradual drift-off fade timer (15m / 30m / 60m + 10s demo) fading lamp, room lighting, ambient audio, radio, and TV; auto-hiding frosted-glass dock, Zen mode (`H`), Radio tuner (`R`), and one-click shareable URL state (`?v=&mood=&season=&rain=&fire=&lamp=&dim=&radio=&station=`).

## Local Development

```bash
npm install
npm run dev
```

## Build & Deploy to Cloudflare Workers

```bash
npm run build
npm run deploy
```

> Make sure you are signed in to Cloudflare (`npx cf auth login`) or have connected this GitHub repository to **Cloudflare Workers Builds** in the Cloudflare Dashboard.
