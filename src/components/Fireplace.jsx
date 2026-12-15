import { useEffect, useRef } from 'react'
import MantelRadio from './MantelRadio'

const FIRE_INTENSITY = {
  off: 0,
  low: 0.42,
  cozy: 0.78,
  bright: 1.0,
}

export default function Fireplace({
  fireLevel = 'cozy',
  sleepFade = 1,
  onCycleFire,
  radioOn = false,
  radioStatus = 'off',
  activeStation = null,
  customStreamUrl = null,
  stationIndex = 0,
  totalStations = 3,
  onToggleRadioTuner,
  className = '',
}) {
  const canvasRef = useRef(null)
  const levelRef = useRef(fireLevel)
  const sleepFadeRef = useRef(sleepFade)

  useEffect(() => {
    levelRef.current = fireLevel
  }, [fireLevel])

  useEffect(() => {
    sleepFadeRef.current = sleepFade
  }, [sleepFade])

  const effectiveIntensity =
    (FIRE_INTENSITY[fireLevel] ?? 0.78) * Math.max(0, sleepFade)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId = null
    let width = 0
    let height = 0
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const embers = Array.from({ length: 22 }, () => ({
      x: 0.28 + Math.random() * 0.44,
      y: 0.78 + Math.random() * 0.14,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.35 + Math.random() * 0.75),
      r: 0.9 + Math.random() * 1.6,
      life: Math.random(),
      wobble: Math.random() * Math.PI * 2,
    }))

    function resize() {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    const observer = new ResizeObserver(() => resize())
    observer.observe(canvas)

    let smoothIntensity = FIRE_INTENSITY[levelRef.current] ?? 0.78

    function drawFlameTongue(cx, baseY, w, h, sway, innerColor, outerColor, alpha) {
      if (h < 3 || alpha < 0.02) return
      const grad = ctx.createRadialGradient(
        cx + sway * 0.3,
        baseY - h * 0.34,
        w * 0.08,
        cx + sway * 0.15,
        baseY - h * 0.42,
        h * 0.92
      )
      grad.addColorStop(0, innerColor)
      grad.addColorStop(0.55, outerColor)
      grad.addColorStop(1, 'rgba(180, 74, 24, 0)')

      ctx.save()
      ctx.globalAlpha = alpha
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(cx - w * 0.52, baseY)
      ctx.bezierCurveTo(
        cx - w * 0.62,
        baseY - h * 0.38,
        cx - w * 0.22 + sway * 0.5,
        baseY - h * 0.78,
        cx + sway,
        baseY - h
      )
      ctx.bezierCurveTo(
        cx + w * 0.26 + sway * 0.55,
        baseY - h * 0.74,
        cx + w * 0.62,
        baseY - h * 0.36,
        cx + w * 0.52,
        baseY
      )
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }

    function render(now) {
      const t = now * 0.001
      const target =
        (FIRE_INTENSITY[levelRef.current] ?? 0.78) *
        Math.max(0, sleepFadeRef.current)
      smoothIntensity += (target - smoothIntensity) * 0.05

      ctx.clearRect(0, 0, width, height)

      if (smoothIntensity > 0.015) {
        const cx = width * 0.5
        const baseY = height * 0.84

        // Soft glowing coal bed underneath the logs
        const coalPulse = 0.78 + Math.sin(t * 2.1) * 0.14 + Math.sin(t * 3.7) * 0.08
        const coalGrad = ctx.createRadialGradient(
          cx,
          baseY + 4,
          4,
          cx,
          baseY,
          width * 0.46
        )
        coalGrad.addColorStop(
          0,
          `rgba(244, 178, 92, ${0.58 * smoothIntensity * coalPulse})`
        )
        coalGrad.addColorStop(
          0.55,
          `rgba(206, 98, 42, ${0.34 * smoothIntensity * coalPulse})`
        )
        coalGrad.addColorStop(1, 'rgba(120, 42, 18, 0)')
        ctx.fillStyle = coalGrad
        ctx.fillRect(0, height * 0.4, width, height * 0.6)

        // Layered smooth organic flames (muted cozy amber-gold, never harsh neon)
        ctx.globalCompositeOperation = 'screen'

        const scaleH = height * (0.26 + smoothIntensity * 0.46)
        const scaleW = width * (0.28 + smoothIntensity * 0.22)

        // Back warm amber outer tongues
        drawFlameTongue(
          cx - width * 0.14,
          baseY,
          scaleW * 0.62,
          scaleH * (0.68 + Math.sin(t * 4.1 + 1.2) * 0.1),
          Math.sin(t * 3.2) * 6,
          'rgba(242, 168, 86, 0.78)',
          'rgba(196, 86, 38, 0.48)',
          0.82 * smoothIntensity
        )

        drawFlameTongue(
          cx + width * 0.15,
          baseY + 1,
          scaleW * 0.58,
          scaleH * (0.62 + Math.cos(t * 3.7 + 0.5) * 0.11),
          Math.cos(t * 2.9 + 1) * 6.5,
          'rgba(240, 164, 82, 0.75)',
          'rgba(192, 82, 36, 0.45)',
          0.8 * smoothIntensity
        )

        // Main center hearth flame
        drawFlameTongue(
          cx,
          baseY + 2,
          scaleW * 0.82,
          scaleH * (0.94 + Math.sin(t * 5.2) * 0.08 + Math.cos(t * 2.7) * 0.06),
          Math.sin(t * 2.6 + 0.4) * 7.5 + Math.cos(t * 5.8) * 2.2,
          'rgba(252, 224, 152, 0.88)',
          'rgba(222, 122, 52, 0.58)',
          0.92 * smoothIntensity
        )

        // Soft pale butter-cream heart core
        drawFlameTongue(
          cx + Math.sin(t * 4.4) * 2,
          baseY + 1,
          scaleW * 0.36,
          scaleH * (0.48 + Math.cos(t * 6.1) * 0.06),
          Math.sin(t * 3.9) * 3.5,
          'rgba(255, 242, 204, 0.82)',
          'rgba(245, 194, 108, 0.38)',
          0.86 * smoothIntensity
        )

        ctx.globalCompositeOperation = 'source-over'

        // Floating glowing embers drifting up into the hearth flue
        for (let i = 0; i < embers.length; i++) {
          const e = embers[i]
          e.life += 0.008 + smoothIntensity * 0.009
          e.wobble += 0.06
          e.x += (e.vx * 0.004 + Math.sin(e.wobble) * 0.0022)
          e.y += e.vy * 0.008 * (0.55 + smoothIntensity * 0.65)

          if (e.life >= 1 || e.y < 0.06) {
            e.x = 0.28 + Math.random() * 0.44
            e.y = 0.78 + Math.random() * 0.1
            e.life = 0
            e.vy = -(0.35 + Math.random() * 0.7)
            e.vx = (Math.random() - 0.5) * 0.3
          }

          const fade = Math.sin(e.life * Math.PI) * smoothIntensity
          if (fade > 0.04) {
            const ex = e.x * width
            const ey = e.y * height
            ctx.fillStyle = `rgba(252, 208, 128, ${fade * 0.9})`
            ctx.beginPath()
            ctx.arc(ex, ey, e.r, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }

      animId = requestAnimationFrame(render)
    }

    animId = requestAnimationFrame(render)

    return () => {
      if (animId) cancelAnimationFrame(animId)
      observer.disconnect()
    }
  }, [])

  const fireLabel =
    fireLevel === 'off'
      ? 'Fireplace Off'
      : fireLevel === 'low'
        ? 'Soft Embers'
        : fireLevel === 'cozy'
          ? 'Cozy Crackle'
          : 'Warm Hearth'

  return (
    <div className={`relative w-full h-full select-none ${className}`}>
      {/* Soft flickering warm-amber radial light cast across nearby wall, floor & rug */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-x-28 -top-24 -bottom-24 transition-opacity duration-700 ${
          effectiveIntensity > 0.02 ? 'animate-hearth-flicker' : ''
        }`}
        style={{
          opacity: effectiveIntensity,
          background:
            'radial-gradient(ellipse 68% 64% at 54% 64%, rgba(232, 152, 74, 0.24) 0%, rgba(206, 118, 54, 0.12) 38%, rgba(160, 84, 38, 0.04) 64%, transparent 82%)',
        }}
      />

      {/* Warm floor reflection pool extending left toward the sleeping pets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -right-8 -bottom-16 h-28 transition-opacity duration-700"
        style={{
          opacity: effectiveIntensity * 0.88,
          background:
            'radial-gradient(ellipse 72% 55% at 62% 45%, rgba(232, 156, 82, 0.22), rgba(196, 112, 48, 0.08) 52%, transparent 80%)',
        }}
      />

      {/* Cozy Corner Hearth Structure (Mantel Radio & Hearth Firebox as clean non-nested siblings) */}
      <div className="relative w-full h-full flex flex-col justify-end">
        {/* Chimney Breast (upper subtle muted plaster body) */}
        <div className="relative mx-auto w-[86%] flex-1 rounded-t-[4px] bg-gradient-to-b from-[#1a202e] via-[#1f2432] to-[#232634] border-x border-slate-300/[0.06] shadow-[-12px_0_30px_rgba(5,8,16,0.5)]">
          {/* Faint warm upward bounce onto chimney breast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-700"
            style={{
              opacity: effectiveIntensity * 0.7,
              background:
                'radial-gradient(ellipse 85% 50% at 50% 100%, rgba(224, 146, 78, 0.16), transparent 76%)',
            }}
          />

          {/* Subtle mantel artwork (left) & bud vase (far right) framing the vintage radio */}
          <svg
            viewBox="0 0 180 70"
            className="absolute bottom-0 left-0 right-0 w-full h-[64px] pointer-events-none"
            aria-hidden="true"
          >
            {/* Leaning minimal moonlit hill print tucked cleanly left of radio */}
            <rect
              x="5"
              y="24"
              width="31"
              height="46"
              rx="2"
              fill="#191e2a"
              stroke="#3a3536"
              strokeWidth="2.1"
            />
            <rect x="9" y="28" width="23" height="38" fill="#212838" />
            <circle cx="24" cy="37" r="3" fill="#d8cca8" opacity="0.55" />
            <path d="M9 54 Q19 47 32 55 L32 66 L9 66 Z" fill="#171e2c" />

            {/* Small ceramic bud vase with dried twig on far right edge */}
            <path d="M161 57 C161 50 169 50 169 57 L167 70 L163 70 Z" fill="#3b363a" />
            <path d="M165 51 Q168 37 173 30" stroke="#5c534f" strokeWidth="1.2" fill="none" />
            <circle cx="170" cy="37" r="1.9" fill="#776d63" opacity="0.65" />
            <circle cx="173.5" cy="31" r="1.7" fill="#776d63" opacity="0.6" />
          </svg>

          {/* Vintage Wooden Tabletop Radio resting on the fireplace mantelpiece */}
          <div className="absolute bottom-[-3px] left-[58%] -translate-x-1/2 z-20 w-[55%] max-w-[122px] min-w-[66px] aspect-[156/96]">
            <MantelRadio
              radioOn={radioOn}
              radioStatus={radioStatus}
              station={activeStation}
              customStreamUrl={customStreamUrl}
              stationIndex={stationIndex}
              totalStations={totalStations}
              sleepFade={sleepFade}
              onClick={onToggleRadioTuner}
            />
          </div>
        </div>

        {/* Cozy Wooden Mantelpiece Ledge */}
        <div className="relative z-10 w-full h-[15px] rounded-[3px] bg-gradient-to-b from-[#544037] via-[#3a2c26] to-[#231a17] shadow-[0_6px_16px_rgba(4,6,12,0.78)] border-t border-amber-100/15" />

        {/* Interactive Lower Fireplace Surround & Recessed Arched Firebox */}
        <div
          role="button"
          tabIndex={0}
          onClick={onCycleFire}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onCycleFire?.()
            }
          }}
          title="Corner fireplace — click to adjust flame warmth"
          aria-label="Corner fireplace — click to cycle fire intensity"
          className="group relative mx-auto w-[92%] h-[58%] cursor-pointer bg-gradient-to-b from-[#232632] via-[#1d202b] to-[#181b25] border-x border-slate-300/[0.06] px-4 pt-4 pb-2 flex flex-col justify-end shadow-[-10px_8px_28px_rgba(4,7,14,0.65)] focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-100/45"
        >
          {/* Warm firelight tint on inner mantel surround */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-700"
            style={{
              opacity: effectiveIntensity,
              background:
                'radial-gradient(circle at 50% 62%, rgba(232, 148, 72, 0.22), transparent 72%)',
            }}
          />

          {/* Recessed Firebox Opening */}
          <div className="relative w-full flex-1 rounded-t-[36px] bg-[#0c0d13] overflow-hidden border-2 border-[#2d292d] shadow-[inset_0_10px_24px_rgba(0,0,0,0.92)]">
            {/* Subtle warm brick backplate visible when lit */}
            <div
              aria-hidden="true"
              className="absolute inset-0 transition-opacity duration-700"
              style={{
                opacity: 0.15 + effectiveIntensity * 0.5,
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(164, 92, 54, 0.14) 0px, rgba(164, 92, 54, 0.14) 9px, rgba(12, 10, 14, 0.45) 9px, rgba(12, 10, 14, 0.45) 11px)',
              }}
            />

            {/* HTML5 Canvas layered flames & embers */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full pointer-events-none"
            />

            {/* Stacked charred logs & wrought-iron hearth grate */}
            <svg
              viewBox="0 0 180 90"
              preserveAspectRatio="xMidYMax meet"
              className="absolute inset-x-0 bottom-0 w-full h-[54%] pointer-events-none"
              aria-hidden="true"
            >
              {/* Back log */}
              <g transform="rotate(-7 90 66)">
                <rect x="42" y="54" width="96" height="16" rx="7" fill="#231917" />
                <path
                  d="M52 60 Q76 58 104 62"
                  stroke="#e89a4c"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  opacity={effectiveIntensity * 0.72}
                />
              </g>
              {/* Front crossed log */}
              <g transform="rotate(6 92 70)">
                <rect x="46" y="61" width="90" height="15" rx="7" fill="#2b1e1a" />
                <ellipse cx="49" cy="68.5" rx="4.5" ry="7" fill="#3a2922" />
                <path
                  d="M66 68 Q94 65 118 70"
                  stroke="#f4bd6e"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  opacity={effectiveIntensity * 0.85}
                />
              </g>
              {/* Minimal dark iron fire grate */}
              <rect x="34" y="75" width="112" height="4" rx="1.5" fill="#17161c" />
              <rect x="48" y="67" width="3.5" height="14" rx="1" fill="#1b1a22" />
              <rect x="75" y="67" width="3.5" height="14" rx="1" fill="#1b1a22" />
              <rect x="102" y="67" width="3.5" height="14" rx="1" fill="#1b1a22" />
              <rect x="129" y="67" width="3.5" height="14" rx="1" fill="#1b1a22" />
            </svg>
          </div>
          {/* Subtle interactive hover whisper inside fireplace surround */}
          <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 px-2.5 py-0.5 rounded-full bg-slate-950/75 backdrop-blur-sm border border-amber-200/15 text-[10px] tracking-wide text-amber-100/90 whitespace-nowrap">
            {fireLabel}
          </div>
        </div>

        {/* Stone Hearth Base Slab */}
        <div className="relative z-10 w-[104%] -ml-[2%] h-[11px] rounded-t-[3px] bg-gradient-to-b from-[#2f323e] to-[#1a1d26] border-t border-slate-200/10 shadow-[0_6px_16px_rgba(0,0,0,0.75)]" />
      </div>
    </div>
  )
}
