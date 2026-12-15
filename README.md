# Midnight Rain Room

A cozy, atmospheric single-page interactive web app built with **React**, **Vite**, and **Tailwind CSS**, hosted on **Cloudflare Workers**.

## Features

- **100vh Illustrated Rainy Bedroom:** Multi-depth HTML5 Canvas rainfall & sliding windowpane raindrops, flickering corner fireplace with rising embers, clickable pale-yellow bedside lamp (*Soft Glow / Dim Nightlight / Off*), steaming mug of tea, and gently breathing sleeping dog & cat with cozy petting Easter eggs.
- **Playable YouTube TV (`NOCTURNE · 24`):** Integrated YouTube IFrame Player API with 5 curated late-night moods (*Cozy Vlogs*, *Slow Night Walks*, *Rainy Jazz & Lo-Fi*, *Sleepy Stories & Essays*, *Late-Night Comfort Food*), custom YouTube video/playlist URL input, optional CRT scanlines, channel static burst, nostalgic CRT power-off collapse animation, and graceful `Signal Lost` error recovery.
- **Procedural Web Audio Engine:** 100% Web Audio API synthesis (zero external `.mp3` files) for layered rain on glass, fireplace crackle, distant rolling thunder synced to lightning flickers, and tactile micro-UI sounds.
- **Sleep Timer & Shareable Vibes:** Gradual drift-off fade timer (15m / 30m / 60m + 10s demo), auto-hiding frosted-glass dock, Zen mode (`H`), and one-click shareable URL state (`?v=&mood=&rain=&fire=&lamp=&dim=`).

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
