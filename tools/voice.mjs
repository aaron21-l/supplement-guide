// npm run voice   掃描 docs/audio/*.mp3，把每段長度寫進 docs/tai.js。換過台語 MP3 之後才需要執行。
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import '../docs/more.js'; import '../docs/data.js';
const at = p => new URL('../docs/' + p, import.meta.url), { SAY } = globalThis.DATA;
// 逐格讀 MP3，算出長度（毫秒）
export function ms(b) {
  let i = b.toString('latin1', 0, 3) === 'ID3' ? 10 + (b[6] << 21 | b[7] << 14 | b[8] << 7 | b[9]) : 0, t = 0;
  while (i + 4 < b.length) {
    const v = b[i + 1] >> 3 & 3, br = b[i + 2] >> 4, sr = b[i + 2] >> 2 & 3;
    if (b[i] !== 255 || (b[i + 1] & 0xe6) !== 0xe2 || v === 1 || !br || br === 15 || sr === 3) { i++; continue; }
    const hz = [44100, 48000, 32000][sr] / (v === 3 ? 1 : v === 2 ? 2 : 4), n = v === 3 ? 1152 : 576;
    const k = (v === 3 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320] : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160])[br];
    t += n / hz * 1000; i += Math.floor(n / 8 * k * 1000 / hz) + (b[i + 2] >> 1 & 1);
  }
  return Math.round(t);
}
const tai = {};
for (const f of readdirSync(at('audio')).filter(f => f.endsWith('.mp3'))) { const id = f.slice(0, -4), d = ms(readFileSync(at('audio/' + f))); if (!(id in SAY) || !d) console.warn('略過', f); else tai[id] = d; }
writeFileSync(at('tai.js'), `globalThis.TAI=${JSON.stringify(tai)};\n`);
console.log(`完成，台語語音 ${Object.keys(tai).length}/${Object.keys(SAY).length} 段`);
