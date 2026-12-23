// Taking a Nap by Palak Sharma (https://palakonweb.in).
// Both sounds are worked out in code, so there are no audio files.
export const RATE = 24000
// Seconds until the meadow and the purr repeat.
export const LOOP = 12

const { sin, PI, max, min, pow } = Math
const TAU = PI * 2

type Stereo = [Float32Array, Float32Array]
// One bar: bass note, three chord notes, then the tune as [beat, note, volume].
type Bar = [number, number, number, number, ([number, number] | [number, number, number])[]]

// Four slow breaths, in and out.

export function purr(): Stereo {
  const out: Stereo = [new Float32Array(RATE * LOOP), new Float32Array(RATE * LOOP)]
  let seed = 101
  const noise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  let low = 0
  let mid = 0
  let high = 0
  let air = 0
  let airRight = 0
  let humPhase = 0
  let throatPhase = 0
  for (let i = 0; i < out[0].length; i++) {
    const seconds = i / RATE
    const part = seconds % 3
    const breath = Math.floor(seconds / 3)
    const slow = (seconds * TAU) / LOOP
    const hiss = noise()
    low += 0.032 * (hiss - low)
    mid += 0.14 * (hiss - mid)
    high += 0.32 * (hiss - high)
    air += 0.079 * (hiss - air)
    airRight += 0.052 * (noise() - airRight)
    const inhale = sin(PI * min(1, part / 1.52)) ** 1.26
    const exhale = sin(PI * max(0, (part - 1.52) / 1.48)) ** 1.53
    const strength = inhale + 0.67 * exhale
    const throatPitch = 23 + 1.6 * sin(part * 3.2) + 0.5 * sin(slow)
    throatPhase += (TAU * throatPitch) / RATE
    const beat = 0.5 + 0.5 * sin(throatPhase + hiss * 0.19)
    const flutter = pow(beat, 1.83)
    const rumble =
      0.051 *
      strength *
      (0.65 * sin(throatPhase * 3) +
        0.47 * sin(throatPhase * 4) +
        0.22 * sin(throatPhase * 7 + 0.16 * sin(slow * 2)) +
        0.11 * sin(throatPhase * 11))
    const humPitch = 145 + 42 * inhale + 19 * sin(3.2 * part) + [4, -3, 2, -7][breath]
    humPhase += (TAU * (humPitch + hiss * 9)) / RATE
    const hum =
      0.035 *
      inhale ** 2 *
      (0.68 * sin(humPhase) + 0.33 * sin(2 * humPhase + 0.29) + 0.075 * sin(humPhase * 4))
    const body =
      (0.19 * low + 0.1 * (mid - low) + 0.033 * (high - mid)) *
        (inhale * (0.34 + 1.2 * flutter) + exhale * 0.65) +
      hum * (0.36 + 0.6 * beat) +
      rumble +
      0.007 * exhale ** 4 * sin(3 * humPhase + sin(throatPhase) * 0.19)
    const airiness = 0.066 + 0.017 * sin(slow * 3) + 0.012 * sin(slow * 5)
    const fade = min(1, seconds * 20, (LOOP - seconds) * 20)
    out[0][i] = (body + air * airiness) * fade
    out[1][i] = (0.84 * body + (0.55 * air + 0.75 * airRight) * airiness) * fade
  }
  return out
}

function stereo(seconds: number): Stereo {
  const length = Math.round(seconds * RATE)
  return [new Float32Array(length), new Float32Array(length)]
}

// Adds a sound into the mix, sped up by `step` and wrapped round the end so the loop has no seam.
function place(out: Stereo, samples: Float32Array, at: number, volume: number, pan: number, step: number) {
  const [left, right] = out
  const gainLeft = volume * Math.sqrt((1 - pan) * 0.5)
  const gainRight = volume * Math.sqrt((1 + pan) * 0.5)
  let index = Math.round(at * RATE) % left.length
  for (let position = 0; position < samples.length - 1; position += step) {
    const i = Math.floor(position)
    const value = samples[i] + (samples[i + 1] - samples[i]) * (position - i)
    left[index] += value * gainLeft
    right[index] += value * gainRight
    if (++index === left.length) {
      index = 0
    }
  }
}

function tone(seconds: number, wave: (time: number) => number) {
  const samples = new Float32Array(Math.round(seconds * RATE))
  for (let i = 0; i < samples.length; i++) {
    const time = i / RATE
    samples[i] = wave(time) * Math.min(1, time * 700, (seconds - time) * 32)
  }
  return samples
}

// A slow plucked lullaby, 16 bars long.
export function melody() {
  const bars: Bar[] = [
    [31, 50, 54, 59, [[0, 71], [1.5, 69, 0.74], [3, 66, 0.86], [5, 62, 0.53]]],
    [38, 54, 57, 61, [[0, 64], [2, 66, 0.7], [3, 69, 0.88]]],
    [35, 50, 54, 57, [[0, 73], [2, 74, 0.72], [3, 71, 0.84]]],
    [33, 52, 57, 61, [[0, 69], [3.5, 64, 0.62], [5, 66, 0.54]]],
    [31, 50, 54, 59, [[0, 67], [1, 69, 0.72], [2, 71, 0.86], [4, 74, 0.67]]],
    [30, 50, 57, 61, [[0, 73], [2.5, 69, 0.77], [4, 66, 0.64]]],
    [28, 50, 55, 59, [[0, 64], [2, 67, 0.75], [3.5, 71, 0.76]]],
    [33, 52, 55, 61, [[0, 69], [4, 73, 0.56], [5, 76, 0.46]]],
    [31, 50, 54, 59, [[0, 78], [1.5, 74, 0.78], [3, 71, 0.83], [5, 69, 0.51]]],
    [38, 54, 57, 61, [[0, 73], [2, 69, 0.73], [3, 66, 0.84]]],
    [35, 50, 54, 57, [[0, 62], [1, 66, 0.75], [2, 69, 0.71], [4, 71, 0.8]]],
    [33, 52, 57, 61, [[0, 73], [2, 76, 0.74], [4, 73, 0.63]]],
    [31, 50, 54, 59, [[0, 71], [2, 74, 0.8], [3, 78, 0.81], [4.5, 76, 0.62]]],
    [30, 50, 57, 61, [[0, 73], [2.5, 69, 0.7], [4, 66, 0.62]]],
    [28, 50, 55, 59, [[0, 67], [2, 64, 0.82], [3, 62, 0.71]]],
    [33, 52, 55, 62, [[0, 64], [2, 69, 0.64], [4, 66, 0.53]]],
  ]
  const out = stereo(bars.length * 3)
  const { sin, exp } = Math
  const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12)

  function pluck(frequency: number) {
    return tone(4.7, (time) => {
      const phase = TAU * frequency * time
      return (
        (1 - exp(-time * 175)) *
        ((0.67 * sin(phase) + 0.33 * sin(phase * 1.0019)) * exp(-time * 1.38) +
          0.34 * sin(phase * 2.001) * exp(-time * 2.6) +
          0.2 * sin(phase * 3.005) * exp(-time * 4.8) +
          0.09 * sin(phase * 4.016) * exp(-time * 5.8) +
          0.065 * sin(phase * 6.04) * exp(-time * 13) +
          0.08 * sin(phase * 8.15) * exp(-time * 65))
      )
    })
  }
  const lowNote = pluck(pitch(54))
  const highNote = pluck(pitch(72))
  const bass = tone(3.9, (time) => {
    const phase = TAU * pitch(33) * time
    return (
      (1 - exp(-time * 25)) * exp(-time * 1.34) * (sin(phase) + 0.43 * sin(2 * phase) + 0.16 * sin(3 * phase))
    )
  })
  const pad = tone(4.35, (time) => {
    const phase = TAU * pitch(57) * time + 0.05 * sin(29 * time)
    return (
      Math.sin((Math.PI * time) / 4.35) ** 1.6 *
      (0.45 * sin(phase) +
        0.3 * sin(phase * 0.994) +
        0.25 * sin(phase * 1.006) +
        0.14 * sin(2 * phase) +
        0.075 * sin(3 * phase))
    )
  })
  const pluckAt = (at: number, note: number, volume: number, pan: number) => {
    const high = note >= 64
    place(out, high ? highNote : lowNote, at, volume, pan, pitch(note) / pitch(high ? 72 : 54))
  }
  bars.forEach(([root, first, second, third, notes], bar) => {
    const start = bar * 3
    place(out, bass, start, 0.129, -0.045, pitch(root) / pitch(33))
    ;[first, second, third].forEach((note, i) => {
      const pan = [-0.45, 0.32, -0.17][i]
      place(out, pad, start + 0.03 * i, 0.045, pan, pitch(note) / pitch(57))
      pluckAt(start + [0.04, 0.517, 1.014][i], note, [0.079, 0.063, 0.057][i], pan)
    })
    pluckAt(start + 1.513, root + 12, 0.072, -0.31)
    pluckAt(start + 2.023, second, 0.048, 0.33)
    if (bar % 2 == 0) {
      pluckAt(start + 2.501, third, 0.046, -0.22)
    }
    for (const [beat, note, volume = 1] of notes) {
      const at = start + beat * 0.5 + 0.012 * Math.sin(note + bar) + 0.024
      pluckAt(at, note, 0.144 * volume, (note - 66) * 0.023)
      if (bar >= 8 && bar < 14 && beat === 0) {
        pluckAt(at + 0.018, note - 12, 0.046, -0.37)
      }
    }
  })
  for (const [delay, volume] of [
    [0.047, 0.135],
    [0.073, 0.122],
    [0.129, 0.106],
    [0.176, 0.104],
    [0.267, 0.094],
    [0.388, 0.075],
    [0.503, 0.083],
    [0.751, 0.055],
  ]) {
    const length = Math.round(delay * RATE)
    const [left, right] = out
    const leftTail = left.slice(-length)
    const rightTail = right.slice(-length)
    for (let i = left.length - 1; i >= 0; i--) {
      left[i] += (i < length ? rightTail[i] : right[i - length]) * volume
      right[i] += (i < length ? leftTail[i] : left[i - length]) * volume
    }
  }
  return out
}
