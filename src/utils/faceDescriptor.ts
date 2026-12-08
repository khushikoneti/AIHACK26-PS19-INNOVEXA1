// Client-side CPU face descriptor extractor (normalized 64-dim luminance + gradient histogram)
// Uses browser FaceDetector when available, otherwise crops the centered portrait oval.

interface DetectedFaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BrowserFaceDetector {
  detect: (input: CanvasImageSource) => Promise<Array<{ boundingBox: DetectedFaceBox }>>;
}

async function detectFaceBounds(
  source: CanvasImageSource,
  srcWidth: number,
  srcHeight: number
): Promise<DetectedFaceBox> {
  const win = window as unknown as {
    FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => BrowserFaceDetector;
  };
  if (win.FaceDetector) {
    try {
      const detector = new win.FaceDetector({ fastMode: true, maxDetectedFaces: 1 });
      const faces = await detector.detect(source);
      if (faces.length > 0) {
        return faces[0].boundingBox;
      }
    } catch {
      // Fallback to centered portrait crop
    }
  }
  const size = Math.min(srcWidth, srcHeight) * 0.62;
  return {
    x: (srcWidth - size) / 2,
    y: (srcHeight - size) * 0.42,
    width: size,
    height: size,
  };
}

export async function extractFaceDescriptorFromSource(
  source: HTMLVideoElement | HTMLImageElement
): Promise<{ descriptor: number[]; previewDataUrl: string }> {
  const srcWidth =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcHeight =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;

  if (!srcWidth || !srcHeight) {
    throw new Error('Camera or image frame is not ready yet.');
  }

  const box = await detectFaceBounds(source, srcWidth, srcHeight);

  // Draw cropped portrait preview
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = 240;
  previewCanvas.height = 240;
  const pCtx = previewCanvas.getContext('2d');
  if (!pCtx) throw new Error('Canvas unavailable');
  pCtx.drawImage(
    source,
    Math.max(0, box.x),
    Math.max(0, box.y),
    Math.max(32, box.width),
    Math.max(32, box.height),
    0,
    0,
    240,
    240
  );
  const previewDataUrl = previewCanvas.toDataURL('image/jpeg', 0.85);

  // Downsample to 16x16 grayscale for lighting-normalized luminance + Sobel gradient descriptor
  const grid = 16;
  const workCanvas = document.createElement('canvas');
  workCanvas.width = grid;
  workCanvas.height = grid;
  const wCtx = workCanvas.getContext('2d');
  if (!wCtx) throw new Error('Canvas unavailable');
  wCtx.drawImage(previewCanvas, 0, 0, grid, grid);

  const imgData = wCtx.getImageData(0, 0, grid, grid).data;
  const lum = new Float64Array(grid * grid);
  let mean = 0;
  for (let i = 0; i < grid * grid; i++) {
    const r = imgData[i * 4];
    const g = imgData[i * 4 + 1];
    const b = imgData[i * 4 + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    lum[i] = y;
    mean += y;
  }
  mean /= grid * grid;

  let std = 0;
  for (let i = 0; i < lum.length; i++) {
    const d = lum[i] - mean;
    std += d * d;
  }
  std = Math.sqrt(std / lum.length) || 1;

  // Build 64-dim vector: 8x8 pooled normalized luminance (32 dims? Wait: 4x4=16 pooled lum + 4x4x3 gradient magnitudes = 64 dims)
  const descriptor: number[] = [];
  for (let by = 0; by < 4; by++) {
    for (let bx = 0; bx < 4; bx++) {
      let lumSum = 0;
      let gxSum = 0;
      let gySum = 0;
      for (let dy = 0; dy < 4; dy++) {
        for (let dx = 0; dx < 4; dx++) {
          const y = by * 4 + dy;
          const x = bx * 4 + dx;
          const idx = y * grid + x;
          lumSum += (lum[idx] - mean) / std;
          const left = lum[y * grid + Math.max(0, x - 1)];
          const right = lum[y * grid + Math.min(grid - 1, x + 1)];
          const up = lum[Math.max(0, y - 1) * grid + x];
          const down = lum[Math.min(grid - 1, y + 1) * grid + x];
          gxSum += (right - left) / std;
          gySum += (down - up) / std;
        }
      }
      descriptor.push(lumSum / 16, gxSum / 16, gySum / 16, Math.hypot(gxSum, gySum) / 16);
    }
  }

  // L2 normalize
  let norm = 0;
  for (const v of descriptor) norm += v * v;
  norm = Math.sqrt(norm) || 1;

  return {
    descriptor: descriptor.map((v) => Number((v / norm).toFixed(5))),
    previewDataUrl,
  };
}

export async function extractFaceDescriptorFromFile(
  file: File
): Promise<{ descriptor: number[]; previewDataUrl: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not read uploaded photo.'));
      img.src = url;
    });
    return await extractFaceDescriptorFromSource(img);
  } finally {
    URL.revokeObjectURL(url);
  }
}
