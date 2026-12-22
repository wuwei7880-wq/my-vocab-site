import type { AccentType } from '../types/vocab';

let cachedVoices: SpeechSynthesisVoice[] = [];

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    loadVoices();
  });
}

function pickBestVoice(accent: AccentType): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (!voices.length) return null;

  const target = accent.toLowerCase();
  const exact = voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === target);

  // Prefer natural / Google / Apple / Microsoft neural voices if available
  const preferredKeywords = ['natural', 'neural', 'google', 'samantha', 'daniel', 'serena', 'aria', 'libby'];
  for (const kw of preferredKeywords) {
    const match = exact.find((v) => v.name.toLowerCase().includes(kw));
    if (match) return match;
  }
  if (exact.length > 0) return exact[0];

  const langPrefix = target.split('-')[0];
  return voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ?? null;
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function speakText(
  text: string,
  accent: AccentType = 'en-US',
  callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: () => void }
): boolean {
  if (!isSpeechSupported()) {
    callbacks?.onError?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = accent;
    utterance.rate = text.includes(' ') ? 0.94 : 0.9;
    utterance.pitch = 1.0;

    const voice = pickBestVoice(accent);
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onEnd?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.();
    return false;
  }
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}
