/**
 * Curated bedtime & rainy-night YouTube channels for Midnight Rain Room.
 *
 * Every preset ID below has been verified as active & embed-friendly via
 * YouTube oEmbed. You can swap or add any 11-character video IDs easily.
 * Each mood also defines subtle, desaturated room tinting and behind-TV
 * ambient wall glow colors so changing your mood gently shifts lighting warmth.
 */

export const RAIN_LEVELS = [
  { id: 'light', label: 'Light Drizzle', shortLabel: 'Drizzle' },
  { id: 'steady', label: 'Steady Rain', shortLabel: 'Steady' },
  { id: 'heavy', label: 'Heavy Downpour', shortLabel: 'Downpour' },
]

export const SNOW_LEVELS = [
  { id: 'light', label: 'Light Flurries', shortLabel: 'Flurries' },
  { id: 'steady', label: 'Steady Snowfall', shortLabel: 'Steady' },
  { id: 'heavy', label: 'Winter Blizzard', shortLabel: 'Blizzard' },
]

export const FIRE_LEVELS = [
  { id: 'off', label: 'Off', intensity: 0 },
  { id: 'low', label: 'Soft Embers', intensity: 0.4 },
  { id: 'cozy', label: 'Cozy Crackle', intensity: 0.78 },
  { id: 'bright', label: 'Warm Hearth', intensity: 1.0 },
]

export const LAMP_STATES = [
  { id: 'soft', label: 'Soft Glow', brightness: 1 },
  { id: 'dim', label: 'Dim Nightlight', brightness: 0.42 },
  { id: 'off', label: 'Off', brightness: 0 },
]

export const MOOD_CHANNELS = [
  {
    id: 'cozy-vlogs',
    name: 'Cozy Vlogs',
    shortLabel: 'Vlogs',
    description: 'Quiet indoor routines, gentle crafts & slow living',
    swatch: '#d7cdb6',
    roomTint: 'rgba(176, 184, 206, 0.06)',
    tvGlow: 'rgba(182, 198, 222, 0.34)',
    warmthOverlay: 'rgba(240, 222, 182, 0.04)',
    channels: [
      {
        id: 'S9avbQN7Gvw',
        title: '15 Cozy Home Bread Recipes & Quiet Kitchen',
        creator: 'Haegreendal',
      },
      {
        id: 'lLWEXRAnQd0',
        title: 'Island in the Wilderness — Quiet Studio',
        creator: 'Bob Ross',
      },
      {
        id: 'eKFTSSKCzWA',
        title: 'Calm Forest Stream & Quiet Nature Window',
        creator: 'Johnnie Lawson',
      },
    ],
  },
  {
    id: 'night-walks',
    name: 'Slow Night Walks',
    shortLabel: 'Night Walks',
    description: 'Midnight Tokyo & Kyoto strolls with ambient city glow',
    swatch: '#9cb7d4',
    roomTint: 'rgba(110, 146, 196, 0.09)',
    tvGlow: 'rgba(138, 174, 224, 0.36)',
    warmthOverlay: 'rgba(148, 174, 214, 0.03)',
    channels: [
      {
        id: '6qGiXY1SB68',
        title: 'Walking in Tokyo Shibuya at Night',
        creator: 'Rambalac',
      },
      {
        id: 'vHr4qSQ-5XU',
        title: 'Tokyo Shinjuku Evening & Night Walk',
        creator: 'Rambalac',
      },
      {
        id: 'rAeN7TdGq4o',
        title: 'Kyoto Kiyomizudera Quiet Stroll',
        creator: 'Rambalac',
      },
    ],
  },
  {
    id: 'rainy-jazz',
    name: 'Rainy Jazz & Lo-Fi',
    shortLabel: 'Jazz & Lo-Fi',
    description: 'Muted late-night keys, warm vinyl hiss & sleepy beats',
    swatch: '#c8b8d8',
    roomTint: 'rgba(156, 142, 186, 0.08)',
    tvGlow: 'rgba(196, 176, 214, 0.34)',
    warmthOverlay: 'rgba(232, 206, 168, 0.05)',
    channels: [
      {
        id: 'lTRiuFIWV54',
        title: '1 A.M Study Session — Late Night Lo-Fi',
        creator: 'Lofi Girl',
      },
      {
        id: 'wAPCSnAhhC8',
        title: '2 A.M Study Session — Midnight Beats',
        creator: 'Lofi Girl',
      },
      {
        id: 'TURbeWK2wwg',
        title: '4 A.M Study Session — Quiet Dawn Lo-Fi',
        creator: 'Lofi Girl',
      },
      {
        id: 'zFhfksjf_mY',
        title: 'Lazy Sunday — Soft Warm Chill Beats',
        creator: 'Lofi Girl',
      },
    ],
  },
  {
    id: 'sleepy-stories',
    name: 'Sleepy Stories & Essays',
    shortLabel: 'Stories',
    description: 'Calm narration, cosmic journeys & gentle bedtime reflections',
    swatch: '#a9b5d6',
    roomTint: 'rgba(126, 134, 184, 0.09)',
    tvGlow: 'rgba(164, 174, 224, 0.34)',
    warmthOverlay: 'rgba(180, 174, 216, 0.03)',
    channels: [
      {
        id: 'h6fcK_fRYaI',
        title: 'The Egg — A Quiet Short Story',
        creator: 'Kurzgesagt',
      },
      {
        id: 'uD4izuDMUQA',
        title: 'Timelapse of the Future — Deep Space',
        creator: 'melodysheep',
      },
      {
        id: 'MBRqu0YOH14',
        title: 'Optimistic Nihilism — Calm Reflection',
        creator: 'Kurzgesagt',
      },
      {
        id: 'mIYzp5rcTvU',
        title: 'Debussy & Chopin — Classical for Reading',
        creator: 'Halidon Music',
      },
    ],
  },
  {
    id: 'comfort-food',
    name: 'Late-Night Comfort Food',
    shortLabel: 'Comfort Food',
    description: 'Simmering broth, soft chopping & midnight kitchen ASMR',
    swatch: '#dfd0ad',
    roomTint: 'rgba(198, 178, 146, 0.07)',
    tvGlow: 'rgba(222, 198, 156, 0.35)',
    warmthOverlay: 'rgba(244, 220, 174, 0.06)',
    channels: [
      {
        id: '9WXIrnWsaCo',
        title: 'Homemade Ramen from Scratch',
        creator: 'JunsKitchen',
      },
      {
        id: 'UVArzD88hmw',
        title: 'Midnight Miso Ramen (Quiet Kitchen)',
        creator: 'Peaceful Cuisine',
      },
      {
        id: 'z7pxUWAWjvs',
        title: 'Japanese Curry Udon Noodles',
        creator: 'Peaceful Cuisine',
      },
    ],
  },
]

export function getMoodById(moodId) {
  return MOOD_CHANNELS.find((m) => m.id === moodId) || MOOD_CHANNELS[0]
}

/**
 * Parses a YouTube video URL, youtu.be link, shorts/live/embed URL,
 * playlist URL, or raw 11-character video ID.
 * Returns { videoId, playlistId } or null if unrecognized.
 */
export function parseYouTubeInput(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') return null
  const input = rawInput.trim()
  if (!input) return null

  // Direct 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return { videoId: input, playlistId: null }
  }

  let url
  try {
    url = new URL(input.startsWith('http') ? input : `https://${input}`)
  } catch {
    return null
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  const isYouTube =
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtu.be' ||
    host === 'youtube-nocookie.com'

  if (!isYouTube) return null

  const listParam = url.searchParams.get('list')
  const playlistId =
    listParam && /^[a-zA-Z0-9_-]{10,}$/.test(listParam) ? listParam : null

  let videoId = null

  if (host === 'youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0]
    if (seg && /^[a-zA-Z0-9_-]{11}$/.test(seg)) {
      videoId = seg
    }
  } else {
    const vParam = url.searchParams.get('v')
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
      videoId = vParam
    } else {
      const parts = url.pathname.split('/').filter(Boolean)
      if (
        parts.length >= 2 &&
        ['embed', 'shorts', 'live', 'v'].includes(parts[0]) &&
        /^[a-zA-Z0-9_-]{11}$/.test(parts[1])
      ) {
        videoId = parts[1]
      }
    }
  }

  if (!videoId && !playlistId) return null
  return { videoId, playlistId }
}
