// Short, non-musical foley: air, pops, spring squeaks and crunches.
import type { Action } from './game'

export class Effects {
  enabled = true
  private ctx?: AudioContext
  private noise?: AudioBuffer

  unlock() {
    if (!this.enabled || !window.AudioContext) return
    if (!this.ctx) {
      const ac = (this.ctx = new AudioContext())
      this.noise = ac.createBuffer(1, ac.sampleRate * 0.7, ac.sampleRate)
      const samples = this.noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  play(event: Action | 'tap') {
    const ac = this.ctx
    if (!ac || !this.enabled) return
    const t = ac.currentTime
    function envelope(duration: number, volume: number) {
      const gain = ac!.createGain()
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(volume, t + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      gain.connect(ac!.destination)
      return gain
    }
    const pop = (from: number, to: number, duration: number, volume: number) => {
      const osc = ac.createOscillator()
      osc.frequency.setValueAtTime(from, t)
      osc.frequency.exponentialRampToValueAtTime(to, t + duration * 0.75)
      osc.connect(envelope(duration, volume))
      osc.start(t)
      osc.stop(t + duration)
    }
    const air = (freq: number, duration: number, vol: number) => {
      const src = ac.createBufferSource()
      src.buffer = this.noise!
      const filter = ac.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(freq, t)
      filter.frequency.exponentialRampToValueAtTime(freq * 0.18, t + duration)
      src.connect(filter).connect(envelope(duration, vol))
      src.start(t)
      src.stop(t + duration)
    }
    switch (event) {
      case 'magnet':
      case 'shield':
      case 'balloon':
      case 'jetpack':
        air(2600, 0.32, 0.11)
        pop(360, 1500, 0.24, 0.1)
        break
      case 'rescue':
      case 'gust':
      case 'warp':
        air(1750, 0.6, 0.28)
        pop(95, 425, 0.3, 0.09)
        break
      case 'tap':
        pop(620, 240, 0.09, 0.13)
        break
      case 'bounce':
        pop(185 + Math.random() * 20, 530, 0.14, 0.11)
        air(820, 0.14, 0.07)
        break
      case 'bonus':
        pop(470, 2420, 0.22, 0.14)
        air(3400, 0.2, 0.075)
        break
      case 'record':
        air(4500, 0.44, 0.24)
        pop(330, 86, 0.22, 0.16)
        break
      case 'carrot':
        pop(700, 2110, 0.145, 0.11)
        air(4200, 0.08, 0.03)
        break
      case 'spring':
        pop(130, 1300, 0.38, 0.2)
        air(1500, 0.32, 0.11)
        break
      case 'boost':
      case 'zone':
        air(2800, 0.67, 0.32)
        break
      case 'break':
        air(1750, 0.32, 0.25)
        pop(240, 120, 0.19, 0.17)
        break
      case 'fall':
        pop(380, 60, 0.46, 0.15)
        air(570, 0.42, 0.16)
        break
    }
  }
}
