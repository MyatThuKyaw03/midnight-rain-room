import { useState } from 'react'
import {
  Link2,
  Loader2,
  Power,
  Radio,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react'

function getDialPercent(frequency, stationIndex, total) {
  const num = parseFloat(frequency)
  if (Number.isFinite(num) && num >= 87 && num <= 109) {
    return Math.max(8, Math.min(92, ((num - 87.5) / (108 - 87.5)) * 84 + 8))
  }
  const count = Math.max(1, total)
  return 12 + ((stationIndex % count) / Math.max(1, count - 1)) * 76
}

/**
 * Vintage wooden tabletop radio sitting on the fireplace mantelpiece.
 * Features walnut wood casing, woven speaker grille, backlit warm-amber
 * frequency scale, animated tuning needle, and two tactile rotary knobs.
 */
export default function MantelRadio({
  radioOn = false,
  radioStatus = 'off', // 'off' | 'tuning' | 'playing' | 'weak'
  station = null,
  customStreamUrl = null,
  stationIndex = 0,
  totalStations = 3,
  sleepFade = 1,
  onClick,
  className = '',
}) {
  const dialGlow = radioOn ? Math.max(0, sleepFade) : 0
  const needlePct = getDialPercent(
    station?.frequency,
    stationIndex,
    totalStations
  )
  // Map dial percent (8..92) to SVG dial x range (72..129)
  const needleX = 72 + ((needlePct - 8) / 84) * 57
  const knobAngle = ((needlePct - 50) / 42) * 110

  const handleActivate = (e) => {
    e.stopPropagation()
    onClick?.()
  }

  const activeName = customStreamUrl
    ? 'Custom FM Stream'
    : station?.name || 'Myanmar FM'

  const tooltipText = radioOn
    ? `${activeName}${!customStreamUrl && station?.frequency ? ` · ${station.frequency} MHz` : ''} — click to tune`
    : 'Vintage Radio — click to tune Myanmar FM'

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleActivate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          handleActivate(e)
        }
      }}
      title={tooltipText}
      aria-label={tooltipText}
      className={`group/radio relative cursor-pointer select-none focus:outline-none focus-visible:ring-1 focus-visible:ring-amber-200/50 rounded-md ${className}`}
    >
      {/* Soft warm-amber glow emitted by backlit dial across chimney wall & mantel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-8 -top-6 -bottom-3 rounded-full blur-xl transition-opacity duration-700"
        style={{
          opacity: dialGlow * 0.78,
          background:
            'radial-gradient(ellipse 68% 62% at 64% 55%, rgba(244, 198, 114, 0.34), rgba(220, 152, 68, 0.12) 55%, transparent 80%)',
        }}
      />

      <svg
        viewBox="0 0 156 96"
        className="relative z-10 w-full h-full overflow-visible drop-shadow-[0_6px_12px_rgba(3,6,14,0.75)]"
      >
        <defs>
          {/* Warm walnut timber cabinet */}
          <linearGradient id="walnutCase" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#654736" />
            <stop offset="45%" stopColor="#4c3529" />
            <stop offset="100%" stopColor="#32221b" />
          </linearGradient>

          <linearGradient id="walnutTop" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#775540" />
            <stop offset="55%" stopColor="#5b3f30" />
            <stop offset="100%" stopColor="#3e2a20" />
          </linearGradient>

          {/* Backlit warm-amber analog dial */}
          <linearGradient id="amberDialLit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f7dca1" />
            <stop offset="55%" stopColor="#e8b864" />
            <stop offset="100%" stopColor="#c48636" />
          </linearGradient>

          {/* Woven speaker cloth pattern */}
          <pattern
            id="speakerWeave"
            width="4"
            height="4"
            patternUnits="userSpaceOnUse"
          >
            <rect width="4" height="4" fill="#2c241f" />
            <path
              d="M0 1.5 H4 M1.5 0 V4"
              stroke="#5b4a3d"
              strokeWidth="0.7"
              opacity="0.6"
            />
          </pattern>
        </defs>

        {/* Delicate tilted vintage telescoping aerial antenna */}
        <line
          x1="128"
          y1="19"
          x2="149"
          y2="-8"
          stroke="#8b8e9a"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.62"
        />
        <circle cx="149.5" cy="-8.5" r="1.8" fill="#b4b7c2" opacity="0.7" />

        {/* Subtle resting shadow on mantelpiece */}
        <ellipse cx="78" cy="91.5" rx="68" ry="4" fill="#06080f" opacity="0.68" />

        {/* Tiny brass/rubber feet */}
        <rect x="20" y="86" width="12" height="5" rx="1.5" fill="#1e1715" />
        <rect x="124" y="86" width="12" height="5" rx="1.5" fill="#1e1715" />

        {/* Main rounded walnut wood radio housing */}
        <rect
          x="10"
          y="18"
          width="136"
          height="70"
          rx="10"
          fill="url(#walnutCase)"
          stroke="#7e5b44"
          strokeOpacity="0.4"
          strokeWidth="1.2"
        />

        {/* Subtle upper wooden bevel sheen */}
        <path
          d="M20 20 H136"
          stroke="url(#walnutTop)"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Recessed dark front faceplate */}
        <rect
          x="17"
          y="25"
          width="122"
          height="56"
          rx="6"
          fill="#1b1819"
          stroke="#594133"
          strokeOpacity="0.45"
          strokeWidth="1"
        />

        {/* Left: Woven Vintage Speaker Grille with subtle brass trim */}
        <rect
          x="22"
          y="30"
          width="42"
          height="46"
          rx="4"
          fill="url(#speakerWeave)"
          stroke="#8a6c4c"
          strokeOpacity="0.42"
          strokeWidth="1"
        />
        {/* Horizontal brass accent bar across speaker cloth */}
        <line
          x1="24"
          y1="53"
          x2="62"
          y2="53"
          stroke="#c8a870"
          strokeWidth="1.2"
          opacity="0.42"
        />
        <circle cx="43" cy="53" r="2.2" fill="#d9ba7f" opacity="0.55" />

        {/* Right Upper: Analog Frequency Scale Window */}
        <rect
          x="70"
          y="30"
          width="63"
          height="22"
          rx="3"
          fill="#12141b"
          stroke="#6b5643"
          strokeOpacity="0.5"
          strokeWidth="0.9"
        />

        {/* Softly backlit warm-amber scale glow (lights up when radio is ON) */}
        <rect
          x="71"
          y="31"
          width="61"
          height="20"
          rx="2.3"
          fill="url(#amberDialLit)"
          style={{
            opacity: dialGlow * 0.88,
            transition: 'opacity 600ms ease',
          }}
        />

        {/* Analog frequency scale tick marks */}
        <g
          stroke={radioOn ? '#3f2812' : '#4b5568'}
          strokeWidth="0.85"
          opacity={radioOn ? 0.78 : 0.45}
        >
          <line x1="74" y1="45" x2="129" y2="45" strokeWidth="0.7" />
          {[76, 82, 88, 94, 100, 106, 112, 118, 124].map((x, idx) => (
            <line
              key={x}
              x1={x}
              y1={idx % 2 === 0 ? 37 : 40}
              x2={x}
              y2="45"
            />
          ))}
        </g>

        {/* Animated sliding analog tuning needle */}
        <g
          style={{
            transform: `translateX(${needleX - 72}px)`,
            transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <line
            x1="72"
            y1="32"
            x2="72"
            y2="49.5"
            stroke={radioOn ? '#fff2d2' : '#7b6b58'}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle
            cx="72"
            cy="35"
            r="1.7"
            fill={radioOn ? '#d95838' : '#584a40'}
          />
        </g>

        {/* Glass reflection highlight over tuning scale */}
        <path
          d="M72 32 L130 32 L122 39 L72 37 Z"
          fill="#ffffff"
          opacity="0.1"
        />

        {/* Right Lower: Two Tactile Rotary Knobs (Power/Vol + Tuning) */}
        {/* Left knob — Power / Volume */}
        <g transform="translate(86, 66)">
          <circle
            cx="0"
            cy="0"
            r="8.2"
            fill="#29211d"
            stroke="#b59461"
            strokeOpacity="0.6"
            strokeWidth="1.2"
          />
          <circle cx="0" cy="0" r="5.6" fill="#3a2e28" />
          <line
            x1="0"
            y1="0"
            x2={radioOn ? '3.5' : '-3.5'}
            y2="-3.5"
            stroke="#e4c993"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </g>

        {/* Tiny power pilot jewel between knobs */}
        <circle
          cx="102"
          cy="66"
          r="2.1"
          fill={
            !radioOn
              ? '#343946'
              : radioStatus === 'weak'
                ? '#d9845b'
                : '#f7d688'
          }
          style={{
            opacity: radioOn ? Math.max(0.25, sleepFade) : 0.65,
            transition: 'all 400ms ease',
          }}
        />

        {/* Right knob — Analog Tuning Knob (rotates smoothly with station frequency) */}
        <g transform="translate(118, 66)">
          <circle
            cx="0"
            cy="0"
            r="8.2"
            fill="#29211d"
            stroke="#b59461"
            strokeOpacity="0.6"
            strokeWidth="1.2"
          />
          <g
            style={{
              transform: `rotate(${knobAngle}deg)`,
              transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <circle cx="0" cy="0" r="5.6" fill="#3a2e28" />
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="-4.6"
              stroke="#e4c993"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </g>
        </g>
      </svg>

      {/* Subtle hover pill */}
      <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 opacity-0 group-hover/radio:opacity-100 transition-opacity duration-250 px-2 py-0.5 rounded-full bg-slate-950/80 backdrop-blur-sm border border-amber-200/20 text-[9px] tracking-wide text-amber-100/95 whitespace-nowrap shadow-md z-20">
        {radioOn ? activeName : 'Myanmar FM Radio'}
      </div>
    </div>
  )
}

/**
 * Compact Frosted-Glass Radio Tuner Popover (shared by mantelpiece click & ControlDock).
 */
export function RadioTunerPopover({
  radioOn,
  radioStatus, // 'off' | 'tuning' | 'playing' | 'weak'
  stations = [],
  stationsLoading = false,
  stationIndex = 0,
  activeStation = null,
  customStreamUrl = null,
  radioVolume = 0.55,
  onTogglePower,
  onSelectStation,
  onPrevStation,
  onNextStation,
  onRadioVolumeChange,
  onLoadCustomStream,
  onClearCustomStream,
  onClose,
}) {
  const [streamInput, setStreamInput] = useState('')
  const [streamError, setStreamError] = useState('')

  const needlePct = getDialPercent(
    activeStation?.frequency,
    stationIndex,
    stations.length
  )

  const handleCustomSubmit = (e) => {
    e.preventDefault()
    setStreamError('')
    const ok = onLoadCustomStream(streamInput)
    if (!ok) {
      setStreamError('Paste a valid http:// or https:// MP3/AAC stream URL.')
    } else {
      setStreamInput('')
    }
  }

  const statusBadge = !radioOn
    ? { text: 'Standby', cls: 'text-slate-400 bg-slate-800/70 border-slate-200/10' }
    : radioStatus === 'playing'
      ? { text: 'On Air', cls: 'text-amber-100 bg-amber-200/15 border-amber-200/30' }
      : radioStatus === 'weak'
        ? {
            text: 'Signal Weak — Retuning…',
            cls: 'text-orange-200 bg-orange-200/12 border-orange-200/25',
          }
        : { text: 'Tuning…', cls: 'text-amber-100/85 bg-amber-100/10 border-amber-100/20' }

  return (
    <div className="w-[310px] sm:w-[356px] space-y-3.5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200/10 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-200/12 border border-amber-200/20 text-amber-200/90">
            <Radio className="h-3.5 w-3.5" />
          </div>
          <div>
            <h3 className="text-xs font-medium tracking-wide uppercase text-slate-200">
              Myanmar FM Radio
            </h3>
            <p className="text-[11px] text-slate-400/85">
              Mantelpiece analog tuner
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePower}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border transition cursor-pointer ${
              radioOn
                ? 'bg-amber-200/18 border-amber-200/35 text-amber-100'
                : 'bg-slate-800/75 border-slate-200/12 text-slate-300 hover:text-slate-100'
            }`}
            title={radioOn ? 'Turn radio off' : 'Turn radio on'}
          >
            <Power className="h-3 w-3" />
            {radioOn ? 'On' : 'Off'}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 cursor-pointer"
              aria-label="Close radio tuner"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Backlit Warm-Amber Analog Dial Readout */}
      <div
        className={`relative rounded-xl border px-3 py-2.5 transition-all duration-500 ${
          radioOn
            ? 'bg-gradient-to-b from-[#2c2116]/90 to-[#1a1411]/95 border-amber-200/25 shadow-[inset_0_0_24px_rgba(235,176,78,0.14)]'
            : 'bg-slate-950/75 border-slate-200/[0.08]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-medium text-amber-100/95 truncate">
              {customStreamUrl
                ? 'Custom Stream'
                : activeStation?.name || 'Padamyar FM'}
            </div>
            <div className="text-[10px] text-slate-400 truncate mt-0.5">
              {customStreamUrl
                ? customStreamUrl
                : `${activeStation?.location || 'Myanmar'} · ${activeStation?.tags || 'FM'}`}
            </div>
          </div>
          <span
            className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusBadge.cls}`}
          >
            {(radioStatus === 'tuning' || radioStatus === 'weak') && radioOn && (
              <Loader2 className="h-2.5 w-2.5 animate-spin" />
            )}
            {statusBadge.text}
          </span>
        </div>

        {/* Visual FM frequency ruler + animated sliding needle */}
        <div className="mt-2.5 relative h-6 flex flex-col justify-end">
          <div className="flex justify-between text-[9px] font-mono-readout text-amber-100/45 px-1">
            <span>88</span>
            <span>92</span>
            <span>96</span>
            <span>100</span>
            <span>104</span>
            <span>108</span>
          </div>
          <div className="relative mt-0.5 h-[5px] rounded-full bg-slate-900/90 border border-amber-100/10 overflow-hidden">
            <div
              className="absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(245, 212, 138, 0.55) 0px, rgba(245, 212, 138, 0.55) 1px, transparent 1px, transparent 8px)',
              }}
            />
          </div>
          {/* Sliding analog amber needle */}
          <div
            className="pointer-events-none absolute bottom-0 w-[2px] h-4 rounded-full"
            style={{
              left: `${needlePct}%`,
              backgroundColor: radioOn ? '#f6d285' : '#64748b',
              boxShadow: radioOn ? '0 0 8px rgba(246, 210, 133, 0.9)' : 'none',
              transition: 'left 650ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </div>

        {/* Weak signal quick recovery bar */}
        {radioOn && radioStatus === 'weak' && (
          <div className="mt-2 pt-2 border-t border-amber-100/10 flex items-center justify-between text-[11px]">
            <span className="text-orange-200/90">
              Signal Weak — Retuning...
            </span>
            <button
              type="button"
              onClick={onNextStation}
              className="inline-flex items-center gap-1 rounded-full bg-amber-100/18 hover:bg-amber-100/28 border border-amber-100/25 px-2.5 py-0.5 text-[10px] font-medium text-amber-100 transition cursor-pointer"
            >
              <SkipForward className="h-3 w-3" />
              Next Station
            </button>
          </div>
        )}
      </div>

      {/* Prev / Next Station + Volume */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onPrevStation}
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900/65 hover:bg-slate-800/80 border border-slate-200/10 px-2.5 py-1.5 text-[11px] text-slate-200 transition cursor-pointer"
          title="Previous station"
        >
          <SkipBack className="h-3.5 w-3.5" />
          Prev
        </button>
        <button
          type="button"
          onClick={onNextStation}
          className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-900/65 hover:bg-slate-800/80 border border-slate-200/10 px-2.5 py-1.5 text-[11px] text-slate-200 transition cursor-pointer"
          title="Next station"
        >
          Next
          <SkipForward className="h-3.5 w-3.5" />
        </button>

        <div className="flex-1 flex items-center gap-2 pl-1">
          <Volume2 className="h-3.5 w-3.5 text-amber-200/75 shrink-0" />
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={radioVolume}
            onChange={(e) => onRadioVolumeChange(parseFloat(e.target.value))}
            className="cozy-slider w-full"
            aria-label="Radio volume"
          />
          <span className="font-mono-readout text-[10px] text-slate-400 w-7 text-right">
            {Math.round(radioVolume * 100)}%
          </span>
        </div>
      </div>

      {/* Live Myanmar FM Station List */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>
            Myanmar Stations ({stations.length})
            {stationsLoading ? ' · updating…' : ''}
          </span>
          {customStreamUrl && (
            <button
              type="button"
              onClick={onClearCustomStream}
              className="inline-flex items-center gap-1 text-[10px] text-amber-200/85 hover:text-amber-100 cursor-pointer"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              Back to Myanmar FM
            </button>
          )}
        </div>

        <div className="max-h-[146px] overflow-y-auto space-y-1 pr-0.5">
          {stations.map((st, idx) => {
            const isSelected = !customStreamUrl && idx === stationIndex
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStation(idx)}
                className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] border transition cursor-pointer ${
                  isSelected
                    ? 'bg-amber-100/12 border-amber-200/25 text-amber-100'
                    : 'bg-slate-900/40 border-transparent hover:bg-slate-800/65 text-slate-300/90'
                }`}
              >
                <span className="truncate pr-2 font-medium">{st.name}</span>
                <span className="font-mono-readout text-[10px] text-slate-400 shrink-0">
                  {st.frequency} MHz
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Paste Custom Stream URL */}
      <form
        onSubmit={handleCustomSubmit}
        className="pt-2 border-t border-slate-200/10 space-y-1.5"
      >
        <label
          htmlFor="custom-radio-stream"
          className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300"
        >
          <Link2 className="h-3 w-3 text-amber-200/80" />
          Paste Custom Stream URL
        </label>
        <div className="flex gap-1.5">
          <input
            id="custom-radio-stream"
            type="text"
            value={streamInput}
            onChange={(e) => {
              setStreamInput(e.target.value)
              if (streamError) setStreamError('')
            }}
            placeholder="https://... (MP3 / AAC internet radio)"
            className="flex-1 min-w-0 rounded-lg bg-slate-950/70 border border-slate-200/12 focus:border-amber-200/35 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-amber-100/16 hover:bg-amber-100/26 border border-amber-200/25 px-3 py-1.5 text-xs font-medium text-amber-100 transition cursor-pointer shrink-0"
          >
            Tune
          </button>
        </div>
        {streamError && (
          <p className="text-[11px] text-rose-300/90">{streamError}</p>
        )}
      </form>
    </div>
  )
}
