import {
  FIRE_LEVELS,
  LAMP_STATES,
  MOOD_CHANNELS,
  RAIN_LEVELS,
} from '../data/moodChannels'

const VALID_MOODS = new Set(MOOD_CHANNELS.map((m) => m.id))
const VALID_RAIN = new Set(RAIN_LEVELS.map((r) => r.id))
const VALID_FIRE = new Set(FIRE_LEVELS.map((f) => f.id))
const VALID_LAMP = new Set(LAMP_STATES.map((l) => l.id))

export const DEFAULT_ROOM_STATE = {
  mood: 'rainy-jazz',
  channelIndex: 0,
  customVideoId: null,
  customPlaylistId: null,
  rain: 'steady',
  fire: 'cozy',
  lamp: 'soft',
  dim: 22, // 0 = natural pale night, 85 = very dark sleepy room
}

/**
 * Reads shareable vibe parameters from window.location.search.
 * Supports: ?v=<videoId>&mood=<mood>&rain=<level>&fire=<level>&lamp=<state>&dim=<level>(&list=<playlistId>)
 */
export function parseRoomStateFromUrl(search = window.location.search) {
  const params = new URLSearchParams(search)
  const hasSharedParams =
    params.has('v') ||
    params.has('list') ||
    params.has('mood') ||
    params.has('rain') ||
    params.has('fire') ||
    params.has('lamp') ||
    params.has('dim')

  const moodParam = params.get('mood')
  const mood = VALID_MOODS.has(moodParam) ? moodParam : DEFAULT_ROOM_STATE.mood

  const rainParam = params.get('rain')
  const rain = VALID_RAIN.has(rainParam) ? rainParam : DEFAULT_ROOM_STATE.rain

  const fireParam = params.get('fire')
  const fire = VALID_FIRE.has(fireParam) ? fireParam : DEFAULT_ROOM_STATE.fire

  const lampParam = params.get('lamp')
  const lamp = VALID_LAMP.has(lampParam) ? lampParam : DEFAULT_ROOM_STATE.lamp

  const dimRaw = Number(params.get('dim'))
  const dim =
    params.has('dim') && Number.isFinite(dimRaw)
      ? Math.max(0, Math.min(85, Math.round(dimRaw)))
      : DEFAULT_ROOM_STATE.dim

  const vParam = params.get('v')
  const validVideoId =
    vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam) ? vParam : null

  const listParam = params.get('list')
  const validPlaylistId =
    listParam && /^[a-zA-Z0-9_-]{10,}$/.test(listParam) ? listParam : null

  // Match videoId to a preset channel if it belongs to the selected mood
  const moodObj =
    MOOD_CHANNELS.find((m) => m.id === mood) || MOOD_CHANNELS[0]
  let channelIndex = 0
  let customVideoId = null

  if (validVideoId && !validPlaylistId) {
    const presetIdx = moodObj.channels.findIndex((c) => c.id === validVideoId)
    if (presetIdx >= 0) {
      channelIndex = presetIdx
    } else {
      customVideoId = validVideoId
    }
  } else if (validVideoId && validPlaylistId) {
    customVideoId = validVideoId
  }

  return {
    hasSharedParams,
    state: {
      mood,
      channelIndex,
      customVideoId,
      customPlaylistId: validPlaylistId,
      rain,
      fire,
      lamp,
      dim,
    },
  }
}

/**
 * Builds a shareable URL encoding the exact current Midnight Rain Room vibe.
 */
export function buildShareVibeUrl({
  videoId,
  playlistId,
  mood,
  rain,
  fire,
  lamp,
  dim,
}) {
  const url = new URL(window.location.href)
  const params = new URLSearchParams()

  if (videoId) params.set('v', videoId)
  if (playlistId) params.set('list', playlistId)
  params.set('mood', mood)
  params.set('rain', rain)
  params.set('fire', fire)
  params.set('lamp', lamp)
  params.set('dim', String(Math.round(dim)))

  url.search = params.toString()
  return url.toString()
}
