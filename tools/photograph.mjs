// Takes the entry's screenshots: the real game in a real browser, one staged moment per picture.
import { statSync, mkdirSync } from 'node:fs';
import { openGame } from './chromeDriver.mjs';

const wanted = process.argv.slice(3), out = process.argv[2] || 'screenshots', width = 768, height = 480; mkdirSync(out, { recursive: true });
await Promise.all(wanted.map(async (pair) => {
  const [file, shot] = pair.split('='), game = await openGame({ query: `?shot=${shot}`, width, height }); for (let i = 0; i < 60 && !(await game.run('whitewake.holdAt && whitewake.time > whitewake.holdAt')); i++) await game.wait(100); await game.wait(500);
  let quality = 95, path = `${out}/${file}.jpg`; do { await game.photo(path, 'jpeg', quality); quality -= 3; } while (statSync(path).size > 250000); console.log(path, statSync(path).size, 'bytes, quality', quality + 3, 'errors', game.errors.length); await game.close();
}));
process.exit(0);
