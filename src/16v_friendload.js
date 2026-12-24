// ================================================================ A FRIEND'S HERO ARRIVES IN THE MIDDLE OF PLAY (docs/ONLINE_BATTLE.md)
//   Somebody joins as a hero this phone has not loaded yet: its file comes in while she plays. On a phone its textures are made smaller on arrival (00 texShrinkAll), all in one go: a hitch of over 100 ms.
//   Here: one texture a frame. Only online and in play; at the title and alone nothing changes. Debug: NFL.n (textures spread out).
const NFL = { on: true, n: 0 };
texShrinkAll = (f => function (root, max, cb, pick) { let live = false; try { live = NFL.on && NET.on && !selecting; } catch (e) {} if (!live) return f.apply(this, arguments);
  const L = new Set(), big = t => t && t.isTexture && t.image && Math.max(t.image.width || 0, t.image.height || 0) > max && (!pick || pick(t));
  root.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) { if (!m) continue; for (const k in m) if (big(m[k])) L.add(m[k]); if (m.uniforms) for (const k in m.uniforms) { const U = m.uniforms[k]; if (U && big(U.value)) L.add(U.value); } } });
  const Q = [...L], step = () => { const t = Q.shift(); if (!t) return; NFL.n++; try { f(root, max, cb, q => q === t); } catch (e) {} if (Q.length) wait(); }, wait = () => requestAnimationFrame(() => setTimeout(step, 0)); if (Q.length) wait(); /* (not in the frame the file arrives in: that one has the cloth to measure) */ })(texShrinkAll);
