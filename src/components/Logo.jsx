import { useState, useEffect } from 'react';

export const LOGO_URL =
  'https://media.base44.com/images/public/6a67da2b5917d03bdc3b5fa8/325fdb9b0_image.png';

const LOGO_W = 450;
const LOGO_H = 419;

const HEIGHTS = {
  sm: 'h-9',
  'sm-md': 'h-28',
  md: 'h-16',
  lg: 'h-24',
  xl: 'h-36',
  '2xl': 'h-40',
  '3xl': 'h-48',
};

const CACHE_KEY = 'pianora_logo_transparent_v2';
const THRESHOLD = 235;

/**
 * Flood-fill from all border pixels, making connected near-white pixels
 * transparent. The white "PIANORA" text inside the purple rounded square
 * is NOT connected to the white background (it's enclosed by purple), so
 * it is preserved.
 */
function removeWhiteBackground(data, width, height) {
  const visited = new Uint8Array(width * height);
  const stack = [];

  for (let x = 0; x < width; x++) {
    stack.push(x, 0);
    stack.push(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    stack.push(0, y);
    stack.push(width - 1, y);
  }

  while (stack.length >= 2) {
    const y = stack.pop();
    const x = stack.pop();
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    const pidx = y * width + x;
    if (visited[pidx]) continue;
    visited[pidx] = 1;
    const idx = pidx * 4;
    if (data[idx] < THRESHOLD || data[idx + 1] < THRESHOLD || data[idx + 2] < THRESHOLD) continue;
    data[idx + 3] = 0;
    stack.push(x + 1, y);
    stack.push(x - 1, y);
    stack.push(x, y + 1);
    stack.push(x, y - 1);
  }
}

let _promise = null;

function getTransparentLogo() {
  if (_promise) return _promise;
  _promise = new Promise((resolve) => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) { resolve(cached); return; }
    } catch {}

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        removeWhiteBackground(imageData.data, canvas.width, canvas.height);
        ctx.putImageData(imageData, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        try { localStorage.setItem(CACHE_KEY, dataUrl); } catch {}
        resolve(dataUrl);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = LOGO_URL;
  });
  return _promise;
}

export default function Logo({ size = 'md', float = false, className = '' }) {
  const [url, setUrl] = useState(() => {
    try { return localStorage.getItem(CACHE_KEY); } catch { return null; }
  });
  const h = HEIGHTS[size] || HEIGHTS.md;

  useEffect(() => {
    if (url) return;
    let mounted = true;
    getTransparentLogo().then((u) => { if (mounted && u) setUrl(u); });
    return () => { mounted = false; };
  }, [url]);

  if (url) {
    return (
      <img
        src={url}
        alt="Pianora"
        className={`${h} w-auto ${className}`}
      />
    );
  }

  // Fallback while processing: clip with border radius
  return (
    <div
      className={`${h} overflow-hidden ${className}`}
      style={{ aspectRatio: `${LOGO_W} / ${LOGO_H}`, borderRadius: float ? '20%' : '24%' }}
    >
      <img src={LOGO_URL} alt="Pianora" className="w-full h-full object-cover" />
    </div>
  );
}