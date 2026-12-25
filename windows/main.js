// پوسته‌ی ویندوز: فایل‌های بازی از روی کامپیوتر خوانده می‌شود و هر چه در سرور تازه‌تر باشد از سرور می‌آید
const { app, BrowserWindow, protocol, session, net, shell, screen, Menu } = require('electron'), fs = require('fs'), path = require('path');
const HOST = '5-61-29-53.sslip.io', HOME = `https://${HOST}/play.html`, WWW = path.join(__dirname, 'www');
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', webp: 'image/webp', png: 'image/png', woff2: 'font/woff2', wasm: 'application/wasm', glb: 'model/gltf-binary', mp3: 'audio/mpeg', txt: 'text/plain' };
for (const s of ['force_high_performance_gpu', 'ignore-gpu-blocklist', 'disable-background-timer-throttling']) app.commandLine.appendSwitch(s);
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.setPath('userData', path.join(app.getPath('appData'), 'Negin Shahr')); // اسم قبلی بازی؛ تا ورود و تنظیمات کسی نپرد
if (!app.requestSingleInstanceLock()) app.quit();
let win = null, live = null; const mine = JSON.parse(fs.readFileSync(path.join(WWW, 'app/files.json'), 'utf8'));
const get = async p => { const r = await net.fetch(`https://${HOST}${p}`, { bypassCustomProtocolHandlers: true, cache: 'no-store', signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error('http ' + r.status); return r; };
const refresh = async () => { try { live = await (await get('/app/files.json')).json(); } catch { live = null; } };
const reply = (p, b) => new Response(b, { headers: { 'content-type': MIME[p.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store', 'access-control-allow-origin': `https://${HOST}` } });
async function serve(q) {
  const u = new URL(q.url), pass = () => net.fetch(q, { bypassCustomProtocolHandlers: true }); if (q.method !== 'GET' || u.host !== HOST) return pass();
  let p; try { p = decodeURIComponent(u.pathname).slice(1) || 'play.html'; } catch { return pass(); } if (p === 'play.html') await refresh();
  if (p === 'build.json') { try { const b = await (await get('/build.json')).arrayBuffer(); await refresh(); return reply(p, b); } catch { return pass(); } }
  if (!Object.hasOwn(mine, p) || live && live[p] !== mine[p]) return pass();
  try { return reply(p, await fs.promises.readFile(path.join(WWW, p))); } catch { return pass(); }
}
const ours = u => { try { return new URL(u).origin === `https://${HOST}`; } catch { return false; } };
const fit = () => { if (!win) return; const [, h] = win.getContentSize(); win.webContents.setZoomFactor(Math.max(1, Math.min(3, h / 760))); }; // دکمه‌ها و نوشته‌ها با اندازه‌ی نمایشگر جور می‌شود
function open() {
  const b = screen.getPrimaryDisplay().workAreaSize; Menu.setApplicationMenu(null);
  win = new BrowserWindow({ width: Math.min(1600, b.width), height: Math.min(900, b.height), minWidth: 960, minHeight: 540, fullscreen: !process.argv.includes('--window'), backgroundColor: '#000000', title: 'Iran 021', icon: path.join(WWW, 'app/icon-512.png'), autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false } });
  const w = win.webContents; w.setUserAgent(w.getUserAgent().replace(/ (NeginShahr|negin-shahr|Iran021|iran-021|Electron)\/\S+/g, '') + ' NeginPC/1');
  w.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.on('will-navigate', (e, url) => { if (ours(url) && /^\/(play\.html)?$/.test(new URL(url).pathname)) return; e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); });
  w.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11' || k.key === 'Enter' && k.alt) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } else if (k.key === 'F5') { w.reload(); e.preventDefault(); } else if (k.control && /^[wrWR+=0-]$/.test(k.key)) e.preventDefault(); });
  w.on('did-finish-load', fit); win.on('resize', fit); win.on('closed', () => { win = null; }); w.on('render-process-gone', (e, d) => { if (win && d.reason !== 'clean-exit') w.reload(); });
  w.loadURL(HOME);
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => { protocol.handle('https', serve); const ok = (w, p, o) => ours(o) && ['media', 'pointerLock', 'fullscreen', 'keyboardLock', 'clipboard-sanitized-write'].includes(p);
  session.defaultSession.setPermissionRequestHandler((w, p, cb, d) => cb(ok(w, p, d.requestingUrl))); session.defaultSession.setPermissionCheckHandler((w, p, o) => ok(w, p, o)); open(); });
app.on('window-all-closed', () => app.quit());
