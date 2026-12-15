/**
 * Live Myanmar FM Radio service backed by the Radio Browser public API
 * with curated fallback stations so the vintage mantelpiece radio always works.
 */

const RADIO_BROWSER_MIRRORS = [
  'https://de1.api.radio-browser.info/json/stations/search?countrycode=MM&hidebroken=true&is_https=true&order=votes&reverse=true&limit=25',
  'https://nl1.api.radio-browser.info/json/stations/search?countrycode=MM&hidebroken=true&is_https=true&order=votes&reverse=true&limit=25',
  'https://de2.api.radio-browser.info/json/stations/search?countrycode=MM&hidebroken=true&is_https=true&order=votes&reverse=true&limit=25',
  'https://fi1.api.radio-browser.info/json/stations/search?countrycode=MM&hidebroken=true&is_https=true&order=votes&reverse=true&limit=25',
]

let cachedStationsPromise = null

export const FALLBACK_MYANMAR_STATIONS = [
  {
    id: 'preset-padamyar-fm',
    name: 'Padamyar FM',
    url: 'https://stream.zeno.fm/jlddsve2xzguv',
    frequency: '89.2',
    location: 'Yangon, Myanmar',
    tags: 'Myanmar FM · Variety',
    isPreset: true,
  },
  {
    id: 'preset-cherry-fm',
    name: 'Cherry FM',
    url: 'https://cherry.akiyaresearch.com:444/stream/89/',
    frequency: '89.3',
    location: 'Myanmar',
    tags: 'Myanmar FM · Music',
    isPreset: true,
  },
  {
    id: 'preset-mandalay-fm',
    name: 'Mandalay FM',
    url: 'https://edge.mixlr.com/channel/nmtev',
    frequency: '87.9',
    location: 'Mandalay, Myanmar',
    tags: 'Myanmar FM · Classic',
    isPreset: true,
  },
]

function normalizeNameKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u1000-\u109f]+/g, '')
    .trim()
}

function isValidHttpsStreamUrl(url) {
  if (!url || typeof url !== 'string') return false
  const trimmed = url.trim()
  if (!trimmed.startsWith('https://')) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' && Boolean(parsed.hostname)
  } catch {
    return false
  }
}

/**
 * Generates a realistic FM frequency string (88.1 – 107.7 MHz)
 * deterministically from a station's name or extracts one if present in the title.
 */
function deriveFrequency(name, index) {
  const match = String(name || '').match(/\b(8[7-9]|9\d|10[0-8])\.\d\b/)
  if (match) return match[0]
  const base = 88.5 + ((index * 1.7) % 19.2)
  return base.toFixed(1)
}

function formatTags(tagsStr) {
  if (!tagsStr || typeof tagsStr !== 'string') return 'Myanmar Radio'
  const cleaned = tagsStr
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 2)
  return cleaned.length > 0 ? cleaned.join(' · ') : 'Myanmar Radio'
}

async function fetchJsonWithTimeout(url, timeoutMs = 5500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

async function loadMyanmarStationsOnce() {
  let rawList = null
  let source = 'fallback'

  for (const endpoint of RADIO_BROWSER_MIRRORS) {
    try {
      const data = await fetchJsonWithTimeout(endpoint, 5500)
      if (Array.isArray(data) && data.length > 0) {
        rawList = data
        source = new URL(endpoint).hostname.split('.')[0]
        break
      }
    } catch {
      // Try next mirror
    }
  }

  const seen = new Set()
  const merged = []

  // Seed curated presets first so Padamyar FM, Cherry FM & Mandalay FM are always reliable
  for (const preset of FALLBACK_MYANMAR_STATIONS) {
    const key = normalizeNameKey(preset.name)
    if (!seen.has(key)) {
      seen.add(key)
      merged.push(preset)
    }
  }

  if (Array.isArray(rawList)) {
    rawList.forEach((item, idx) => {
      if (!item || Number(item.lastcheckok) !== 1) return
      const resolved = (item.url_resolved || '').trim()
      if (!isValidHttpsStreamUrl(resolved)) return

      const cleanName = String(item.name || '').trim()
      if (!cleanName) return

      const key = normalizeNameKey(cleanName)
      if (!key || seen.has(key)) return
      seen.add(key)

      merged.push({
        id: item.stationuuid || `mm-${idx}-${key}`,
        name: cleanName,
        url: resolved,
        frequency: deriveFrequency(cleanName, merged.length),
        location: item.state ? `${item.state}, Myanmar` : 'Myanmar',
        tags: formatTags(item.tags),
        bitrate: item.bitrate || null,
        isPreset: false,
      })
    })
  }

  return {
    stations: merged,
    source,
  }
}

/**
 * Fetches live HTTPS Myanmar radio stations from Radio Browser (cached across
 * React StrictMode double-mounts), filters for lastcheckok === 1 and valid
 * https:// url_resolved, deduplicates by name, and merges with fallback presets.
 */
export function fetchMyanmarStations() {
  if (!cachedStationsPromise) {
    cachedStationsPromise = loadMyanmarStationsOnce()
  }
  return cachedStationsPromise
}

/**
 * Validates a user-pasted custom internet radio stream URL (MP3/AAC/OGG/Icecast).
 */
export function parseCustomStreamUrl(raw) {
  if (!raw || typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(
      /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
    )
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    if (!parsed.hostname) return null
    return parsed.toString()
  } catch {
    return null
  }
}
