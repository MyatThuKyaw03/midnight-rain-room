import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CloudRain, Moon, Sparkles } from 'lucide-react'
import { AmbientAudioEngine } from './audio/ambientEngine'
import BedsideTable from './components/BedsideTable'
import ControlDock from './components/ControlDock'
import Fireplace from './components/Fireplace'
import RainWindow from './components/RainWindow'
import SleepingPets from './components/SleepingPets'
import YouTubeTV from './components/YouTubeTV'
import {
  FIRE_LEVELS,
  LAMP_STATES,
  RAIN_LEVELS,
  getMoodById,
  parseYouTubeInput,
} from './data/moodChannels'
import { buildShareVibeUrl, parseRoomStateFromUrl } from './utils/urlState'

const FIRE_INTENSITY_MAP = {
  off: 0,
  low: 0.42,
  cozy: 0.78,
  bright: 1.0,
}

const LAMP_BRIGHTNESS_MAP = {
  soft: 1.0,
  dim: 0.42,
  off: 0,
}

export default function App() {
  // Hydrate initial room state from shareable URL query parameters if present
  const initialParsed = useMemo(() => parseRoomStateFromUrl(), [])
  const initState = initialParsed.state

  // Entry overlay state (unlocks Web Audio + YouTube playback cleanly on click)
  const [hasEntered, setHasEntered] = useState(false)

  // Core room & shareable vibe state
  const [mood, setMood] = useState(initState.mood)
  const [channelIndex, setChannelIndex] = useState(initState.channelIndex)
  const [customVideoId, setCustomVideoId] = useState(initState.customVideoId)
  const [customPlaylistId, setCustomPlaylistId] = useState(
    initState.customPlaylistId
  )
  const [rainLevel, setRainLevel] = useState(initState.rain)
  const [fireLevel, setFireLevel] = useState(initState.fire)
  const [lampState, setLampState] = useState(initState.lamp)
  const [roomDim, setRoomDim] = useState(initState.dim)

  // TV & visual toggles
  const [tvPower, setTvPower] = useState(true)
  const [tvPlaying, setTvPlaying] = useState(false)
  const [scanlines, setScanlines] = useState(true)

  // Procedural audio mixer volumes
  const [rainVolume, setRainVolume] = useState(0.62)
  const [fireVolume, setFireVolume] = useState(0.48)
  const [thunderVolume, setThunderVolume] = useState(0.45)
  const [thunderEnabled, setThunderEnabled] = useState(true)
  const [tvVolume, setTvVolume] = useState(0.65)
  const [muted, setMuted] = useState(false)

  // Distant lightning visual pulse synced to Web Audio thunder
  const [lightningFlash, setLightningFlash] = useState(0)

  // Floating dock visibility, Zen mode & active popover panel
  const [dockVisible, setDockVisible] = useState(true)
  const [zenMode, setZenMode] = useState(false)
  const [activePanel, setActivePanel] = useState(null)

  // Sleep timer state
  const [sleepTotalSec, setSleepTotalSec] = useState(0)
  const [sleepRemainingSec, setSleepRemainingSec] = useState(0)
  const [sleepActive, setSleepActive] = useState(false)
  const [sleepFinished, setSleepFinished] = useState(false)
  const [sleepFade, setSleepFade] = useState(1)

  // Share toast feedback
  const [toastMsg, setToastMsg] = useState('')
  const [justCopied, setJustCopied] = useState(false)

  const audioEngineRef = useRef(null)
  const tvRef = useRef(null)
  const inactivityTimerRef = useRef(null)
  const toastTimerRef = useRef(null)
  const lightningDecayRef = useRef(null)
  const sleepEndAtRef = useRef(0)

  const currentMood = useMemo(() => getMoodById(mood), [mood])
  const currentChannel = useMemo(() => {
    const list = currentMood.channels
    return list[channelIndex % list.length] || list[0]
  }, [currentMood, channelIndex])

  const activeVideoId = customVideoId || currentChannel?.id || ''
  const channelNumber = customPlaylistId
    ? 'PL'
    : customVideoId
      ? 'AUX'
      : String(channelIndex + 1).padStart(2, '0')

  const showToast = useCallback((message) => {
    setToastMsg(message)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2900)
  }, [])

  // Trigger a soft double-pulse distant lightning flash in the window & room moonlight
  const triggerLightningVisual = useCallback((strength = 0.75) => {
    if (lightningDecayRef.current) clearTimeout(lightningDecayRef.current)
    setLightningFlash(strength)
    lightningDecayRef.current = setTimeout(() => {
      setLightningFlash(strength * 0.25)
      lightningDecayRef.current = setTimeout(() => {
        setLightningFlash(strength * 0.7)
        lightningDecayRef.current = setTimeout(() => {
          setLightningFlash(0)
        }, 170)
      }, 90)
    }, 110)
  }, [])

  // Instantiate and cleanly dispose procedural AmbientAudioEngine
  useEffect(() => {
    const engine = new AmbientAudioEngine()
    engine.setRainLevel(initState.rain)
    engine.setFireLevel(initState.fire)
    engine.setOnLightning((strength) => triggerLightningVisual(strength))
    audioEngineRef.current = engine

    return () => {
      if (lightningDecayRef.current) clearTimeout(lightningDecayRef.current)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current)
      engine.dispose()
      audioEngineRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerLightningVisual])

  // Synchronize audio parameters smoothly to AmbientAudioEngine
  useEffect(() => {
    audioEngineRef.current?.setRainLevel(rainLevel)
  }, [rainLevel])

  useEffect(() => {
    audioEngineRef.current?.setFireLevel(fireLevel)
  }, [fireLevel])

  useEffect(() => {
    audioEngineRef.current?.setRainVolume(rainVolume)
  }, [rainVolume])

  useEffect(() => {
    audioEngineRef.current?.setFireVolume(fireVolume)
  }, [fireVolume])

  useEffect(() => {
    audioEngineRef.current?.setThunderVolume(thunderVolume)
  }, [thunderVolume])

  useEffect(() => {
    audioEngineRef.current?.setThunderEnabled(thunderEnabled)
  }, [thunderEnabled])

  useEffect(() => {
    audioEngineRef.current?.setMuted(muted)
  }, [muted])

  useEffect(() => {
    audioEngineRef.current?.setSleepFade(sleepFade)
  }, [sleepFade])

  // Auto-fade floating dock after mouse inactivity when no panel is open
  const resetInactivityTimer = useCallback(() => {
    setDockVisible(true)
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current)
    inactivityTimerRef.current = setTimeout(() => {
      setDockVisible(false)
    }, 6500)
  }, [])

  useEffect(() => {
    if (!hasEntered || zenMode) return
    resetInactivityTimer()

    const handleActivity = () => resetInactivityTimer()
    window.addEventListener('pointermove', handleActivity, { passive: true })
    window.addEventListener('pointerdown', handleActivity, { passive: true })
    window.addEventListener('keydown', handleActivity)

    return () => {
      window.removeEventListener('pointermove', handleActivity)
      window.removeEventListener('pointerdown', handleActivity)
      window.removeEventListener('keydown', handleActivity)
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current)
    }
  }, [hasEntered, zenMode, resetInactivityTimer])

  // Sleep Timer countdown & smooth drift-off fade curve
  useEffect(() => {
    if (!sleepActive || sleepTotalSec <= 0) return

    const tick = () => {
      const remaining = Math.max(0, (sleepEndAtRef.current - Date.now()) / 1000)
      setSleepRemainingSec(remaining)

      // For the 10-second demo, fade gently over the entire 10s so the user can watch
      // the full drift-off sequence; for longer timers, fade smoothly over the last 25% (up to 4 min).
      const fadeWindow =
        sleepTotalSec <= 15 ? sleepTotalSec : Math.min(240, sleepTotalSec * 0.25)

      if (remaining <= fadeWindow) {
        const linear = Math.max(0, remaining / fadeWindow)
        // Smooth ease-out curve for cozy dimming
        setSleepFade(linear * linear * (3 - 2 * linear))
      } else {
        setSleepFade(1)
      }

      if (remaining <= 0) {
        setSleepActive(false)
        setSleepFinished(true)
        setSleepFade(0)
        setTvPower(false)
        setActivePanel(null)
      }
    }

    tick()
    const interval = setInterval(tick, 180)
    return () => clearInterval(interval)
  }, [sleepActive, sleepTotalSec])

  // --- Handlers ---

  const handleEnterRoom = async () => {
    setHasEntered(true)
    await audioEngineRef.current?.start()
  }

  const handleSelectMood = (nextMoodId) => {
    setMood(nextMoodId)
    setChannelIndex(0)
    setCustomVideoId(null)
    setCustomPlaylistId(null)
    if (!tvPower) setTvPower(true)
  }

  const handlePrevChannel = useCallback(() => {
    const len = currentMood.channels.length
    setCustomVideoId(null)
    setCustomPlaylistId(null)
    setChannelIndex((idx) => (idx - 1 + len) % len)
  }, [currentMood.channels.length])

  const handleNextChannel = useCallback(() => {
    const len = currentMood.channels.length
    setCustomVideoId(null)
    setCustomPlaylistId(null)
    setChannelIndex((idx) => (idx + 1) % len)
  }, [currentMood.channels.length])

  const handleLoadCustomUrl = (raw) => {
    const parsed = parseYouTubeInput(raw)
    if (!parsed) return false
    setCustomVideoId(parsed.videoId)
    setCustomPlaylistId(parsed.playlistId)
    if (!tvPower) setTvPower(true)
    showToast(
      parsed.playlistId
        ? 'Tuned TV to your YouTube playlist'
        : 'Tuned TV to your YouTube link'
    )
    return true
  }

  const handleClearCustomUrl = () => {
    setCustomVideoId(null)
    setCustomPlaylistId(null)
  }

  const handleLampChange = useCallback((nextState) => {
    setLampState(nextState)
    audioEngineRef.current?.playLampClick(nextState !== 'off')
  }, [])

  const handleCycleLamp = useCallback(() => {
    const order = LAMP_STATES.map((l) => l.id)
    setLampState((prev) => {
      const next = order[(order.indexOf(prev) + 1) % order.length]
      audioEngineRef.current?.playLampClick(next !== 'off')
      return next
    })
  }, [])

  const handleCycleRain = useCallback(() => {
    const order = RAIN_LEVELS.map((r) => r.id)
    setRainLevel((prev) => order[(order.indexOf(prev) + 1) % order.length])
  }, [])

  const handleCycleFire = useCallback(() => {
    const order = FIRE_LEVELS.map((f) => f.id)
    setFireLevel((prev) => order[(order.indexOf(prev) + 1) % order.length])
  }, [])

  const handleRefreshTea = useCallback(() => {
    audioEngineRef.current?.playTeaShimmer()
  }, [])

  const handlePetInteract = useCallback((pet) => {
    audioEngineRef.current?.playPetComfort(pet)
  }, [])

  const handleStartSleepTimer = (seconds) => {
    setSleepFinished(false)
    setSleepFade(1)
    setSleepTotalSec(seconds)
    setSleepRemainingSec(seconds)
    sleepEndAtRef.current = Date.now() + seconds * 1000
    setSleepActive(true)
    setActivePanel(null)
    showToast(
      seconds <= 15
        ? '10-second drift-off preview started'
        : `Sleep timer set for ${Math.round(seconds / 60)} minutes`
    )
  }

  const handleCancelSleepTimer = () => {
    setSleepActive(false)
    setSleepTotalSec(0)
    setSleepRemainingSec(0)
    setSleepFade(1)
    showToast('Sleep timer canceled')
  }

  const handleWakeRoom = () => {
    setSleepFinished(false)
    setSleepActive(false)
    setSleepTotalSec(0)
    setSleepRemainingSec(0)
    setSleepFade(1)
    setTvPower(true)
    audioEngineRef.current?.playLampClick(true)
  }

  const handleShareVibe = async () => {
    const shareUrl = buildShareVibeUrl({
      videoId: activeVideoId,
      playlistId: customPlaylistId,
      mood,
      rain: rainLevel,
      fire: fireLevel,
      lamp: lampState,
      dim: roomDim,
    })

    // Sync browser URL cleanly without reloading
    try {
      window.history.replaceState(null, '', shareUrl)
    } catch {
      // Ignore history errors in restricted frames
    }

    let copied = false
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl)
        copied = true
      } catch {
        copied = false
      }
    }

    if (!copied) {
      // Graceful fallback copy textarea
      try {
        const el = document.createElement('textarea')
        el.value = shareUrl
        el.setAttribute('readonly', '')
        el.style.position = 'fixed'
        el.style.opacity = '0'
        document.body.appendChild(el)
        el.select()
        copied = document.execCommand('copy')
        document.body.removeChild(el)
      } catch {
        copied = false
      }
    }

    setJustCopied(true)
    setTimeout(() => setJustCopied(false), 2200)
    showToast(
      copied
        ? 'Vibe link copied — share this rainy night'
        : 'Vibe URL updated in your address bar'
    )
  }

  // Quiet keyboard shortcuts (H = Zen UI, L = Lamp, M = Mute)
  useEffect(() => {
    if (!hasEntered) return
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) {
        return
      }
      if (e.key === 'h' || e.key === 'H') {
        setZenMode((z) => !z)
        setActivePanel(null)
      } else if (e.key === 'l' || e.key === 'L') {
        handleCycleLamp()
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((m) => !m)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hasEntered, handleCycleLamp])

  // Derived lighting multipliers
  const effectiveFire = (FIRE_INTENSITY_MAP[fireLevel] ?? 0.78) * sleepFade
  const effectiveLamp = (LAMP_BRIGHTNESS_MAP[lampState] ?? 1) * sleepFade
  const dimmerOpacity = Math.min(
    0.92,
    (roomDim / 100) * 0.82 + (1 - sleepFade) * 0.88
  )

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0b101b] select-none">
      {/* ================================================================ */}
      {/* LAYER 1: BEDROOM ARCHITECTURE (Back Wall, Floorboards, Baseboard) */}
      {/* ================================================================ */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {/* Matte pale late-night bedroom back wall */}
        <div
          className="absolute inset-x-0 top-0 h-[69%] transition-colors duration-1000"
          style={{
            background:
              'linear-gradient(180deg, #0d1422 0%, #141d2e 52%, #182032 100%)',
          }}
        />

        {/* Subtle wall vignette & soft lavender-slate corner shadow */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 70% at 50% 42%, transparent 38%, rgba(7, 10, 18, 0.58) 100%)',
          }}
        />

        {/* Subtle horizontal wall molding / baseboard */}
        <div className="absolute inset-x-0 top-[68.5%] h-[10px] bg-gradient-to-b from-[#232b3b] via-[#181e2c] to-[#111520] border-t border-slate-300/[0.08]" />

        {/* Bedroom wooden floor in soft dark perspective */}
        <div
          className="absolute inset-x-0 top-[69.5%] bottom-0"
          style={{
            background:
              'linear-gradient(180deg, #121622 0%, #171a26 42%, #10131d 100%)',
          }}
        >
          {/* Subtle wood floorboard seams */}
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'repeating-linear-gradient(180deg, transparent 0px, transparent 26px, rgba(5, 8, 16, 0.7) 26px, rgba(5, 8, 16, 0.7) 28px)',
            }}
          />

          {/* Cozy woven bedroom rug under the TV console & sleeping pets */}
          <div
            className="absolute left-1/2 -translate-x-1/2 top-[10%] w-[78%] max-w-[980px] h-[68%] rounded-[48%]"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(39, 46, 66, 0.64) 0%, rgba(28, 33, 49, 0.5) 66%, transparent 76%)',
            }}
          />
        </div>

        {/* Quiet lived-in floating wall shelf above the TV (desktop only) */}
        <div className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-[5.5%] w-[260px]">
          <svg
            viewBox="0 0 260 50"
            className="w-full h-12 opacity-65"
            aria-hidden="true"
          >
            {/* Tiny books & trailing pothos plant silhouette */}
            <rect x="28" y="21" width="9" height="22" rx="1" fill="#2d364a" />
            <rect x="39" y="17" width="8" height="26" rx="1" fill="#46393c" />
            <rect x="49" y="24" width="7" height="19" rx="1" fill="#3a4356" />
            <rect x="59" y="34" width="26" height="9" rx="1" fill="#2e3545" />
            {/* Small ceramic pot & subtle vine */}
            <path d="M202 28 L220 28 L218 43 L204 43 Z" fill="#2d3444" />
            <path
              d="M211 28 C214 19, 224 19, 226 29 C229 38, 226 46, 222 50"
              fill="none"
              stroke="#334549"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="225" cy="34" r="3" fill="#394d50" />
            <circle cx="222" cy="43" r="2.6" fill="#394d50" />
            {/* Minimal timber floating shelf */}
            <rect x="10" y="42" width="240" height="5" rx="2" fill="#2d2629" />
          </svg>
        </div>

        {/* Subtle Mood Ambient Room Tint & Lighting Warmth Wash */}
        <div
          className="absolute inset-0 transition-all duration-1000"
          style={{
            background: `radial-gradient(ellipse 90% 80% at 50% 45%, ${currentMood.roomTint}, transparent 75%), radial-gradient(circle at 75% 70%, ${currentMood.warmthOverlay}, transparent 65%)`,
          }}
        />

        {/* Subtle room-wide distant lightning moonlight pulse (Heavy Downpour) */}
        <div
          className="absolute inset-0 transition-opacity duration-150"
          style={{
            opacity: lightningFlash * 0.24,
            background:
              'radial-gradient(ellipse 75% 85% at 18% 34%, rgba(210, 226, 248, 0.55), transparent 72%)',
          }}
        />

        {/* Subtle tactile room film grain */}
        <div className="absolute inset-0 room-grain opacity-75" />
      </div>

      {/* ================================================================ */}
      {/* LAYER 2: MIDGROUND ROOM ELEMENTS (Window, Bedroom TV, Fireplace) */}
      {/* ================================================================ */}

      {/* Left: Hero Rainy Window */}
      <div
        className="
          absolute z-10
          left-[3%] top-[48px] w-[44vw] h-[20.5vh]
          md:left-[2.2%] md:top-[8%] md:w-[22vw] md:h-[46vh]
          lg:left-[3.2%] lg:top-[7.5%] lg:w-[24vw] lg:max-w-[340px] lg:h-[51vh] lg:min-h-[280px]
        "
      >
        <RainWindow
          rainLevel={rainLevel}
          lightningFlash={lightningFlash}
          onCycleRain={handleCycleRain}
        />
      </div>

      {/* Right Corner: Crackling Hearth Fireplace */}
      <div
        className="
          absolute z-10
          right-[3%] top-[48px] w-[42vw] h-[20.5vh]
          md:right-[1.8%] md:top-[14%] md:w-[21vw] md:h-[51vh]
          lg:right-[2.8%] lg:top-[13%] lg:w-[22vw] lg:max-w-[310px] lg:h-[57vh] lg:min-h-[300px]
        "
      >
        <Fireplace
          fireLevel={fireLevel}
          sleepFade={sleepFade}
          onCycleFire={handleCycleFire}
        />
      </div>

      {/* Center Focal Anchor: Sleek Retro-Modern YouTube TV on Low Console */}
      <div
        className="
          absolute z-20 left-1/2 -translate-x-1/2
          top-[30%] w-[92vw] max-w-[540px]
          md:top-[16%] md:w-[48vw] md:min-w-[480px] md:max-w-[650px]
          lg:top-[15%] lg:w-[44vw] lg:min-w-[500px] lg:max-w-[670px]
        "
      >
        <YouTubeTV
          ref={tvRef}
          videoId={activeVideoId}
          playlistId={customPlaylistId}
          channelLabel={
            customPlaylistId
              ? 'Custom Playlist'
              : customVideoId
                ? 'Custom Link'
                : currentChannel?.title
          }
          channelNumber={channelNumber}
          moodName={currentMood.shortLabel}
          tvGlowColor={currentMood.tvGlow}
          hasEntered={hasEntered}
          tvPower={tvPower}
          tvVolume={tvVolume}
          muted={muted}
          sleepFade={sleepFade}
          scanlines={scanlines}
          onPlayingChange={setTvPlaying}
          onNextChannel={handleNextChannel}
          onOpenUrlInput={() => {
            setZenMode(false)
            setDockVisible(true)
            setActivePanel('remote')
          }}
          onStaticBurst={() => audioEngineRef.current?.playChannelStatic()}
        />
      </div>

      {/* ================================================================ */}
      {/* LAYER 3: FOREGROUND COMFORT (Bed Edge, Bedside Table, Pets)      */}
      {/* ================================================================ */}

      {/* Viewer's Cozy Folded Duvet / Mattress Foreground Silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[19vh] z-20"
      >
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="w-full h-full"
        >
          <defs>
            <linearGradient id="duvetGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1c2436" />
              <stop offset="48%" stopColor="#141a29" />
              <stop offset="100%" stopColor="#0b101b" />
            </linearGradient>
          </defs>
          {/* Soft rumpled comforter silhouette across the lower foreground */}
          <path
            d="M0 120 Q210 72 470 112 T980 102 T1440 88 L1440 220 L0 220 Z"
            fill="url(#duvetGrad)"
          />
          {/* Subtle quilted fold highlight */}
          <path
            d="M0 122 Q210 74 470 114 T980 104 T1440 90"
            fill="none"
            stroke="rgba(196, 212, 238, 0.08)"
            strokeWidth="2"
          />
        </svg>

        {/* Subtle warm pale-yellow lamplight catching the left duvet edge */}
        <div
          className="absolute bottom-0 left-0 w-[44%] h-full transition-opacity duration-700"
          style={{
            opacity: effectiveLamp * 0.48,
            background:
              'radial-gradient(ellipse 68% 72% at 22% 55%, rgba(246, 232, 184, 0.24), transparent 76%)',
          }}
        />
      </div>

      {/* Foreground Left: Low Wooden Nightstand with Pale Yellow Lamp & Steaming Tea */}
      <div
        className="
          absolute z-30
          left-[1%] bottom-[64px] w-[158px] h-[142px]
          sm:left-[2%] sm:bottom-[20px] sm:w-[215px] sm:h-[192px]
          lg:left-[2.5%] lg:bottom-[14px] lg:w-[258px] lg:h-[230px]
          xl:left-[3.5%] xl:w-[280px] xl:h-[250px]
        "
      >
        <BedsideTable
          lampState={lampState}
          sleepFade={sleepFade}
          onToggleLamp={handleCycleLamp}
          onRefreshTea={handleRefreshTea}
        />
      </div>

      {/* Foreground Right: Sleeping Dog & Curled-Up Cat nestled together */}
      <div
        className="
          absolute z-30
          right-[2%] bottom-[68px] w-[195px] h-[92px]
          sm:right-[4%] sm:bottom-[60px] sm:w-[265px] sm:h-[124px]
          lg:right-[6%] lg:bottom-[60px] lg:w-[330px] lg:h-[152px]
          xl:right-[8%] xl:w-[360px] xl:h-[164px]
        "
      >
        <SleepingPets
          fireIntensity={effectiveFire}
          lampBrightness={effectiveLamp}
          onPetInteract={handlePetInteract}
        />
      </div>

      {/* ================================================================ */}
      {/* LAYER 4: ROOM DIMMER & SLEEP DRIFT-OFF DARKNESS VEIL             */}
      {/* ================================================================ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 transition-opacity duration-500"
        style={{
          backgroundColor: '#050811',
          opacity: dimmerOpacity,
        }}
      />

      {/* ================================================================ */}
      {/* LAYER 5: MINIMAL AMBIENT HEADER, TOAST & AUTO-HIDING DOCK        */}
      {/* ================================================================ */}

      {/* Whisper-quiet top-left header (fades cleanly with dock & hidden in Zen) */}
      {hasEntered && !zenMode && (
        <header
          className={`pointer-events-none fixed top-3 left-4 sm:top-4 sm:left-5 z-40 transition-opacity duration-500 ${
            dockVisible || activePanel ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="flex items-center gap-2">
            <h1 className="font-editorial text-base sm:text-lg tracking-wide text-slate-200/80">
              Midnight Rain Room
            </h1>
            {sleepActive && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-200/12 border border-indigo-200/20 px-2 py-0.5 text-[10px] font-mono-readout text-indigo-100/85">
                <Moon className="h-2.5 w-2.5" />
                Drifting off
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400/70 hidden sm:block">
            {currentMood.name}
            {!customVideoId && !customPlaylistId && currentChannel?.title
              ? ` · ${currentChannel.title}`
              : customPlaylistId
                ? ' · Custom Playlist'
                : customVideoId
                  ? ' · Custom Link'
                  : ''}
          </p>
        </header>
      )}

      {/* Subtle Toast Confirmation Pill */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-5 left-1/2 -translate-x-1/2 z-50 rounded-full bg-[#11192b]/88 backdrop-blur-xl border border-amber-100/20 px-4 py-1.5 text-xs text-amber-100/95 shadow-[0_10px_30px_rgba(2,5,12,0.75)] flex items-center gap-2"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-200/80" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Peaceful Sleep-Finished Prompt (click to gently wake the room back up) */}
      {hasEntered && sleepFinished && (
        <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto rounded-2xl bg-slate-950/65 backdrop-blur-md border border-slate-200/10 px-6 py-5 text-center shadow-2xl max-w-xs">
            <Moon className="h-5 w-5 text-amber-100/65 mx-auto mb-2" />
            <p className="font-editorial text-lg text-slate-200/90">
              Goodnight.
            </p>
            <p className="mt-1 text-xs text-slate-400/85">
              The lamp, fireplace, and TV have faded out softly.
            </p>
            <button
              type="button"
              onClick={handleWakeRoom}
              className="mt-4 rounded-full bg-amber-100/14 hover:bg-amber-100/22 border border-amber-100/25 px-4 py-1.5 text-xs font-medium text-amber-100 transition cursor-pointer"
            >
              Wake the Room
            </button>
          </div>
        </div>
      )}

      {/* Auto-Hiding Translucent Control Dock */}
      {hasEntered && (
        <ControlDock
          visible={dockVisible}
          zenMode={zenMode}
          onToggleZen={() => {
            setZenMode((z) => !z)
            setActivePanel(null)
          }}
          activePanel={activePanel}
          onActivePanelChange={setActivePanel}
          mood={mood}
          onSelectMood={handleSelectMood}
          currentChannel={currentChannel}
          channelIndex={channelIndex}
          customVideoId={customVideoId}
          customPlaylistId={customPlaylistId}
          onSelectChannelIndex={(idx) => {
            setCustomVideoId(null)
            setCustomPlaylistId(null)
            setChannelIndex(idx)
            if (!tvPower) setTvPower(true)
          }}
          onPrevChannel={handlePrevChannel}
          onNextChannel={handleNextChannel}
          onLoadCustomUrl={handleLoadCustomUrl}
          onClearCustomUrl={handleClearCustomUrl}
          rainLevel={rainLevel}
          onRainLevelChange={setRainLevel}
          fireLevel={fireLevel}
          onFireLevelChange={setFireLevel}
          lampState={lampState}
          onLampStateChange={handleLampChange}
          roomDim={roomDim}
          onRoomDimChange={setRoomDim}
          rainVolume={rainVolume}
          onRainVolumeChange={setRainVolume}
          fireVolume={fireVolume}
          onFireVolumeChange={setFireVolume}
          thunderVolume={thunderVolume}
          onThunderVolumeChange={setThunderVolume}
          thunderEnabled={thunderEnabled}
          onThunderToggle={() => setThunderEnabled((t) => !t)}
          onTestThunder={() => audioEngineRef.current?.triggerDistantThunder()}
          tvVolume={tvVolume}
          onTvVolumeChange={setTvVolume}
          muted={muted}
          onMutedToggle={() => setMuted((m) => !m)}
          tvPower={tvPower}
          onToggleTvPower={() => setTvPower((p) => !p)}
          tvPlaying={tvPlaying}
          onTogglePlayPause={() => tvRef.current?.togglePlayPause()}
          scanlines={scanlines}
          onToggleScanlines={() => setScanlines((s) => !s)}
          sleepTimerSecondsLeft={sleepRemainingSec}
          sleepTimerActive={sleepActive}
          sleepFinished={sleepFinished}
          onStartSleepTimer={handleStartSleepTimer}
          onCancelSleepTimer={handleCancelSleepTimer}
          onWakeRoom={handleWakeRoom}
          onShareVibe={handleShareVibe}
          justCopied={justCopied}
        />
      )}

      {/* ================================================================ */}
      {/* LAYER 6: ATMOSPHERIC GLASSMORPHIC ENTRY OVERLAY                  */}
      {/* ================================================================ */}
      {!hasEntered && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070b14]/64 backdrop-blur-[5px] px-4">
          <div className="relative w-full max-w-md rounded-3xl bg-[#101828]/78 backdrop-blur-2xl border border-slate-200/[0.13] px-8 py-9 text-center shadow-[0_28px_72px_rgba(2,5,12,0.85)]">
            {/* Soft pale-yellow top aura */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-56 h-24 rounded-full blur-2xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(245, 229, 184, 0.22), transparent 72%)',
              }}
            />

            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-slate-800/75 border border-slate-200/12 text-[#f4e4b4] shadow-[0_0_24px_rgba(244,228,180,0.16)]">
                <CloudRain className="h-5 w-5" />
              </div>

              <p className="text-[11px] uppercase tracking-[0.26em] text-slate-400/85">
                Midnight Rain Room
              </p>

              <h2 className="mt-2.5 font-editorial text-2xl sm:text-[28px] font-light text-slate-100 leading-snug">
                It&apos;s raining outside.
                <br />
                <span className="italic text-[#f3e4bc]">Ready to unwind?</span>
              </h2>

              <p className="mt-3 text-xs sm:text-[13px] text-slate-400/90 leading-relaxed max-w-xs">
                Warm tea under a pale bedside lamp, a quiet fireplace, sleeping
                pets, and something gentle on the TV.
              </p>

              {initialParsed.hasSharedParams && (
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-100/10 border border-amber-100/20 px-3 py-1 text-[11px] text-amber-100/90">
                  <Sparkles className="h-3 w-3" />
                  <span>Loaded a shared midnight vibe</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleEnterRoom}
                className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-[#f4e4b4]/90 hover:bg-[#faf0cf] text-[#111726] px-7 py-2.5 text-sm font-medium tracking-wide shadow-[0_0_28px_rgba(244,228,180,0.3)] transition-all duration-200 hover:scale-[1.02] active:scale-[0.99] cursor-pointer"
              >
                Enter the Room
              </button>

              <p className="mt-4 text-[11px] text-slate-500">
                Synthesizes live rain &amp; hearth audio · Press{' '}
                <kbd className="rounded bg-slate-800/80 px-1 py-0.5 font-mono-readout text-[10px] text-slate-400">
                  H
                </kbd>{' '}
                anytime for Zen mode
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
