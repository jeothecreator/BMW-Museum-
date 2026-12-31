# The BMW Museum

An interactive digital museum in the browser. Nine halls, eighteen cars you can walk around, open, sit in and configure in 3D, a catalogue of 117 cars, a timeline with an entry for every year from 1916 to 2026, and working models of engines, turbochargers, gearboxes, brakes and drivetrains.

This is an independent, non-commercial tribute. It is not run, sponsored or endorsed by BMW AG. BMW, M and the model names are trademarks of BMW AG and are used only to identify the cars.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type check and production build into dist/
npm run preview    # serve dist/ on http://localhost:4173
npm run build:pages  # rebuild docs/, the copy that GitHub Pages serves
```

`dist/` is a static site. The server has to answer unknown paths with `index.html`; `public/_redirects` does this on Netlify and Cloudflare Pages.

The browser needs WebGL 2. Without it the 3D rooms are replaced by a notice and still pictures, and the rest of the site works. Add `?quality=low`, `medium` or `high` to an address to force a picture quality.

## What is where

| Path | Contents |
| --- | --- |
| `src/data` | Cars, paints, halls, engines, catalogue, timeline |
| `src/pages` | One file per page |
| `src/three` | The 3D stage: rooms, cars, camera, lights, materials |
| `src/three/lab` | The engineering models |
| `src/ui`, `src/styles` | Shared interface parts and styles |
| `public/models`, `public/halls`, `public/renders` | Finished assets |
| `tools/carlab`, `tools/halls` | Blender scripts that generate the cars and halls |
| `tools/assets`, `tools/renders.cjs`, `tools/plan.mjs` | Compression, still pictures, floor plan |
| `tools/check.cjs` | Clicks through every control in a real browser |

One canvas stays alive for the whole visit. `src/three/world.ts` decides what stands in the room, `src/three/director.ts` moves the camera, and `src/state/stage.ts` holds what the interface and the scene share. The 3D code is fetched only when a page needs it.

## The cars

All eighteen models were made for this project from published dimensions, proportions and descriptions, with the scripts in `tools/carlab`. The M240i was also measured against BMW press photographs. They are not manufacturer data and not copies of existing models. Small details are simplified. The other 99 cars in the catalogue have no 3D model, and their pages say so. They have a photograph and a drawing to scale.

## The photographs

`src/data/photos.ts` lists one photograph from Wikimedia Commons for 115 of the 117 cars, with its author and licence. They were chosen by how widely Wikipedia uses them and by the "Quality image" seal, not by eye, so look through them once. Visitors' browsers load them from Wikimedia, which allows this but recommends keeping copies: a file there can be renamed or replaced. If a photograph cannot be loaded, the page shows the drawing instead.

## The figures

Most launch prices of the older cars and the main figures of the cars in 3D were checked against BMW Group Classic, BMW press releases and car databases. The rest were compiled without checking each one. An empty field means that no figure could be found.

## Licences

- Archivo by Omnibus-Type, SIL Open Font License 1.1
- React, React Router, Three.js, React Three Fiber, camera-controls, three-mesh-bvh, Zustand: MIT
- GSAP: standard "no charge" GSAP licence
