// فقط ویندوز: بعد از ورود، بافت‌های زمین و دیوار یکی‌یکی با نسخه‌ی دو برابر ریزتر عوض می‌شوند؛ وسط بازی مکثی دیده نمی‌شود
const L = { asphalt: 'g_asphalt', walk: 'g_walk', paver: 'g_paver', yard: 'g_yard', marble: 'g_marble', roof: 'g_roof', grass: 'g_grass', tile: 'g_tile', concreteFloor: 'g_floor', woodFloor: 'g_wood', inwall: 'g_inwall', metal: 'g_metal', wBrick: 'w_brick', wWhite: 'w_white', wTile: 'w_tile', wConc: 'w_conc', wWalnut: 'w_walnut', parquet: 'g_parquet', polished: 'g_marble' };
const T = { t_rock: 'g_rock', t_dry: 'g_dry', t_sand: 'g_sand', t_dirt: 'g_dirt' }, wait = ms => new Promise(y => setTimeout(y, ms)), idle = () => new Promise(y => requestAnimationFrame(() => setTimeout(y, 0)));
export async function sharpenWorld(M, r, stop = () => false) {
  const get = async f => createImageBitmap(await (await fetch(`./assets/hq/tex/${f}.webp`).then(a => { if (!a.ok) throw 0; return a; })).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const put = async (t, f) => { if (!t?.isTexture) return; const b = await get(f).catch(() => null); if (!b || stop()) return; await idle(); t.dispose(); t.image = b; t.anisotropy = 16; t.needsUpdate = true; r.initTexture(t); b.close(); await wait(120); };
  for (const [k, f] of Object.entries(L)) { const m = M[k]; if (!m) continue; await put(m.map, f); await put(m.normalMap, f + '_nor'); await put(m.roughnessMap, f + '_orm'); }
  for (const [k, f] of Object.entries(T)) await put(M[k], f);
}
