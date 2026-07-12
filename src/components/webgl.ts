"use client";

// Cheap capability check so 3D scenes never break the page: if WebGL is
// unavailable (old devices, disabled GPU), callers render a static fallback.
export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
