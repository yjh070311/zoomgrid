import type { CellImage, MethodColumn, SampleRow } from '../types';
import { sampleColormap } from './imageMetrics';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Draw a crisp high-frequency architectural + test-pattern urban scene (ideal for CV SR/Restoration demo)
 */
function renderUrbanScene(
  quality: 'gt' | 'ours' | 'baseline' | 'input',
  width = 360,
  height = 270
): CellImage {
  // Base high-res canvas
  const gtCanvas = document.createElement('canvas');
  gtCanvas.width = width;
  gtCanvas.height = height;
  const ctx = gtCanvas.getContext('2d')!;

  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#1e3a5f');
  sky.addColorStop(0.55, '#6495c2');
  sky.addColorStop(1, '#dbeafe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Distant glass skyscraper
  ctx.fillStyle = '#334155';
  ctx.fillRect(215, 25, 115, 215);
  // Crisp louver blinds / fine facade grid (Target of ROI 2!)
  for (let y = 32; y < 232; y += 6) {
    ctx.fillStyle = y % 12 === 0 ? '#93c5fd' : '#475569';
    ctx.fillRect(221, y, 103, 3);
  }
  for (let x = 221; x < 326; x += 14) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, 25, 2, 215);
  }
  // Fine diagonal structural bracing on skyscraper
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  for (let y = 35; y < 205; y += 34) {
    ctx.beginPath();
    ctx.moveTo(222, y);
    ctx.lineTo(324, y + 34);
    ctx.moveTo(324, y);
    ctx.lineTo(222, y + 34);
    ctx.stroke();
  }

  // Main brick/stone academic building on left (Target of ROI 1!)
  ctx.fillStyle = '#b45309';
  ctx.fillRect(24, 52, 168, 188);
  // Fine brickwork texture
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.38)';
  ctx.lineWidth = 1;
  for (let y = 56; y < 240; y += 6) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(192, y);
    ctx.stroke();
    const offset = ((y / 6) % 2) * 8;
    for (let x = 24 + offset; x < 192; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 6);
      ctx.stroke();
    }
  }

  // Ornate arch windows with crisp mullions
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 38 + col * 50;
      const wy = 70 + row * 52;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx - 3, wy - 3, 36, 40);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wx, wy, 30, 34);
      // Warm interior glow
      const glow = ctx.createLinearGradient(wx, wy, wx, wy + 34);
      glow.addColorStop(0, '#1e293b');
      glow.addColorStop(1, '#fbbf24');
      ctx.fillStyle = glow;
      ctx.fillRect(wx + 2, wy + 2, 26, 30);
      // Fine window muntins (2px grid)
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx + 14, wy, 2, 34);
      ctx.fillRect(wx, wy + 11, 30, 2);
      ctx.fillRect(wx, wy + 22, 30, 2);
    }
  }

  // Roof cornice & fine balustrade
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(18, 44, 180, 9);
  ctx.fillStyle = '#78350f';
  for (let x = 22; x < 194; x += 5) {
    ctx.fillRect(x, 46, 2, 5);
  }

  // Foreground street + crisp zebra crosswalk + calibration badge
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 232, width, 38);
  ctx.fillStyle = '#f1f5f9';
  for (let x = 14; x < width; x += 24) {
    ctx.fillRect(x, 244, 14, 10);
  }

  if (quality === 'gt') {
    return {
      dataUrl: gtCanvas.toDataURL('image/png'),
      width,
      height,
      fileName: 'urban_gt.png',
    };
  }

  // Degrade according to method quality
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const octx = outCanvas.getContext('2d')!;

  if (quality === 'ours') {
    // Near-GT sharpness with very mild realistic residual
    octx.filter = 'blur(0.35px) contrast(1.02)';
    octx.drawImage(gtCanvas, 0, 0);
    octx.filter = 'none';
    const imgData = octx.getImageData(0, 0, width, height);
    const rng = seededRandom(101);
    for (let i = 0; i < imgData.data.length; i += 4) {
      const n = (rng() - 0.5) * 7;
      imgData.data[i] = Math.max(0, Math.min(255, imgData.data[i] + n));
      imgData.data[i + 1] = Math.max(0, Math.min(255, imgData.data[i + 1] + n));
      imgData.data[i + 2] = Math.max(0, Math.min(255, imgData.data[i + 2] + n));
    }
    octx.putImageData(imgData, 0, 0);
  } else if (quality === 'baseline') {
    // Downscale 2.8x and smooth upscale -> classic over-smoothed baseline
    const tmp = document.createElement('canvas');
    tmp.width = Math.round(width / 2.8);
    tmp.height = Math.round(height / 2.8);
    const tctx = tmp.getContext('2d')!;
    tctx.drawImage(gtCanvas, 0, 0, tmp.width, tmp.height);
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.filter = 'blur(0.8px)';
    octx.drawImage(tmp, 0, 0, width, height);
    octx.filter = 'none';
    const imgData = octx.getImageData(0, 0, width, height);
    const rng = seededRandom(202);
    for (let i = 0; i < imgData.data.length; i += 4) {
      const n = (rng() - 0.5) * 14;
      imgData.data[i] = Math.max(0, Math.min(255, imgData.data[i] + n));
      imgData.data[i + 1] = Math.max(0, Math.min(255, imgData.data[i + 1] + n));
      imgData.data[i + 2] = Math.max(0, Math.min(255, imgData.data[i + 2] + n));
    }
    octx.putImageData(imgData, 0, 0);
  } else {
    // Input: 4x low-res pixelated + strong sensor noise
    const tmp = document.createElement('canvas');
    tmp.width = Math.round(width / 4);
    tmp.height = Math.round(height / 4);
    const tctx = tmp.getContext('2d')!;
    tctx.drawImage(gtCanvas, 0, 0, tmp.width, tmp.height);
    octx.imageSmoothingEnabled = false;
    octx.drawImage(tmp, 0, 0, width, height);
    const imgData = octx.getImageData(0, 0, width, height);
    const rng = seededRandom(303);
    for (let i = 0; i < imgData.data.length; i += 4) {
      const n = (rng() - 0.5) * 42;
      imgData.data[i] = Math.max(0, Math.min(255, imgData.data[i] + n));
      imgData.data[i + 1] = Math.max(0, Math.min(255, imgData.data[i + 1] + n));
      imgData.data[i + 2] = Math.max(0, Math.min(255, imgData.data[i + 2] + n));
    }
    octx.putImageData(imgData, 0, 0);
  }

  return {
    dataUrl: outCanvas.toDataURL('image/png'),
    width,
    height,
    fileName: `urban_${quality}.png`,
  };
}

/**
 * Draw a synthetic indoor RGB-D Depth Completion benchmark (rendered in Turbo colormap)
 */
function renderDepthScene(
  quality: 'gt' | 'ours' | 'baseline' | 'input',
  width = 360,
  height = 270
): CellImage {
  // Compute ground-truth normalized depth field [0..1] (0 = near, 1 = far)
  const depth = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Room corner walls + floor slope
      let d = 0.72 + (x / width) * 0.22 - (y / height) * 0.12;
      if (y > 185) {
        // Floor coming closer toward bottom
        d = 0.65 - ((y - 185) / (height - 185)) * 0.42;
      }

      // Bookshelf on left wall
      if (x >= 26 && x <= 110 && y >= 40 && y <= 198) {
        d = 0.56;
        if ((y - 40) % 32 < 5 || x < 31 || x > 105) {
          d = 0.48; // Crisp shelf frames
        }
      }

      // Desk in foreground center-right
      if (x >= 130 && x <= 328 && y >= 145 && y <= 212) {
        d = 0.34;
        if (y >= 145 && y <= 154) d = 0.31; // Desk top edge
      }
      // Desk legs
      if ((x >= 138 && x <= 148) || (x >= 312 && x <= 322)) {
        if (y >= 154 && y <= 246) d = 0.33;
      }

      // Monitor on desk (sharp thin silhouette)
      if (x >= 175 && x <= 278 && y >= 68 && y <= 132) {
        d = 0.29;
        if (x >= 180 && x <= 273 && y >= 73 && y <= 126) d = 0.31;
      }
      // Monitor stand
      if (x >= 220 && x <= 233 && y >= 132 && y <= 145) d = 0.30;

      // Desk lamp + thin arm (super crisp boundary test!)
      const lampDist = Math.hypot(x - 302, y - 96);
      if (lampDist < 19) d = 0.22;
      if (x >= 298 && x <= 303 && y >= 112 && y <= 145) d = 0.24;

      // Foreground mug (closest object)
      if (x >= 150 && x <= 170 && y >= 122 && y <= 145) d = 0.18;

      depth[y * width + x] = Math.max(0, Math.min(1, d));
    }
  }

  const outDepth = new Float32Array(depth);
  const rng = seededRandom(quality === 'ours' ? 7 : quality === 'baseline' ? 19 : 41);

  if (quality === 'baseline') {
    // Box blur -> boundary bleeding / depth halo artifacts around monitor & lamp
    const r = 4;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        let sum = 0;
        let cnt = 0;
        for (let dy = -r; dy <= r; dy++) {
          const yy = Math.max(0, Math.min(height - 1, y + dy));
          for (let dx = -r; dx <= r; dx++) {
            const xx = Math.max(0, Math.min(width - 1, x + dx));
            sum += depth[yy * width + xx];
            cnt++;
          }
        }
        outDepth[y * width + x] = Math.max(0, Math.min(1, sum / cnt + (rng() - 0.5) * 0.035));
      }
    }
  } else if (quality === 'ours') {
    // Edge-preserving near-GT reconstruction with tiny realistic sensor noise
    for (let i = 0; i < outDepth.length; i++) {
      outDepth[i] = Math.max(0, Math.min(1, depth[i] + (rng() - 0.5) * 0.012));
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const imgData = ctx.createImageData(width, height);

  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    if (quality === 'input') {
      // Sparse LiDAR / ToF holes (black missing pixels + noisy measurements)
      const keep = rng() < 0.24;
      if (!keep) {
        imgData.data[o] = 15;
        imgData.data[o + 1] = 23;
        imgData.data[o + 2] = 42;
        imgData.data[o + 3] = 255;
        continue;
      }
      const val = Math.max(0, Math.min(1, depth[i] + (rng() - 0.5) * 0.07));
      const [r, g, b] = sampleColormap('turbo', val);
      imgData.data[o] = r;
      imgData.data[o + 1] = g;
      imgData.data[o + 2] = b;
      imgData.data[o + 3] = 255;
    } else {
      const [r, g, b] = sampleColormap('turbo', outDepth[i]);
      imgData.data[o] = r;
      imgData.data[o + 1] = g;
      imgData.data[o + 2] = b;
      imgData.data[o + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return {
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
    fileName: `depth_${quality}.png`,
  };
}

export function createCvDemo(): { columns: MethodColumn[]; rows: SampleRow[] } {
  const columns: MethodColumn[] = [
    { id: 'col_input', label: 'Input (LR)' },
    { id: 'col_base', label: 'Baseline' },
    { id: 'col_ours', label: 'Ours' },
    { id: 'col_gt', label: 'Ground Truth', isGroundTruth: true },
  ];

  const rows: SampleRow[] = [
    {
      id: 'row_1',
      label: 'Urban-01',
      rois: [
        { id: 'roi_1', x: 0.22, y: 0.24, w: 0.22, h: 0.26, color: '#ef4444' },
        { id: 'roi_2', x: 0.64, y: 0.16, w: 0.24, h: 0.26, color: '#22c55e' },
      ],
      cells: {
        col_input: renderUrbanScene('input'),
        col_base: renderUrbanScene('baseline'),
        col_ours: renderUrbanScene('ours'),
        col_gt: renderUrbanScene('gt'),
      },
    },
  ];

  return { columns, rows };
}

export function createDepthDemo(): { columns: MethodColumn[]; rows: SampleRow[] } {
  const columns: MethodColumn[] = [
    { id: 'col_input', label: 'Sparse Input' },
    { id: 'col_base', label: 'Baseline' },
    { id: 'col_ours', label: 'Ours (Edge-Aware)' },
    { id: 'col_gt', label: 'GT Depth', isGroundTruth: true },
  ];

  const rows: SampleRow[] = [
    {
      id: 'row_1',
      label: 'Office-Depth',
      rois: [
        { id: 'roi_1', x: 0.45, y: 0.22, w: 0.22, h: 0.28, color: '#ef4444' },
        { id: 'roi_2', x: 0.74, y: 0.26, w: 0.20, h: 0.28, color: '#22c55e' },
      ],
      cells: {
        col_input: renderDepthScene('input'),
        col_base: renderDepthScene('baseline'),
        col_ours: renderDepthScene('ours'),
        col_gt: renderDepthScene('gt'),
      },
    },
  ];

  return { columns, rows };
}
