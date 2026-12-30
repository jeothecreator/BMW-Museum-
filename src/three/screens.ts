import { CanvasTexture, SRGBColorSpace } from 'three';

const FONT = '"Archivo Variable", system-ui, sans-serif';

function canvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Curved or portrait infotainment display. */
export function infotainment(title: string, accent = '#4aa3ff', wide = true) {
  return canvas(wide ? 1536 : 512, wide ? 320 : 320, (c) => {
    const { width: w, height: h } = c.canvas;
    const g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0a1018');
    g.addColorStop(0.6, '#0d1a2b');
    g.addColorStop(1, '#0a1018');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.textBaseline = 'middle';
    if (wide) {
      // cluster on the left, map and tiles on the right
      for (const [x, v, u] of [[170, '0', 'km/h'], [520, '82', '%']] as const) {
        c.lineWidth = 9;
        c.strokeStyle = 'rgba(255,255,255,.14)';
        c.beginPath();
        c.arc(x, h / 2 + 8, 112, Math.PI * 0.75, Math.PI * 2.25);
        c.stroke();
        c.strokeStyle = accent;
        c.beginPath();
        c.arc(x, h / 2 + 8, 112, Math.PI * 0.75, Math.PI * (u === '%' ? 1.98 : 0.78));
        c.stroke();
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        c.font = `500 74px ${FONT}`;
        c.fillText(v, x, h / 2 + 2);
        c.font = `400 22px ${FONT}`;
        c.fillStyle = 'rgba(255,255,255,.6)';
        c.fillText(u, x, h / 2 + 58);
      }
      c.fillStyle = 'rgba(255,255,255,.05)';
      c.fillRect(700, 24, 480, h - 48);
      c.strokeStyle = 'rgba(255,255,255,.12)';
      c.lineWidth = 7;
      for (const p of [[700, 210, 880, 150, 1180, 170], [820, 24, 850, 160, 790, 296], [1010, 24, 980, 150, 1080, 296], [700, 90, 900, 70, 1180, 60]]) {
        c.beginPath();
        c.moveTo(p[0], p[1]);
        c.quadraticCurveTo(p[2], p[3], p[4], p[5]);
        c.stroke();
      }
      c.strokeStyle = accent;
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(800, 296);
      c.quadraticCurveTo(850, 170, 990, 150);
      c.quadraticCurveTo(1100, 140, 1140, 60);
      c.stroke();
      c.textAlign = 'left';
      c.fillStyle = '#fff';
      c.font = `500 34px ${FONT}`;
      c.fillText(title, 1216, 62);
      c.font = `400 22px ${FONT}`;
      c.fillStyle = 'rgba(255,255,255,.62)';
      c.fillText('Doors, lights and cabin', 1216, 102);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = 'rgba(255,255,255,.08)';
        c.fillRect(1216 + (i % 2) * 150, 146 + (i >> 1) * 76, 138, 64);
        c.fillStyle = i === 0 ? accent : 'rgba(255,255,255,.35)';
        c.fillRect(1234 + (i % 2) * 150, 172 + (i >> 1) * 76, 52, 8);
      }
    } else {
      c.fillStyle = accent;
      c.fillRect(0, 0, w, 6);
      c.fillStyle = '#e9eef4';
      c.font = `500 46px ${FONT}`;
      c.textAlign = 'left';
      c.fillText(title, 36, 74);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = i === 1 ? accent : 'rgba(255,255,255,.55)';
        c.font = `400 32px ${FONT}`;
        c.fillText(['Radio', 'Navigation', 'Telephone', 'Settings'][i], 36, 142 + i * 44);
      }
    }
  });
}

/** Pillar-to-pillar projection under the windscreen. */
export function panoramic(title: string) {
  return canvas(2048, 128, (c) => {
    c.fillStyle = '#05070a';
    c.fillRect(0, 0, 2048, 128);
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    c.font = `500 66px ${FONT}`;
    c.textAlign = 'center';
    c.fillText('0', 420, 66);
    c.font = `400 28px ${FONT}`;
    c.fillStyle = 'rgba(255,255,255,.65)';
    c.fillText('km/h', 510, 72);
    c.fillStyle = '#4aa3ff';
    c.fillRect(250, 104, 340, 5);
    c.fillStyle = 'rgba(255,255,255,.8)';
    c.font = `400 34px ${FONT}`;
    for (const [t, x] of [[title, 980], ['Munich', 1400], ['21°', 1720]] as const) c.fillText(t, x, 66);
  });
}

export function plate(text: string) {
  return canvas(1024, 220, (c) => {
    c.fillStyle = '#f7f8f8';
    c.fillRect(0, 0, 1024, 220);
    c.strokeStyle = '#111';
    c.lineWidth = 10;
    c.strokeRect(12, 12, 1000, 196);
    c.fillStyle = '#111';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 142px ${FONT}`;
    c.fillText(text, 512, 118, 900);
  });
}
