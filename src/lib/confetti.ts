"use client";

import confetti from "canvas-confetti";

export function fireCelebration(intensity: "small" | "big" = "small") {
  if (typeof window === "undefined") return;
  if (intensity === "big") {
    confetti({
      particleCount: 80,
      spread: 75,
      origin: { y: 0.65 },
      colors: ["#10B981", "#F59E0B", "#3B82F6", "#EC4899"],
    });
    return;
  }
  confetti({
    particleCount: 32,
    spread: 52,
    origin: { y: 0.72 },
    colors: ["#10B981", "#34D399", "#F59E0B"],
  });
}
