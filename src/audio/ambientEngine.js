/**
 * Procedural Ambient Audio Engine for Midnight Rain Room
 *
 * Zero external audio assets — synthesizes layered rain on glass, distant
 * rolling thunder, winter night wind, soft window snow gusts, crackling hearth
 * fire, warm analog radio tuning static, and tactile micro-UI sounds purely
 * via the Web Audio API.
 */

const RAIN_PRESETS = {
  light: {
    bedGain: 0.22,
    bedFreq: 250,
    patterGain: 0.08,
    patterFreq: 1350,
    dropletMinMs: 360,
    dropletMaxMs: 1050,
    dropletGain: 0.018,
    thunderMinMs: 48000,
    thunderMaxMs: 85000,
  },
  steady: {
    bedGain: 0.42,
    bedFreq: 340,
    patterGain: 0.16,
    patterFreq: 1750,
    dropletMinMs: 140,
    dropletMaxMs: 460,
    dropletGain: 0.028,
    thunderMinMs: 26000,
    thunderMaxMs: 52000,
  },
  heavy: {
    bedGain: 0.66,
    bedFreq: 450,
    patterGain: 0.28,
    patterFreq: 2250,
    dropletMinMs: 65,
    dropletMaxMs: 220,
    dropletGain: 0.036,
    thunderMinMs: 13000,
    thunderMaxMs: 28000,
  },
}

const WIND_PRESETS = {
  light: {
    lowGain: 0.19,
    lowFreq: 155,
    airGain: 0.09,
    airFreq: 310,
    lfoDepth: 55,
    gustMinMs: 26000,
    gustMaxMs: 48000,
    gustPeak: 0.22,
  },
  steady: {
    lowGain: 0.34,
    lowFreq: 210,
    airGain: 0.17,
    airFreq: 390,
    lfoDepth: 85,
    gustMinMs: 15000,
    gustMaxMs: 30000,
    gustPeak: 0.34,
  },
  heavy: {
    lowGain: 0.52,
    lowFreq: 285,
    airGain: 0.28,
    airFreq: 495,
    lfoDepth: 125,
    gustMinMs: 8000,
    gustMaxMs: 17500,
    gustPeak: 0.48,
  },
}

const FIRE_PRESETS = {
  off: { scale: 0, crackleMinMs: 1200, crackleMaxMs: 2400 },
  low: { scale: 0.42, crackleMinMs: 420, crackleMaxMs: 1350 },
  cozy: { scale: 0.78, crackleMinMs: 190, crackleMaxMs: 740 },
  bright: { scale: 1.0, crackleMinMs: 105, crackleMaxMs: 440 },
}

function createCrossfadedBuffer(ctx, durationSec, fillChannelFn) {
  const sampleRate = ctx.sampleRate
  const length = Math.floor(sampleRate * durationSec)
  const fadeSamples = Math.floor(sampleRate * 0.35)
  const buffer = ctx.createBuffer(2, length, sampleRate)

  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(length + fadeSamples)
    fillChannelFn(raw)

    const out = buffer.getChannelData(ch)
    for (let i = 0; i < length; i++) {
      out[i] = raw[i]
    }
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples
      const fadeIn = Math.sin((t * Math.PI) / 2)
      const fadeOut = Math.cos((t * Math.PI) / 2)
      out[i] = out[i] * fadeIn + raw[length + i] * fadeOut
    }
  }
  return buffer
}

function createPinkNoiseBuffer(ctx, durationSec = 9) {
  return createCrossfadedBuffer(ctx, durationSec, (data) => {
    let b0 = 0
    let b1 = 0
    let b2 = 0
    let b3 = 0
    let b4 = 0
    let b5 = 0
    let b6 = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99886 * b0 + white * 0.0555179
      b1 = 0.99332 * b1 + white * 0.0750759
      b2 = 0.96900 * b2 + white * 0.1538520
      b3 = 0.86650 * b3 + white * 0.3104856
      b4 = 0.55000 * b4 + white * 0.5329522
      b5 = -0.7616 * b5 - white * 0.0168980
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.095
      b6 = white * 0.115926
    }
  })
}

function createBrownNoiseBuffer(ctx, durationSec = 9) {
  return createCrossfadedBuffer(ctx, durationSec, (data) => {
    let last = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.022 * white) / 1.022
      data[i] = Math.max(-1, Math.min(1, last * 3.1))
    }
  })
}

function createWhiteNoiseBuffer(ctx, durationSec = 1.2) {
  const length = Math.floor(ctx.sampleRate * durationSec)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buffer
}

export class AmbientAudioEngine {
  constructor() {
    this.ctx = null
    this.initialized = false
    this.running = false
    this.disposed = false

    // Shared noise buffers
    this.pinkBuffer = null
    this.brownBuffer = null
    this.whiteBuffer = null

    // Master nodes
    this.masterGain = null
    this.sleepFadeGain = null
    this.uiGain = null

    // Rain nodes (active in season === 'rain')
    this.rainMasterGain = null
    this.rainSeasonGain = null
    this.rainBedFilter = null
    this.rainBedGain = null
    this.rainPatterFilter = null
    this.rainPatterGain = null
    this.rainSources = []

    // Winter night wind nodes (active in season === 'winter')
    this.windMasterGain = null
    this.windSeasonGain = null
    this.windLowFilter = null
    this.windLowGain = null
    this.windAirFilter = null
    this.windAirGain = null
    this.windAirLfo = null
    this.windAirLfoDepth = null
    this.windBreathLfo = null
    this.windSources = []

    // Fireplace nodes
    this.fireMasterGain = null
    this.fireLevelGain = null
    this.fireBedFilter = null
    this.fireBedGain = null
    this.fireSources = []
    this.fireLfo = null

    // Weather accent nodes (Thunder in Rain mode / Window Gusts in Winter mode)
    this.thunderMasterGain = null
    this.gustMasterGain = null

    // State
    this.season = 'rain' // 'rain' | 'winter'
    this.rainLevel = 'steady'
    this.fireLevel = 'cozy'
    this.rainVolume = 0.62 // controls Rain in rain season & Winter Wind in winter season
    this.fireVolume = 0.48
    this.thunderVolume = 0.45 // controls Distant Thunder (rain) / Window Gusts (winter)
    this.thunderEnabled = true
    this.gustsEnabled = true
    this.muted = false
    this.sleepFade = 1

    // Callbacks & schedulers
    this.onLightning = null
    this.onWindGust = null
    this.dropletTimer = null
    this.crackleTimer = null
    this.thunderTimer = null
    this.gustTimer = null
    this.pendingTimers = new Set()
  }

  _createPanner(panValue) {
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner()
      panner.pan.value = panValue
      return panner
    }
    return this.ctx.createGain()
  }

  init() {
    if (this.initialized || this.disposed) return
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return

    this.ctx = new AudioCtx()
    this.pinkBuffer = createPinkNoiseBuffer(this.ctx, 9)
    this.brownBuffer = createBrownNoiseBuffer(this.ctx, 9)
    this.whiteBuffer = createWhiteNoiseBuffer(this.ctx, 1.2)

    // Master chain: Layers -> sleepFadeGain -> masterGain -> destination
    this.sleepFadeGain = this.ctx.createGain()
    this.sleepFadeGain.gain.value = this.sleepFade

    this.masterGain = this.ctx.createGain()
    this.masterGain.gain.value = 0.0001

    this.sleepFadeGain.connect(this.masterGain)
    this.masterGain.connect(this.ctx.destination)

    // Micro-UI gain
    this.uiGain = this.ctx.createGain()
    this.uiGain.gain.value = 0.55
    this.uiGain.connect(this.masterGain)

    // Shared window panner (slightly left toward the bedroom window)
    const windowPanner = this._createPanner(-0.22)
    windowPanner.connect(this.sleepFadeGain)

    // --- 1. RAIN LAYER (Rainy Night) ---
    this.rainMasterGain = this.ctx.createGain()
    this.rainMasterGain.gain.value = this.rainVolume

    this.rainSeasonGain = this.ctx.createGain()
    this.rainSeasonGain.gain.value = this.season === 'rain' ? 1.0 : 0.0001

    this.rainMasterGain.connect(this.rainSeasonGain)
    this.rainSeasonGain.connect(windowPanner)

    const rainBedSrc = this.ctx.createBufferSource()
    rainBedSrc.buffer = this.brownBuffer
    rainBedSrc.loop = true

    this.rainBedFilter = this.ctx.createBiquadFilter()
    this.rainBedFilter.type = 'lowpass'
    this.rainBedFilter.frequency.value = RAIN_PRESETS[this.rainLevel].bedFreq
    this.rainBedFilter.Q.value = 0.65

    this.rainBedGain = this.ctx.createGain()
    this.rainBedGain.gain.value = RAIN_PRESETS[this.rainLevel].bedGain

    rainBedSrc.connect(this.rainBedFilter)
    this.rainBedFilter.connect(this.rainBedGain)
    this.rainBedGain.connect(this.rainMasterGain)

    const rainPatterSrc = this.ctx.createBufferSource()
    rainPatterSrc.buffer = this.pinkBuffer
    rainPatterSrc.loop = true

    this.rainPatterFilter = this.ctx.createBiquadFilter()
    this.rainPatterFilter.type = 'bandpass'
    this.rainPatterFilter.frequency.value = RAIN_PRESETS[this.rainLevel].patterFreq
    this.rainPatterFilter.Q.value = 0.55

    this.rainPatterGain = this.ctx.createGain()
    this.rainPatterGain.gain.value = RAIN_PRESETS[this.rainLevel].patterGain

    rainPatterSrc.connect(this.rainPatterFilter)
    this.rainPatterFilter.connect(this.rainPatterGain)
    this.rainPatterGain.connect(this.rainMasterGain)

    rainBedSrc.start(0)
    rainPatterSrc.start(0.4)
    this.rainSources = [rainBedSrc, rainPatterSrc]

    // --- 2. WINTER NIGHT WIND LAYER (Winter Snow) ---
    this.windMasterGain = this.ctx.createGain()
    this.windMasterGain.gain.value = this.rainVolume

    this.windSeasonGain = this.ctx.createGain()
    this.windSeasonGain.gain.value = this.season === 'winter' ? 1.0 : 0.0001

    this.windMasterGain.connect(this.windSeasonGain)
    this.windSeasonGain.connect(windowPanner)

    const windPreset = WIND_PRESETS[this.rainLevel]

    // Deep soft exterior cold air hum (brown noise -> warm lowpass)
    const windLowSrc = this.ctx.createBufferSource()
    windLowSrc.buffer = this.brownBuffer
    windLowSrc.loop = true

    this.windLowFilter = this.ctx.createBiquadFilter()
    this.windLowFilter.type = 'lowpass'
    this.windLowFilter.frequency.value = windPreset.lowFreq
    this.windLowFilter.Q.value = 0.7

    this.windLowGain = this.ctx.createGain()
    this.windLowGain.gain.value = windPreset.lowGain

    windLowSrc.connect(this.windLowFilter)
    this.windLowFilter.connect(this.windLowGain)
    this.windLowGain.connect(this.windMasterGain)

    // Gently sighing snow breeze outside glass (pink noise -> slow modulated bandpass, never shrill)
    const windAirSrc = this.ctx.createBufferSource()
    windAirSrc.buffer = this.pinkBuffer
    windAirSrc.loop = true

    this.windAirFilter = this.ctx.createBiquadFilter()
    this.windAirFilter.type = 'bandpass'
    this.windAirFilter.frequency.value = windPreset.airFreq
    this.windAirFilter.Q.value = 1.35

    this.windAirGain = this.ctx.createGain()
    this.windAirGain.gain.value = windPreset.airGain

    this.windAirLfo = this.ctx.createOscillator()
    this.windAirLfo.type = 'sine'
    this.windAirLfo.frequency.value = 0.085
    this.windAirLfoDepth = this.ctx.createGain()
    this.windAirLfoDepth.gain.value = windPreset.lfoDepth
    this.windAirLfo.connect(this.windAirLfoDepth)
    this.windAirLfoDepth.connect(this.windAirFilter.frequency)

    // Ultra-slow gentle swell LFO on winter air amplitude
    this.windBreathLfo = this.ctx.createOscillator()
    this.windBreathLfo.type = 'sine'
    this.windBreathLfo.frequency.value = 0.13
    const windBreathDepth = this.ctx.createGain()
    windBreathDepth.gain.value = 0.045
    this.windBreathLfo.connect(windBreathDepth)
    windBreathDepth.connect(this.windAirGain.gain)

    windAirSrc.connect(this.windAirFilter)
    this.windAirFilter.connect(this.windAirGain)
    this.windAirGain.connect(this.windMasterGain)

    windLowSrc.start(1.7)
    windAirSrc.start(2.3)
    this.windAirLfo.start(0)
    this.windBreathLfo.start(0)
    this.windSources = [windLowSrc, windAirSrc]

    // --- 3. FIREPLACE LAYER (slightly right-panned toward corner hearth) ---
    this.fireMasterGain = this.ctx.createGain()
    this.fireMasterGain.gain.value = this.fireVolume

    this.fireLevelGain = this.ctx.createGain()
    this.fireLevelGain.gain.value = FIRE_PRESETS[this.fireLevel].scale

    const firePanner = this._createPanner(0.28)
    this.fireLevelGain.connect(this.fireMasterGain)
    this.fireMasterGain.connect(firePanner)
    firePanner.connect(this.sleepFadeGain)

    const fireBedSrc = this.ctx.createBufferSource()
    fireBedSrc.buffer = this.brownBuffer
    fireBedSrc.loop = true

    this.fireBedFilter = this.ctx.createBiquadFilter()
    this.fireBedFilter.type = 'lowpass'
    this.fireBedFilter.frequency.value = 145
    this.fireBedFilter.Q.value = 0.8

    this.fireBedGain = this.ctx.createGain()
    this.fireBedGain.gain.value = 0.34

    this.fireLfo = this.ctx.createOscillator()
    this.fireLfo.type = 'sine'
    this.fireLfo.frequency.value = 0.31
    const fireLfoDepth = this.ctx.createGain()
    fireLfoDepth.gain.value = 34
    this.fireLfo.connect(fireLfoDepth)
    fireLfoDepth.connect(this.fireBedFilter.frequency)

    fireBedSrc.connect(this.fireBedFilter)
    this.fireBedFilter.connect(this.fireBedGain)
    this.fireBedGain.connect(this.fireLevelGain)

    fireBedSrc.start(1.1)
    this.fireLfo.start(0)
    this.fireSources = [fireBedSrc]

    // --- 4. DISTANT THUNDER (Rain) & WINDOW GUSTS (Winter) ---
    this.thunderMasterGain = this.ctx.createGain()
    this.thunderMasterGain.gain.value =
      this.season === 'rain' && this.thunderEnabled ? this.thunderVolume : 0.0001
    this.thunderMasterGain.connect(this.sleepFadeGain)

    this.gustMasterGain = this.ctx.createGain()
    this.gustMasterGain.gain.value =
      this.season === 'winter' && this.gustsEnabled ? this.thunderVolume : 0.0001
    this.gustMasterGain.connect(windowPanner)

    this.initialized = true
  }

  async start() {
    if (this.disposed) return
    if (!this.initialized) {
      this.init()
    }
    if (!this.ctx) return

    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume()
      } catch {
        return
      }
    }

    this.running = true
    const now = this.ctx.currentTime
    const targetMaster = this.muted ? 0.0001 : 1.0
    this.masterGain.gain.cancelScheduledValues(now)
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.55)

    this._syncSeasonSchedulers()
    this._scheduleCrackle()
  }

  setOnLightning(callback) {
    this.onLightning = callback
  }

  setOnWindGust(callback) {
    this.onWindGust = callback
  }

  /**
   * Crossfades cleanly between Rainy Night ('rain') and Winter Snow ('winter')
   * and immediately cancels inactive weather timers so zero layers leak.
   */
  setSeason(season) {
    if (season !== 'rain' && season !== 'winter') return
    if (this.season === season && this.initialized) return
    this.season = season

    // Cancel any pending season-specific delayed events immediately
    this._clearTimer('dropletTimer')
    this._clearTimer('thunderTimer')
    this._clearTimer('gustTimer')
    this.pendingTimers.forEach((id) => clearTimeout(id))
    this.pendingTimers.clear()

    if (this.initialized && this.ctx) {
      const now = this.ctx.currentTime
      const isRain = season === 'rain'

      this.rainSeasonGain.gain.cancelScheduledValues(now)
      this.rainSeasonGain.gain.setTargetAtTime(isRain ? 1.0 : 0.0001, now, 0.34)

      this.windSeasonGain.gain.cancelScheduledValues(now)
      this.windSeasonGain.gain.setTargetAtTime(isRain ? 0.0001 : 1.0, now, 0.34)

      this.thunderMasterGain.gain.cancelScheduledValues(now)
      this.thunderMasterGain.gain.setTargetAtTime(
        isRain && this.thunderEnabled ? this.thunderVolume : 0.0001,
        now,
        0.25
      )

      this.gustMasterGain.gain.cancelScheduledValues(now)
      this.gustMasterGain.gain.setTargetAtTime(
        !isRain && this.gustsEnabled ? this.thunderVolume : 0.0001,
        now,
        0.25
      )
    }

    if (this.running) {
      this._syncSeasonSchedulers()
    }
  }

  _syncSeasonSchedulers() {
    this._clearTimer('dropletTimer')
    this._clearTimer('thunderTimer')
    this._clearTimer('gustTimer')

    if (!this.running || this.disposed) return

    if (this.season === 'rain') {
      this._scheduleDroplet()
      if (this.thunderEnabled) this._scheduleThunder()
    } else {
      if (this.gustsEnabled) this._scheduleWindowGust()
    }
  }

  setRainLevel(level) {
    if (!RAIN_PRESETS[level]) return
    this.rainLevel = level
    if (!this.initialized || !this.ctx) return

    const rainPreset = RAIN_PRESETS[level]
    const windPreset = WIND_PRESETS[level]
    const now = this.ctx.currentTime

    this.rainBedFilter.frequency.setTargetAtTime(rainPreset.bedFreq, now, 0.45)
    this.rainBedGain.gain.setTargetAtTime(rainPreset.bedGain, now, 0.45)
    this.rainPatterFilter.frequency.setTargetAtTime(rainPreset.patterFreq, now, 0.45)
    this.rainPatterGain.gain.setTargetAtTime(rainPreset.patterGain, now, 0.45)

    this.windLowFilter.frequency.setTargetAtTime(windPreset.lowFreq, now, 0.5)
    this.windLowGain.gain.setTargetAtTime(windPreset.lowGain, now, 0.5)
    this.windAirFilter.frequency.setTargetAtTime(windPreset.airFreq, now, 0.5)
    this.windAirGain.gain.setTargetAtTime(windPreset.airGain, now, 0.5)
    this.windAirLfoDepth.gain.setTargetAtTime(windPreset.lfoDepth, now, 0.5)

    if (this.running) {
      this._syncSeasonSchedulers()
    }
  }

  setFireLevel(level) {
    if (!FIRE_PRESETS[level]) return
    this.fireLevel = level
    if (!this.initialized || !this.ctx) return

    const preset = FIRE_PRESETS[level]
    const now = this.ctx.currentTime
    this.fireLevelGain.gain.setTargetAtTime(preset.scale, now, 0.4)
  }

  setRainVolume(val) {
    this.rainVolume = Math.max(0, Math.min(1, val))
    if (this.initialized && this.ctx) {
      const now = this.ctx.currentTime
      this.rainMasterGain.gain.setTargetAtTime(this.rainVolume, now, 0.08)
      this.windMasterGain.gain.setTargetAtTime(this.rainVolume, now, 0.08)
    }
  }

  setFireVolume(val) {
    this.fireVolume = Math.max(0, Math.min(1, val))
    if (this.initialized && this.ctx) {
      this.fireMasterGain.gain.setTargetAtTime(
        this.fireVolume,
        this.ctx.currentTime,
        0.08
      )
    }
  }

  setThunderVolume(val) {
    this.thunderVolume = Math.max(0, Math.min(1, val))
    if (this.initialized && this.ctx) {
      const now = this.ctx.currentTime
      const thunderTarget =
        this.season === 'rain' && this.thunderEnabled
          ? this.thunderVolume
          : 0.0001
      const gustTarget =
        this.season === 'winter' && this.gustsEnabled
          ? this.thunderVolume
          : 0.0001
      this.thunderMasterGain.gain.setTargetAtTime(thunderTarget, now, 0.12)
      this.gustMasterGain.gain.setTargetAtTime(gustTarget, now, 0.12)
    }
  }

  setThunderEnabled(enabled) {
    this.thunderEnabled = Boolean(enabled)
    if (this.initialized && this.ctx) {
      const target =
        this.season === 'rain' && this.thunderEnabled
          ? this.thunderVolume
          : 0.0001
      this.thunderMasterGain.gain.setTargetAtTime(
        target,
        this.ctx.currentTime,
        0.2
      )
    }
    if (this.running && this.season === 'rain') {
      this._clearTimer('thunderTimer')
      if (this.thunderEnabled) this._scheduleThunder()
    }
  }

  setGustsEnabled(enabled) {
    this.gustsEnabled = Boolean(enabled)
    if (this.initialized && this.ctx) {
      const target =
        this.season === 'winter' && this.gustsEnabled
          ? this.thunderVolume
          : 0.0001
      this.gustMasterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.2)
    }
    if (this.running && this.season === 'winter') {
      this._clearTimer('gustTimer')
      if (this.gustsEnabled) this._scheduleWindowGust()
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted)
    if (this.initialized && this.ctx) {
      const target = this.muted ? 0.0001 : 1.0
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12)
    }
  }

  setSleepFade(multiplier) {
    this.sleepFade = Math.max(0, Math.min(1, multiplier))
    if (this.initialized && this.ctx) {
      this.sleepFadeGain.gain.setTargetAtTime(
        Math.max(0.0001, this.sleepFade),
        this.ctx.currentTime,
        0.25
      )
    }
  }

  getDebugState() {
    return {
      season: this.season,
      running: this.running,
      initialized: this.initialized,
      rainSeasonGain: this.rainSeasonGain?.gain.value ?? 0,
      windSeasonGain: this.windSeasonGain?.gain.value ?? 0,
      activeTimers: {
        droplet: Boolean(this.dropletTimer),
        thunder: Boolean(this.thunderTimer),
        gust: Boolean(this.gustTimer),
        crackle: Boolean(this.crackleTimer),
      },
    }
  }

  // --- Organic Event Schedulers ---

  _clearTimer(key) {
    if (this[key]) {
      clearTimeout(this[key])
      this[key] = null
    }
  }

  _scheduleDroplet() {
    this._clearTimer('dropletTimer')
    if (!this.running || this.disposed || this.season !== 'rain') return

    const preset = RAIN_PRESETS[this.rainLevel]
    const delay =
      preset.dropletMinMs +
      Math.random() * (preset.dropletMaxMs - preset.dropletMinMs)

    this.dropletTimer = setTimeout(() => {
      if (!this.running || this.disposed || this.season !== 'rain') return
      if (this.rainVolume > 0.02 && !this.muted && this.sleepFade > 0.02) {
        this._spawnGlassDroplet(preset.dropletGain)
      }
      this._scheduleDroplet()
    }, delay)
  }

  _spawnGlassDroplet(baseGain) {
    if (!this.ctx || this.ctx.state !== 'running' || this.season !== 'rain') return
    const now = this.ctx.currentTime

    const osc = this.ctx.createOscillator()
    const env = this.ctx.createGain()
    const filter = this.ctx.createBiquadFilter()

    const startFreq = 1250 + Math.random() * 1900
    osc.type = 'sine'
    osc.frequency.setValueAtTime(startFreq, now)
    osc.frequency.exponentialRampToValueAtTime(startFreq * 0.62, now + 0.024)

    filter.type = 'bandpass'
    filter.frequency.value = startFreq
    filter.Q.value = 3.2

    const peak = baseGain * (0.45 + Math.random() * 0.85)
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(peak, now + 0.003)
    env.gain.exponentialRampToValueAtTime(
      0.0001,
      now + 0.028 + Math.random() * 0.014
    )

    osc.connect(filter)
    filter.connect(env)
    env.connect(this.rainMasterGain)

    osc.start(now)
    osc.stop(now + 0.05)
  }

  _scheduleCrackle() {
    this._clearTimer('crackleTimer')
    if (!this.running || this.disposed) return

    const preset = FIRE_PRESETS[this.fireLevel]
    const delay =
      preset.crackleMinMs +
      Math.random() * (preset.crackleMaxMs - preset.crackleMinMs)

    this.crackleTimer = setTimeout(() => {
      if (!this.running || this.disposed) return
      if (
        this.fireLevel !== 'off' &&
        this.fireVolume > 0.02 &&
        !this.muted &&
        this.sleepFade > 0.02
      ) {
        this._spawnWoodCrackle()
        if (Math.random() < 0.28) {
          const secondTimer = setTimeout(() => {
            this.pendingTimers.delete(secondTimer)
            if (this.running && !this.disposed) this._spawnWoodCrackle(true)
          }, 35 + Math.random() * 75)
          this.pendingTimers.add(secondTimer)
        }
      }
      this._scheduleCrackle()
    }, delay)
  }

  _spawnWoodCrackle(isSoftSecondary = false) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.whiteBuffer) return
    const now = this.ctx.currentTime

    const src = this.ctx.createBufferSource()
    src.buffer = this.whiteBuffer
    const offset = Math.random() * 0.9

    const filter = this.ctx.createBiquadFilter()
    const isWarmPop = Math.random() < 0.34
    filter.type = 'bandpass'
    filter.frequency.value = isWarmPop
      ? 680 + Math.random() * 680
      : 2300 + Math.random() * 3000
    filter.Q.value = isWarmPop ? 2.4 : 1.7

    const env = this.ctx.createGain()
    const duration = isWarmPop
      ? 0.014 + Math.random() * 0.016
      : 0.005 + Math.random() * 0.008
    const amp =
      (isWarmPop ? 0.24 : 0.17) *
      (isSoftSecondary ? 0.6 : 1) *
      (0.5 + Math.random() * 0.7)

    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(amp, now + 0.0014)
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    src.connect(filter)
    filter.connect(env)
    env.connect(this.fireLevelGain)

    src.start(now, offset, duration + 0.01)
  }

  _scheduleThunder() {
    this._clearTimer('thunderTimer')
    if (
      !this.running ||
      this.disposed ||
      this.season !== 'rain' ||
      !this.thunderEnabled
    ) {
      return
    }

    const preset = RAIN_PRESETS[this.rainLevel]
    const delay =
      preset.thunderMinMs +
      Math.random() * (preset.thunderMaxMs - preset.thunderMinMs)

    this.thunderTimer = setTimeout(() => {
      if (!this.running || this.disposed || this.season !== 'rain') return
      if (
        this.thunderEnabled &&
        this.thunderVolume > 0.02 &&
        !this.muted &&
        this.sleepFade > 0.05
      ) {
        this.triggerDistantThunder()
      }
      this._scheduleThunder()
    }, delay)
  }

  triggerDistantThunder() {
    if (
      !this.ctx ||
      this.ctx.state !== 'running' ||
      !this.brownBuffer ||
      this.season !== 'rain'
    ) {
      return
    }
    const strength = 0.55 + Math.random() * 0.45

    if (this.rainLevel === 'heavy' && typeof this.onLightning === 'function') {
      this.onLightning(strength)
    }

    const soundDelayMs = 550 + Math.random() * 1100
    const delayId = setTimeout(() => {
      this.pendingTimers.delete(delayId)
      if (!this.running || this.disposed || !this.ctx || this.season !== 'rain') {
        return
      }
      this._synthesizeThunderRumble(strength)
    }, soundDelayMs)
    this.pendingTimers.add(delayId)
  }

  _synthesizeThunderRumble(strength = 0.75) {
    if (!this.ctx || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    const totalDur = 4.2 + Math.random() * 2.8

    const src = this.ctx.createBufferSource()
    src.buffer = this.brownBuffer
    src.loop = true

    const lp = this.ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(140 + Math.random() * 75, now)
    lp.frequency.exponentialRampToValueAtTime(52, now + totalDur * 0.7)
    lp.frequency.exponentialRampToValueAtTime(34, now + totalDur)
    lp.Q.value = 0.9

    const env = this.ctx.createGain()
    const peak = 0.58 * strength
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(peak * 0.65, now + 0.35)
    env.gain.linearRampToValueAtTime(peak, now + 0.95)
    env.gain.linearRampToValueAtTime(peak * 0.42, now + 1.85)
    env.gain.linearRampToValueAtTime(peak * 0.62, now + 2.45)
    env.gain.exponentialRampToValueAtTime(0.0001, now + totalDur)

    src.connect(lp)
    lp.connect(env)
    env.connect(this.thunderMasterGain)

    src.start(now, Math.random() * 3)
    src.stop(now + totalDur + 0.1)
  }

  _scheduleWindowGust() {
    this._clearTimer('gustTimer')
    if (
      !this.running ||
      this.disposed ||
      this.season !== 'winter' ||
      !this.gustsEnabled
    ) {
      return
    }

    const preset = WIND_PRESETS[this.rainLevel]
    const delay =
      preset.gustMinMs + Math.random() * (preset.gustMaxMs - preset.gustMinMs)

    this.gustTimer = setTimeout(() => {
      if (!this.running || this.disposed || this.season !== 'winter') return
      if (
        this.gustsEnabled &&
        this.thunderVolume > 0.02 &&
        !this.muted &&
        this.sleepFade > 0.04
      ) {
        this.triggerWindowGust()
      }
      this._scheduleWindowGust()
    }, delay)
  }

  triggerWindowGust() {
    if (
      !this.ctx ||
      this.ctx.state !== 'running' ||
      !this.pinkBuffer ||
      this.season !== 'winter'
    ) {
      return
    }

    const preset = WIND_PRESETS[this.rainLevel]
    const strength = 0.65 + Math.random() * 0.35
    const now = this.ctx.currentTime
    const totalDur = 2.8 + Math.random() * 1.9

    if (typeof this.onWindGust === 'function') {
      this.onWindGust(strength)
    }

    const src = this.ctx.createBufferSource()
    src.buffer = this.pinkBuffer
    src.loop = true

    const bp = this.ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(220, now)
    bp.frequency.exponentialRampToValueAtTime(
      390 + Math.random() * 135,
      now + totalDur * 0.42
    )
    bp.frequency.exponentialRampToValueAtTime(200, now + totalDur)
    bp.Q.value = 1.25

    const env = this.ctx.createGain()
    const peak = preset.gustPeak * strength
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(peak, now + totalDur * 0.38)
    env.gain.linearRampToValueAtTime(peak * 0.65, now + totalDur * 0.66)
    env.gain.exponentialRampToValueAtTime(0.0001, now + totalDur)

    src.connect(bp)
    bp.connect(env)
    env.connect(this.gustMasterGain)

    src.start(now, Math.random() * 4)
    src.stop(now + totalDur + 0.1)
  }

  // --- Tactile Micro-UI Sounds ---

  playLampClick(turningOn = true) {
    if (this.disposed) return
    if (!this.initialized) this.init()
    if (!this.ctx || !this.whiteBuffer || this.muted) return
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }

    const now = this.ctx.currentTime
    const freqs = turningOn ? [2100, 3200] : [1750, 1300]
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.016
      const src = this.ctx.createBufferSource()
      src.buffer = this.whiteBuffer

      const bp = this.ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = freq
      bp.Q.value = 2.6

      const env = this.ctx.createGain()
      env.gain.setValueAtTime(0.0001, t)
      env.gain.linearRampToValueAtTime(idx === 0 ? 0.28 : 0.2, t + 0.002)
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.015)

      src.connect(bp)
      bp.connect(env)
      env.connect(this.uiGain)

      src.start(t, Math.random() * 0.5, 0.025)
    })
  }

  playChannelStatic() {
    if (this.disposed) return
    if (!this.initialized) this.init()
    if (!this.ctx || !this.whiteBuffer || this.muted) return
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }

    const now = this.ctx.currentTime
    const dur = 0.24

    const src = this.ctx.createBufferSource()
    src.buffer = this.whiteBuffer

    const bp = this.ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(1650, now)
    bp.frequency.linearRampToValueAtTime(1100, now + dur)
    bp.Q.value = 0.9

    const env = this.ctx.createGain()
    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(0.11, now + 0.025)
    env.gain.setValueAtTime(0.095, now + dur * 0.65)
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    src.connect(bp)
    bp.connect(env)
    env.connect(this.uiGain)

    src.start(now, Math.random() * 0.4, dur + 0.02)
  }

  /**
   * Brief (~300ms) warm analog wooden tabletop radio tuning static & dial sweep.
   */
  playRadioTuneStatic() {
    if (this.disposed) return
    if (!this.initialized) this.init()
    if (!this.ctx || !this.whiteBuffer || this.muted) return
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }

    const now = this.ctx.currentTime
    const dur = 0.31
    const radioPanner = this._createPanner(0.26)
    radioPanner.connect(this.uiGain)

    // Warm mid-bandpassed analog static sweep
    const noiseSrc = this.ctx.createBufferSource()
    noiseSrc.buffer = this.whiteBuffer

    const bp = this.ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(820, now)
    bp.frequency.exponentialRampToValueAtTime(1580, now + dur * 0.48)
    bp.frequency.exponentialRampToValueAtTime(920, now + dur)
    bp.Q.value = 1.25

    const noiseEnv = this.ctx.createGain()
    noiseEnv.gain.setValueAtTime(0.0001, now)
    noiseEnv.gain.linearRampToValueAtTime(0.13, now + 0.03)
    noiseEnv.gain.linearRampToValueAtTime(0.09, now + dur * 0.68)
    noiseEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur)

    noiseSrc.connect(bp)
    bp.connect(noiseEnv)
    noiseEnv.connect(radioPanner)
    noiseSrc.start(now, Math.random() * 0.4, dur + 0.03)

    // Subtle nostalgic FM heterodyne dial sweep whisper
    const whistle = this.ctx.createOscillator()
    whistle.type = 'sine'
    whistle.frequency.setValueAtTime(1420, now + 0.02)
    whistle.frequency.exponentialRampToValueAtTime(860, now + dur * 0.85)

    const whistleEnv = this.ctx.createGain()
    whistleEnv.gain.setValueAtTime(0.0001, now)
    whistleEnv.gain.linearRampToValueAtTime(0.012, now + 0.07)
    whistleEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.88)

    whistle.connect(whistleEnv)
    whistleEnv.connect(radioPanner)
    whistle.start(now)
    whistle.stop(now + dur)
  }

  playTeaShimmer() {
    if (!this.initialized || !this.ctx || this.muted) return
    if (this.ctx.state !== 'running') return

    const now = this.ctx.currentTime
    ;[528, 792].forEach((freq, i) => {
      const osc = this.ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq

      const env = this.ctx.createGain()
      env.gain.setValueAtTime(0.0001, now + i * 0.06)
      env.gain.linearRampToValueAtTime(
        i === 0 ? 0.032 : 0.018,
        now + i * 0.06 + 0.08
      )
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 0.65)

      osc.connect(env)
      env.connect(this.uiGain)
      osc.start(now + i * 0.06)
      osc.stop(now + i * 0.06 + 0.72)
    })
  }

  playPetComfort(petType = 'cat') {
    if (!this.initialized || !this.ctx || this.muted) return
    if (this.ctx.state !== 'running') return

    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const env = this.ctx.createGain()

    if (petType === 'cat') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(118, now)
      const lfo = this.ctx.createOscillator()
      const lfoGain = this.ctx.createGain()
      lfo.frequency.value = 24
      lfoGain.gain.value = 0.012
      lfo.connect(lfoGain)
      lfoGain.connect(env.gain)

      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(0.024, now + 0.14)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.68)

      osc.connect(env)
      env.connect(this.uiGain)
      lfo.start(now)
      osc.start(now)
      lfo.stop(now + 0.72)
      osc.stop(now + 0.72)
    } else {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(210, now)
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.42)

      env.gain.setValueAtTime(0.0001, now)
      env.gain.linearRampToValueAtTime(0.02, now + 0.08)
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.48)

      osc.connect(env)
      env.connect(this.uiGain)
      osc.start(now)
      osc.stop(now + 0.52)
    }
  }

  dispose() {
    this.disposed = true
    this.running = false
    this._clearTimer('dropletTimer')
    this._clearTimer('crackleTimer')
    this._clearTimer('thunderTimer')
    this._clearTimer('gustTimer')
    this.pendingTimers.forEach((id) => clearTimeout(id))
    this.pendingTimers.clear()

    try {
      this.rainSources.forEach((s) => s.stop())
      this.windSources.forEach((s) => s.stop())
      this.fireSources.forEach((s) => s.stop())
      if (this.fireLfo) this.fireLfo.stop()
      if (this.windAirLfo) this.windAirLfo.stop()
      if (this.windBreathLfo) this.windBreathLfo.stop()
    } catch {
      // Ignore already stopped sources
    }

    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
    }
    this.initialized = false
  }
}
