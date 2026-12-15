import { useCallback, useEffect, useRef, useState } from 'react'

export default function SleepingPets({
  season = 'rain',
  fireIntensity = 0.78,
  lampBrightness = 1,
  onPetInteract,
  className = '',
}) {
  const [particles, setParticles] = useState([])
  const [dogWagging, setDogWagging] = useState(false)
  const [catTwitching, setCatTwitching] = useState(false)

  const particleIdRef = useRef(1)
  const lastHoverRef = useRef({ dog: 0, cat: 0 })
  const timersRef = useRef(new Set())

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((id) => clearTimeout(id))
      timers.clear()
    }
  }, [])

  const scheduleCleanup = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timersRef.current.delete(id)
      fn()
    }, ms)
    timersRef.current.add(id)
  }, [])

  const triggerPetReaction = useCallback(
    (pet, playSound = false) => {
      const id = particleIdRef.current++
      const isHeart = Math.random() < 0.58 || playSound
      const particle = {
        id,
        pet,
        kind: isHeart ? 'heart' : 'zzz',
        xOffset: (Math.random() - 0.5) * 26,
      }

      setParticles((prev) => [...prev.slice(-7), particle])
      scheduleCleanup(() => {
        setParticles((prev) => prev.filter((p) => p.id !== id))
      }, 2150)

      if (pet === 'dog') {
        setDogWagging(true)
        scheduleCleanup(() => setDogWagging(false), 980)
      } else {
        setCatTwitching(true)
        scheduleCleanup(() => setCatTwitching(false), 680)
      }

      if (playSound) {
        onPetInteract?.(pet)
      }
    },
    [onPetInteract, scheduleCleanup]
  )

  const handleHover = (pet) => {
    const now = Date.now()
    if (now - lastHoverRef.current[pet] < 1900) return
    lastHoverRef.current[pet] = now
    triggerPetReaction(pet, false)
  }

  const handleClick = (pet, e) => {
    e.stopPropagation()
    triggerPetReaction(pet, true)
  }

  return (
    <div className={`relative w-full h-full select-none ${className}`}>
      {/* Floating gentle hearts & zZz particles */}
      <div className="pointer-events-none absolute inset-0 overflow-visible z-20">
        {particles.map((p) => (
          <span
            key={p.id}
            className="animate-float-soft absolute font-editorial select-none"
            style={{
              left: `calc(${p.pet === 'dog' ? '34%' : '72%'} + ${p.xOffset}px)`,
              top: p.pet === 'dog' ? '14%' : '22%',
              color: p.kind === 'heart' ? '#f2d9b1' : '#bfd0e8',
              fontSize: p.kind === 'heart' ? '15px' : '12px',
              textShadow: '0 2px 10px rgba(8, 12, 22, 0.75)',
            }}
          >
            {p.kind === 'heart' ? '♥' : 'zZz'}
          </span>
        ))}
      </div>

      {/* Stylized 2D Illustrated Sleeping Dog & Curled-Up Cat nestled together */}
      <svg
        viewBox="0 0 360 165"
        className="w-full h-full overflow-visible drop-shadow-[0_12px_22px_rgba(4,7,14,0.68)]"
      >
        <defs>
          {/* Soft warm golden-oat coat for the sleeping dog */}
          <linearGradient id="dogFur" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9c8369" />
            <stop offset="58%" stopColor="#7c6652" />
            <stop offset="100%" stopColor="#58473b" />
          </linearGradient>

          <linearGradient id="dogBelly" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b8a287" />
            <stop offset="100%" stopColor="#85715c" />
          </linearGradient>

          {/* Soft muted slate-lavender coat for the curled-up cat */}
          <linearGradient id="catFur" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6c738a" />
            <stop offset="60%" stopColor="#4f566c" />
            <stop offset="100%" stopColor="#353b4d" />
          </linearGradient>

          {/* Cozy knitted pet cushion / folded blanket edge beneath them */}
          <linearGradient id="petBlanket" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#262e42" />
            <stop offset="50%" stopColor="#31394f" />
            <stop offset="100%" stopColor="#282d3f" />
          </linearGradient>
        </defs>

        {/* Soft cozy pet blanket / floor cushion beneath both pets */}
        <ellipse cx="184" cy="144" rx="158" ry="20" fill="#090d16" opacity="0.62" />
        <path
          d="M28 134 C46 116, 128 112, 190 116 C254 114, 318 120, 336 138 C328 152, 260 158, 184 157 C104 157, 40 150, 28 134 Z"
          fill="url(#petBlanket)"
          stroke="rgba(196, 210, 232, 0.08)"
          strokeWidth="1"
        />

        {/* Subtle warm hearth highlight across right edge of blanket & pets */}
        <ellipse
          cx="256"
          cy="128"
          rx="96"
          ry="36"
          fill="#e8a45c"
          style={{
            opacity: fireIntensity * 0.11,
            transition: 'opacity 600ms ease',
          }}
        />

        {/* Subtle pale lamplight highlight on left edge of blanket */}
        <ellipse
          cx="92"
          cy="132"
          rx="84"
          ry="28"
          fill="#f4e2b4"
          style={{
            opacity: lampBrightness * 0.08,
            transition: 'opacity 600ms ease',
          }}
        />

        {/* === SLEEPING DOG (Left-center, curled up peacefully) === */}
        <g
          role="button"
          tabIndex={0}
          onMouseEnter={() => handleHover('dog')}
          onClick={(e) => handleClick('dog', e)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleClick('dog', e)
            }
          }}
          aria-label="Sleeping dog — click to gently pet"
          className="cursor-pointer focus:outline-none"
          style={{ outline: 'none' }}
        >
          <title>Sleeping dog — click to gently pet</title>

          {/* Fluffy curled tail (gives a faint sleepy wag when petted) */}
          <g className={dogWagging ? 'animate-tail-wag' : ''}>
            <path
              d="M66 122 C44 114, 38 92, 54 84 C65 79, 76 89, 73 102 C71 109, 68 116, 66 122 Z"
              fill="#8d755e"
            />
            <path
              d="M52 88 C58 84, 65 88, 66 96"
              fill="none"
              stroke="#b8a186"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.48"
            />
          </g>

          {/* Breathing torso & curled back */}
          <g className="animate-dog-breathe">
            {/* Main sleeping dog body */}
            <path
              d="M58 124 C56 88, 86 64, 134 65 C176 66, 206 88, 208 122 C209 138, 186 144, 134 143 C84 143, 59 138, 58 124 Z"
              fill="url(#dogFur)"
            />

            {/* Pale moonlight rim along dog's upper back */}
            <path
              d="M78 78 C102 65, 142 64, 174 75"
              fill="none"
              stroke="#cad6e8"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.24"
            />

            {/* Soft lighter belly patch */}
            <ellipse cx="144" cy="126" rx="44" ry="15" fill="url(#dogBelly)" opacity="0.5" />

            {/* Cozy collar */}
            <path
              d="M116 89 Q131 99 147 93"
              fill="none"
              stroke="#6a4d4c"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="131" cy="97" r="2.6" fill="#d9c38f" opacity="0.82" />

            {/* Tucked front paws */}
            <ellipse cx="94" cy="133" rx="18" ry="8.5" fill="#a89178" />
            <ellipse cx="122" cy="136" rx="16" ry="7.5" fill="#9c846b" />

            {/* Resting head tucked near paws */}
            <g transform="translate(86, 86)">
              <ellipse cx="32" cy="24" rx="28" ry="22" fill="#988068" />
              {/* Lighter muzzle */}
              <ellipse cx="18" cy="30" rx="15" ry="11" fill="#b7a186" />
              {/* Soft floppy ear draped peacefully */}
              <path
                d="M42 12 C56 12, 62 28, 54 40 C48 45, 38 38, 39 24 Z"
                fill="#695545"
              />
              {/* Second cozy ear tucked behind */}
              <path
                d="M20 7 C14 1, 8 7, 12 16 Z"
                fill="#735d4b"
              />
              {/* Soft dark nose */}
              <ellipse cx="7" cy="30" rx="4.5" ry="3.3" fill="#2c2422" />
              {/* Peaceful closed sleeping eyes */}
              <path
                d="M19 23 Q23 26.5 27 23"
                fill="none"
                stroke="#2c2422"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
              <path
                d="M32 24 Q36 27 39 23.5"
                fill="none"
                stroke="#2c2422"
                strokeWidth="1.7"
                strokeLinecap="round"
                opacity="0.78"
              />
              {/* Tiny calm mouth curve */}
              <path
                d="M10 34 Q14 36.5 18 34.5"
                fill="none"
                stroke="#3d312c"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </g>
          </g>
        </g>

        {/* === CURLED-UP SLEEPING CAT (Snuggled right beside the dog) === */}
        <g
          role="button"
          tabIndex={0}
          onMouseEnter={() => handleHover('cat')}
          onClick={(e) => handleClick('cat', e)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              handleClick('cat', e)
            }
          }}
          aria-label="Sleeping cat — click to gently pet"
          className="cursor-pointer focus:outline-none"
          style={{ outline: 'none' }}
        >
          <title>Sleeping cat — click to gently pet</title>

          <g className="animate-cat-breathe">
            {/* Curled croissant-shaped sleeping cat body */}
            <path
              d="M198 124 C198 96, 224 81, 256 82 C288 83, 309 101, 308 126 C307 141, 286 146, 252 146 C218 146, 198 139, 198 124 Z"
              fill="url(#catFur)"
            />

            {/* Subtle muted tabby stripes along cat's back */}
            <path
              d="M238 86 Q243 96 239 106 M252 84 Q258 95 253 107 M267 86 Q272 96 268 106"
              fill="none"
              stroke="#353b4e"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0.58"
            />

            {/* Soft fireplace warm edge highlight on right curve of cat */}
            <path
              d="M282 91 C298 100, 305 113, 304 127"
              fill="none"
              stroke="#e9ad6a"
              strokeWidth="2.4"
              strokeLinecap="round"
              style={{
                opacity: fireIntensity * 0.32,
                transition: 'opacity 600ms ease',
              }}
            />

            {/* Cat head tucked peacefully */}
            <g transform="translate(216, 100)">
              {/* Left pointed ear (twitches gently when petted!) */}
              <g
                className={catTwitching ? 'animate-ear-twitch' : ''}
                style={{ transformOrigin: '10px 10px' }}
              >
                <path d="M5 13 L8 0 L18 9 Z" fill="#5b6279" />
                <path d="M7.5 11 L9.5 3.5 L15 9 Z" fill="#8e7b86" opacity="0.55" />
              </g>
              {/* Right pointed ear */}
              <path d="M26 8 L35 0 L37 13 Z" fill="#51586e" />
              <path d="M28 9 L34 3.5 L35 11 Z" fill="#8e7b86" opacity="0.48" />

              {/* Round sleepy cat face */}
              <ellipse cx="21" cy="21" rx="18.5" ry="15" fill="#636a82" />
              {/* Soft lighter muzzle */}
              <ellipse cx="20" cy="26" rx="8" ry="5.5" fill="#8c94aa" opacity="0.55" />

              {/* Peaceful closed crescent eyes */}
              <path
                d="M11 20 Q14.5 23 18 20"
                fill="none"
                stroke="#222634"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M24 20 Q27.5 23 31 20"
                fill="none"
                stroke="#222634"
                strokeWidth="1.6"
                strokeLinecap="round"
              />

              {/* Tiny muted nose */}
              <polygon points="19.5,24 22.5,24 21,26" fill="#a88c94" />

              {/* Delicate whiskers */}
              <g stroke="#b8c2d8" strokeWidth="0.9" opacity="0.45">
                <line x1="8" y1="24" x2="1" y2="23" />
                <line x1="8" y1="26.5" x2="1" y2="27.5" />
                <line x1="34" y1="24" x2="41" y2="23" />
                <line x1="34" y1="26.5" x2="41" y2="27.5" />
              </g>
            </g>

            {/* Tail curled neatly around cat's front paws */}
            <path
              d="M296 132 C288 145, 255 148, 232 142 C222 140, 219 135, 224 132 C230 130, 244 137, 266 136 C282 135, 291 130, 296 132 Z"
              fill="#464d63"
            />
          </g>
        </g>

        {/* Cozy Winter Draped Knit Blanket Fold Accent tucked warmly around the pets */}
        <g
          className="pointer-events-none"
          style={{
            opacity: season === 'winter' ? 1 : 0,
            transition: 'opacity 1000ms ease',
          }}
        >
          <path
            d="M44 139 C78 128, 128 134, 178 130 C230 126, 286 124, 326 137 C318 153, 254 159, 184 158 C110 158, 56 152, 44 139 Z"
            fill="#3b4158"
            opacity="0.92"
          />
          <path
            d="M52 140 C92 131, 134 136, 180 132 C232 128, 284 127, 320 138"
            fill="none"
            stroke="#c7d2e4"
            strokeWidth="1.6"
            strokeDasharray="4 4"
            opacity="0.28"
          />
          <path
            d="M72 148 C126 142, 224 140, 298 147"
            fill="none"
            stroke="#e8c89c"
            strokeWidth="1.2"
            opacity={0.14 + fireIntensity * 0.16}
          />
        </g>
      </svg>
    </div>
  )
}
