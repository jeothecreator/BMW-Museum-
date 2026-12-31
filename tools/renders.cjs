// Pictures of the museum's own models for lists and cards: node tools/renders.cjs [ids…]
// Needs the dev server on port 5173, Playwright and ImageMagick.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '../public');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(path.join(dir, 'models')).filter((f) => f.endsWith('.shadow.webp')).map((f) => f.slice(0, -12));
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
  p.on('pageerror', (e) => console.log('error', e.message));
  for (const id of ids) {
    await p.goto(`http://127.0.0.1:5173/studio/${id}?still&quality=low`);
    await p.waitForFunction(() => window.__stage?.getState().arrived, null, { timeout: 90000 });
    for (const kind of ['', '-side']) {
      const url = await p.evaluate((side) => {
        const w = window.__world, d = window.__director, gl = w.gl, cam = d.camera, car = w.cars[0].rig;
        w.room.root.visible = false;
        w.scene.background = null;
        gl.setClearColor(0, 0);
        const [x0, x1, hw] = car.info.bounds, L = x1 - x0, H = car.info.height, mid = car.info.wheelbase / 2 - (x0 + x1) / 2, y0 = car.root.position.y;
        const c = cam.clone();
        c.clearViewOffset();
        c.near = 5;
        c.far = 200;
        car.root.children.forEach((o) => o !== car.body && o.isMesh && (o.visible = !side));
        const W = 1440, T = 810;
        if (side) {
          const D = 70, half = Math.max(L / 2, ((H / 2) * W) / T * 1.03);
          c.fov = (2 * Math.atan((half * T) / W / (D - hw)) * 180) / Math.PI;
          c.position.set(D, y0 + H / 2, mid);
          c.up.set(0, 1, 0);
          c.lookAt(0, y0 + H / 2, mid);
        } else {
          const a = 0.66, D = 16;
          c.position.set(Math.sin(a) * D, y0 + 2.3, mid + Math.cos(a) * D);
          c.fov = 9.2 + (L - 4) * 1.9;
          c.lookAt(0, y0 + H * 0.4, mid);
        }
        c.updateProjectionMatrix();
        c.updateMatrixWorld();
        gl.render(w.scene, c);
        return gl.domElement.toDataURL('image/png');
      }, kind === '-side');
      const tmp = path.join(require('os').tmpdir(), `r-${process.pid}.png`), out = path.join(dir, 'renders', `${id}${kind}.webp`);
      fs.writeFileSync(tmp, Buffer.from(url.split(',')[1], 'base64'));
      if (kind) execFileSync('convert', [tmp, '-trim', '+repage', '-resize', '900x', '-quality', '86', out]);
      else execFileSync('convert', [tmp, '-resize', '960x540', '-quality', '86', out]);
      fs.unlinkSync(tmp);
    }
    console.log(id);
  }
  await b.close();
})();
