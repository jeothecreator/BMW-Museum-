// node optimize.mjs <raw.glb...> --out=<dir>
// Welds, simplifies (keeping normals and baked occlusion), quantises and meshopt-compresses.
import { NodeIO, Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, dedup, prune, reorder, quantize, cloneDocument } from '@gltf-transform/functions';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { basename, join } from 'node:path';
import { mkdirSync, statSync } from 'node:fs';

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
MeshoptSimplifier.useExperimentalFeatures = true;
const args = process.argv.slice(2);
const out = args.find((a) => a.startsWith('--out='))?.slice(6) ?? '.';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

// error budget in metres, by finish: what reflects needs the most care
const BUDGET = { paint: 0.00025, paint_roof: 0.00025, glass: 0.0003, chrome: 0.0007, rim: 0.0011, rubber: 0.0012, void: 0.006, underbody: 0.0015, carpet: 0.004, headliner: 0.003, trim_black: 0.0012, tyre: 0.0012, leather: 0.0012, leather2: 0.0012, dash: 0.0012, engine: 0.0015, metal_dark: 0.0018 };

for (const file of args.filter((a) => !a.startsWith('--'))) {
  const doc = await io.read(file);
  const lib = doc.getRoot().getAsset().extras?.library;
  const hall = args.includes('--hall');
  await doc.transform(weld());
  let before = 0, after = 0;
  for (const mesh of hall ? [] : doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices(), pos = prim.getAttribute('POSITION'), nor = prim.getAttribute('NORMAL'), col = prim.getAttribute('COLOR_0');
      const I = new Uint32Array(idx.getArray()), n = pos.getCount();
      const A = new Float32Array(n * 4), N = nor.getArray(), C = col?.getArray();
      for (let i = 0; i < n; i++) {
        A[i * 4] = N[i * 3]; A[i * 4 + 1] = N[i * 3 + 1]; A[i * 4 + 2] = N[i * 3 + 2];
        A[i * 4 + 3] = C ? C[i * 4] / 255 : 1;
      }
      const mat = prim.getMaterial().getName();
      const err = (BUDGET[mat] ?? 0.0010) * (lib === 'rims' && mat !== 'rim' ? 3 : 1);
      const shade = /^(paint|gloss_black|carbon|cladding)/.test(mat) ? 0.03 : 0.012;
      const w = /^(paint|chrome)/.test(mat) ? 0.17 : 0.12; // weight of the normals: reflections show the smallest kink
      const [S] = MeshoptSimplifier.simplifyWithAttributes(I, new Float32Array(pos.getArray()), 3, A, 4, [w, w, w, shade], null, 0, err, ['ErrorAbsolute']);
      before += I.length / 3; after += S.length / 3;
      idx.setArray(n > 65535 ? new Uint32Array(S) : new Uint16Array(S));
    }
  }
  // wheels are fetched one design at a time
  const parts = lib === 'rims' ? doc.getRoot().listScenes()[0].listChildren().map((n) => n.getName()) : [null];
  for (const part of parts) {
    const d = part ? cloneDocument(doc) : doc;
    if (part) for (const n of d.getRoot().listScenes()[0].listChildren()) if (n.getName() !== part) { n.listChildren().forEach((c) => c.dispose()); n.dispose(); }
    // hinge nodes keep their own transform; quantisation offsets go on an inner node
    for (const node of d.getRoot().listNodes()) {
      const mesh = node.getMesh();
      if (!mesh) continue;
      node.setMesh(null).addChild(d.createNode(`${node.getName()}__mesh`).setMesh(mesh));
    }
    await d.transform(prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }), dedup({ keepUniqueNames: true }), reorder({ encoder: MeshoptEncoder, target: 'size' }), quantize({ quantizePosition: 14, quantizeNormal: 11, quantizeColor: 8, quantizeTexcoord: 16 }));
    d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    if (part) mkdirSync(join(out, 'rims'), { recursive: true });
    const dst = part ? join(out, 'rims', `${part}.glb`) : join(out, basename(file).replace('.raw', ''));
    await io.write(dst, d);
    console.log(`${basename(dst)}  ${(statSync(dst).size / 1024).toFixed(0)} KB`);
  }
  console.log(`${basename(file)}  ${Math.round(before / 1000)}k -> ${Math.round(after / 1000)}k tris`);
}
