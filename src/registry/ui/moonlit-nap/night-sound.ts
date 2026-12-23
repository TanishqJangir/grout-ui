// Crickets and a slow music box, worked out in code, so there are no audio files.
const RATE = 24000
// Seconds until it repeats.
const LOOP = 32

const { sin, PI, exp, floor, round, sqrt } = Math

// [second, midi note]. A quiet tune in A minor pentatonic, with room to breathe.
const TUNE = [
  [0, 69],
  [1, 76],
  [2, 79],
  [3.5, 76],
  [5, 74],
  [6, 72],
  [8, 69],
  [9, 72],
  [10, 76],
  [11.5, 81],
  [13, 79],
  [16, 77],
  [17, 72],
  [18, 81],
  [19.5, 79],
  [21, 76],
  [22, 74],
  [24, 72],
  [25, 74],
  [26, 76],
  [27.5, 74],
  [29, 69],
]
const BASS = [
  [0, 45],
  [4, 52],
  [8, 45],
  [12, 48],
  [16, 41],
  [20, 48],
  [24, 43],
  [28, 40],
]

function compose() {
  const left = new Float32Array(RATE * LOOP)
  const right = new Float32Array(RATE * LOOP)

  // Wraps round the end, so the loop has no seam.
  const add = (at: number, length: number, volume: number, pan: number, wave: (time: number) => number) => {
    const start = round(at * RATE)
    for (let i = 0; i < length * RATE; i++) {
      const time = i / RATE
      const value = wave(time) * volume * Math.min(1, (length - time) * 20)
      left[(start + i) % left.length] += value * sqrt((1 - pan) / 2)
      right[(start + i) % right.length] += value * sqrt((1 + pan) / 2)
    }
  }

  const note = (at: number, midi: number, volume: number, pan: number, decay: number) => {
    const turn = 2 * PI * 440 * 2 ** ((midi - 69) / 12)
    add(
      at,
      5,
      volume,
      pan,
      (time) =>
        (1 - exp(-time * 300)) *
        (sin(turn * time) * exp(-time * decay) +
          0.22 * sin(turn * 2 * time) * exp(-time * decay * 2.2) +
          0.12 * sin(turn * 5.4 * time) * exp(-time * 14)),
    )
  }
  TUNE.forEach(([at, midi], i) => {
    const pan = i % 2 ? 0.3 : -0.3
    note(at, midi, 0.15, pan, 1.3)
    note(at + 0.42, midi, 0.035, -pan, 1.6)
  })
  for (const [at, midi] of BASS) note(at, midi, 0.17, 0, 0.8)

  // Two crickets answer each other, three pulses to a chirp.
  for (const [pitch, pan, every, volume] of [
    [4300, -0.7, 0.8, 0.012],
    [3900, 0.75, 1.0, 0.009],
  ])
    for (let i = 0; i < floor(LOOP / every); i++) {
      if (i % 9 > 6) continue
      for (let pulse = 0; pulse < 3; pulse++)
        add(
          i * every + pulse * 0.045,
          0.034,
          volume,
          pan,
          (time) => sin(2 * PI * pitch * time) * sin((PI * time) / 0.034),
        )
    }
  return [left, right]
}

// Plays on a loop once turned on. Goes quiet while the tab is hidden.
export function createNightSound() {
  let audio: AudioContext | undefined
  let on = false

  const sync = () => {
    if (on && !document.hidden) void audio?.resume()
    else void audio?.suspend()
  }
  document.addEventListener('visibilitychange', sync)

  return {
    play(next: boolean) {
      if (!audio) {
        audio = new AudioContext()
        const buffer = audio.createBuffer(2, RATE * LOOP, RATE)
        compose().forEach((samples, side) => buffer.copyToChannel(samples, side))
        const source = audio.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.connect(audio.destination)
        source.start()
      }
      on = next
      sync()
    },
    destroy() {
      document.removeEventListener('visibilitychange', sync)
      void audio?.close()
    },
  }
}
