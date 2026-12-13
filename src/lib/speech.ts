"use client";

export type SpeechLang = "zh-HK" | "zh-TW";

export function speakChinese(text: string, lang: SpeechLang = "zh-HK", rate = 0.92) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
      voices.find((v) =>
        lang === "zh-HK"
          ? v.lang.toLowerCase().includes("hk") || v.name.includes("Cantonese")
          : v.lang.toLowerCase().includes("tw") || v.lang.toLowerCase().includes("cn")
      );
    if (preferred) {
      utterance.voice = preferred;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore TTS failures gracefully
  }
}

export function triggerHaptic(pattern: number | number[] = 18) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Unsupported on iOS Safari; fail silently
    }
  }
}
