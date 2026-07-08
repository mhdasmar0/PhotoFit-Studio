import type { PhotoSpec } from "./passport-specs";

export interface Adjustments {
  brightness: number; // -100..100
  contrast: number;
  saturation: number;
  sharpness: number; // 0..10
  zoom: number; // 1..2
  offsetX: number; // -1..1 (fraction of width)
  offsetY: number; // -1..1
  rotation: number; // -45..45 degrees
}

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  sharpness: 0,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
};

export async function loadImage(src: string | Blob): Promise<HTMLImageElement> {
  const url = typeof src === "string" ? src : URL.createObjectURL(src);
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load image"));
    img.src = url;
  });
  return img;
}

export async function detectFaceBox(
  img: HTMLImageElement,
): Promise<{ x: number; y: number; width: number; height: number } | null> {
  // @ts-expect-error - experimental API
  const FaceDetector = typeof window !== "undefined" ? window.FaceDetector : undefined;
  if (FaceDetector) {
    try {
      const detector = new FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      const faces = await detector.detect(img);
      if (faces && faces.length > 0) {
        const b = faces[0].boundingBox;
        return { x: b.x, y: b.y, width: b.width, height: b.height };
      }
    } catch {
      // ignore
    }
  }
  return null;
}

export async function removeBackground(blob: Blob): Promise<Blob> {
  const { removeBackground } = await import("@imgly/background-removal");
  return await removeBackground(blob, {
    output: { format: "image/png", quality: 0.9 },
  });
}

export function compositeOnColor(
  img: HTMLImageElement | HTMLCanvasElement,
  color = "#ffffff",
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  return canvas;
}
// Backwards-compatible alias
export const compositeOnWhite = (img: HTMLImageElement | HTMLCanvasElement) =>
  compositeOnColor(img, "#ffffff");

/**
 * Render the final passport photo onto a canvas using the spec, face box and adjustments.
 */
export function renderPassportPhoto(
  source: HTMLImageElement | HTMLCanvasElement,
  spec: PhotoSpec,
  faceBox: { x: number; y: number; width: number; height: number } | null,
  adj: Adjustments,
  background: string | null = "#ffffff",
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = spec.widthPx;
  canvas.height = spec.heightPx;
  const ctx = canvas.getContext("2d")!;

  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const srcW = source.width;
  const srcH = source.height;

  // Determine face region (fallback: center 50% of image, assume face fills ~50% height)
  const face =
    faceBox ?? {
      x: srcW * 0.25,
      y: srcH * 0.18,
      width: srcW * 0.5,
      height: srcH * 0.5,
    };

  // Target head height in output px (face box is approximately chin-to-crown when from FaceDetector,
  // but tends to be tighter. We use 1.4x as approximation for full head).
  const headPxOut = canvas.height * spec.headHeightRatio;
  const estimatedHeadInSrc = face.height * 1.4;
  let scale = (headPxOut / estimatedHeadInSrc) * adj.zoom;

  const faceCenterX = face.x + face.width / 2;
  const eyeY = face.y + face.height * 0.4; // eye line ~40% down face box

  // Target eye position in output
  const targetEyeY = canvas.height * spec.eyeLineRatio;
  const targetCenterX = canvas.width / 2;

  // Compute source rect in image coordinates
  const outW = canvas.width;
  const outH = canvas.height;
  const dx = targetCenterX + adj.offsetX * outW;
  const dy = targetEyeY + adj.offsetY * outH;

  // source viewport size
  const sw = outW / scale;
  const sh = outH / scale;
  const sx = faceCenterX - dx / scale;
  const sy = eyeY - dy / scale;

  ctx.filter = `brightness(${100 + adj.brightness}%) contrast(${100 + adj.contrast}%) saturate(${100 + adj.saturation}%)`;

  if (adj.rotation) {
    const cx = outW / 2;
    const cy = outH / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((adj.rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, outW, outH);
    ctx.restore();
  } else {
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, outW, outH);
  }

  ctx.filter = "none";

  // Sharpness via unsharp mask
  if (adj.sharpness && adj.sharpness > 0) {
    const amount = adj.sharpness / 10; // 0..1
    const imageData = ctx.getImageData(0, 0, outW, outH);
    const d = imageData.data;
    const tmp = new Uint8ClampedArray(d);
    const w = outW;
    const kernel = [-1, -1, -1, -1, 8, -1, -1, -1, -1];
    for (let y = 1; y < outH - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        for (let c = 0; c < 3; c++) {
          let val = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              val += tmp[((y + ky) * w + (x + kx)) * 4 + c] * kernel[(ky + 1) * 3 + (kx + 1)];
            }
          }
          const orig = tmp[(y * w + x) * 4 + c];
          d[(y * w + x) * 4 + c] = Math.min(255, Math.max(0, orig + val * amount));
        }
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/jpeg", quality = 0.95): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("toBlob failed"))),
      type,
      quality,
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generate a printable 4x6 inch sheet (1200x1800 at 300dpi) tiling the photo with margins.
 */
export function generatePrintSheet(photo: HTMLCanvasElement, spec: PhotoSpec, widthIn = 6, heightIn = 4): HTMLCanvasElement {
  const sheet = document.createElement("canvas");
  const dpi = 300;
  sheet.width = Math.round(widthIn * dpi);
  sheet.height = Math.round(heightIn * dpi);
  const ctx = sheet.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, sheet.width, sheet.height);

  const margin = 30;
  const gap = 20;
  const pw = spec.widthPx;
  const ph = spec.heightPx;

  const cols = Math.floor((sheet.width - margin * 2 + gap) / (pw + gap));
  const rows = Math.floor((sheet.height - margin * 2 + gap) / (ph + gap));

  const totalW = cols * pw + (cols - 1) * gap;
  const totalH = rows * ph + (rows - 1) * gap;
  const startX = (sheet.width - totalW) / 2;
  const startY = (sheet.height - totalH) / 2;

  ctx.strokeStyle = "#e5e7eb";
  ctx.lineWidth = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = startX + c * (pw + gap);
      const y = startY + r * (ph + gap);
      ctx.drawImage(photo, x, y, pw, ph);
      ctx.strokeRect(x, y, pw, ph);
    }
  }
  return sheet;
}
