/**
 * Synthesizes a clean two-tone ride request chime via Web Audio API
 * and triggers gentle haptic vibration when supported & enabled.
 */
export function triggerRideAlert({ soundAlerts = true, vibrationAlerts = true } = {}) {
  if (soundAlerts && typeof window !== 'undefined') {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx) {
        const ctx = new AudioCtx()
        const now = ctx.currentTime

        const playTone = (freq, startOffset, duration) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.type = 'sine'
          osc.frequency.setValueAtTime(freq, now + startOffset)
          gain.gain.setValueAtTime(0.001, now + startOffset)
          gain.gain.exponentialRampToValueAtTime(0.14, now + startOffset + 0.03)
          gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration)
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.start(now + startOffset)
          osc.stop(now + startOffset + duration + 0.02)
        }

        playTone(660, 0, 0.22)
        playTone(880, 0.2, 0.28)
        window.setTimeout(() => {
          ctx.close().catch(() => {})
        }, 700)
      }
    } catch {
      // Browser may block autoplay before user gesture
    }
  }

  if (vibrationAlerts && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([180, 80, 180])
    } catch {
      // Vibration unsupported
    }
  }
}

export const RIDER_PREF_LABELS = {
  ac: { cool: 'Extra cool AC', off: 'AC off' },
  comm: { chat_only: 'Chat only', call_only: 'Call only' },
  access: {
    wheelchair: 'Wheelchair boot',
    hearing: 'Hard of hearing',
    visual: 'Visual assist',
  },
}

export function getRiderPreferenceChips(prefs) {
  if (!prefs || typeof prefs !== 'object') return []
  const chips = []
  if (prefs.quietRide) chips.push('Quiet ride')
  if (prefs.acPreference && RIDER_PREF_LABELS.ac[prefs.acPreference]) {
    chips.push(RIDER_PREF_LABELS.ac[prefs.acPreference])
  }
  if (prefs.communicationPref && RIDER_PREF_LABELS.comm[prefs.communicationPref]) {
    chips.push(RIDER_PREF_LABELS.comm[prefs.communicationPref])
  }
  if (prefs.accessibilityNeed && RIDER_PREF_LABELS.access[prefs.accessibilityNeed]) {
    chips.push(RIDER_PREF_LABELS.access[prefs.accessibilityNeed])
  }
  return chips
}
