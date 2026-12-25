// Opens the game in a throwaway headless Chrome so it can be played and photographed from a script.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openGame({ query = '', width = 768, height = 480, scale = 1, debug = false } = {}) {
  const profile = mkdtempSync(join(tmpdir(), 'whitewake-')), port = 9300 + Math.floor(Math.random() * 600);
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--mute-audio', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
  let target; for (let i = 0; i < 60 && !target; i++) { await wait(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch { /* still starting */ } }
  const socket = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => socket.addEventListener('open', r, { once: true }));
  let serial = 0; const waiting = new Map(), errors = [], log = [];
  socket.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') { const x = d.params.exceptionDetails; errors.push(`${x.exception?.description || x.text} @ ${(x.stackTrace?.callFrames || []).slice(0, 5).map((f) => `${f.functionName} ${f.url.split('/').pop()}:${f.lineNumber + 1}`).join(' < ')}`); } else if (d.method === 'Runtime.consoleAPICalled') log.push(d.params.args.map((a) => a.value ?? a.description).join(' ')); else if (d.method === 'Log.entryAdded') log.push(`${d.params.entry.level}: ${d.params.entry.text}`); });
  const send = (method, params = {}) => new Promise((r) => { const id = ++serial; waiting.set(id, r); socket.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable'); await send('Page.enable'); await send('Log.enable'); await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
  const page = resolve(import.meta.dirname, '..', 'game', 'index.html'); await send('Page.navigate', { url: pathToFileURL(page).href + query });
  const run = async (code) => { const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text); return r.result?.result?.value; };
  const started = Date.now(); for (;;) { await wait(250); if (errors.length && !debug) break; const ready = await run('!!(window.whitewake && document.getElementById("loading").classList.contains("gone"))').catch(() => false); if (ready || Date.now() - started > 90000) break; }
  const key = async (code, down = true) => { const names = { Space: [' ', 32], ShiftLeft: ['Shift', 16], Escape: ['Escape', 27], Digit1: ['1', 49], Digit2: ['2', 50], Digit3: ['3', 51] }, [name, vk] = names[code] || [code.replace('Key', '').toLowerCase(), code.replace('Key', '').charCodeAt(0)]; await send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', code, key: name, windowsVirtualKeyCode: vk }); };
  return { run, send, errors, log, wait, key, loadMs: Date.now() - started,
    tap: async (code, ms = 60) => { await key(code, true); await wait(ms); await key(code, false); await wait(40); },
    click: async (x, y) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
    photo: async (file, format = 'png', quality) => { const r = await send('Page.captureScreenshot', { format, quality }); writeFileSync(file, Buffer.from(r.result.data, 'base64')); },
    close: async () => { send('Browser.close'); await wait(400); chrome.kill(); await wait(300); try { rmSync(profile, { recursive: true, force: true }); } catch { /* Chrome may hold it a moment longer */ } } };
}
