import { CloudLightning, CloudRain, Flame, Tv, Volume2, VolumeX } from 'lucide-react'

function SliderRow({
  icon: Icon,
  label,
  value,
  onChange,
  disabled = false,
  accentClass = 'text-slate-300',
  extraRight = null,
}) {
  const pct = Math.round(value * 100)
  return (
    <div className={`space-y-1.5 ${disabled ? 'opacity-45' : ''}`}>
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-slate-200/90">
          <Icon className={`h-3.5 w-3.5 ${accentClass}`} />
          <span>{label}</span>
        </div>
        <div className="flex items-center gap-2">
          {extraRight}
          <span className="font-mono-readout text-[11px] text-slate-400 w-8 text-right">
            {pct}%
          </span>
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="cozy-slider w-full"
        aria-label={`${label} volume`}
      />
    </div>
  )
}

export default function SoundMixer({
  rainVolume,
  onRainVolumeChange,
  fireVolume,
  onFireVolumeChange,
  thunderVolume,
  onThunderVolumeChange,
  thunderEnabled,
  onThunderToggle,
  onTestThunder,
  tvVolume,
  onTvVolumeChange,
  muted,
  onMutedToggle,
}) {
  return (
    <div className="w-[300px] sm:w-[324px] space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200/10 pb-2.5">
        <div>
          <h3 className="text-xs font-medium tracking-wide uppercase text-slate-300">
            Sound Mixer
          </h3>
          <p className="text-[11px] text-slate-400/80 mt-0.5">
            Procedural Web Audio layers — balanced for sleep
          </p>
        </div>
        <button
          type="button"
          onClick={onMutedToggle}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] border transition cursor-pointer ${
            muted
              ? 'bg-rose-200/10 border-rose-200/25 text-rose-200'
              : 'bg-slate-800/60 border-slate-200/10 text-slate-300 hover:bg-slate-700/60'
          }`}
          title={muted ? 'Unmute room audio' : 'Mute all audio'}
        >
          {muted ? (
            <>
              <VolumeX className="h-3 w-3" />
              Muted
            </>
          ) : (
            <>
              <Volume2 className="h-3 w-3" />
              Active
            </>
          )}
        </button>
      </div>

      <div className="space-y-3.5">
        <SliderRow
          icon={Tv}
          label="TV Audio"
          value={tvVolume}
          onChange={onTvVolumeChange}
          accentClass="text-amber-100/85"
        />

        <SliderRow
          icon={CloudRain}
          label="Rain on Window"
          value={rainVolume}
          onChange={onRainVolumeChange}
          accentClass="text-sky-200/80"
        />

        <SliderRow
          icon={Flame}
          label="Fireplace Crackle"
          value={fireVolume}
          onChange={onFireVolumeChange}
          accentClass="text-amber-300/80"
        />

        <SliderRow
          icon={CloudLightning}
          label="Distant Thunder"
          value={thunderVolume}
          onChange={onThunderVolumeChange}
          disabled={!thunderEnabled}
          accentClass="text-indigo-200/80"
          extraRight={
            <div className="flex items-center gap-1.5">
              {thunderEnabled && onTestThunder && (
                <button
                  type="button"
                  onClick={onTestThunder}
                  className="rounded px-1.5 py-0.5 text-[10px] text-slate-300/80 hover:text-amber-100 bg-slate-800/70 hover:bg-slate-700/70 border border-slate-200/10 transition cursor-pointer"
                  title="Trigger a gentle distant rumble"
                >
                  Rumble
                </button>
              )}
              <button
                type="button"
                onClick={onThunderToggle}
                className={`rounded-full px-2 py-0.5 text-[10px] font-medium border transition cursor-pointer ${
                  thunderEnabled
                    ? 'bg-indigo-200/15 border-indigo-200/30 text-indigo-100'
                    : 'bg-slate-800/60 border-slate-300/10 text-slate-400'
                }`}
              >
                {thunderEnabled ? 'On' : 'Off'}
              </button>
            </div>
          }
        />
      </div>
    </div>
  )
}
