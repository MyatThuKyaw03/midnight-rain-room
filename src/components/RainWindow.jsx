import { useEffect, useRef } from 'react'

const RAIN_CONFIG = {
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

const SNOW_CONFIG = {
  light: {
    farCount: 36,
    midCount: 22,
    nearCount: 8,
    vyScale: 0.55,
    windBase: -0.18,
    swayScale: 0.55,
  },
  steady: {
    farCount: 74,
    midCount: 46,
    nearCount: 16,
    vyScale: 0.85,
    windBase: -0.38,
    swayScale: 0.85,
  },
  heavy: {
    farCount: 128,
    midCount: 78,
    nearCount: 28,
    vyScale: 1.45,
    windBase: -1.15,
    swayScale: 1.35,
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
  season = 'rain', // 'rain' | 'winter'
  rainLevel = 'steady',
  lightningFlash = 0,
  windGust = 0,
  onCycleRain,
  className = '',
}) {
  const canvasRef = useRef(null)
  const seasonRef = useRef(season)
  const rainLevelRef = useRef(rainLevel)
  const lightningRef = useRef(lightningFlash)
  const windGustRef = useRef(windGust)

  useEffect(() => {
    seasonRef.current = season
  }, [season])

  useEffect(() => {
    rainLevelRef.current = rainLevel
  }, [rainLevel])

  useEffect(() => {
    lightningRef.current = lightningFlash
  }, [lightningFlash])

  useEffect(() => {
    windGustRef.current = windGust
  }, [windGust])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId = null
    let width = 0
    let height = 0
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    // Rain particle pools
    const farStreaks = []
    const nearStreaks = []
    const glassDrops = []
    const microBeads = []
    const trails = []

    // Snow particle pools (far crisp flurries, mid swaying flakes, near soft-blurred bokeh flakes)
    const farSnow = []
    const midSnow = []
    const nearSnow = []

    // Smooth crossfade blend (0 = pure rain, 1 = pure winter snow)
    let winterBlend = seasonRef.current === 'winter' ? 1 : 0
    let localFlash = 0
    let nextAutoFlashAt = performance.now() + 9000 + Math.random() * 14000

    function makeStreak(isNear, w, h, cfg) {
      return {
        x: Math.random() * (w + 90) - 45,
        y: Math.random() * h,
        len: isNear ? 16 + Math.random() * 26 : 9 + Math.random() * 14,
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

    function makeSnowflake(layer, w, h, startTop = false) {
      if (layer === 'far') {
        return {
          x: Math.random() * (w + 60) - 20,
          y: startTop ? -Math.random() * 24 : Math.random() * h,
          r: 0.7 + Math.random() * 0.85,
          vy: 0.32 + Math.random() * 0.42,
          phase: Math.random() * Math.PI * 2,
          swayFreq: 0.012 + Math.random() * 0.012,
          swayAmp: 0.16 + Math.random() * 0.22,
          alpha: 0.32 + Math.random() * 0.34,
        }
      }
      if (layer === 'mid') {
        return {
          x: Math.random() * (w + 80) - 30,
          y: startTop ? -Math.random() * 32 : Math.random() * h,
          r: 1.5 + Math.random() * 1.4,
          vy: 0.55 + Math.random() * 0.58,
          phase: Math.random() * Math.PI * 2,
          swayFreq: 0.016 + Math.random() * 0.016,
          swayAmp: 0.35 + Math.random() * 0.45,
          alpha: 0.52 + Math.random() * 0.35,
        }
      }
      // Foreground soft-blurred bokeh flakes
      return {
        x: Math.random() * (w + 100) - 40,
        y: startTop ? -Math.random() * 44 : Math.random() * h,
        r: 3.1 + Math.random() * 2.8,
        vy: 0.78 + Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        swayFreq: 0.014 + Math.random() * 0.014,
        swayAmp: 0.5 + Math.random() * 0.6,
        alpha: 0.24 + Math.random() * 0.24,
      }
    }

    function syncCounts() {
      const level = rainLevelRef.current
      const rCfg = RAIN_CONFIG[level] || RAIN_CONFIG.steady
      const sCfg = SNOW_CONFIG[level] || SNOW_CONFIG.steady

      while (farStreaks.length < rCfg.farCount) {
        farStreaks.push(makeStreak(false, width, height, rCfg))
      }
      if (farStreaks.length > rCfg.farCount) farStreaks.length = rCfg.farCount

      while (nearStreaks.length < rCfg.nearCount) {
        nearStreaks.push(makeStreak(true, width, height, rCfg))
      }
      if (nearStreaks.length > rCfg.nearCount) nearStreaks.length = rCfg.nearCount

      while (glassDrops.length < rCfg.glassDrops) {
        glassDrops.push(makeGlassDrop(width, height, false))
      }
      if (glassDrops.length > rCfg.glassDrops) glassDrops.length = rCfg.glassDrops

      while (farSnow.length < sCfg.farCount) {
        farSnow.push(makeSnowflake('far', width, height, false))
      }
      if (farSnow.length > sCfg.farCount) farSnow.length = sCfg.farCount

      while (midSnow.length < sCfg.midCount) {
        midSnow.push(makeSnowflake('mid', width, height, false))
      }
      if (midSnow.length > sCfg.midCount) midSnow.length = sCfg.midCount

      while (nearSnow.length < sCfg.nearCount) {
        nearSnow.push(makeSnowflake('near', width, height, false))
      }
      if (nearSnow.length > sCfg.nearCount) nearSnow.length = sCfg.nearCount
    }

    function resize() {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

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

      const isWinter = seasonRef.current === 'winter'
      const targetBlend = isWinter ? 1 : 0
      winterBlend += (targetBlend - winterBlend) * Math.min(1, 0.055 * dt)
      if (Math.abs(targetBlend - winterBlend) < 0.004) winterBlend = targetBlend

      const rainAlpha = 1 - winterBlend
      const snowAlpha = winterBlend

      const level = rainLevelRef.current
      const rCfg = RAIN_CONFIG[level] || RAIN_CONFIG.steady
      const sCfg = SNOW_CONFIG[level] || SNOW_CONFIG.steady
      syncCounts()

      ctx.clearRect(0, 0, width, height)

      // === RAINY NIGHT RENDERING ===
      if (rainAlpha > 0.01) {
        ctx.save()
        ctx.globalAlpha = rainAlpha

        // Subtle distant lightning flicker in Heavy Downpour
        if (!isWinter && level === 'heavy') {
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

        // Far & near slanted falling rain streaks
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

        if (rCfg.mistAmount > 0) {
          const mist = ctx.createLinearGradient(0, height - 34, 0, height)
          mist.addColorStop(0, 'rgba(182, 202, 226, 0)')
          mist.addColorStop(1, `rgba(188, 208, 232, ${rCfg.mistAmount * 0.42})`)
          ctx.fillStyle = mist
          ctx.fillRect(0, height - 34, width, 34)
        }

        // Faint condensation beads
        for (let i = 0; i < microBeads.length; i++) {
          const b = microBeads[i]
          ctx.fillStyle = `rgba(216, 228, 244, ${b.a})`
          ctx.beginPath()
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2)
          ctx.fill()
        }

        // Evaporating droplet trails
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

        // Clinging & sliding glass raindrops
        for (let i = 0; i < glassDrops.length; i++) {
          const d = glassDrops[i]
          d.age += dt

          if (!d.sliding) {
            if (d.r < 4.5 && Math.random() < rCfg.slideChance * 0.45 * dt) {
              d.r += 0.09
            }
            if (Math.random() < rCfg.slideChance * (d.r / 2.6) * dt) {
              d.sliding = true
              d.vy = 0.28 + Math.random() * 0.42
            }
          } else {
            d.wobblePhase += 0.14 * dt
            d.vx = Math.sin(d.wobblePhase) * 0.18
            d.vy = Math.min(2.2, d.vy + (0.012 + (d.r - 1.5) * 0.004) * dt)
            d.x += d.vx * dt
            d.y += d.vy * dt

            if (Math.random() < 0.36 && trails.length < 180) {
              trails.push({
                x: d.x + (Math.random() - 0.5) * 0.6,
                y: d.y - d.r * 0.8,
                r: Math.max(0.55, d.r * 0.32),
                alpha: 0.24,
              })
            }

            if (Math.random() < 0.014 * dt && d.r < 3.5) {
              d.sliding = false
              d.vy = 0
            }
          }

          if (d.y > height + 10) {
            Object.assign(glassDrops[i], makeGlassDrop(width, height, true))
            continue
          }

          const rx = d.r * 0.86
          const ry = d.sliding ? d.r * 1.38 : d.r * 1.12

          ctx.fillStyle = `rgba(9, 15, 28, ${d.opacity * 0.52})`
          ctx.beginPath()
          ctx.ellipse(d.x + 0.5, d.y + 0.9, rx * 1.05, ry * 1.02, 0, 0, Math.PI * 2)
          ctx.fill()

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

          ctx.fillStyle = `rgba(244, 250, 255, ${Math.min(0.85, d.opacity + 0.22)})`
          ctx.beginPath()
          ctx.arc(
            d.x - rx * 0.28,
            d.y - ry * 0.28,
            Math.max(0.45, d.r * 0.24),
            0,
            Math.PI * 2
          )
          ctx.fill()
        }

        ctx.restore()
      }

      // === WINTER SNOW RENDERING ===
      if (snowAlpha > 0.01) {
        ctx.save()
        ctx.globalAlpha = snowAlpha

        const gustBoost = windGustRef.current * 1.65
        const wind = sCfg.windBase - gustBoost

        // Layer 1: Crisp distant snow flurries
        for (let i = 0; i < farSnow.length; i++) {
          const f = farSnow[i]
          f.phase += f.swayFreq * dt
          f.x += (wind * 0.55 + Math.sin(f.phase) * f.swayAmp * sCfg.swayScale) * dt
          f.y += f.vy * sCfg.vyScale * dt
          if (f.y > height + 10) {
            f.y = -8
            f.x = Math.random() * (width + 60) - 10
          }
          if (f.x < -20) f.x = width + 18
          if (f.x > width + 30) f.x = -15

          ctx.fillStyle = `rgba(222, 236, 252, ${f.alpha})`
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
          ctx.fill()
        }

        // Layer 2: Mid-ground gently swaying snowflakes
        for (let i = 0; i < midSnow.length; i++) {
          const f = midSnow[i]
          f.phase += f.swayFreq * dt
          f.x += (wind * 0.95 + Math.sin(f.phase) * f.swayAmp * sCfg.swayScale) * dt
          f.y += f.vy * sCfg.vyScale * dt
          if (f.y > height + 14) {
            f.y = -12
            f.x = Math.random() * (width + 90) - 20
          }
          if (f.x < -26) f.x = width + 22
          if (f.x > width + 36) f.x = -18

          const flakeGrad = ctx.createRadialGradient(f.x, f.y, 0.1, f.x, f.y, f.r * 1.15)
          flakeGrad.addColorStop(0, `rgba(244, 250, 255, ${f.alpha})`)
          flakeGrad.addColorStop(0.65, `rgba(210, 228, 248, ${f.alpha * 0.55})`)
          flakeGrad.addColorStop(1, 'rgba(196, 218, 244, 0)')
          ctx.fillStyle = flakeGrad
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r * 1.15, 0, Math.PI * 2)
          ctx.fill()
        }

        // Layer 3: Soft-blurred foreground bokeh snowflakes
        for (let i = 0; i < nearSnow.length; i++) {
          const f = nearSnow[i]
          f.phase += f.swayFreq * dt
          f.x += (wind * 1.35 + Math.sin(f.phase) * f.swayAmp * sCfg.swayScale) * dt
          f.y += f.vy * sCfg.vyScale * dt
          if (f.y > height + 24) {
            f.y = -20
            f.x = Math.random() * (width + 110) - 30
          }
          if (f.x < -36) f.x = width + 30
          if (f.x > width + 46) f.x = -24

          const bokehGrad = ctx.createRadialGradient(f.x, f.y, 0.3, f.x, f.y, f.r)
          bokehGrad.addColorStop(0, `rgba(246, 251, 255, ${f.alpha})`)
          bokehGrad.addColorStop(0.45, `rgba(214, 232, 252, ${f.alpha * 0.52})`)
          bokehGrad.addColorStop(1, 'rgba(190, 214, 244, 0)')
          ctx.fillStyle = bokehGrad
          ctx.beginPath()
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.restore()
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      if (animId) cancelAnimationFrame(animId)
      resizeObserver.disconnect()
    }
  }, [])

  const isWinter = season === 'winter'

  const weatherBadge = isWinter
    ? rainLevel === 'light'
      ? 'Light Flurries'
      : rainLevel === 'steady'
        ? 'Steady Snowfall'
        : 'Winter Blizzard'
    : rainLevel === 'light'
      ? 'Light Drizzle'
      : rainLevel === 'steady'
        ? 'Steady Rain'
        : 'Heavy Downpour'

  return (
    <div className={`relative w-full h-full select-none ${className}`}>
      {/* Pale Moonlight Spilling into the Room (crisper silver-blue in Winter Snow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -top-6 -bottom-36 transition-all duration-1000"
        style={{
          background: isWinter
            ? 'radial-gradient(ellipse 74% 64% at 46% 36%, rgba(196, 220, 248, 0.24), rgba(154, 184, 224, 0.11) 46%, rgba(12, 18, 30, 0) 76%)'
            : 'radial-gradient(ellipse 72% 62% at 46% 36%, rgba(164, 188, 222, 0.18), rgba(132, 156, 194, 0.08) 46%, rgba(12, 18, 30, 0) 76%)',
          opacity: 0.92 + (isWinter ? 0 : lightningFlash * 0.65),
        }}
      />

      {/* Angled Soft Moonlight Wall/Floor Beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[18%] left-[12%] w-[160%] h-[135%] origin-top-left transition-all duration-1000"
        style={{
          background: isWinter
            ? 'linear-gradient(126deg, rgba(206, 228, 252, 0.16) 0%, rgba(168, 196, 232, 0.07) 38%, rgba(16, 24, 38, 0) 72%)'
            : 'linear-gradient(126deg, rgba(182, 204, 234, 0.12) 0%, rgba(154, 176, 212, 0.05) 38%, rgba(16, 24, 38, 0) 72%)',
          clipPath: 'polygon(0% 0%, 66% 4%, 100% 100%, 16% 100%)',
          opacity: 0.78 + (isWinter ? 0.12 : lightningFlash * 0.9),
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
        title={`${isWinter ? 'Snowy' : 'Rainy'} window — click to cycle intensity`}
        aria-label={`${isWinter ? 'Snowy' : 'Rainy'} window — click to change weather intensity`}
        className="group relative w-full h-full cursor-pointer rounded-t-[6px] p-[10px] pb-[14px] bg-gradient-to-b from-[#202736] via-[#1b2230] to-[#171d29] shadow-[0_18px_45px_rgba(4,8,16,0.72),inset_0_1px_0_rgba(196,212,235,0.12)] border border-slate-400/10 focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-100/45"
      >
        {/* Outer curtain rod */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 -left-4 -right-4 h-[4px] rounded-full bg-gradient-to-r from-[#262b38] via-[#3c4558] to-[#262b38] shadow-md"
        />

        {/* Glass recess */}
        <div className="relative w-full h-full overflow-hidden rounded-[3px] bg-[#0b1220] shadow-[inset_0_0_24px_rgba(4,8,16,0.9)]">
          {/* 1. Deep night sky (rainy slate vs crisper winter silver-blue) */}
          <div
            className="absolute inset-0 transition-opacity duration-1000"
            style={{
              background:
                'linear-gradient(180deg, #0b111e 0%, #142034 45%, #1e2d44 76%, #233046 100%)',
              opacity: isWinter ? 0 : 1,
            }}
          />
          <div
            className="absolute inset-0 transition-opacity duration-1000"
            style={{
              background:
                'linear-gradient(180deg, #0c1424 0%, #182740 44%, #253854 78%, #2e4361 100%)',
              opacity: isWinter ? 1 : 0,
            }}
          />

          {/* Faint pale moonlit cloud haze */}
          <div
            className="absolute inset-0 transition-all duration-1000"
            style={{
              background: isWinter
                ? 'radial-gradient(circle at 70% 18%, rgba(220, 236, 255, 0.28), rgba(164, 194, 230, 0.1) 40%, transparent 70%)'
                : 'radial-gradient(circle at 72% 20%, rgba(196, 214, 240, 0.2), rgba(138, 162, 198, 0.06) 36%, transparent 66%)',
            }}
          />

          {/* Distant skyline silhouettes & blurred city bokeh */}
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

            <path
              d="M0 245 Q65 224 130 238 T260 228 T320 240 L320 380 L0 380 Z"
              fill={isWinter ? '#172338' : '#111a2c'}
              opacity="0.72"
              filter="url(#cityBlur)"
            />

            <g fill={isWinter ? '#101a2d' : '#0c1322'} opacity="0.88" filter="url(#cityBlur)">
              <rect x="6" y="256" width="32" height="124" />
              <rect x="42" y="232" width="28" height="148" />
              <rect x="74" y="268" width="42" height="112" />
              <rect x="120" y="242" width="34" height="138" />
              <rect x="158" y="220" width="26" height="160" />
              <rect x="188" y="258" width="46" height="122" />
              <rect x="238" y="238" width="32" height="142" />
              <rect x="274" y="262" width="46" height="118" />
            </g>

            {/* Soft snow caps on distant rooftops in Winter mode */}
            <g
              fill="#cddff4"
              filter="url(#cityBlur)"
              style={{
                opacity: isWinter ? 0.34 : 0,
                transition: 'opacity 1000ms ease',
              }}
            >
              <rect x="6" y="254" width="32" height="4" rx="2" />
              <rect x="42" y="230" width="28" height="4" rx="2" />
              <rect x="74" y="266" width="42" height="4" rx="2" />
              <rect x="120" y="240" width="34" height="4" rx="2" />
              <rect x="158" y="218" width="26" height="4" rx="2" />
              <rect x="188" y="256" width="46" height="4" rx="2" />
              <rect x="238" y="236" width="32" height="4" rx="2" />
              <rect x="274" y="260" width="46" height="4" rx="2" />
            </g>

            <g fill="#dfd2b4" opacity="0.22" filter="url(#cityBlur)">
              <rect x="49" y="250" width="4" height="6" rx="1" />
              <rect x="57" y="264" width="4" height="5" rx="1" />
              <rect x="129" y="262" width="5" height="6" rx="1" />
              <rect x="166" y="240" width="4" height="6" rx="1" />
              <rect x="171" y="258" width="4" height="5" rx="1" />
              <rect x="247" y="258" width="5" height="6" rx="1" />
              <rect x="255" y="274" width="4" height="5" rx="1" />
            </g>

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

            <path
              d="M-6 48 Q38 58 76 42 Q52 60 88 74 Q42 74 14 88 L-6 82 Z"
              fill="#0a101d"
              opacity="0.52"
              filter="url(#cityBlur)"
            />
          </svg>

          {/* 2. HTML5 Canvas multi-depth Rain OR Winter Snow */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* 3. Winter Frosted Glass Crystalline Vignette Corners */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-1000"
            style={{
              opacity: isWinter ? 1 : 0,
              background:
                'radial-gradient(circle at 0% 0%, rgba(214, 232, 252, 0.28) 0%, rgba(188, 214, 242, 0.08) 18%, transparent 38%), radial-gradient(circle at 100% 0%, rgba(214, 232, 252, 0.25) 0%, rgba(188, 214, 242, 0.07) 18%, transparent 36%), radial-gradient(circle at 0% 100%, rgba(214, 232, 252, 0.32) 0%, rgba(188, 214, 242, 0.1) 20%, transparent 40%), radial-gradient(circle at 100% 100%, rgba(214, 232, 252, 0.3) 0%, rgba(188, 214, 242, 0.09) 20%, transparent 40%)',
              boxShadow: 'inset 0 0 22px rgba(206, 228, 252, 0.22)',
            }}
          />

          {/* 4. Accumulated Snow Resting on Exterior Sill & Horizontal Mullion */}
          <svg
            viewBox="0 0 320 380"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full transition-opacity duration-1000"
            style={{ opacity: isWinter ? 1 : 0 }}
            aria-hidden="true"
          >
            {/* Delicate frost crystal filaments in top corners */}
            <g stroke="#d8ecff" strokeWidth="0.9" fill="none" opacity="0.28">
              <path d="M2 22 L14 10 L24 14 M10 2 L14 10 L8 28" />
              <path d="M318 20 L306 10 L294 15 M308 2 L306 10 L312 26" />
            </g>
            {/* Soft snow ridge sitting along outer horizontal mullion */}
            <path
              d="M0 168 Q35 161 78 166 T152 164 L152 170 L0 170 Z"
              fill="#d8e9fa"
              opacity="0.72"
            />
            <path
              d="M168 168 Q210 160 256 165 T320 163 L320 170 L168 170 Z"
              fill="#d8e9fa"
              opacity="0.7"
            />
            {/* Soft sculpted snowbank resting along the exterior bottom windowsill */}
            <path
              d="M0 370 Q42 356 96 363 T194 358 T276 364 Q300 360 320 367 L320 380 L0 380 Z"
              fill="#dceafa"
              opacity="0.86"
            />
            <path
              d="M0 374 Q58 364 130 369 T255 366 Q292 365 320 371 L320 380 L0 380 Z"
              fill="#eef6ff"
              opacity="0.65"
            />
          </svg>

          {/* 5. Subtle cool glass sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(135deg, rgba(204, 220, 242, 0.08) 0%, rgba(204, 220, 242, 0.01) 36%, transparent 60%)',
            }}
          />

          {/* 6. Classic window mullions */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[7px] bg-gradient-to-r from-[#171d2a] via-[#252e40] to-[#151b27] shadow-[0_0_8px_rgba(4,8,16,0.7)]" />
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
          <svg
            viewBox="0 0 46 38"
            className="absolute -top-[33px] right-5 w-10 h-9 drop-shadow-[0_3px_6px_rgba(5,9,18,0.65)]"
          >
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
            <path
              d="M15 20 L31 20 L29 35 C29 36.2 27.8 37 26.5 37 L19.5 37 C18.2 37 17 36.2 17 35 Z"
              fill="#2b3140"
            />
            <rect x="14" y="18.5" width="18" height="3" rx="1.2" fill="#414c61" />
          </svg>
        </div>

        {/* Subtle interactive hover whisper */}
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 px-2.5 py-0.5 rounded-full bg-slate-950/65 backdrop-blur-sm border border-slate-200/10 text-[10px] tracking-wide text-slate-300/90 whitespace-nowrap">
          {weatherBadge}
        </div>
      </div>
    </div>
  )
}
