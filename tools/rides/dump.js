/* runs in the page (tools/rides/bake.mjs): one finished vehicle, whole and at rest, as loose triangles in metres (feet at 0, nose +z) with the colour of its paint */
async (id) => {
  const rows = window.SHOWPIECES || [], row = rows.find(r => r.id === id + '-car') || rows.find(r => r.id === id) || rows.find(r => r.id === ({ gunbuggy: 'gun-buggy', rodeo: 'rodeo-truck' })[id]), c = row ? await row.make() : vshCar(id);
  c.play('UNFOLD'); for (let i = 0; i < 260; i++) c.tick(.05); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const def = HCSETS[id] || FLTD[id], im = new Image(); im.src = './textures/vehicles/herocar_' + def.tex + '.webp'; await im.decode(); const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'); g.drawImage(im, 0, 0, 512, 512); const px = g.getImageData(0, 0, 512, 512).data;
  const P = [], C = [], v = new THREE.Vector3(), col = new THREE.Color(); let S = null;
  /* the far list is stitched for the whole car: the ink shells + the smallest bits are out */
  const at = (u, w) => { const x = ((Math.floor(u * 512) % 512) + 512) % 512, y = ((Math.floor((1 - w) * 512) % 512) + 512) % 512, i = (y * 512 + x) * 4; return [px[i], px[i + 1], px[i + 2]]; };
  const go = o => { if (!o.visible) return; if (o.isMesh && o.geometry) { const q = o.geometry, a = q.attributes, I = q.index, n = I ? I.count : a.position.count, r0 = q.drawRange.start, r1 = Math.min(n, r0 + q.drawRange.count), map = !!o.material.map, basic = o.material.type === 'MeshBasicMaterial', inst = o.isInstancedMesh ? o.count : 1, M = new THREE.Matrix4();
      for (let k = 0; k < inst; k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld); for (let i = r0; i + 2 < r1; i += 3) { const t = [0, 1, 2].map(j => I ? I.getX(i + j) : i + j); for (const j of t) { v.fromBufferAttribute(a.position, j).applyMatrix4(M); P.push(+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)); }
        if (map) { const u = (a.uv.getX(t[0]) + a.uv.getX(t[1]) + a.uv.getX(t[2])) / 3, w = (a.uv.getY(t[0]) + a.uv.getY(t[1]) + a.uv.getY(t[2])) / 3; let R = [0, 0, 0]; for (const j of [-1, ...t]) { const uu = j < 0 ? u : u * .4 + a.uv.getX(j) * .6, ww = j < 0 ? w : w * .4 + a.uv.getY(j) * .6; at(uu, ww).forEach((x, z) => { R[z] += x / 4; }); } C.push(...R.map(Math.round), 0); }
        else { col.copy(o.material.color); if (a.color && o.material.vertexColors) { col.r *= a.color.getX(t[0]); col.g *= a.color.getY(t[0]); col.b *= a.color.getZ(t[0]); } const m = Math.max(1, col.r, col.g, col.b); col.multiplyScalar(1 / m); const h = col.getHex(); C.push(h >> 16 & 255, h >> 8 & 255, h & 255, basic ? 255 : 0); } } } }
    for (const k of o.children) go(k); };
  if (c.far) c.far(true); else for (const o of c.root.children[0].children) if (o.geometry && c.S && o.geometry === c.S.g) o.geometry.setIndex(c.S.far);
  c.root.updateMatrixWorld(true); go(c.root); c.dispose(); return { P, C };
}
