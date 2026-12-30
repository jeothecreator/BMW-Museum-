import { DataTexture, DataUtils, EquirectangularReflectionMapping, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RGBAFormat } from 'three';

const cache = new Map<string, Promise<DataTexture>>();

/** Hall panoramas are HDR, stored as the cube root of radiance / 24 in an ordinary WebP. */
export function loadPano(url: string, range = 24): Promise<DataTexture> {
  let p = cache.get(url);
  if (!p) {
    p = decode(url, range);
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

async function decode(url: string, range: number) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load ${url} (${res.status})`);
  const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const { width: w, height: h } = bmp;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true })!;
  cx.drawImage(bmp, 0, 0);
  bmp.close();
  const src = cx.getImageData(0, 0, w, h).data;
  const lut = new Uint16Array(256);
  for (let i = 0; i < 256; i++) lut[i] = DataUtils.toHalfFloat(range * (i / 255) ** 3);
  const one = DataUtils.toHalfFloat(1);
  const out = new Uint16Array(w * h * 4);
  const q = w >> 2; // the image is centred on -z, three expects +x there
  for (let y = 0; y < h; y++) {
    const row = (h - 1 - y) * w;
    for (let x = 0; x < w; x++) {
      const s = (row + ((x + q) % w)) * 4, d = (y * w + x) * 4;
      out[d] = lut[src[s]];
      out[d + 1] = lut[src[s + 1]];
      out[d + 2] = lut[src[s + 2]];
      out[d + 3] = one;
    }
  }
  const t = new DataTexture(out, w, h, RGBAFormat, HalfFloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.colorSpace = LinearSRGBColorSpace;
  t.minFilter = t.magFilter = LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
