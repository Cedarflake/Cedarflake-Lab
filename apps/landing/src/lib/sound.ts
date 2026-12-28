const clips = {
  open: new URL("../assets/sounds/open.mp3?inline", import.meta.url),
  close: new URL("../assets/sounds/close.mp3?inline", import.meta.url),
  next: new URL("../assets/sounds/next.mp3?inline", import.meta.url),
  previous: new URL("../assets/sounds/previous.mp3?inline", import.meta.url),
  sun: new URL("../assets/sounds/sun.mp3?inline", import.meta.url),
}
const preference = "cedarflake.sfx.lab"
const volume = 0.25

type Sound = keyof typeof clips

interface Voice {
  name: Sound
  source: AudioBufferSourceNode
  gain: GainNode
}

function readPreference() {
  try {
    return typeof window === "undefined" || window.localStorage.getItem(preference) !== "off"
  } catch {
    return true
  }
}

class SoundEffects {
  private device: { ctx: AudioContext; output: GainNode } | undefined
  private buffers = new Map<Sound, Promise<AudioBuffer>>()
  private voices = new Set<Voice>()
  private generation = 0
  private last: { name: Sound; time: number } | undefined
  enabled = readPreference()

  toggle() {
    this.enabled = !this.enabled
    try {
      localStorage.setItem(preference, this.enabled ? "on" : "off")
    } catch {
      // Storage can be disabled for local files or private browsing.
    }
    this.sync()
    if (this.enabled) this.play("open", 1, 0.79)
    return this.enabled
  }

  private prepare() {
    if (!this.device) {
      const ctx = new AudioContext({ latencyHint: "interactive" })
      const output = ctx.createGain()
      output.gain.value = volume
      output.connect(ctx.destination)
      this.device = { ctx, output }
    }
    return this.device
  }

  private sample(name: Sound, ctx: BaseAudioContext) {
    const cached = this.buffers.get(name)
    if (cached) return cached
    const decoded = fetch(clips[name])
      .then((response) => {
        if (!response.ok) throw new Error(response.statusText)
        return response.arrayBuffer()
      })
      .then((bytes) => ctx.decodeAudioData(bytes))
    this.buffers.set(name, decoded)
    return decoded
  }

  prime(event: Pick<PointerEvent, "pointerType" | "button">, name: Sound) {
    if (!this.enabled || document.hidden || event.pointerType !== "mouse" || event.button !== 0)
      return
    try {
      const { ctx } = this.prepare()
      void this.sample(name, ctx).catch(() => this.buffers.delete(name))
    } catch {
      // Some browsers wait for the click before allowing audio.
    }
  }

  sync() {
    const audible = this.enabled && !document.hidden
    if (!audible) {
      // Invalidate pending decodes as well as voices that already started.
      this.generation++
      this.last = undefined
      for (const voice of this.voices) this.fade(voice)
    }
    if (this.device) {
      const { output, ctx } = this.device
      output.gain.setTargetAtTime(audible ? volume : 0, ctx.currentTime, 0.005)
    }
  }

  private fade(voice: Voice) {
    const now = voice.source.context.currentTime
    voice.gain.gain.setTargetAtTime(0, now, 0.006)
    voice.source.stop(now + 0.035)
    this.voices.delete(voice)
  }

  async play(name: Sound, rate = 1, level = 1) {
    if (!this.enabled || document.hidden) return
    const time = performance.now()
    if (this.last?.name === name && time - this.last.time < 42) return
    this.last = { name, time }
    const generation = this.generation
    try {
      const { ctx, output } = this.prepare()
      const resume = ctx.state === "running" ? undefined : ctx.resume()
      const [buffer] = await Promise.all([this.sample(name, ctx), resume])
      if (generation !== this.generation || document.hidden || !this.enabled) return

      for (const voice of this.voices) {
        if (voice.name === name) this.fade(voice)
      }
      const limit = 2
      for (const voice of this.voices) {
        if (this.voices.size < limit) break
        this.fade(voice)
      }
      const source = ctx.createBufferSource()
      const gain = ctx.createGain()
      const voice = { name, source, gain }
      gain.gain.value = level / Math.sqrt(1 + this.voices.size * 0.45)
      source.buffer = buffer
      source.playbackRate.value = rate
      source.connect(gain).connect(output)
      source.onended = () => {
        this.voices.delete(voice)
        source.disconnect()
        gain.disconnect()
      }
      source.start()
      this.voices.add(voice)
    } catch (error) {
      this.buffers.delete(name)
      if (generation === this.generation) console.warn("Could not play sound", name, error)
    }
  }

  dispose() {
    this.generation++
    void this.device?.ctx.close()
    this.device = undefined
    this.last = undefined
    this.buffers.clear()
    this.voices.clear()
  }
}

export const sounds = new SoundEffects()
