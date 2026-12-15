import { useEffect, useRef, useState } from 'react'

const LAMP_BRIGHTNESS = {
  soft: 1.0,
  dim: 0.42,
  off: 0,
}

export default function BedsideTable({
  lampState = 'soft',
  season = 'rain',
  sleepFade = 1,
  onToggleLamp,
  onRefreshTea,
  className = '',
}) {
  const [chainTugging, setChainTugging] = useState(false)
  const [teaRefreshed, setTeaRefreshed] = useState(false)
  const [shimmerKey, setShimmerKey] = useState(0)
  const tugTimerRef = useRef(null)
  const teaTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (tugTimerRef.current) clearTimeout(tugTimerRef.current)
      if (teaTimerRef.current) clearTimeout(teaTimerRef.current)
    }
  }, [])

  const rawGlow = LAMP_BRIGHTNESS[lampState] ?? 1
  const effectiveGlow = rawGlow * Math.max(0, sleepFade)

  const handleLampClick = (e) => {
    e.stopPropagation()
    setChainTugging(true)
    if (tugTimerRef.current) clearTimeout(tugTimerRef.current)
    tugTimerRef.current = setTimeout(() => setChainTugging(false), 360)
    onToggleLamp?.()
  }

  const handleTeaClick = (e) => {
    e.stopPropagation()
    setTeaRefreshed(true)
    setShimmerKey((k) => k + 1)
    onRefreshTea?.()
    if (teaTimerRef.current) clearTimeout(teaTimerRef.current)
    teaTimerRef.current = setTimeout(() => setTeaRefreshed(false), 5200)
  }

  const lampLabel =
    lampState === 'soft'
      ? 'Soft Glow'
      : lampState === 'dim'
        ? 'Dim Nightlight'
        : 'Lamp Off'

  return (
    <div className={`relative w-full h-full select-none ${className}`}>
      {/* Pale Warm-Yellow Radial Light Pool (muted cream-butter yellow, never harsh orange) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 -right-32 -bottom-16 transition-opacity duration-700"
        style={{
          opacity: effectiveGlow,
          background:
            'radial-gradient(ellipse 68% 62% at 38% 40%, rgba(246, 232, 184, 0.29) 0%, rgba(238, 222, 166, 0.14) 34%, rgba(226, 208, 152, 0.05) 60%, transparent 80%)',
        }}
      />

      {/* Focused cream-butter pool illuminating nightstand top, tea mug & blanket edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[24%] left-[4%] w-[125%] h-[68%] transition-opacity duration-700"
        style={{
          opacity: effectiveGlow * 0.92,
          background:
            'radial-gradient(ellipse 62% 48% at 38% 36%, rgba(248, 236, 194, 0.28) 0%, rgba(238, 222, 170, 0.1) 52%, transparent 82%)',
        }}
      />

      <div className="relative w-full h-full">
        {/* SVG Bedside Scene: Minimalist Fabric-Shaded Lamp, Steaming Ceramic Mug, Low Wooden Nightstand */}
        <svg
          viewBox="0 0 280 250"
          className="w-full h-full overflow-visible drop-shadow-[0_14px_26px_rgba(4,7,14,0.72)]"
        >
          <defs>
            {/* Pale butter-yellow fabric shade gradient when lit */}
            <linearGradient id="lampShadeLit" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#efe2ba" />
              <stop offset="55%" stopColor="#f6eac2" />
              <stop offset="100%" stopColor="#e8d69f" />
            </linearGradient>

            {/* Muted linen fabric shade when off */}
            <linearGradient id="lampShadeOff" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3c4354" />
              <stop offset="100%" stopColor="#2a303f" />
            </linearGradient>

            {/* Soft downward light cone under fabric shade */}
            <linearGradient id="lampCone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f7e9bc" stopOpacity="0.46" />
              <stop offset="65%" stopColor="#f0deaa" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#ebd69a" stopOpacity="0" />
            </linearGradient>

            {/* Wood tabletop gradient */}
            <linearGradient id="woodTop" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#463731" />
              <stop offset="52%" stopColor="#56443b" />
              <stop offset="100%" stopColor="#352a27" />
            </linearGradient>

            <linearGradient id="woodFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#322724" />
              <stop offset="100%" stopColor="#201918" />
            </linearGradient>

            {/* Ceramic mug gradient */}
            <linearGradient id="mugBody" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#d8d3c8" />
              <stop offset="55%" stopColor="#bbb6ab" />
              <stop offset="100%" stopColor="#858382" />
            </linearGradient>
          </defs>

          {/* Soft downward cone of pale yellow lamplight */}
          <polygon
            points="58,92 128,92 178,162 18,162"
            fill="url(#lampCone)"
            style={{
              opacity: effectiveGlow,
              transition: 'opacity 600ms ease',
            }}
          />

          {/* === LOW WOODEN NIGHTSTAND === */}
          <g>
            {/* Table legs */}
            <path d="M24 218 L18 248 L27 248 L33 218 Z" fill="#1d1717" />
            <path d="M232 218 L238 248 L247 248 L241 218 Z" fill="#181314" />

            {/* Cabinet body */}
            <rect
              x="16"
              y="156"
              width="234"
              height="68"
              rx="4"
              fill="url(#woodFront)"
              stroke="#4a3a33"
              strokeOpacity="0.35"
              strokeWidth="1"
            />

            {/* Open lower shelf cubby */}
            <rect x="28" y="172" width="210" height="40" rx="2.5" fill="#15131a" />

            {/* Stacked cozy bedside books inside cubby */}
            <rect x="40" y="196" width="84" height="13" rx="2" fill="#3a4559" />
            <rect x="44" y="199" width="76" height="2" fill="#5d6b85" opacity="0.5" />
            <rect x="46" y="185" width="72" height="11" rx="2" fill="#5e4c4a" />
            <rect x="108" y="185" width="4" height="16" fill="#d9c698" opacity="0.7" />

            {/* Tabletop surface */}
            <path
              d="M8 151 C8 148 11 146 15 146 L251 146 C255 146 258 148 258 151 L258 158 L8 158 Z"
              fill="url(#woodTop)"
            />

            {/* Pale warm-yellow lamplight sheen across wood top */}
            <ellipse
              cx="118"
              cy="151"
              rx="98"
              ry="7"
              fill="#f5e6ba"
              style={{
                opacity: effectiveGlow * 0.28,
                transition: 'opacity 600ms ease',
              }}
            />
          </g>

          {/* === CLICKABLE MINIMALIST FABRIC-SHADED BEDSIDE LAMP === */}
          <g
            role="button"
            tabIndex={0}
            onClick={handleLampClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleLampClick(e)
              }
            }}
            aria-label={`Bedside lamp (${lampLabel}) — click to cycle`}
            className="cursor-pointer group focus:outline-none"
            style={{ outline: 'none' }}
          >
            <title>{`Bedside Lamp: ${lampLabel} (click to switch)`}</title>

            {/* Invisible generous hit target for easy clicking */}
            <rect x="38" y="18" width="110" height="134" fill="transparent" />

            {/* Contact shadow on tabletop */}
            <ellipse cx="93" cy="149" rx="28" ry="4.5" fill="#0b0d14" opacity="0.62" />

            {/* Ceramic stoneware lamp base */}
            <path
              d="M78 147 C74 134 79 116 86 108 L100 108 C107 116 112 134 108 147 Z"
              fill="#313644"
            />
            <path
              d="M81 145 C79 134 83 119 88 111 L93 111 C90 120 88 134 89 145 Z"
              fill="#f6e7bd"
              style={{
                opacity: 0.08 + effectiveGlow * 0.22,
                transition: 'opacity 500ms ease',
              }}
            />
            {/* Slender brass neck */}
            <rect x="90" y="92" width="6" height="17" fill="#6b5e4b" />

            {/* Tactile brass pull-chain */}
            <g className={chainTugging ? 'animate-pull-chain' : ''}>
              <line
                x1="108"
                y1="93"
                x2="108"
                y2="117"
                stroke="#cbb786"
                strokeWidth="1.2"
                opacity="0.85"
              />
              <circle cx="108" cy="119" r="2.7" fill="#e2cf9c" />
            </g>

            {/* Tapered linen fabric lampshade */}
            {/* Base dark shade */}
            <path
              d="M66 34 L120 34 L132 93 C132 95 130 96 127 96 L59 96 C56 96 54 95 54 93 Z"
              fill="url(#lampShadeOff)"
              stroke="rgba(220, 226, 238, 0.14)"
              strokeWidth="1"
            />

            {/* Lit pale warm-yellow shade overlay (fades smoothly with lampState & sleepFade) */}
            <path
              d="M66 34 L120 34 L132 93 C132 95 130 96 127 96 L59 96 C56 96 54 95 54 93 Z"
              fill="url(#lampShadeLit)"
              style={{
                opacity: effectiveGlow,
                transition: 'opacity 500ms ease',
              }}
            />

            {/* Subtle warm inner bulb glow through shade center */}
            <ellipse
              cx="93"
              cy="68"
              rx="24"
              ry="20"
              fill="#fff6d6"
              style={{
                opacity: effectiveGlow * 0.45,
                transition: 'opacity 500ms ease',
              }}
            />

            {/* Subtle woven fabric shade seams */}
            <line x1="78" y1="35" x2="73" y2="95" stroke="#2c261d" strokeOpacity="0.09" strokeWidth="1" />
            <line x1="108" y1="35" x2="113" y2="95" stroke="#2c261d" strokeOpacity="0.09" strokeWidth="1" />
            <ellipse cx="93" cy="34" rx="27" ry="3.2" fill="#242936" opacity="0.65" />
          </g>

          {/* === CLICKABLE STEAMING MUG OF TEA ON COASTER === */}
          <g
            role="button"
            tabIndex={0}
            onClick={handleTeaClick}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handleTeaClick(e)
              }
            }}
            aria-label="Steaming mug of tea — click to refresh warmth and steam"
            className="cursor-pointer focus:outline-none"
            style={{ outline: 'none' }}
          >
            <title>Steaming mug of tea — click to refresh steam</title>

            {/* Hit area around mug + steam */}
            <rect x="154" y="66" width="76" height="88" fill="transparent" />

            {/* Warm shimmer ring when clicked/refilled */}
            {shimmerKey > 0 && (
              <ellipse
                key={shimmerKey}
                cx="188"
                cy="118"
                rx="24"
                ry="12"
                fill="none"
                stroke="#f7e7ba"
                strokeWidth="2"
                className="animate-tea-shimmer"
                style={{ transformOrigin: '188px 118px' }}
              />
            )}

            {/* Delicate rising, curling steam wisps (extra cozy & visible in Winter Snow) */}
            <g
              stroke={season === 'winter' ? '#f7f1e3' : '#ede7d8'}
              fill="none"
              strokeLinecap="round"
              style={{
                opacity: teaRefreshed
                  ? Math.max(0.34, sleepFade * 0.98)
                  : Math.max(
                      0.2,
                      sleepFade * (season === 'winter' ? 0.84 : 0.62)
                    ),
                transition: 'opacity 900ms ease, stroke 900ms ease',
              }}
            >
              <path
                d="M179 109 C174 98, 185 90, 180 79 C177 72, 183 65, 181 58"
                strokeWidth={
                  teaRefreshed ? '2.4' : season === 'winter' ? '2.1' : '1.7'
                }
                className="animate-steam-1"
              />
              <path
                d="M189 108 C195 97, 184 87, 191 75 C195 68, 187 60, 191 53"
                strokeWidth={
                  teaRefreshed ? '2.6' : season === 'winter' ? '2.2' : '1.8'
                }
                className="animate-steam-2"
              />
              <path
                d="M198 110 C193 100, 203 91, 197 80"
                strokeWidth={
                  teaRefreshed ? '2.1' : season === 'winter' ? '1.8' : '1.4'
                }
                className="animate-steam-3"
              />
              {season === 'winter' && (
                <path
                  d="M184 107 C179 94, 193 83, 186 68 C183 61, 188 53, 186 46"
                  strokeWidth="1.5"
                  opacity="0.72"
                  className="animate-steam-2"
                />
              )}
            </g>

            {/* Woven cork coaster */}
            <ellipse cx="189" cy="148.5" rx="25" ry="4.5" fill="#121016" opacity="0.58" />
            <ellipse cx="189" cy="147" rx="23" ry="3.8" fill="#634d3e" />
            <ellipse cx="189" cy="146.5" rx="20" ry="2.8" fill="#775e4b" opacity="0.65" />

            {/* Ceramic mug handle */}
            <path
              d="M207 121 C220 121, 221 138, 207 139"
              fill="none"
              stroke="#a8a49c"
              strokeWidth="4.2"
              strokeLinecap="round"
            />

            {/* Mug body */}
            <path
              d="M170 116 L208 116 L206 142 C205.5 145.5 201 147.5 189 147.5 C177 147.5 172.5 145.5 172 142 Z"
              fill="url(#mugBody)"
            />

            {/* Pale yellow lamplight warm highlight along left side of mug */}
            <path
              d="M172 118 L183 118 L182 145 C176 145 173 143 172.5 140 Z"
              fill="#f7e8bd"
              style={{
                opacity: 0.1 + effectiveGlow * 0.34,
                transition: 'opacity 500ms ease',
              }}
            />

            {/* Mug rim & warm herbal tea surface */}
            <ellipse cx="189" cy="116" rx="19" ry="4.2" fill="#e2ddd2" />
            <ellipse cx="189" cy="116.8" rx="15.5" ry="2.8" fill="#7b573b" />
            <ellipse
              cx="186"
              cy="116.5"
              rx="6"
              ry="1.1"
              fill="#f3dca6"
              opacity={0.28 + effectiveGlow * 0.4}
            />

            {/* Delicate tea bag string & paper tag */}
            <path
              d="M180 118 Q174 123 176 132"
              fill="none"
              stroke="#dcd4c4"
              strokeWidth="0.9"
              opacity="0.75"
            />
            <rect
              x="173"
              y="132"
              width="6.5"
              height="7.5"
              rx="1"
              fill="#e4d6b5"
              opacity="0.88"
            />
          </g>
        </svg>
      </div>
    </div>
  )
}
