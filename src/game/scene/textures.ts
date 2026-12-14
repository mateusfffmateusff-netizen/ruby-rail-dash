import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2d context unavailable");
  return [c, ctx];
}

function finish(c: HTMLCanvasElement, srgb = true): CanvasTexture {
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// One 8 m x 4 m tile of track bed: gravel, three ballast strips and sleepers.
export function trackTexture(ground: string): CanvasTexture {
  const [c, g] = canvas(512, 256);
  g.fillStyle = ground;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 2600; i++) {
    const v = Math.random();
    g.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.03 + v * 0.05})` : `rgba(0,0,0,${0.1 + v * 0.2})`;
    g.fillRect(
      Math.random() * 512,
      Math.random() * 256,
      1 + Math.random() * 3,
      1 + Math.random() * 3,
    );
  }
  const laneW = (2.3 / 8) * 512;
  for (let l = 0; l < 3; l++) {
    const cx = 256 + (l - 1) * laneW;
    g.fillStyle = "rgba(0,0,0,0.28)";
    g.fillRect(cx - 62, 0, 124, 256);
    for (let s = 0; s < 4; s++) {
      g.fillStyle = "#2a2440";
      g.fillRect(cx - 56, s * 64 + 20, 112, 22);
      g.fillStyle = "rgba(255,255,255,0.07)";
      g.fillRect(cx - 56, s * 64 + 20, 112, 3);
    }
  }
  return finish(c);
}

// Train side: tinted body with a row of lit windows. Returns [colour map, emissive map].
export function trainSideTextures(): [CanvasTexture, CanvasTexture] {
  const [c, g] = canvas(512, 128);
  const [e, eg] = canvas(512, 128);
  g.fillStyle = "#e5e7eb";
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = "#9ca3af";
  g.fillRect(0, 96, 512, 32);
  g.fillStyle = "#f9fafb";
  g.fillRect(0, 84, 512, 6);
  eg.fillStyle = "#000";
  eg.fillRect(0, 0, 512, 128);
  eg.fillStyle = "#6d5cff";
  eg.fillRect(0, 84, 512, 6);
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    g.fillStyle = "#111827";
    g.fillRect(x + 12, 26, 60, 42);
    g.fillRect(x + 84, 20, 32, 88);
    eg.fillStyle = Math.random() > 0.3 ? "#ffe9a8" : "#7dd3fc";
    eg.fillRect(x + 16, 30, 52, 34);
    eg.fillStyle = "#3b3470";
    eg.fillRect(x + 88, 26, 24, 36);
  }
  return [finish(c), finish(e)];
}

// Train front: windshield, destination strip and headlights.
export function trainFrontTextures(): [CanvasTexture, CanvasTexture] {
  const [c, g] = canvas(256, 256);
  const [e, eg] = canvas(256, 256);
  g.fillStyle = "#e5e7eb";
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#0b1020";
  g.fillRect(28, 44, 200, 96);
  g.fillStyle = "#111827";
  g.fillRect(60, 14, 136, 22);
  g.fillStyle = "#6b7280";
  g.fillRect(0, 206, 256, 50);
  eg.fillStyle = "#000";
  eg.fillRect(0, 0, 256, 256);
  eg.fillStyle = "#1e3a8a";
  eg.fillRect(32, 48, 192, 88);
  eg.fillStyle = "#fbbf24";
  eg.fillRect(64, 17, 128, 16);
  for (const x of [52, 204]) {
    eg.fillStyle = "#ffffff";
    eg.beginPath();
    eg.arc(x, 176, 20, 0, Math.PI * 2);
    eg.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(x, 176, 22, 0, Math.PI * 2);
    g.fill();
  }
  return [finish(c), finish(e)];
}

// Building facade with randomly lit windows. Returns [colour map, emissive map].
export function buildingTextures(accent: string): [CanvasTexture, CanvasTexture] {
  const [c, g] = canvas(128, 256);
  const [e, eg] = canvas(128, 256);
  g.fillStyle = "#17142e";
  g.fillRect(0, 0, 128, 256);
  eg.fillStyle = "#000";
  eg.fillRect(0, 0, 128, 256);
  const lit = ["#fbbf24", "#60a5fa", accent, "#c4b5fd"];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 6; x++) {
      g.fillStyle = "#0b0a1a";
      g.fillRect(x * 21 + 5, y * 16 + 4, 13, 9);
      if (Math.random() > 0.55) {
        eg.fillStyle = lit[Math.floor(Math.random() * lit.length)] ?? accent;
        eg.fillRect(x * 21 + 5, y * 16 + 4, 13, 9);
      }
    }
  }
  return [finish(c), finish(e)];
}

export function hazardTexture(): CanvasTexture {
  const [c, g] = canvas(128, 32);
  g.fillStyle = "#fbbf24";
  g.fillRect(0, 0, 128, 32);
  g.fillStyle = "#17142e";
  for (let i = -1; i < 6; i++) {
    g.beginPath();
    g.moveTo(i * 32, 32);
    g.lineTo(i * 32 + 16, 32);
    g.lineTo(i * 32 + 48, 0);
    g.lineTo(i * 32 + 32, 0);
    g.fill();
  }
  return finish(c);
}
