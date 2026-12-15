import { useEffect, useRef } from 'react'

const INTENSITY_CONFIG = {
  light: {
    farCount: 38,
    nearCount: 24,
    speedMin: 4.5,
    speedMax: 7.5,
    streakOpacity: 0.24,
    glassDrops: 26,
    slideChance: 0.0025,
    mistAmount: 0.08,
  },
  steady: {
    farCount: 75,
    nearCount: 48,
    speedMin: 6.5,
    speedMax: 11.5,
    streakOpacity: 0.34,
    glassDrops: 48,
    slideChance: 0.006,
    mistAmount: 0.16,
  },
  heavy: {
    farCount: 130,
    nearCount: 82,
    speedMin: 9.5,
    speedMax: 16.5,
    streakOpacity: 0.45,
    glassDrops: 76,
    slideChance: 0.013,
    mistAmount: 0.28,
  },
}

const CITY_BOKEH = [
  { x: 14, y: 74, r: 9, color: 'rgba(236, 220, 178, 0.26)', delay: '0s' },
  { x: 24, y: 69, r: 6, color: 'rgba(182, 200, 228, 0.24)', delay: '1.8s' },
  { x: 37, y: 78, r: 11, color: 'rgba(222, 204, 170, 0.2)', delay: '3.2s' },
  { x: 52, y: 72, r: 7, color: 'rgba(176, 188, 226, 0.26)', delay: '0.9s' },
  { x: 64, y: 80, r: 10, color: 'rgba(232, 214, 172, 0.22)', delay: '2.5s' },
  { x: 76, y: 71, r: 6, color: 'rgba(196, 186, 224, 0.24)', delay: '4.1s' },
  { x: 86, y: 76, r: 8, color: 'rgba(226, 210, 174, 0.2)', delay: '1.3s' },
  { x: 44, y: 86, r: 13, color: 'rgba(164, 188, 220, 0.16)', delay: '2.9s' },
]

export default function RainWindow({
  rainLevel = 'steady',
  lightningFlash = 0,
  onCycleRain,
  className = '',
}) {
  const canvasRef = useRef(null)
  const rainLevelRef = useRef(rainLevel)
  const lightningRef = useRef(lightningFlash)

  useEffect(() => {
    rainLevelRef.current = rainLevel
  }, [rainLevel])

  useEffect(() => {
    lightningRef.current = lightningFlash
  }, [lightningFlash])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId = null
    let width = 0
    let height = 0
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    const farStreaks = []
    const nearStreaks = []
    const glassDrops = []
    const microBeads = []
    const trails = []

    // Internal gentle ambient distant flicker during heavy downpour
    let localFlash = 0
    let nextAutoFlashAt = performance.now() + 9000 + Math.random() * 14000

    function makeStreak(isNear, w, h, cfg) {
      return {
        x: Math.random() * (w + 90) - 45,
        y: Math.random() * h,
        len: isNear
          ? 16 + Math.random() * 26
          : 9 + Math.random() * 14,
        speed:
          cfg.speedMin +
          Math.random() * (cfg.speedMax - cfg.speedMin) * (isNear ? 1.15 : 0.65),
        wind: isNear ? -1.9 - Math.random() * 0.9 : -1.0 - Math.random() * 0.5,
        alpha: isNear
          ? cfg.streakOpacity * (0.65 + Math.random() * 0.5)
          : cfg.streakOpacity * (0.28 + Math.random() * 0.35),
        width: isNear ? 1.05 + Math.random() * 0.55 : 0.65,
      }
    }

    function makeGlassDrop(w, h, startTop = false) {
      const r = 1.6 + Math.random() * 3.1
      return {
        x: 6 + Math.random() * Math.max(10, w - 12),
        y: startTop ? Math.random() * (h * 0.22) : Math.random() * h,
        r,
        sliding: false,
        vy: 0,
        vx: 0,
        wobblePhase: Math.random() * Math.PI * 2,
        opacity: 0.34 + Math.random() * 0.38,
        age: Math.random() * 200,
      }
    }

    function syncCounts() {
      const cfg = INTENSITY_CONFIG[rainLevelRef.current] || INTENSITY_CONFIG.steady
      while (farStreaks.length < cfg.farCount) {
        farStreaks.push(makeStreak(false, width, height, cfg))
      }
      if (farStreaks.length > cfg.farCount) {
        farStreaks.length = cfg.farCount
      }

      while (nearStreaks.length < cfg.nearCount) {
        nearStreaks.push(makeStreak(true, width, height, cfg))
      }
      if (nearStreaks.length > cfg.nearCount) {
        nearStreaks.length = cfg.nearCount
      }

      while (glassDrops.length < cfg.glassDrops) {
        glassDrops.push(makeGlassDrop(width, height, false))
      }
      if (glassDrops.length > cfg.glassDrops) {
        glassDrops.length = cfg.glassDrops
      }
    }

    function resize() {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Seed subtle static window condensation micro-beads near perimeter
      microBeads.length = 0
      for (let i = 0; i < 65; i++) {
        const edgeBias = Math.random() < 0.55
        const x = edgeBias
          ? Math.random() < 0.5
            ? Math.random() * width * 0.22
            : width - Math.random() * width * 0.22
          : Math.random() * width
        microBeads.push({
          x,
          y: Math.random() * height,
          r: 0.65 + Math.random() * 1.25,
          a: 0.14 + Math.random() * 0.22,
        })
      }
      syncCounts()
    }

    resize()
    const resizeObserver = new ResizeObserver(() => resize())
    resizeObserver.observe(canvas)

    let lastTime = performance.now()

    function render(now) {
      const dt = Math.min((now - lastTime) / 16.667, 2.2)
      lastTime = now

      const level = rainLevelRef.current
      const cfg = INTENSITY_CONFIG[level] || INTENSITY_CONFIG.steady
      syncCounts()

      ctx.clearRect(0, 0, width, height)

      // Subtle distant lightning flicker when in Heavy Downpour
      if (level === 'heavy') {
        if (now >= nextAutoFlashAt) {
          localFlash = 0.28 + Math.random() * 0.22
          nextAutoFlashAt = now + 9500 + Math.random() * 17000
        }
      }
      if (localFlash > 0.005) {
        localFlash *= Math.pow(0.86, dt)
      } else {
        localFlash = 0
      }

      const combinedFlash = Math.min(0.45, localFlash + lightningRef.current * 0.42)
      if (combinedFlash > 0.01) {
        const flashGrad = ctx.createRadialGradient(
          width * 0.55,
          height * 0.18,
          10,
          width * 0.5,
          height * 0.4,
          Math.max(width, height) * 0.9
        )
        flashGrad.addColorStop(0, `rgba(214, 228, 248, ${combinedFlash})`)
        flashGrad.addColorStop(0.55, `rgba(176, 198, 232, ${combinedFlash * 0.42})`)
        flashGrad.addColorStop(1, 'rgba(140, 168, 210, 0)')
        ctx.fillStyle = flashGrad
        ctx.fillRect(0, 0, width, height)
      }

      // 1. Far slanted falling rain streaks
      ctx.lineCap = 'round'
      for (let i = 0; i < farStreaks.length; i++) {
        const s = farStreaks[i]
        s.x += s.wind * dt
        s.y += s.speed * dt
        if (s.y > height + 24 || s.x < -30) {
          s.x = Math.random() * (width + 90) - 20
          s.y = -Math.random() * 35
        }
        ctx.strokeStyle = `rgba(182, 202, 228, ${s.alpha})`
        ctx.lineWidth = s.width
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x + s.wind * 1.4, s.y + s.len)
        ctx.stroke()
      }

      // 2. Nearer rain streaks
      for (let i = 0; i < nearStreaks.length; i++) {
        const s = nearStreaks[i]
        s.x += s.wind * dt
        s.y += s.speed * dt
        if (s.y > height + 32 || s.x < -40) {
          s.x = Math.random() * (width + 110) - 25
          s.y = -Math.random() * 45
        }
        ctx.strokeStyle = `rgba(206, 222, 242, ${s.alpha})`
        ctx.lineWidth = s.width
        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(s.x + s.wind * 1.65, s.y + s.len)
        ctx.stroke()
      }

      // Subtle rain mist bouncing near bottom sill
      if (cfg.mistAmount > 0) {
        const mist = ctx.createLinearGradient(0, height - 34, 0, height)
        mist.addColorStop(0, 'rgba(182, 202, 226, 0)')
        mist.addColorStop(1, `rgba(188, 208, 232, ${cfg.mistAmount * 0.42})`)
        ctx.fillStyle = mist
        ctx.fillRect(0, height - 34, width, 34)
      }

      // 3. Faint window condensation micro-beads
      for (let i = 0; i < microBeads.length; i++) {
        const b = microBeads[i]
        ctx.fillStyle = `rgba(216, 228, 244, ${b.a})`
        ctx.beginPath()
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // 4. Evaporating wet droplet trails on the glass
      for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i]
        t.alpha -= 0.0022 * dt
        if (t.alpha <= 0.01) {
          trails.splice(i, 1)
          continue
        }
        ctx.fillStyle = `rgba(204, 220, 240, ${t.alpha})`
        ctx.beginPath()
        ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2)
        ctx.fill()
      }

      // 5. Realistic translucent glass raindrops clinging & sliding down pane
      for (let i = 0; i < glassDrops.length; i++) {
        const d = glassDrops[i]
        d.age += dt

        if (!d.sliding) {
          // Gradually gather tiny moisture
          if (d.r < 4.5 && Math.random() < cfg.slideChance * 0.45 * dt) {
            d.r += 0.09
          }
          // Begin sliding down the glass
          if (Math.random() < cfg.slideChance * (d.r / 2.6) * dt) {
            d.sliding = true
            d.vy = 0.28 + Math.random() * 0.42
          }
        } else {
          // Organic stick-slip slide down glass
          d.wobblePhase += 0.14 * dt
          d.vx = Math.sin(d.wobblePhase) * 0.18
          d.vy = Math.min(2.2, d.vy + (0.012 + (d.r - 1.5) * 0.004) * dt)
          d.x += d.vx * dt
          d.y += d.vy * dt

          // Leave subtle wet micro-trail behind sliding drop
          if (Math.random() < 0.36 && trails.length < 180) {
            trails.push({
              x: d.x + (Math.random() - 0.5) * 0.6,
              y: d.y - d.r * 0.8,
              r: Math.max(0.55, d.r * 0.32),
              alpha: 0.24,
            })
          }

          // Occasionally pause again on glass friction
          if (Math.random() < 0.014 * dt && d.r < 3.5) {
            d.sliding = false
            d.vy = 0
          }
        }

        // Respawn at upper glass once drop slides off bottom
        if (d.y > height + 10) {
          Object.assign(glassDrops[i], makeGlassDrop(width, height, true))
          continue
        }

        // Draw translucent teardrop body with soft bottom shadow & top-left highlight
        const rx = d.r * 0.86
        const ry = d.sliding ? d.r * 1.38 : d.r * 1.12

        // Soft refraction shadow under droplet
        ctx.fillStyle = `rgba(9, 15, 28, ${d.opacity * 0.52})`
        ctx.beginPath()
        ctx.ellipse(d.x + 0.5, d.y + 0.9, rx * 1.05, ry * 1.02, 0, 0, Math.PI * 2)
        ctx.fill()

        // Translucent glassy water bead
        const dropGrad = ctx.createRadialGradient(
          d.x - rx * 0.32,
          d.y - ry * 0.32,
          0.2,
          d.x,
          d.y,
          ry * 1.1
        )
        dropGrad.addColorStop(0, `rgba(235, 244, 255, ${d.opacity * 0.92})`)
        dropGrad.addColorStop(0.45, `rgba(176, 198, 224, ${d.opacity * 0.34})`)
        dropGrad.addColorStop(1, `rgba(110, 136, 174, ${d.opacity * 0.16})`)

        ctx.fillStyle = dropGrad
        ctx.beginPath()
        ctx.ellipse(d.x, d.y, rx, ry, 0, 0, Math.PI * 2)
        ctx.fill()

        // Crisp pale moonlight specular glint
        ctx.fillStyle = `rgba(244, 250, 255, ${Math.min(0.85, d.opacity + 0.22)})`
        ctx.beginPath()
        ctx.arc(d.x - rx * 0.28, d.y - ry * 0.28, Math.max(0.45, d.r * 0.24), 0, Math.PI * 2)
        ctx.fill()
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      if (animId) cancelAnimationFrame(animId)
      resizeObserver.disconnect()
    }
  }, [])

  return (
    <div className={`relative w-full h-full select-none ${className}`}>
      {/* Pale cool moonlight spilling gently through window into the bedroom */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -top-6 -bottom-36 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(ellipse 72% 62% at 46% 36%, rgba(164, 188, 222, 0.18), rgba(132, 156, 194, 0.08) 46%, rgba(12, 18, 30, 0) 76%)',
          opacity: 0.92 + lightningFlash * 0.65,
        }}
      />

      {/* Angled soft moonlight floor/wall beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] left-[12%] w-[160%] h-[135%] origin-top-left transition-opacity duration-200"
        style={{
          background:
            'linear-gradient(126deg, rgba(182, 204, 234, 0.12) 0%, rgba(154, 176, 212, 0.05) 38%, rgba(16, 24, 38, 0) 72%)',
          clipPath: 'polygon(0% 0%, 66% 4%, 100% 100%, 16% 100%)',
          opacity: 0.78 + lightningFlash * 0.9,
        }}
      />

      {/* Window Frame & Interactive Glass */}
      <div
        role="button"
        tabIndex={0}
        onClick={onCycleRain}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onCycleRain?.()
          }
        }}
        title="Rainy window — click to cycle rain intensity"
        aria-label="Rainy window — click to change rain intensity"
        className="group relative w-full h-full cursor-pointer rounded-t-[6px] p-[10px] pb-[14px] bg-gradient-to-b from-[#202736] via-[#1b2230] to-[#171d29] shadow-[0_18px_45px_rgba(4,8,16,0.72),inset_0_1px_0_rgba(196,212,235,0.12)] border border-slate-400/10 focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-100/45"
      >
        {/* Outer curtain rod */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 -left-4 -right-4 h-[4px] rounded-full bg-gradient-to-r from-[#262b38] via-[#3c4558] to-[#262b38] shadow-md"
        />

        {/* Glass recess */}
        <div className="relative w-full h-full overflow-hidden rounded-[3px] bg-[#0b1220] shadow-[inset_0_0_24px_rgba(4,8,16,0.9)]">
          {/* 1. Deep sleepy rainy night sky gradient */}
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              background:
                'linear-gradient(180deg, #0b111e 0%, #142034 45%, #1e2d44 76%, #233046 100%)',
            }}
          />

          {/* Faint pale moonlit cloud haze */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 72% 20%, rgba(196, 214, 240, 0.2), rgba(138, 162, 198, 0.06) 36%, transparent 66%)',
            }}
          />

          {/* Distant rain clouds & misty city skyline silhouettes */}
          <svg
            viewBox="0 0 320 380"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <filter id="cityBlur">
                <feGaussianBlur stdDeviation="2.6" />
              </filter>
              <filter id="bokehBlur">
                <feGaussianBlur stdDeviation="3.4" />
              </filter>
            </defs>

            {/* Distant misty hills / cloud bank */}
            <path
              d="M0 245 Q65 224 130 238 T260 228 T320 240 L320 380 L0 380 Z"
              fill="#111a2c"
              opacity="0.72"
              filter="url(#cityBlur)"
            />

            {/* Distant blurred city apartment silhouettes */}
            <g fill="#0c1322" opacity="0.88" filter="url(#cityBlur)">
              <rect x="6" y="256" width="32" height="124" />
              <rect x="42" y="232" width="28" height="148" />
              <rect x="74" y="268" width="42" height="112" />
              <rect x="120" y="242" width="34" height="138" />
              <rect x="158" y="220" width="26" height="160" />
              <rect x="188" y="258" width="46" height="122" />
              <rect x="238" y="238" width="32" height="142" />
              <rect x="274" y="262" width="46" height="118" />
            </g>

            {/* Tiny distant hazy apartment window specs */}
            <g fill="#dfd2b4" opacity="0.22" filter="url(#cityBlur)">
              <rect x="49" y="250" width="4" height="6" rx="1" />
              <rect x="57" y="264" width="4" height="5" rx="1" />
              <rect x="129" y="262" width="5" height="6" rx="1" />
              <rect x="166" y="240" width="4" height="6" rx="1" />
              <rect x="171" y="258" width="4" height="5" rx="1" />
              <rect x="247" y="258" width="5" height="6" rx="1" />
              <rect x="255" y="274" width="4" height="5" rx="1" />
            </g>

            {/* Distant blurred city street bokeh */}
            <g filter="url(#bokehBlur)">
              {CITY_BOKEH.map((b, i) => (
                <circle
                  key={i}
                  cx={(b.x / 100) * 320}
                  cy={(b.y / 100) * 380}
                  r={b.r}
                  fill={b.color}
                  className="animate-bokeh"
                  style={{ animationDelay: b.delay }}
                />
              ))}
            </g>

            {/* Soft dark silhouette of outside tree branch in top-left corner */}
            <path
              d="M-6 48 Q38 58 76 42 Q52 60 88 74 Q42 74 14 88 L-6 82 Z"
              fill="#0a101d"
              opacity="0.52"
              filter="url(#cityBlur)"
            />
          </svg>

          {/* 2. HTML5 Canvas multi-depth rain + windowpane droplets */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* 3. Subtle cool glass sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(204, 220, 242, 0.08) 0%, rgba(204, 220, 242, 0.01) 36%, transparent 60%)',
            }}
          />

          {/* 4. Classic window mullions (crisp wooden crossbars) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            {/* Vertical center mullion */}
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[7px] bg-gradient-to-r from-[#171d2a] via-[#252e40] to-[#151b27] shadow-[0_0_8px_rgba(4,8,16,0.7)]" />
            {/* Horizontal middle-upper mullion */}
            <div className="absolute left-0 right-0 top-[44%] h-[7px] bg-gradient-to-b from-[#2b3549] via-[#1c2332] to-[#121722] shadow-[0_4px_10px_rgba(4,8,16,0.65)]" />
          </div>
        </div>

        {/* Sheer pale-lavender curtains gently framing left & right edges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 -bottom-5 -left-3 w-[19%] animate-curtain-left"
          style={{
            background:
              'linear-gradient(90deg, rgba(44, 52, 72, 0.88) 0%, rgba(62, 72, 96, 0.54) 55%, rgba(92, 106, 134, 0.14) 88%, transparent 100%)',
            borderRadius: '2px 0 18px 4px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 -bottom-5 -right-3 w-[17%] animate-curtain-right"
          style={{
            background:
              'linear-gradient(270deg, rgba(40, 48, 68, 0.88) 0%, rgba(58, 68, 92, 0.5) 55%, rgba(92, 106, 134, 0.12) 88%, transparent 100%)',
            borderRadius: '0 2px 4px 18px',
          }}
        />

        {/* Deep wooden windowsill + tiny sleepy plant silhouette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[10px] -left-3 -right-3 h-[14px] rounded-[3px] bg-gradient-to-b from-[#343c4e] via-[#232836] to-[#161a24] shadow-[0_8px_18px_rgba(3,6,14,0.8)] border-t border-slate-300/15"
        >
          {/* Tiny potted succulent resting on the right edge of windowsill */}
          <svg
            viewBox="0 0 46 38"
            className="absolute -top-[33px] right-5 w-10 h-9 drop-shadow-[0_3px_6px_rgba(5,9,18,0.65)]"
          >
            {/* Tiny trailing leaves */}
            <path
              d="M23 19 C17 12, 11 11, 10 15 C14 17, 18 19, 22 21 Z"
              fill="#334549"
            />
            <path
              d="M23 19 C28 11, 35 10, 36 14 C32 16, 28 19, 24 21 Z"
              fill="#3b5054"
            />
            <path
              d="M23 19 C21 9, 25 6, 27 9 C26 13, 25 16, 23 19 Z"
              fill="#465e61"
            />
            {/* Minimal stoneware pot with moonlight rim */}
            <path
              d="M15 20 L31 20 L29 35 C29 36.2 27.8 37 26.5 37 L19.5 37 C18.2 37 17 36.2 17 35 Z"
              fill="#2b3140"
            />
            <rect x="14" y="18.5" width="18" height="3" rx="1.2" fill="#414c61" />
          </svg>
        </div>

        {/* Subtle interactive hover whisper */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 px-2.5 py-0.5 rounded-full bg-slate-950/65 backdrop-blur-sm border border-slate-200/10 text-[10px] tracking-wide text-slate-300/90 whitespace-nowrap">
          {rainLevel === 'light'
            ? 'Light Drizzle'
            : rainLevel === 'steady'
              ? 'Steady Rain'
              : 'Heavy Downpour'}
        </div>
      </div>
    </div>
  )
}
