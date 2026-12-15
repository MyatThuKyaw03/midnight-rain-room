import { useEffect, useRef, useState } from 'react'
import {
  Check,
  CloudRain,
  Eye,
  EyeOff,
  Flame,
  LampDesk,
  Link2,
  Moon,
  Pause,
  Play,
  Power,
  Radio,
  RotateCcw,
  Share2,
  SkipBack,
  SkipForward,
  Sliders,
  Snowflake,
  Sparkles,
  SunDim,
  Timer,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import {
  FIRE_LEVELS,
  LAMP_STATES,
  MOOD_CHANNELS,
  RAIN_LEVELS,
  SNOW_LEVELS,
} from '../data/moodChannels'
import { RadioTunerPopover } from './MantelRadio'
import SoundMixer from './SoundMixer'

function formatCountdown(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds))
  const mins = Math.floor(s / 60)
  const secs = s % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function ControlDock({
  visible = true,
  zenMode = false,
  onToggleZen,
  activePanel,
  onActivePanelChange,
  // Season
  season = 'rain',
  onSeasonChange,
  // Mood & Channel state
  mood,
  onSelectMood,
  currentChannel,
  channelIndex,
  customVideoId,
  customPlaylistId,
  onSelectChannelIndex,
  onPrevChannel,
  onNextChannel,
  onLoadCustomUrl,
  onClearCustomUrl,
  // Room Atmosphere
  rainLevel,
  onRainLevelChange,
  fireLevel,
  onFireLevelChange,
  lampState,
  onLampStateChange,
  roomDim,
  onRoomDimChange,
  // Radio state
  radioOn,
  radioStatus,
  radioStations,
  radioStationsLoading,
  radioStationIndex,
  activeRadioStation,
  radioCustomStream,
  radioVolume,
  onToggleRadioPower,
  onSelectRadioStation,
  onPrevRadioStation,
  onNextRadioStation,
  onRadioVolumeChange,
  onLoadCustomRadioStream,
  onClearCustomRadioStream,
  // Sound Mixer
  rainVolume,
  onRainVolumeChange,
  fireVolume,
  onFireVolumeChange,
  thunderVolume,
  onThunderVolumeChange,
  thunderEnabled,
  onThunderToggle,
  onTestThunder,
  gustsEnabled,
  onGustsToggle,
  onTestGust,
  tvVolume,
  onTvVolumeChange,
  tvMuted,
  onTvMutedToggle,
  muted,
  onMutedToggle,
  // TV Remote
  tvPower,
  onToggleTvPower,
  tvPlaying,
  onTogglePlayPause,
  scanlines,
  onToggleScanlines,
  // Sleep Timer
  sleepTimerSecondsLeft,
  sleepTimerActive,
  sleepFinished,
  onStartSleepTimer,
  onCancelSleepTimer,
  onWakeRoom,
  // Share Vibe
  onShareVibe,
  justCopied,
}) {
  const [urlInput, setUrlInput] = useState('')
  const [urlError, setUrlError] = useState('')
  const dockRef = useRef(null)
  const urlInputRef = useRef(null)

  const currentMoodObj =
    MOOD_CHANNELS.find((m) => m.id === mood) || MOOD_CHANNELS[0]
  const isWinter = season === 'winter'
  const weatherLevels = isWinter ? SNOW_LEVELS : RAIN_LEVELS

  // Close open popover when clicking outside dock
  useEffect(() => {
    if (!activePanel) return
    const handlePointerDown = (e) => {
      if (dockRef.current && !dockRef.current.contains(e.target)) {
        onActivePanelChange(null)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onActivePanelChange(null)
      }
    }
    window.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [activePanel, onActivePanelChange])

  const togglePanel = (panel) => {
    onActivePanelChange(activePanel === panel ? null : panel)
  }

  const handleSubmitUrl = (e) => {
    e.preventDefault()
    setUrlError('')
    const ok = onLoadCustomUrl(urlInput)
    if (!ok) {
      setUrlError('Paste a valid YouTube video, youtu.be, or playlist URL.')
    } else {
      setUrlInput('')
    }
  }

  // Zen / Hidden UI subtle restore pill
  if (zenMode) {
    return (
      <div className="fixed bottom-4 right-4 z-40">
        <button
          type="button"
          onClick={onToggleZen}
          className="group inline-flex items-center gap-1.5 rounded-full bg-slate-950/35 hover:bg-slate-950/75 backdrop-blur-md border border-slate-200/10 hover:border-slate-200/20 px-3 py-1.5 text-xs text-slate-300/60 hover:text-slate-100 transition-all duration-300 cursor-pointer"
          title="Show controls (H)"
        >
          <Eye className="h-3.5 w-3.5" />
          <span className="max-w-0 overflow-hidden group-hover:max-w-[90px] transition-all duration-300 whitespace-nowrap">
            Show UI
          </span>
        </button>
      </div>
    )
  }

  const dockOpacityClass =
    visible || activePanel
      ? 'opacity-100 translate-y-0'
      : 'opacity-0 translate-y-3 pointer-events-none'

  const dockBtnBase =
    'inline-flex items-center gap-1.5 rounded-full px-2 sm:px-2.5 py-1.5 text-xs font-medium transition-all duration-200 cursor-pointer whitespace-nowrap'

  const getBtnStyle = (isActive) =>
    isActive
      ? 'bg-amber-100/18 text-amber-100 border border-amber-100/25 shadow-[0_0_16px_rgba(245,229,184,0.12)]'
      : 'text-slate-300/90 hover:text-slate-100 hover:bg-slate-200/[0.08] border border-transparent'

  return (
    <div
      ref={dockRef}
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center max-w-[96vw] transition-all duration-500 ${dockOpacityClass}`}
    >
      {/* Floating Popover Panel above the dock */}
      {activePanel && (
        <div className="mb-3 rounded-2xl bg-[#0e1525]/86 backdrop-blur-xl border border-slate-200/[0.12] shadow-[0_20px_54px_rgba(2,5,12,0.82)] p-4 text-slate-200 max-w-[94vw] max-h-[68vh] overflow-y-auto no-scrollbar">
          {/* === MOOD PANEL === */}
          {activePanel === 'mood' && (
            <div className="w-[310px] sm:w-[360px] space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-200/10 pb-2.5">
                <div>
                  <h3 className="text-xs font-medium tracking-wide uppercase text-slate-300">
                    Match My Mood
                  </h3>
                  <p className="text-[11px] text-slate-400/80 mt-0.5">
                    Switches TV channel &amp; softly tints bedroom light
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onActivePanelChange(null)}
                  className="rounded-full p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-1.5">
                {MOOD_CHANNELS.map((m) => {
                  const selected = m.id === mood
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMood(m.id)}
                      className={`w-full text-left rounded-xl px-3 py-2.5 border transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-100/10 border-amber-100/25'
                          : 'bg-slate-900/40 border-slate-200/[0.06] hover:bg-slate-800/50 hover:border-slate-200/15'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full shadow-sm"
                            style={{ backgroundColor: m.swatch }}
                          />
                          <span
                            className={`text-xs font-medium ${
                              selected ? 'text-amber-100' : 'text-slate-200'
                            }`}
                          >
                            {m.name}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono-readout text-slate-400">
                          {m.channels.length} ch
                        </span>
                      </div>
                      <p className="mt-1 pl-5 text-[11px] text-slate-400/90 leading-snug">
                        {m.description}
                      </p>
                    </button>
                  )
                })}
              </div>

              <div className="pt-2 border-t border-slate-200/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] text-slate-400">
                    Channels · {currentMoodObj.name}
                  </span>
                  {(customVideoId || customPlaylistId) && (
                    <button
                      type="button"
                      onClick={onClearCustomUrl}
                      className="text-[10px] text-amber-200/80 hover:text-amber-100 cursor-pointer"
                    >
                      Return to preset
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {currentMoodObj.channels.map((ch, idx) => {
                    const isCurrent =
                      !customVideoId &&
                      !customPlaylistId &&
                      idx === channelIndex
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => onSelectChannelIndex(idx)}
                        className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] transition cursor-pointer ${
                          isCurrent
                            ? 'bg-slate-200/12 text-amber-100'
                            : 'text-slate-300/80 hover:bg-slate-800/60 hover:text-slate-100'
                        }`}
                      >
                        <span className="truncate pr-2">
                          <span className="font-mono-readout text-slate-500 mr-1.5">
                            0{idx + 1}
                          </span>
                          {ch.title}
                        </span>
                        <span className="text-[10px] text-slate-500 shrink-0">
                          {ch.creator}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* === ATMOSPHERE PANEL (Season, Weather Intensity, Fireplace, Lamp, Dimmer) === */}
          {activePanel === 'atmosphere' && (
            <div className="w-[306px] sm:w-[348px] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/10 pb-2.5">
                <div>
                  <h3 className="text-xs font-medium tracking-wide uppercase text-slate-300">
                    Room Atmosphere
                  </h3>
                  <p className="text-[11px] text-slate-400/80 mt-0.5">
                    Switch season, weather, hearth &amp; bedside light
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onActivePanelChange(null)}
                  className="rounded-full p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Season Switcher */}
              <div className="space-y-1.5">
                <span className="text-xs text-slate-300">Season</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSeasonChange('rain')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-medium border transition cursor-pointer ${
                      !isWinter
                        ? 'bg-sky-200/15 border-sky-200/30 text-sky-100'
                        : 'bg-slate-900/50 border-slate-200/[0.07] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <CloudRain className="h-3.5 w-3.5" />
                    Rainy Night
                  </button>
                  <button
                    type="button"
                    onClick={() => onSeasonChange('winter')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-medium border transition cursor-pointer ${
                      isWinter
                        ? 'bg-blue-100/18 border-blue-200/35 text-blue-100'
                        : 'bg-slate-900/50 border-slate-200/[0.07] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Snowflake className="h-3.5 w-3.5" />
                    Winter Snow
                  </button>
                </div>
              </div>

              {/* Weather Intensity (Rain OR Snow) */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  {isWinter ? (
                    <Snowflake className="h-3.5 w-3.5 text-blue-200/85" />
                  ) : (
                    <CloudRain className="h-3.5 w-3.5 text-sky-200/80" />
                  )}
                  <span>{isWinter ? 'Snowfall Outside' : 'Rain Outside'}</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {weatherLevels.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onRainLevelChange(w.id)}
                      className={`rounded-lg py-1.5 px-1.5 text-[11px] font-medium border transition cursor-pointer ${
                        rainLevel === w.id
                          ? isWinter
                            ? 'bg-blue-100/18 border-blue-200/35 text-blue-100'
                            : 'bg-sky-200/15 border-sky-200/30 text-sky-100'
                          : 'bg-slate-900/50 border-slate-200/[0.07] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Corner Fireplace */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  <Flame className="h-3.5 w-3.5 text-amber-300/80" />
                  <span>Corner Fireplace</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {FIRE_LEVELS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onFireLevelChange(f.id)}
                      className={`rounded-lg py-1.5 px-1.5 text-[11px] font-medium border transition cursor-pointer ${
                        fireLevel === f.id
                          ? 'bg-amber-200/15 border-amber-200/30 text-amber-100'
                          : 'bg-slate-900/50 border-slate-200/[0.07] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {f.id === 'off'
                        ? 'Off'
                        : f.id === 'low'
                          ? 'Embers'
                          : f.id === 'cozy'
                            ? 'Cozy'
                            : 'Warm'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pale Yellow Bedside Lamp */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  <LampDesk className="h-3.5 w-3.5 text-[#f4e4b4]" />
                  <span>Bedside Lamp</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {LAMP_STATES.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onLampStateChange(l.id)}
                      className={`rounded-lg py-1.5 px-2 text-[11px] font-medium border transition cursor-pointer ${
                        lampState === l.id
                          ? 'bg-[#f4e4b4]/18 border-[#f4e4b4]/35 text-[#fbf0cc]'
                          : 'bg-slate-900/50 border-slate-200/[0.07] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Overall Room Dimmer */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <SunDim className="h-3.5 w-3.5 text-slate-300/80" />
                    <span>Room Dimmer</span>
                  </div>
                  <span className="font-mono-readout text-[11px] text-slate-400">
                    {Math.round(roomDim)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={85}
                  step={1}
                  value={roomDim}
                  onChange={(e) => onRoomDimChange(Number(e.target.value))}
                  className="cozy-slider w-full"
                  aria-label="Overall room dimmer"
                />
              </div>
            </div>
          )}

          {/* === VINTAGE MYANMAR FM RADIO TUNER PANEL === */}
          {activePanel === 'radio' && (
            <RadioTunerPopover
              radioOn={radioOn}
              radioStatus={radioStatus}
              stations={radioStations}
              stationsLoading={radioStationsLoading}
              stationIndex={radioStationIndex}
              activeStation={activeRadioStation}
              customStreamUrl={radioCustomStream}
              radioVolume={radioVolume}
              onTogglePower={onToggleRadioPower}
              onSelectStation={onSelectRadioStation}
              onPrevStation={onPrevRadioStation}
              onNextStation={onNextRadioStation}
              onRadioVolumeChange={onRadioVolumeChange}
              onLoadCustomStream={onLoadCustomRadioStream}
              onClearCustomStream={onClearCustomRadioStream}
              onClose={() => onActivePanelChange(null)}
            />
          )}

          {/* === SOUND MIXER PANEL === */}
          {activePanel === 'mixer' && (
            <SoundMixer
              season={season}
              rainVolume={rainVolume}
              onRainVolumeChange={onRainVolumeChange}
              fireVolume={fireVolume}
              onFireVolumeChange={onFireVolumeChange}
              thunderVolume={thunderVolume}
              onThunderVolumeChange={onThunderVolumeChange}
              thunderEnabled={thunderEnabled}
              onThunderToggle={onThunderToggle}
              onTestThunder={onTestThunder}
              gustsEnabled={gustsEnabled}
              onGustsToggle={onGustsToggle}
              onTestGust={onTestGust}
              tvVolume={tvVolume}
              onTvVolumeChange={onTvVolumeChange}
              tvMuted={tvMuted}
              onTvMutedToggle={onTvMutedToggle}
              radioOn={radioOn}
              radioVolume={radioVolume}
              onRadioVolumeChange={onRadioVolumeChange}
              onToggleRadioPower={onToggleRadioPower}
              muted={muted}
              onMutedToggle={onMutedToggle}
            />
          )}

          {/* === TV REMOTE & CUSTOM YOUTUBE LINK PANEL === */}
          {activePanel === 'remote' && (
            <div className="w-[310px] sm:w-[356px] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/10 pb-2.5">
                <div>
                  <h3 className="text-xs font-medium tracking-wide uppercase text-slate-300">
                    Bedroom TV Remote
                  </h3>
                  <p className="text-[11px] text-slate-400/85 mt-0.5 truncate max-w-[250px]">
                    {customPlaylistId
                      ? 'Playing custom YouTube playlist'
                      : customVideoId
                        ? `Custom video (${customVideoId})`
                        : `${currentChannel?.title || 'Tuned in'} · ${currentChannel?.creator || ''}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleTvPower}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border transition cursor-pointer ${
                    tvPower
                      ? 'bg-emerald-200/12 border-emerald-200/25 text-emerald-200'
                      : 'bg-rose-200/12 border-rose-200/25 text-rose-200'
                  }`}
                  title={tvPower ? 'Power TV off' : 'Power TV on'}
                >
                  <Power className="h-3 w-3" />
                  {tvPower ? 'On' : 'Off'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={onPrevChannel}
                  disabled={!tvPower}
                  className="flex items-center justify-center gap-1.5 rounded-xl py-2 bg-slate-900/60 hover:bg-slate-800/80 disabled:opacity-40 border border-slate-200/10 text-xs text-slate-200 transition cursor-pointer"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  onClick={onTogglePlayPause}
                  disabled={!tvPower}
                  className="flex items-center justify-center gap-1.5 rounded-xl py-2 bg-amber-100/15 hover:bg-amber-100/22 disabled:opacity-40 border border-amber-100/25 text-xs font-medium text-amber-100 transition cursor-pointer"
                >
                  {tvPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      Play
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onNextChannel}
                  disabled={!tvPower}
                  className="flex items-center justify-center gap-1.5 rounded-xl py-2 bg-slate-900/60 hover:bg-slate-800/80 disabled:opacity-40 border border-slate-200/10 text-xs text-slate-200 transition cursor-pointer"
                >
                  Next
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">TV Volume</span>
                    <div className="flex items-center gap-2">
                      {onTvMutedToggle && (
                        <button
                          type="button"
                          onClick={onTvMutedToggle}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] border transition cursor-pointer ${
                            tvMuted
                              ? 'bg-amber-200/16 border-amber-200/30 text-amber-100'
                              : 'bg-slate-800/70 border-slate-200/10 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {tvMuted ? (
                            <>
                              <VolumeX className="h-2.5 w-2.5" />
                              Muted · Unmute
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-2.5 w-2.5" />
                              Sound On
                            </>
                          )}
                        </button>
                      )}
                      <span className="font-mono-readout text-[11px] text-slate-400">
                        {Math.round(tvVolume * 100)}%
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={tvVolume}
                    onChange={(e) => onTvVolumeChange(parseFloat(e.target.value))}
                    className="cozy-slider w-full"
                    aria-label="TV volume"
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl bg-slate-900/45 border border-slate-200/[0.07] px-3 py-2">
                  <span className="text-xs text-slate-300">
                    Subtle CRT Scanlines
                  </span>
                  <button
                    type="button"
                    onClick={onToggleScanlines}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium border transition cursor-pointer ${
                      scanlines
                        ? 'bg-amber-100/15 border-amber-100/30 text-amber-100'
                        : 'bg-slate-800/70 border-slate-200/10 text-slate-400'
                    }`}
                  >
                    {scanlines ? 'On' : 'Off'}
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleSubmitUrl}
                className="pt-2.5 border-t border-slate-200/10 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="custom-yt-url"
                    className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300"
                  >
                    <Link2 className="h-3.5 w-3.5 text-amber-100/80" />
                    Play Any YouTube Video or Playlist
                  </label>
                  {(customVideoId || customPlaylistId) && (
                    <button
                      type="button"
                      onClick={onClearCustomUrl}
                      className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-amber-100 cursor-pointer"
                    >
                      <RotateCcw className="h-2.5 w-2.5" />
                      Mood channels
                    </button>
                  )}
                </div>

                <div className="flex gap-1.5">
                  <input
                    id="custom-yt-url"
                    ref={urlInputRef}
                    type="text"
                    value={urlInput}
                    onChange={(e) => {
                      setUrlInput(e.target.value)
                      if (urlError) setUrlError('')
                    }}
                    placeholder="Paste youtube.com, youtu.be, or playlist URL…"
                    className="flex-1 min-w-0 rounded-lg bg-slate-950/70 border border-slate-200/12 focus:border-amber-100/35 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-100/18 hover:bg-amber-100/28 border border-amber-100/30 px-3 py-1.5 text-xs font-medium text-amber-100 transition cursor-pointer shrink-0"
                  >
                    Tune
                  </button>
                </div>

                {urlError && (
                  <p className="text-[11px] text-rose-300/90">{urlError}</p>
                )}
              </form>
            </div>
          )}

          {/* === SLEEP TIMER PANEL === */}
          {activePanel === 'sleep' && (
            <div className="w-[290px] sm:w-[320px] space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-200/10 pb-2.5">
                <div>
                  <h3 className="text-xs font-medium tracking-wide uppercase text-slate-300">
                    Sleep Timer
                  </h3>
                  <p className="text-[11px] text-slate-400/80 mt-0.5">
                    Gradually fades lamp, room light, radio, audio &amp; TV
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onActivePanelChange(null)}
                  className="rounded-full p-1 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 cursor-pointer"
                  aria-label="Close panel"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {sleepFinished ? (
                <div className="rounded-xl bg-slate-900/65 border border-slate-200/10 p-3.5 text-center space-y-2.5">
                  <Moon className="h-5 w-5 text-amber-100/75 mx-auto" />
                  <p className="font-editorial text-sm text-slate-200">
                    The room has drifted off for the night.
                  </p>
                  <button
                    type="button"
                    onClick={onWakeRoom}
                    className="rounded-full bg-amber-100/16 hover:bg-amber-100/24 border border-amber-100/30 px-4 py-1.5 text-xs font-medium text-amber-100 transition cursor-pointer"
                  >
                    Wake the Room
                  </button>
                </div>
              ) : sleepTimerActive ? (
                <div className="rounded-xl bg-slate-900/65 border border-amber-100/15 p-3.5 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400">
                      Drifting off in
                    </div>
                    <div className="font-mono-readout text-xl text-amber-100 mt-0.5">
                      {formatCountdown(sleepTimerSecondsLeft)}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelSleepTimer}
                    className="rounded-full bg-slate-800/80 hover:bg-slate-700/80 border border-slate-200/15 px-3 py-1.5 text-xs text-slate-200 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { label: '15 min', sec: 15 * 60 },
                      { label: '30 min', sec: 30 * 60 },
                      { label: '60 min', sec: 60 * 60 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() => onStartSleepTimer(opt.sec)}
                        className="rounded-xl py-2.5 bg-slate-900/60 hover:bg-amber-100/14 border border-slate-200/10 hover:border-amber-100/25 text-xs font-medium text-slate-200 hover:text-amber-100 transition cursor-pointer"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartSleepTimer(10)}
                    className="w-full rounded-xl py-2 bg-indigo-200/10 hover:bg-indigo-200/18 border border-indigo-200/20 text-xs text-indigo-100/90 transition cursor-pointer"
                  >
                    10-Second Drift-Off Demo
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Main Frosted-Glass Floating Bottom Control Dock */}
      <nav
        aria-label="Midnight Rain Room controls"
        className="flex items-center gap-0.5 sm:gap-1 rounded-full bg-[#0d1422]/76 backdrop-blur-xl border border-slate-200/[0.11] px-1.5 sm:px-2 py-1.5 shadow-[0_14px_40px_rgba(2,5,12,0.78)] overflow-x-auto no-scrollbar max-w-full"
      >
        {/* Mood */}
        <button
          type="button"
          onClick={() => togglePanel('mood')}
          className={`${dockBtnBase} ${getBtnStyle(activePanel === 'mood')}`}
          title="Match My Mood"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">{currentMoodObj.shortLabel}</span>
        </button>

        {/* Direct Season Toggle (Rainy Night / Winter Snow) */}
        <button
          type="button"
          onClick={() => onSeasonChange(isWinter ? 'rain' : 'winter')}
          className={`${dockBtnBase} ${
            isWinter
              ? 'bg-blue-200/15 text-blue-100 border border-blue-200/25'
              : 'text-sky-200/90 hover:text-sky-100 hover:bg-sky-200/10 border border-transparent'
          }`}
          title={
            isWinter
              ? 'Winter Snow — click to switch to Rainy Night'
              : 'Rainy Night — click to switch to Winter Snow'
          }
          aria-label={isWinter ? 'Switch to Rainy Night' : 'Switch to Winter Snow'}
        >
          {isWinter ? (
            <Snowflake className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <CloudRain className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="hidden sm:inline">
            {isWinter ? 'Winter' : 'Rain'}
          </span>
        </button>

        {/* Room Atmosphere */}
        <button
          type="button"
          onClick={() => togglePanel('atmosphere')}
          className={`${dockBtnBase} ${getBtnStyle(activePanel === 'atmosphere')}`}
          title="Room Atmosphere (Weather, Fireplace, Lamp & Dimmer)"
        >
          <Flame className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden lg:inline">Room</span>
        </button>

        {/* Quick Lamp Cycle right from dock */}
        <button
          type="button"
          onClick={() => {
            const order = ['soft', 'dim', 'off']
            const next = order[(order.indexOf(lampState) + 1) % order.length]
            onLampStateChange(next)
          }}
          className={`${dockBtnBase} ${
            lampState !== 'off'
              ? 'text-[#f4e4b4] hover:bg-[#f4e4b4]/10 border border-transparent'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-200/[0.08] border border-transparent'
          }`}
          title={`Bedside lamp: ${lampState} (click to cycle)`}
        >
          <LampDesk className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden xl:inline capitalize">{lampState}</span>
        </button>

        <span className="hidden sm:block h-4 w-px bg-slate-200/10 mx-0.5 shrink-0" />

        {/* Vintage Myanmar FM Radio Tuner */}
        <button
          type="button"
          onClick={() => togglePanel('radio')}
          className={`${dockBtnBase} ${
            activePanel === 'radio'
              ? 'bg-amber-200/20 text-amber-100 border border-amber-200/30 shadow-[0_0_16px_rgba(244,198,114,0.16)]'
              : radioOn
                ? 'bg-amber-200/12 text-amber-100 border border-amber-200/20 hover:bg-amber-200/18'
                : 'text-slate-300/90 hover:text-slate-100 hover:bg-slate-200/[0.08] border border-transparent'
          }`}
          title={
            radioOn
              ? `Myanmar FM Radio: ${activeRadioStation?.name || 'On Air'}`
              : 'Myanmar FM Radio Tuner'
          }
          aria-label="Myanmar FM Radio Tuner"
        >
          <Radio className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">
            {radioOn ? 'On Air' : 'Radio'}
          </span>
        </button>

        {/* Sound Mixer */}
        <button
          type="button"
          onClick={() => togglePanel('mixer')}
          className={`${dockBtnBase} ${getBtnStyle(activePanel === 'mixer')}`}
          title="Sound Mixer"
        >
          <Sliders className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden lg:inline">Mixer</span>
        </button>

        {/* TV Remote */}
        <button
          type="button"
          onClick={() => togglePanel('remote')}
          className={`${dockBtnBase} ${getBtnStyle(activePanel === 'remote')}`}
          title="TV Remote & Custom YouTube URL"
        >
          <Tv className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden md:inline">TV</span>
        </button>

        {/* Sleep Timer */}
        <button
          type="button"
          onClick={() => togglePanel('sleep')}
          className={`${dockBtnBase} ${getBtnStyle(
            activePanel === 'sleep' || sleepTimerActive
          )}`}
          title="Sleep Timer"
        >
          <Timer className="h-3.5 w-3.5 shrink-0" />
          {sleepTimerActive ? (
            <span className="font-mono-readout text-[11px]">
              {formatCountdown(sleepTimerSecondsLeft)}
            </span>
          ) : (
            <span className="hidden sm:inline font-mono-readout text-[11px]">
              {sleepFinished ? 'Asleep' : 'Sleep'}
            </span>
          )}
        </button>

        <span className="hidden sm:block h-4 w-px bg-slate-200/10 mx-0.5 shrink-0" />

        {/* Share This Vibe */}
        <button
          type="button"
          onClick={onShareVibe}
          className={`${dockBtnBase} ${
            justCopied
              ? 'bg-emerald-200/15 text-emerald-100 border border-emerald-200/25'
              : 'text-slate-300/90 hover:text-amber-100 hover:bg-amber-100/10 border border-transparent'
          }`}
          title="Copy link to share this exact room vibe"
        >
          {justCopied ? (
            <Check className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Share2 className="h-3.5 w-3.5 shrink-0" />
          )}
          <span className="hidden xl:inline">
            {justCopied ? 'Copied' : 'Share Vibe'}
          </span>
        </button>

        {/* Zen / Hide UI */}
        <button
          type="button"
          onClick={onToggleZen}
          className={`${dockBtnBase} text-slate-400 hover:text-slate-200 hover:bg-slate-200/[0.08] border border-transparent`}
          title="Zen Mode — Hide UI (H)"
          aria-label="Hide UI"
        >
          <EyeOff className="h-3.5 w-3.5 shrink-0" />
        </button>
      </nav>
    </div>
  )
}
