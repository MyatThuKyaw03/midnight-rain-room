import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import { ExternalLink, Link2, SkipForward, Tv2 } from 'lucide-react'

// Singleton loader for the official YouTube IFrame Player API
let ytApiPromise = null

function loadYouTubeIframeAPI() {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT)
  if (ytApiPromise) return ytApiPromise

  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') prevReady()
      resolve(window.YT)
    }

    const existing = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    )
    if (!existing) {
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      document.head.appendChild(script)
    }
  })

  return ytApiPromise
}

function StaticCanvas({ active, subtle = false }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    if (!active) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = 160
    const h = 90
    canvas.width = w
    canvas.height = h
    const imgData = ctx.createImageData(w, h)
    const buf = imgData.data

    let animId = null
    let lastDraw = 0

    function draw(now) {
      if (now - lastDraw > 42) {
        lastDraw = now
        for (let i = 0; i < buf.length; i += 4) {
          const v = 90 + Math.random() * 140
          buf[i] = v * 0.92
          buf[i + 1] = v * 0.96
          buf[i + 2] = v
          buf[i + 3] = subtle ? 54 : 185
        }
        ctx.putImageData(imgData, 0, 0)
      }
      animId = requestAnimationFrame(draw)
    }

    animId = requestAnimationFrame(draw)
    return () => {
      if (animId) cancelAnimationFrame(animId)
    }
  }, [active, subtle])

  if (!active) return null
  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full object-cover"
      style={{ imageRendering: 'pixelated' }}
    />
  )
}

const YouTubeTV = forwardRef(function YouTubeTV(
  {
    videoId,
    playlistId = null,
    channelLabel = '',
    channelNumber = '01',
    moodName = '',
    tvGlowColor = 'rgba(182, 198, 222, 0.34)',
    hasEntered = false,
    tvPower = true,
    tvVolume = 0.65,
    muted = false,
    sleepFade = 1,
    scanlines = true,
    onPlayingChange,
    onNextChannel,
    onOpenUrlInput,
    onStaticBurst,
    className = '',
  },
  ref
) {
  const playerMountRef = useRef(null)
  const playerRef = useRef(null)
  const playerReadyRef = useRef(false)
  const loadedSourceKeyRef = useRef('')

  const [isPlaying, setIsPlaying] = useState(false)
  const [errorCode, setErrorCode] = useState(null)
  const [errorDismissed, setErrorDismissed] = useState(false)
  const [staticBurst, setStaticBurst] = useState(false)
  const [powerAnim, setPowerAnim] = useState('idle') // 'idle' | 'off' | 'on'
  const [showOsd, setShowOsd] = useState(false)

  const prevPowerRef = useRef(tvPower)
  const staticTimerRef = useRef(null)
  const osdTimerRef = useRef(null)
  const powerAnimTimerRef = useRef(null)
  const latestPropsRef = useRef({
    videoId,
    playlistId,
    hasEntered,
    tvPower,
    tvVolume,
    muted,
    sleepFade,
    onPlayingChange,
    onNextChannel,
  })

  useEffect(() => {
    latestPropsRef.current = {
      videoId,
      playlistId,
      hasEntered,
      tvPower,
      tvVolume,
      muted,
      sleepFade,
      onPlayingChange,
      onNextChannel,
    }
  })

  const triggerStaticBurst = (playAudio = true) => {
    setStaticBurst(true)
    if (playAudio) onStaticBurst?.()
    if (staticTimerRef.current) clearTimeout(staticTimerRef.current)
    staticTimerRef.current = setTimeout(() => setStaticBurst(false), 260)
  }

  const flashOsd = () => {
    setShowOsd(true)
    if (osdTimerRef.current) clearTimeout(osdTimerRef.current)
    osdTimerRef.current = setTimeout(() => setShowOsd(false), 3000)
  }

  // Expose direct playback commands for the floating TV Remote
  useImperativeHandle(ref, () => ({
    togglePlayPause() {
      const p = playerRef.current
      if (!p || !playerReadyRef.current || !latestPropsRef.current.tvPower) return
      try {
        const state = p.getPlayerState()
        if (state === 1) {
          p.pauseVideo()
        } else {
          p.playVideo()
        }
      } catch {
        // Ignore transient YT API errors
      }
    },
    play() {
      const p = playerRef.current
      if (!p || !playerReadyRef.current) return
      try {
        p.playVideo()
      } catch {
        // Ignore
      }
    },
    pause() {
      const p = playerRef.current
      if (!p || !playerReadyRef.current) return
      try {
        p.pauseVideo()
      } catch {
        // Ignore
      }
    },
  }))

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (staticTimerRef.current) clearTimeout(staticTimerRef.current)
      if (osdTimerRef.current) clearTimeout(osdTimerRef.current)
      if (powerAnimTimerRef.current) clearTimeout(powerAnimTimerRef.current)
    }
  }, [])

  // Mount YouTube IFrame Player once inside a manually managed child container
  useEffect(() => {
    let cancelled = false
    const container = playerMountRef.current
    if (!container) return

    const hostEl = document.createElement('div')
    hostEl.style.width = '100%'
    hostEl.style.height = '100%'
    container.innerHTML = ''
    container.appendChild(hostEl)

    loadYouTubeIframeAPI().then((YT) => {
      if (cancelled || !YT || !YT.Player) return

      const initial = latestPropsRef.current
      const playerVars = {
        autoplay: initial.hasEntered && initial.tvPower ? 1 : 0,
        controls: 1,
        enablejsapi: 1,
        rel: 0,
        modestbranding: 1,
        playsinline: 1,
        iv_load_policy: 3,
        fs: 1,
      }

      if (window.location.origin && window.location.origin !== 'null') {
        playerVars.origin = window.location.origin
      }

      const config = {
        width: '100%',
        height: '100%',
        playerVars,
        events: {
          onReady: (event) => {
            if (cancelled) return
            playerReadyRef.current = true

            // Explicitly enforce strict-origin-when-cross-origin on the injected iframe
            const iframe = event.target.getIframe?.()
            if (iframe) {
              iframe.setAttribute(
                'referrerpolicy',
                'strict-origin-when-cross-origin'
              )
            }

            const props = latestPropsRef.current
            const vol = Math.round(
              props.tvVolume * 100 * props.sleepFade * (props.muted ? 0 : 1)
            )
            try {
              event.target.setVolume(vol)
              if (props.muted) event.target.mute()
              else event.target.unMute()

              if (props.playlistId) {
                const playlistKey = `pl:${props.playlistId}:${props.videoId || ''}`
                if (loadedSourceKeyRef.current !== playlistKey) {
                  loadedSourceKeyRef.current = playlistKey
                  if (props.hasEntered && props.tvPower) {
                    event.target.loadPlaylist({
                      list: props.playlistId,
                      listType: 'playlist',
                    })
                  } else {
                    event.target.cuePlaylist({
                      list: props.playlistId,
                      listType: 'playlist',
                    })
                  }
                } else if (props.hasEntered && props.tvPower) {
                  event.target.playVideo()
                }
              } else if (props.videoId) {
                const videoKey = `v:${props.videoId}`
                if (loadedSourceKeyRef.current === videoKey) {
                  // Already initialized via config.videoId — avoid double-loading on mount
                  if (props.hasEntered && props.tvPower) {
                    event.target.playVideo()
                  }
                } else {
                  loadedSourceKeyRef.current = videoKey
                  if (props.hasEntered && props.tvPower) {
                    event.target.loadVideoById(props.videoId)
                  } else {
                    event.target.cueVideoById(props.videoId)
                  }
                }
              }
            } catch {
              // Ignore YT init races
            }
          },
          onStateChange: (event) => {
            if (cancelled) return
            const playing = event.data === 1 || event.data === 3
            if (event.data === 1) {
              setErrorCode(null)
              setErrorDismissed(false)
            }
            setIsPlaying(playing)
            latestPropsRef.current.onPlayingChange?.(playing)

            // When a single channel video finishes, seamlessly drift to the next channel
            if (event.data === 0 && !latestPropsRef.current.playlistId) {
              latestPropsRef.current.onNextChannel?.()
            }
          },
          onError: (event) => {
            if (cancelled) return
            const code = event.data ?? 'unknown'
            console.error('[YouTubeTV] Error:', {
              code: event.data,
              videoId: latestPropsRef.current.videoId,
              origin: window.location.origin,
            })
            setErrorCode(code)
            setErrorDismissed(false)
            setIsPlaying(false)
            latestPropsRef.current.onPlayingChange?.(false)
          },
        },
      }

      if (initial.playlistId) {
        playerVars.listType = 'playlist'
        playerVars.list = initial.playlistId
        loadedSourceKeyRef.current = `pl:${initial.playlistId}:${initial.videoId || ''}`
      } else if (initial.videoId) {
        config.videoId = initial.videoId
        loadedSourceKeyRef.current = `v:${initial.videoId}`
      }

      playerRef.current = new YT.Player(hostEl, config)
    })

    return () => {
      cancelled = true
      playerReadyRef.current = false
      loadedSourceKeyRef.current = ''
      if (playerRef.current) {
        try {
          playerRef.current.destroy()
        } catch {
          // Ignore destroy errors
        }
        playerRef.current = null
      }
      container.innerHTML = ''
    }
  }, [])

  // Start playback smoothly when user clicks "Enter the Room"
  useEffect(() => {
    if (!hasEntered || !tvPower) return
    const p = playerRef.current
    if (!p || !playerReadyRef.current) return
    try {
      const vol = Math.round(tvVolume * 100 * sleepFade * (muted ? 0 : 1))
      p.setVolume(vol)
      if (!muted) p.unMute()
      p.playVideo()
      flashOsd()
    } catch {
      // Ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasEntered])

  // Switch YouTube video or playlist with ~250ms CRT static burst & OSD badge
  useEffect(() => {
    const sourceKey = playlistId
      ? `pl:${playlistId}:${videoId || ''}`
      : `v:${videoId || ''}`

    if (!loadedSourceKeyRef.current) {
      loadedSourceKeyRef.current = sourceKey
      return
    }
    if (loadedSourceKeyRef.current === sourceKey) return
    loadedSourceKeyRef.current = sourceKey

    setErrorCode(null)
    setErrorDismissed(false)

    if (hasEntered && tvPower) {
      triggerStaticBurst(true)
      flashOsd()
    }

    const p = playerRef.current
    if (!p || !playerReadyRef.current) return

    try {
      if (playlistId) {
        if (hasEntered && tvPower) {
          p.loadPlaylist({ list: playlistId, listType: 'playlist' })
        } else {
          p.cuePlaylist({ list: playlistId, listType: 'playlist' })
        }
      } else if (videoId) {
        if (hasEntered && tvPower) {
          p.loadVideoById(videoId)
        } else {
          p.cueVideoById(videoId)
        }
      }
    } catch {
      // Ignore YT API transition races
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, playlistId])

  // Handle TV Power On/Off nostalgic CRT collapse & expand animations
  useEffect(() => {
    if (prevPowerRef.current === tvPower) return
    prevPowerRef.current = tvPower

    if (powerAnimTimerRef.current) clearTimeout(powerAnimTimerRef.current)

    const p = playerRef.current
    if (!tvPower) {
      setPowerAnim('off')
      setIsPlaying(false)
      onPlayingChange?.(false)
      if (p && playerReadyRef.current) {
        try {
          p.pauseVideo()
        } catch {
          // Ignore
        }
      }
      powerAnimTimerRef.current = setTimeout(() => setPowerAnim('idle'), 450)
    } else {
      setPowerAnim('on')
      if (hasEntered) {
        triggerStaticBurst(true)
        flashOsd()
      }
      if (p && playerReadyRef.current && hasEntered) {
        try {
          p.playVideo()
        } catch {
          // Ignore
        }
      }
      powerAnimTimerRef.current = setTimeout(() => setPowerAnim('idle'), 400)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tvPower])

  // Sync TV Volume, Mute & Sleep Timer attenuation smoothly
  useEffect(() => {
    const p = playerRef.current
    if (!p || !playerReadyRef.current) return
    try {
      const effectiveVol = Math.max(
        0,
        Math.min(100, Math.round(tvVolume * 100 * sleepFade))
      )
      if (muted || effectiveVol === 0) {
        p.mute()
      } else {
        p.unMute()
        p.setVolume(effectiveVol)
      }
    } catch {
      // Ignore
    }
  }, [tvVolume, muted, sleepFade])

  const ambientGlowStrength = !tvPower
    ? 0
    : isPlaying
      ? 1 * sleepFade
      : 0.34 * sleepFade

  const errorSubtitle =
    errorCode === 153
      ? 'Missing referrer or embed configuration — open via http://localhost or HTTPS with referrer enabled.'
      : errorCode === 152
        ? 'Embedded playback was restricted for this request — try another channel or link.'
        : errorCode === 101 || errorCode === 150
          ? 'Embedded playback was blocked — the creator may have disabled embeds, or YouTube may require signing in to verify your browser.'
          : errorCode === 100
            ? 'This video or live stream is currently unavailable or private.'
            : errorCode === 2
              ? 'Invalid video or playlist parameter.'
              : errorCode === 5
                ? 'HTML5 video playback error in this browser.'
                : 'Broadcast signal interrupted — try switching channels.'

  return (
    <div className={`relative flex flex-col items-center ${className}`}>
      {/* Soft Dynamic Ambient Wall Glow behind the TV (pulses gently while playing) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-x-20 -top-16 -bottom-10 rounded-full blur-3xl transition-all duration-1000 ${
          tvPower && isPlaying ? 'animate-tv-ambilight' : ''
        }`}
        style={{
          background: `radial-gradient(ellipse 68% 62% at 50% 48%, ${tvGlowColor}, transparent 76%)`,
          opacity: ambientGlowStrength,
        }}
      />

      {/* Sleek Retro-Modern Bedroom Television Bezel */}
      <div className="relative z-10 w-full md:min-w-[480px] rounded-[16px] p-[11px] pb-[15px] bg-gradient-to-b from-[#292f3d] via-[#1c202c] to-[#141822] border border-slate-300/[0.11] shadow-[0_24px_56px_rgba(3,6,14,0.88),inset_0_1px_0_rgba(220,232,248,0.14)]">
        {/* Inner recessed screen housing (strictly >= 480x270 on desktop via md:min-w-[480px] aspect-video) */}
        <div className="relative w-full aspect-video rounded-[8px] overflow-hidden bg-[#060910] ring-1 ring-black/80 shadow-[inset_0_0_20px_rgba(0,0,0,0.95)]">
          {/* Screen Content Wrapper with CRT Power-Off Collapse / Power-On Expand */}
          <div
            className={`relative w-full h-full ${
              powerAnim === 'off'
                ? 'animate-crt-off'
                : powerAnim === 'on'
                  ? 'animate-crt-on'
                  : !tvPower
                    ? 'opacity-0 pointer-events-none'
                    : 'opacity-100'
            }`}
          >
            {/* Unmanaged mount node for YouTube IFrame Player */}
            <div ref={playerMountRef} className="w-full h-full" />

            {/* Graceful Cozy Error Overlay (exposes real YouTube error code) */}
            {errorCode !== null && !errorDismissed && tvPower && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#090e19] px-3 py-2 sm:px-6 text-center">
                <StaticCanvas active subtle />
                <div className="relative z-10 flex flex-col items-center max-w-sm">
                  <div className="mb-1.5 sm:mb-2.5 flex items-center gap-2">
                    <div className="flex h-7 w-7 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-slate-800/80 border border-slate-300/15 text-amber-100/80">
                      <Tv2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </div>
                    <span className="rounded-full bg-slate-900/85 border border-amber-100/20 px-2.5 py-0.5 font-mono-readout text-[10px] sm:text-[11px] text-amber-100/90">
                      Error {errorCode}
                    </span>
                  </div>
                  <p className="font-editorial text-sm sm:text-lg text-slate-100 tracking-wide leading-snug">
                    Signal Lost — Try Next Channel or Another Link
                  </p>
                  <p className="mt-1 sm:mt-1.5 text-[10px] sm:text-xs text-slate-400 leading-snug sm:leading-relaxed max-w-[280px] sm:max-w-none">
                    {errorSubtitle}
                  </p>
                  <div className="mt-2.5 sm:mt-4 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={onNextChannel}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/16 hover:bg-amber-100/25 border border-amber-100/25 px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-medium text-amber-100 transition cursor-pointer"
                    >
                      <SkipForward className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      Next Channel
                    </button>
                    <button
                      type="button"
                      onClick={onOpenUrlInput}
                      className="inline-flex items-center gap-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700/80 border border-slate-300/15 px-2.5 py-1 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-medium text-slate-200 transition cursor-pointer"
                    >
                      <Link2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                      Paste Link
                    </button>
                    <button
                      type="button"
                      onClick={() => setErrorDismissed(true)}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 hover:bg-slate-800/85 border border-slate-300/12 px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-xs text-slate-300 hover:text-slate-100 transition cursor-pointer"
                      title="Reveal the underlying YouTube player message"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Show Player
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Brief (~250ms) Soft CRT Static Burst on power-on or channel change */}
            {staticBurst && (
              <div className="pointer-events-none absolute inset-0 z-30 bg-[#101624]/35">
                <StaticCanvas active />
              </div>
            )}

            {/* Nostalgic Monospace Channel On-Screen Display (OSD) */}
            {showOsd && tvPower && !errorCode && (
              <div className="pointer-events-none absolute top-3 left-3.5 z-20 rounded-md bg-slate-950/65 backdrop-blur-sm border border-amber-100/15 px-2.5 py-1 text-[11px] font-mono-readout tracking-wide text-amber-100/90 shadow-md">
                <span className="text-emerald-300/80 mr-2">CH {channelNumber}</span>
                <span className="text-slate-300/80">{moodName}</span>
                {channelLabel && (
                  <span className="hidden sm:inline text-slate-400">
                    {' '}
                    · {channelLabel}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Dark reflective glass state when TV is powered off */}
          {!tvPower && powerAnim === 'idle' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#121927] via-[#090d16] to-[#05080f]">
              <span className="text-[11px] font-mono-readout tracking-[0.22em] uppercase text-slate-500/45">
                Standby
              </span>
            </div>
          )}

          {/* Optional Subtle CRT Scanline Overlay (pointer-events: none) */}
          {scanlines && tvPower && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 crt-scanlines opacity-55"
            />
          )}

          {/* Faint Diagonal Glass Screen Sheen & Subtle Vignette (pointer-events: none) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background:
                'linear-gradient(128deg, rgba(226, 236, 252, 0.07) 0%, rgba(226, 236, 252, 0.015) 26%, transparent 48%), radial-gradient(ellipse at center, transparent 64%, rgba(4, 7, 14, 0.34) 100%)',
            }}
          />
        </div>

        {/* Sleek Retro-Modern Lower Bezel Chin: Speaker texture + Power Status LED */}
        <div className="mt-[8px] px-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 opacity-45">
            <span className="h-[2px] w-7 rounded-full bg-slate-400/40" />
            <span className="h-[2px] w-3 rounded-full bg-slate-400/30" />
          </div>

          <span className="text-[9px] tracking-[0.26em] uppercase text-slate-400/45 font-medium select-none">
            NOCTURNE · 24
          </span>

          <div className="flex items-center gap-2">
            {/* Soft Power LED indicator */}
            <span
              className={`h-[6px] w-[6px] rounded-full transition-all duration-500 ${
                tvPower
                  ? isPlaying
                    ? 'bg-[#d8e8c8] shadow-[0_0_8px_rgba(216,232,200,0.85)]'
                    : 'bg-[#e8d5a8] shadow-[0_0_7px_rgba(232,213,168,0.7)]'
                  : 'bg-[#7d3b42]/75 shadow-[0_0_5px_rgba(148,66,74,0.45)]'
              }`}
              title={tvPower ? (isPlaying ? 'TV Playing' : 'TV Paused') : 'TV Standby'}
            />
          </div>
        </div>
      </div>

      {/* Tapered TV Stand Feet */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-10 w-[56%] flex justify-between px-4 -mt-[1px]"
      >
        <div className="w-[10px] h-[14px] bg-gradient-to-b from-[#171b24] to-[#262c3a] -skew-x-12 rounded-b-sm shadow-md" />
        <div className="w-[10px] h-[14px] bg-gradient-to-b from-[#171b24] to-[#262c3a] skew-x-12 rounded-b-sm shadow-md" />
      </div>

      {/* Low Mid-Century Wooden Media Console */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative z-0 w-[112%] max-w-[740px] -mt-[2px]"
      >
        {/* Console wooden top surface */}
        <div className="h-[11px] rounded-t-[4px] bg-gradient-to-r from-[#2c2220] via-[#41322c] to-[#2a201f] border-t border-amber-100/10 shadow-[0_8px_22px_rgba(3,6,14,0.85)]" />
        {/* Console cabinet body */}
        <div className="mx-1.5 h-[44px] sm:h-[52px] rounded-b-[4px] bg-gradient-to-b from-[#241c1b] to-[#171315] border-x border-b border-slate-300/[0.06] px-4 py-2 flex items-center justify-between gap-3">
          {/* Left cubby with tiny stacked records/books */}
          <div className="flex-1 h-full rounded-[2px] bg-[#100e14] border border-white/[0.03] px-2.5 py-1.5 flex items-end gap-1.5">
            <div className="w-2 h-6 rounded-[1px] bg-[#364054]/80" />
            <div className="w-2.5 h-5 rounded-[1px] bg-[#574543]/75" />
            <div className="w-2 h-6 rounded-[1px] bg-[#4a5264]/70" />
            <div className="w-9 h-2.5 rounded-[1px] bg-[#3f3742]/75 ml-1" />
          </div>
          {/* Center drawer panel with brass pull */}
          <div className="flex-1 h-full rounded-[2px] bg-[#1f1818] border border-white/[0.04] flex items-center justify-center">
            <div className="w-7 h-[3px] rounded-full bg-[#9a8664]/55" />
          </div>
          {/* Right cubby with subtle warm shadow & cassette/player box */}
          <div className="hidden sm:flex flex-1 h-full rounded-[2px] bg-[#100e14] border border-white/[0.03] px-3 py-1.5 items-end justify-between">
            <div className="w-12 h-3 rounded-[1px] bg-[#2a2f3d]/80" />
            <div className="w-3 h-3 rounded-full bg-[#4b3c35]/70" />
          </div>
        </div>
        {/* Subtle console feet */}
        <div className="mx-7 flex justify-between">
          <div className="w-2.5 h-3.5 bg-[#151114] -skew-x-6 rounded-b-sm" />
          <div className="w-2.5 h-3.5 bg-[#151114] skew-x-6 rounded-b-sm" />
        </div>
      </div>
    </div>
  )
})

export default YouTubeTV
