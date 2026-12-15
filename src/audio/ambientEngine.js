/**
 * Procedural Ambient Audio Engine for Midnight Rain Room
 *
 * Zero external audio assets — synthesizes layered rain on glass, distant
 * rolling thunder, crackling hearth fire, and subtle micro-UI sounds purely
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
    // Smooth overlap-add crossfade at loop seam so looping is seamless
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

    // Graph nodes
    this.masterGain = null
    this.sleepFadeGain = null
    this.uiGain = null

    // Rain nodes
    this.rainMasterGain = null
    this.rainBedFilter = null
    this.rainBedGain = null
    this.rainPatterFilter = null
    this.rainPatterGain = null
    this.rainSources = []

    // Fireplace nodes
    this.fireMasterGain = null
    this.fireLevelGain = null
    this.fireBedFilter = null
    this.fireBedGain = null
    this.fireSources = []
    this.fireLfo = null

    // Thunder nodes
    this.thunderMasterGain = null

    // State
    this.rainLevel = 'steady'
    this.fireLevel = 'cozy'
    this.rainVolume = 0.62
    this.fireVolume = 0.48
    this.thunderVolume = 0.45
    this.thunderEnabled = true
    this.muted = false
    this.sleepFade = 1

    // Callbacks & schedulers
    this.onLightning = null
    this.dropletTimer = null
    this.crackleTimer = null
    this.thunderTimer = null
    this.lightningDelayTimers = new Set()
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

    // Master output chain: Layers -> sleepFadeGain -> masterGain -> destination
    this.sleepFadeGain = this.ctx.createGain()
    this.sleepFadeGain.gain.value = this.sleepFade

    this.masterGain = this.ctx.createGain()
    this.masterGain.gain.value = 0.0001 // fade in smoothly on start()

    this.sleepFadeGain.connect(this.masterGain)
    this.masterGain.connect(this.ctx.destination)

    // Micro-UI gain (gentle tactile sounds bypass sleep fade slightly, respect mute)
    this.uiGain = this.ctx.createGain()
    this.uiGain.gain.value = 0.55
    this.uiGain.connect(this.masterGain)

    // --- 1. RAIN LAYER (slightly left-panned toward window) ---
    this.rainMasterGain = this.ctx.createGain()
    this.rainMasterGain.gain.value = this.rainVolume
    const rainPanner = this._createPanner(-0.22)
    this.rainMasterGain.connect(rainPanner)
    rainPanner.connect(this.sleepFadeGain)

    // Muffled exterior rain bed (brown noise -> lowpass)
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

    // Airy window patter (pink noise -> bandpass)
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

    // --- 2. FIREPLACE LAYER (slightly right-panned toward hearth) ---
    this.fireMasterGain = this.ctx.createGain()
    this.fireMasterGain.gain.value = this.fireVolume

    this.fireLevelGain = this.ctx.createGain()
    this.fireLevelGain.gain.value = FIRE_PRESETS[this.fireLevel].scale

    const firePanner = this._createPanner(0.28)
    this.fireLevelGain.connect(this.fireMasterGain)
    this.fireMasterGain.connect(firePanner)
    firePanner.connect(this.sleepFadeGain)

    // Warm hearth rumble bed
    const fireBedSrc = this.ctx.createBufferSource()
    fireBedSrc.buffer = this.brownBuffer
    fireBedSrc.loop = true

    this.fireBedFilter = this.ctx.createBiquadFilter()
    this.fireBedFilter.type = 'lowpass'
    this.fireBedFilter.frequency.value = 145
    this.fireBedFilter.Q.value = 0.8

    this.fireBedGain = this.ctx.createGain()
    this.fireBedGain.gain.value = 0.34

    // Subtle organic flame flutter LFO on lowpass cutoff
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

    // --- 3. DISTANT THUNDER LAYER ---
    this.thunderMasterGain = this.ctx.createGain()
    this.thunderMasterGain.gain.value = this.thunderEnabled
      ? this.thunderVolume
      : 0
    this.thunderMasterGain.connect(this.sleepFadeGain)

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

    this._scheduleDroplet()
    this._scheduleCrackle()
    this._scheduleThunder()
  }

  setOnLightning(callback) {
    this.onLightning = callback
  }

  setRainLevel(level) {
    if (!RAIN_PRESETS[level]) return
    this.rainLevel = level
    if (!this.initialized || !this.ctx) return

    const preset = RAIN_PRESETS[level]
    const now = this.ctx.currentTime
    this.rainBedFilter.frequency.setTargetAtTime(preset.bedFreq, now, 0.45)
    this.rainBedGain.gain.setTargetAtTime(preset.bedGain, now, 0.45)
    this.rainPatterFilter.frequency.setTargetAtTime(preset.patterFreq, now, 0.45)
    this.rainPatterGain.gain.setTargetAtTime(preset.patterGain, now, 0.45)

    // Reschedule thunder cadence if switching into heavy downpour
    if (this.running) {
      this._clearTimer('thunderTimer')
      this._scheduleThunder()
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
      this.rainMasterGain.gain.setTargetAtTime(
        this.rainVolume,
        this.ctx.currentTime,
        0.08
      )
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
      const target = this.thunderEnabled ? this.thunderVolume : 0
      this.thunderMasterGain.gain.setTargetAtTime(
        target,
        this.ctx.currentTime,
        0.12
      )
    }
  }

  setThunderEnabled(enabled) {
    this.thunderEnabled = Boolean(enabled)
    if (this.initialized && this.ctx) {
      const target = this.thunderEnabled ? this.thunderVolume : 0
      this.thunderMasterGain.gain.setTargetAtTime(
        target,
        this.ctx.currentTime,
        0.2
      )
    }
    if (this.running) {
      this._clearTimer('thunderTimer')
      if (this.thunderEnabled) {
        this._scheduleThunder()
      }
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

  // --- Organic Event Schedulers ---

  _clearTimer(key) {
    if (this[key]) {
      clearTimeout(this[key])
      this[key] = null
    }
  }

  _scheduleDroplet() {
    this._clearTimer('dropletTimer')
    if (!this.running || this.disposed) return

    const preset = RAIN_PRESETS[this.rainLevel]
    const delay =
      preset.dropletMinMs +
      Math.random() * (preset.dropletMaxMs - preset.dropletMinMs)

    this.dropletTimer = setTimeout(() => {
      if (!this.running || this.disposed) return
      if (this.rainVolume > 0.02 && !this.muted && this.sleepFade > 0.02) {
        this._spawnGlassDroplet(preset.dropletGain)
      }
      this._scheduleDroplet()
    }, delay)
  }

  _spawnGlassDroplet(baseGain) {
    if (!this.ctx || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime

    // Delicate water-drop resonance on glass pane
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
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.028 + Math.random() * 0.014)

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
        // Occasional natural double-pop
        if (Math.random() < 0.28) {
          const secondTimer = setTimeout(() => {
            this.lightningDelayTimers.delete(secondTimer)
            if (this.running && !this.disposed) this._spawnWoodCrackle(true)
          }, 35 + Math.random() * 75)
          this.lightningDelayTimers.add(secondTimer)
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
    if (!this.running || this.disposed || !this.thunderEnabled) return

    const preset = RAIN_PRESETS[this.rainLevel]
    const delay =
      preset.thunderMinMs +
      Math.random() * (preset.thunderMaxMs - preset.thunderMinMs)

    this.thunderTimer = setTimeout(() => {
      if (!this.running || this.disposed) return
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
    if (!this.ctx || this.ctx.state !== 'running' || !this.brownBuffer) return
    const strength = 0.55 + Math.random() * 0.45

    // Flash faint distant sky light in heavy downpour before the rumble reaches the room
    if (this.rainLevel === 'heavy' && typeof this.onLightning === 'function') {
      this.onLightning(strength)
    }

    const soundDelayMs = 550 + Math.random() * 1100
    const delayId = setTimeout(() => {
      this.lightningDelayTimers.delete(delayId)
      if (!this.running || this.disposed || !this.ctx) return
      this._synthesizeThunderRumble(strength)
    }, soundDelayMs)
    this.lightningDelayTimers.add(delayId)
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

  // --- Tactile Micro-UI Sounds ---

  playLampClick(turningOn = true) {
    if (this.disposed) return
    if (!this.initialized) this.init()
    if (!this.ctx || !this.whiteBuffer || this.muted) return
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }

    const now = this.ctx.currentTime

    // Two tiny mechanical pull-chain click transients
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
      env.gain.linearRampToValueAtTime(i === 0 ? 0.032 : 0.018, now + i * 0.06 + 0.08)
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
      // Soft quiet purr hum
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
      // Gentle cozy soft sigh tone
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
    this.lightningDelayTimers.forEach((id) => clearTimeout(id))
    this.lightningDelayTimers.clear()

    try {
      this.rainSources.forEach((s) => s.stop())
      this.fireSources.forEach((s) => s.stop())
      if (this.fireLfo) this.fireLfo.stop()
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
