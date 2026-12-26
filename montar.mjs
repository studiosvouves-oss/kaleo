// Prepara os episódios do app web: lê a pasta pública do Drive, faz a versão leve (720p) do que for novo e escreve site/dados.json.
// Uso: node montar.mjs [--local "pasta com os mesmos arquivos"]   (sem --local, baixa do Drive). Precisa do ffmpeg.
import fs from 'fs'; import path from 'path'; import os from 'os'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url';

const aqui = path.dirname(fileURLToPath(import.meta.url)), site = path.join(aqui, 'site');
const { pasta } = JSON.parse(fs.readFileSync(path.join(aqui, 'config.json'), 'utf8'));
const local = process.argv.includes('--local') ? process.argv[process.argv.indexOf('--local') + 1] : null;
const fichas = JSON.parse(fs.readFileSync(path.join(aqui, 'fichas.json'), 'utf8'));

// ---------- nomes dos arquivos (mesmas regras do app da TV) ----------
export const chave = s => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
const SERIE = /^(?:as aventuras de )?kaleo[\s_]*[-–—:]\s*/i;
export function doArquivo(id, arquivo, temporada = 1) {
  let s = arquivo.normalize('NFC').trim().replace(/\.[^.]*$/, '').trim(), numero = 9999, versao = 0, m;
  if ((m = /[\s_-]+v(\d+)$/i.exec(s))) { versao = +m[1]; s = s.slice(0, m.index).trim(); }
  s = s.replace(SERIE, '');
  if ((m = /^(?:temporada|temp|t|s)[\s._-]*0*(\d{1,2})(?!\d)[\s._-]*/i.exec(s))) { temporada = Math.max(1, +m[1]); s = s.slice(m[0].length).trim(); }
  if ((m = /^(?:(?:curta|e|ep|epis[oó]dio)[\s._-]*)?(\d{1,3})(?:[\s._-]+|$)/i.exec(s))) { numero = +m[1]; s = s.slice(m[0].length).trim(); }
  s = s.replace(SERIE, '').trim();
  return { id, arquivo, temporada, numero, versao, titulo: s || 'Episódio ' + numero };
}
const temporadaDaPasta = n => { const m = /(?:temporada|temp|season)[\s._-]*0*(\d{1,2})|^(?:t|s)?0*(\d{1,2})(?:\D.*temporada|$)/i.exec(n.trim()); return m ? Math.max(1, +(m[1] ?? m[2])) : 1; };

// ---------- Drive ----------
const semHtml = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
async function lerPasta(id, temporada, sub) {
  const r = await fetch('https://drive.google.com/embeddedfolderview?id=' + id, { headers: { 'Accept-Language': 'pt-BR' } });
  if (!r.ok) throw new Error('Drive respondeu ' + r.status);
  const l = [];
  for (const m of (await r.text()).matchAll(/id="entry-([\w-]+)"[\s\S]*?flip-entry-title">([\s\S]*?)<\/div>/g)) {
    const nome = semHtml(m[2]).trim();
    if (/\.(mp4|m4v|mov|webm|mkv)$/i.test(nome)) l.push(doArquivo(m[1], nome, temporada));
    else if (sub && m[0].includes('/folders/' + m[1])) sub.push([m[1], nome]);
  }
  return l;
}
async function baixar(e, destino) {
  const r = await fetch(`https://drive.usercontent.google.com/download?id=${e.id}&export=download&confirm=t`);
  if (!r.ok || !/^(video|application\/octet)/.test(r.headers.get('content-type') || '')) throw new Error(`não baixou ${e.arquivo}: ${r.status}`);
  fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
}

// ---------- vídeo ----------
const roda = (prog, a) => new Promise((ok, erro) => { let s = '', e = ''; const p = spawn(prog, a); p.stdout.on('data', d => s += d); p.stderr.on('data', d => e += d); p.on('error', erro); p.on('close', c => c ? erro(new Error(`${prog}: ${e.slice(-400)}`)) : ok(s)); });
function achar(dir, nome) { for (const f of fs.readdirSync(dir, { withFileTypes: true, recursive: true })) if (f.isFile() && f.name.normalize('NFC') === nome.normalize('NFC')) return path.join(f.parentPath, f.name); return null; }

async function preparar(e) {
  // o nome leva o código do Drive: vídeo trocado na pasta ganha arquivo novo, e ninguém fica com o antigo guardado
  const base = `t${e.temporada}-${chave(e.titulo)}-${e.id.slice(-8).replace(/[^\w]/g, '')}`, saida = path.join(site, 'video', base + '.mp4');
  e.video = `video/${base}.mp4`;
  if (!fs.existsSync(saida)) {
    let origem = local && achar(local, e.arquivo), temp = null;
    if (!origem) { temp = origem = path.join(os.tmpdir(), base + '-original'); await baixar(e, temp); }
    await roda('ffmpeg', ['-v', 'error', '-y', '-i', origem, '-vf', "scale=-2:'min(720,ih)':flags=lanczos", '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', '-pix_fmt', 'yuv420p', '-g', '60', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', saida + '.parte.mp4']);
    fs.renameSync(saida + '.parte.mp4', saida);
    if (temp) fs.unlinkSync(temp);
    console.log(e.titulo, (fs.statSync(saida).size / 1048576).toFixed(1) + ' MB');
  }
  if (!e.capa) {
    e.capa = `video/${base}.jpg`;
    if (!fs.existsSync(path.join(site, e.capa))) await roda('ffmpeg', ['-v', 'error', '-y', '-ss', '12', '-i', saida, '-frames:v', '1', '-vf', 'scale=640:-2', '-q:v', '4', path.join(site, e.capa)]);
  }
}

const sub = [], todos = await lerPasta(pasta, 1, sub);
for (const [id, nome] of sub.slice(0, 12)) todos.push(...await lerPasta(id, temporadaDaPasta(nome)));
if (!todos.length) throw new Error('pasta sem vídeos ou fechada');
const unicos = new Map(); let trailer = null;
for (const e of todos) {
  if (chave(e.titulo).startsWith('trailer')) { if (!trailer || e.temporada > trailer.temporada || (e.temporada === trailer.temporada && e.versao > trailer.versao)) trailer = e; continue; }
  const f = e.temporada === 1 && fichas.find(f => chave(f.t) === chave(e.titulo));
  if (f) { e.titulo = f.t; e.sinopse = f.s; e.capa = `capas/${String(f.n).padStart(2, '0')}.jpg`; if (e.numero === 9999) e.numero = f.n; }
  const k = e.temporada + chave(e.titulo), outro = unicos.get(k);
  if (!outro || e.versao > outro.versao) unicos.set(k, e);
}
const lista = [...unicos.values()].sort((a, b) => a.temporada - b.temporada || a.numero - b.numero || a.titulo.localeCompare(b.titulo, 'pt'));
fs.mkdirSync(path.join(site, 'video'), { recursive: true });
const fila = trailer ? [...lista, trailer] : [...lista];
await Promise.all([0, 1].map(async () => { for (let e; (e = fila.shift());) await preparar(e); }));      // dois por vez
const dados = { episodios: lista.map(e => ({ id: e.temporada + chave(e.titulo), temporada: e.temporada, n: e.numero === 9999 ? null : e.numero, t: e.titulo, s: e.sinopse || '', capa: e.capa, video: e.video })), trailer: trailer ? trailer.video : 'trailer.mp4' };
fs.writeFileSync(path.join(site, 'dados.json'), JSON.stringify(dados));
const usados = new Set([...lista, trailer].filter(Boolean).flatMap(e => [e.video, e.capa].map(x => x && path.basename(x))));
for (const f of fs.readdirSync(path.join(site, 'video'))) if (!usados.has(f)) fs.unlinkSync(path.join(site, 'video', f));     // vídeos leves que saíram da pasta
console.log(lista.length, 'episódios prontos');
