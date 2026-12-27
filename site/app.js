import { LISTA, criar } from './jogos.js';

const $ = id => document.getElementById(id), palco = $('palco'), video = $('video'), tela = $('tela'), controles = $('controles');
const guarda = { ler(k, p) { try { return JSON.parse(localStorage.getItem('kaleo.' + k)) ?? p; } catch { return p; } }, por(k, v) { try { localStorage.setItem('kaleo.' + k, JSON.stringify(v)); } catch { } } };
const el = (tag, o = {}, ...f) => { const e = Object.assign(document.createElement(tag), o); e.append(...f.filter(Boolean)); return e; };

// ---------- telas ----------
let eps = [], trailer = '';
const cartao = (img, nome, linha, abrir) => el('button', { className: 'cartao', onclick: abrir }, el('img', { src: img, alt: '', loading: 'lazy', width: 640, height: 360 }), nome, linha && el('small', { textContent: linha }));

function mostrarEpisodios() {
  const s = $('episodios'), vezes = guarda.ler('vezes', {});
  if (!eps.length) return s.replaceChildren(el('div', { style: 'height:90px' }), el('p', { className: 'recado', textContent: 'Não consegui carregar os episódios. Confira a internet e abra o app de novo. Os jogos funcionam sem internet.' }));
  const d = eps.find(e => !vezes[e.id]) || eps[0], pref = eps.filter(e => vezes[e.id]).sort((a, b) => vezes[b.id] - vezes[a.id]).slice(0, 8), partes = [];
  partes.push(el('div', { className: 'destaque' }, el('img', { src: d.capa, alt: '' }), el('h1', { textContent: d.t }), el('p', { textContent: d.s }),
    el('div', { className: 'acoes' }, el('button', { textContent: 'Assistir', onclick: () => abrirVideo(eps.indexOf(d)) }), trailer && el('button', { textContent: 'Trailer', onclick: () => abrirVideo(-1) }))));
  const bloco = (t, l, classe) => { partes.push(el('h2', { textContent: t }, el('small', { textContent: classe === 'grade' ? l.length + (l.length === 1 ? ' episódio' : ' episódios') : '' })), el('div', { className: classe }, ...l.map(e => cartao(e.capa, e.t, '', () => abrirVideo(eps.indexOf(e)))))); };
  if (pref.length > 2) bloco('Os preferidos do Kaleo', pref, 'fila');
  for (const t of [...new Set(eps.map(e => e.temporada))].sort((a, b) => b - a)) bloco('Temporada ' + t, eps.filter(e => e.temporada === t), 'grade');
  s.replaceChildren(...partes);
}
$('jogos').replaceChildren(el('h2', { textContent: 'Jogos' }), el('div', { className: 'grade' }, ...LISTA.map(j => cartao(`jogos/capas/${j.id}.jpg`, j.nome, j.ensina, () => abrirJogo(j.id)))), el('a', { className: 'teste', href: 'microfone.html', textContent: 'Testar o microfone' }));

function aba(qual) {
  for (const a of ['episodios', 'jogos']) { $(a).hidden = a !== qual; $('aba-' + a).setAttribute('aria-pressed', a === qual); }
  document.querySelector('header').hidden = false; scrollTo(0, 0);
}
$('aba-episodios').onclick = () => aba('episodios'); $('aba-jogos').onclick = () => aba('jogos');

// ---------- palco (deitado; o botão Voltar do celular fecha) ----------
let modo = null, trava = null;
const girar = () => palco.classList.toggle('girado', innerHeight > innerWidth);
addEventListener('resize', girar);
function abrirPalco(m) {
  if (!modo) history.pushState({ palco: 1 }, '');
  modo = m; palco.hidden = false; document.body.classList.add('palco'); girar();
  video.hidden = controles.hidden = m !== 'video'; tela.hidden = $('sair').hidden = m !== 'jogo'; $('aviso').textContent = '';
  if (matchMedia('(pointer: coarse)').matches && document.documentElement.requestFullscreen && !document.fullscreenElement)
    document.documentElement.requestFullscreen().then(() => screen.orientation?.lock?.('landscape')).catch(() => { });
  if (!trava) navigator.wakeLock?.request('screen').then(w => { if (modo) trava = w; else w.release(); }).catch(() => { });
}
function fecharPalco() {
  if (!modo) return;
  if (modo === 'video') { video.pause(); video.removeAttribute('src'); video.load(); } else pararJogo();
  modo = null; palco.hidden = true; palco.style.backgroundImage = ''; document.body.classList.remove('palco');
  trava?.release().catch(() => { }); trava = null;
  if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
  mostrarEpisodios();
}
addEventListener('popstate', fecharPalco);
const voltar = () => history.back();
$('sair').onclick = voltar;
addEventListener('keydown', e => { if (modo && e.key === 'Escape') voltar(); });

// ---------- vídeo ----------
let atual = 0, repetir = false, relogio, arrastando = false;
function abrirVideo(i) {
  abrirPalco('video'); atual = i; const e = eps[i];
  $('nome').textContent = e ? e.t : 'Trailer'; $('barra').value = 0;
  video.src = e ? e.video : trailer; video.play().catch(() => { });
  aparecer();
}
const pular = d => abrirVideo(((atual < 0 ? (d > 0 ? -1 : 0) : atual) + d + eps.length) % eps.length);
function aparecer() { controles.classList.remove('some'); clearTimeout(relogio); relogio = setTimeout(() => { if (!video.paused && !arrastando) controles.classList.add('some'); }, 3000); }
const acoes = { fechar: voltar, tocar: () => video.paused ? video.play().catch(() => { }) : video.pause(), anterior: () => pular(-1), proximo: () => pular(1), repetir() { repetir = !repetir; controles.querySelector('[data-a=repetir]').setAttribute('aria-pressed', repetir); } };
palco.addEventListener('click', e => {
  if (modo !== 'video') return;
  const b = e.target.closest('[data-a]');
  if (b) { acoes[b.dataset.a](); if (modo) aparecer(); }
  else if (e.target.id !== 'barra') { if (controles.classList.contains('some')) aparecer(); else if (!video.paused) controles.classList.add('some'); }
});
$('barra').oninput = () => { arrastando = true; if (video.duration) video.currentTime = $('barra').value / 1000 * video.duration; aparecer(); };
$('barra').onchange = () => { arrastando = false; aparecer(); };
video.ontimeupdate = () => { if (!arrastando && video.duration) $('barra').value = video.currentTime / video.duration * 1000; };
const simbolo = () => { $('tocando').setAttribute('d', video.paused ? 'M7 4.500v15L20 12z' : 'M7 5h3.500v14H7zM13.500 5H17v14h-3.500z'); controles.querySelector('.grande').setAttribute('aria-label', video.paused ? 'Tocar' : 'Pausar'); aparecer(); };
video.onplay = video.onpause = simbolo;
video.onwaiting = () => { $('aviso').textContent = 'Carregando…'; }; video.onplaying = () => { $('aviso').textContent = ''; };
video.onerror = () => { if (modo === 'video' && video.getAttribute('src')) { $('aviso').textContent = 'Não deu para abrir. Confira a internet.'; aparecer(); } };
video.onended = () => {
  if (modo !== 'video') return;
  if (atual < 0) return voltar();
  const v = guarda.ler('vezes', {}), id = eps[atual].id; v[id] = (v[id] || 0) + 1; guarda.por('vezes', v);
  if (repetir) { video.currentTime = 0; video.play().catch(() => { }); } else pular(1);
};

// ---------- som dos jogos ----------
let ctx, sons = {}, fundoSom = null;
const EFEITOS = ['move', 'pop', 'conta1', 'conta2', 'conta3', 'conta4', 'conta5', 'certo', 'nao', 'achei', 'pula', 'festa', 'xilo1', 'xilo2', 'xilo3', 'xilo4', 'xilo5', 'xilo6', 'tambor', 'latido', 'chocalho', 'sapo', 'base', 'tema'];
function ligarSom() {        // precisa nascer de um toque
  ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
  for (const n of EFEITOS) sons[n] ??= fetch(`jogos/som/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(b => sons[n] = b).catch(() => { sons[n] = null; });
}
const tocarSom = n => { const b = sons[n]; if (!(b instanceof AudioBuffer)) return; const s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(); };
async function musica(n) {
  calarMusica(); const meu = fundoSom = {}; const b = await sons[n];
  if (fundoSom !== meu || !b) return;
  const s = ctx.createBufferSource(), v = ctx.createGain(); v.gain.value = .4; s.buffer = b; s.loop = true; s.loopEnd = Math.min(9.6, b.duration); s.connect(v).connect(ctx.destination); s.start(); meu.s = s;
}
function calarMusica() { try { fundoSom?.s?.stop(); } catch { } fundoSom = null; }

// ---------- microfone (só no "Fala, Kaleo!", só depois do toque) ----------
// 1º o reconhecimento de voz do navegador, que sabe qual palavra foi dita. Se ele não responde neste aparelho,
// o jogo ouve o microfone direto: percebe que a criança falou, sem saber o quê. Sem microfone, vira "fala e toca".
const Fala = window.SpeechRecognition || window.webkitSpeechRecognition;
const noIphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// No iPhone o reconhecimento não serve: trava no Brave e, no Safari, ouve uma vez e fica surdo (visto num iPhone 11). Lá é sempre o microfone direto.
let semMicrofone = false, falaRuim = !Fala || !!navigator.standalone || noIphone || Date.now() - guarda.ler('falaRuim', 0) < 7 * 864e5, falaBoa = guarda.ler('falaBoa', false), escuta = null, nadas = 0;
const sessao = tipo => { try { if (navigator.audioSession) navigator.audioSession.type = tipo; } catch { } };       // só o Safari tem
const ouvido = {
  nivel: 0,
  desistir(preso) { if (preso) semMicrofone = true; escuta?.abort(); nadas = 0; },
  tem: () => !semMicrofone && !!(Fala || navigator.mediaDevices?.getUserMedia),
  ouvir(captando, responder, serve) {
    calarMusica(); ouvido.nivel = 0; const meu = jogo;
    const fim = frases => {
      escuta = null; ouvido.nivel = 0; if (!mic) sessao('auto'); if (jogo !== meu) return;
      if (frases) nadas = 0; else if (++nadas >= 2) { nadas = 0; frases = true; }      // duas vezes sem ouvir: vale, a criança nunca fica presa
      ctx?.resume(); if (!mic) musica(jogo.musica); responder(frases);
    };
    const direto = () => porVolume(captando, r => { if (r && Fala && !noIphone && !falaBoa) guarda.por('falaRuim', Date.now()); fim(r); });     // deu certo assim: na próxima vez já começa assim
    if (falaRuim) return direto();
    porPalavra(captando, serve, (frases, erro) => {
      if (jogo !== meu || erro === 'desisti') return fim(null);
      if (frases) { if (!falaBoa) guarda.por('falaBoa', falaBoa = true); return fim(frases); }
      if (falaBoa && !nadas && (!erro || erro === 'no-speech')) return fim(null);       // já funcionou aqui: um silêncio só não basta para trocar
      if (!falaBoa) falaRuim = true;
      direto();
    });
  }
};
async function porPalavra(captando, serve, fim) {
  let f = null, acabou = false, frases = null, calou = 0, solto = null;
  const soltou = new Promise(r => { solto = r; });
  const parar = async erro => {
    if (acabou) return; acabou = true; clearTimeout(limite); clearTimeout(calou);
    if (f) { try { f.abort(); } catch { } await Promise.race([soltou, new Promise(r => setTimeout(r, 400))]); }      // o microfone precisa ser solto antes de a música voltar
    fim(frases, erro);
  };
  const limite = setTimeout(parar, falaBoa ? 9000 : 5500); escuta = { abort: () => parar('desisti') };
  sessao('play-and-record'); await Promise.race([ctx?.suspend(), new Promise(r => setTimeout(r, 400))]);       // com o som do jogo ligado, o iPhone fica surdo
  if (acabou) return;
  f = new Fala(); f.lang = 'pt-BR'; f.maxAlternatives = 5; f.interimResults = true;
  f.onstart = f.onaudiostart = () => { if (!acabou) captando(); };
  f.onspeechstart = () => { ouvido.nivel = .6; }; f.onspeechend = () => { ouvido.nivel = 0; };
  f.onresult = e => {
    if (acabou) return; const l = [...e.results].flatMap(r => [...r].map(a => a.transcript)).filter(x => x.trim());
    if (!l.length) return;                // o Android manda "final" vazio antes do resultado: seguir ouvindo
    frases = l; clearTimeout(calou);
    if (serve(l) || e.results[e.results.length - 1].isFinal) parar(); else calou = setTimeout(parar, 1500);      // o iPhone pode nunca mandar o "final"
  };
  f.onerror = e => parar(e.error); f.onend = () => { solto(); parar(); };
  try { f.start(); } catch { solto(); parar('start'); }
}// O microfone direto abre uma vez e fica aberto até sair do jogo, sem música. Ele tem um AudioContext só dele, criado depois
// de o microfone abrir: no iPhone, dividindo o contexto dos efeitos, ouvia a 1ª palavra e ficava surdo até recarregar a página.
let mic = null, abertas = 0, motores = 0;
const AUDIO = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } };
const diario = linha => { const l = guarda.ler('escutas', []); l.push(new Date().toTimeString().slice(0, 8) + ' ' + linha); guarda.por('escutas', l.slice(-12)); };     // aparece em microfone.html
const desligar = m => { clearInterval(m.tique); try { m.fonte.disconnect(); } catch { } m.ctx.close().catch(() => { }); };
function fecharMic() { if (!mic) return; const m = mic; mic = null; desligar(m); m.fluxo.getTracks().forEach(t => t.stop()); sessao('auto'); }
/** Liga um medidor novo no microfone aberto. */
async function ligarMotor(fluxo) {
  const c = new (window.AudioContext || window.webkitAudioContext)(); motores++;
  await Promise.race([c.resume(), new Promise(r => setTimeout(r, 600))]);
  const a = c.createAnalyser(), mudo = c.createGain(), fonte = c.createMediaStreamSource(fluxo), onda = new Float32Array(2048), sala = []; a.fftSize = 2048; mudo.gain.value = 0;
  fonte.connect(a); a.connect(mudo).connect(c.destination);       // o Safari só mede o que está ligado na saída
  const m = { fluxo, fonte, ctx: c, trilha: fluxo.getAudioTracks()[0], ouvinte: null, surdo: 0, tique: 0 }; let antes = -1;
  m.tique = setInterval(() => {
    a.getFloatTimeDomainData(onda); let s = 0; for (const v of onda) s += v * v; const forca = Math.sqrt(s / 2048);
    m.surdo = forca === 0 || c.currentTime === antes || c.state !== 'running' ? m.surdo + 50 : 0; antes = c.currentTime;       // microfone de verdade nunca dá zero redondo
    if (forca > 0) { sala.push(forca); if (sala.length > 60) sala.shift(); }
    const piso = sala.length > 8 ? [...sala].sort((p, q) => p - q)[Math.floor(sala.length * .15)] : .004;       // o silêncio dos últimos 3 s
    m.ouvinte?.(forca, Math.min(.03, Math.max(.006, piso * 2.5)), m.surdo);
  }, 50);
  return m;
}
async function abrirMic(ainda) {
  if (mic && mic.trilha.readyState === 'live' && !mic.trilha.muted && mic.surdo < 500) return mic;
  fecharMic(); sessao('play-and-record');
  const abrir = () => navigator.mediaDevices.getUserMedia(AUDIO);
  const fluxo = await abrir().catch(async e => { if (e.name === 'NotAllowedError') throw e; await new Promise(r => setTimeout(r, 700)); return abrir(); });
  abertas++; const m = ainda() ? await ligarMotor(fluxo) : null;
  if (!ainda()) { if (m) desligar(m); fluxo.getTracks().forEach(t => t.stop()); return null; }
  return mic = m;
}
async function porVolume(captando, fim) {
  const conta = { max: 0, consertos: 0 }; let acabou = false, tempo = 0, falou = 0, quieto = 0, consertando = false;
  const parar = (frases, porque) => {
    if (acabou) return; acabou = true; clearTimeout(preso); if (mic) mic.ouvinte = null;
    diario(`${porque}, ${(tempo / 1000).toFixed(1)}s, máx ${conta.max.toFixed(4)}, consertos ${conta.consertos}, motor ${mic ? mic.ctx.state + ' ' + mic.ctx.sampleRate : 'fechado'}`); fim(frases);
  };
  const preso = setTimeout(() => { semMicrofone = true; parar(null, 'PRESO'); }, 12000);
  escuta = { abort: () => parar(null, 'toque ou saída') };
  try { if (!await abrirMic(() => !acabou)) return; } catch (e) { semMicrofone = true; return parar(null, 'ERRO ' + e.name); }
  if (acabou) return; clearTimeout(preso); captando();
  const ouvinte = (forca, limiar, surdo) => {
    tempo += 50; conta.max = Math.max(conta.max, forca); ouvido.nivel = Math.min(1, forca / limiar * .25);
    if (tempo <= 100) return;             // o barulhinho do dedo na tela não conta
    if (forca > limiar) { falou += 50; quieto = 0; } else quieto += 50;
    if (falou >= 700 || (falou >= 150 && quieto >= 250)) return parar(true, 'ouviu'); if (quieto >= 1000) falou = 0;
    if (tempo > 9000) return parar(null, 'NÃO OUVIU');
    // surdo de vez, ou tempo demais sem nada: troca o motor; se não bastar, reabre o microfone
    if ((surdo >= 500 && conta.consertos < 3) || (!falou && tempo >= [2500, 5000][conta.consertos])) consertar(conta.consertos++ > 0);
  };
  const consertar = async tudo => {
    if (consertando) return; consertando = true; const velho = mic;
    try {
      if (tudo) { fecharMic(); await abrirMic(() => !acabou); }
      else { const novo = await ligarMotor(velho.fluxo); if (acabou || mic !== velho) desligar(novo); else { desligar(velho); mic = novo; } }
    } catch (e) { return parar(null, 'ERRO no conserto ' + e.name); }
    consertando = false; if (!acabou && mic) mic.ouvinte = ouvinte;
  };
  mic.ouvinte = ouvinte;
}
// ---------- jogos ----------
let jogo = null, quadro = 0, medidas = null; const figuras = {};
const x2 = tela.getContext('2d');
const carregar = src => figuras[src] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(figuras[src] = i); i.onerror = () => { delete figuras[src]; no(new Error(src)); }; i.src = src; });
const g = {
  larg: n => medidas[n][0], alt: n => medidas[n][1],
  fundo(n) { x2.drawImage(figuras[`jogos/img/fundo_${n}.jpg`], 0, 0, 1280, 720); },
  img(n, x, y, sx, sy, rot = 0, alfa = 1) {
    const f = figuras[`jogos/img/${n}.webp`], m = medidas[n]; if (!f || alfa <= 0 || sx <= 0 || sy <= 0) return;
    x2.save(); x2.globalAlpha = Math.min(1, alfa); x2.translate(x, y); if (rot) x2.rotate(rot * Math.PI / 180); x2.scale(sx, sy); x2.drawImage(f, -m[2], -m[3], m[0], m[1]); x2.restore();
  },
  circulo(x, y, r, cor, alfa = 1) { x2.globalAlpha = alfa; x2.fillStyle = cor; x2.beginPath(); x2.arc(x, y, r, 0, 7); x2.fill(); x2.globalAlpha = 1; },
  cortar(y) { x2.save(); x2.beginPath(); x2.rect(0, -200, 1280, y + 200); x2.clip(); }, soltar() { x2.restore(); }
};
let enq = { e: 1, x: 0, y: 0 };
function medir() {
  const l = tela.clientWidth, a = tela.clientHeight, d = Math.min(2, devicePixelRatio || 1), W = Math.round(l * d), H = Math.round(a * d);
  if (tela.width !== W || tela.height !== H) { tela.width = W; tela.height = H; }
  const e = Math.min(l / 1280, a / 720); enq = { e, x: (l - 1280 * e) / 2, y: (a - 720 * e) / 2 };
  x2.setTransform(1, 0, 0, 1, 0, 0); x2.clearRect(0, 0, W, H); x2.setTransform(e * d, 0, 0, e * d, enq.x * d, enq.y * d); x2.imageSmoothingQuality = 'high';
}
async function abrirJogo(id) {
  abrirPalco('jogo'); ligarSom(); $('aviso').textContent = 'Carregando…'; medir();
  const j = jogo = criar(id, tocarSom, ouvido); let pronto = false;
  try {
    medidas ??= await (await fetch('jogos/img.json')).json();
    palco.style.backgroundImage = `linear-gradient(#06123a66, #06123a66), url(jogos/img/fundo_${j.fundo}.jpg)`;
    await Promise.all([carregar(`jogos/img/fundo_${j.fundo}.jpg`), ...j.imagens.map(n => carregar(`jogos/img/${n}.webp`))]); pronto = true;
  } catch { if (jogo === j) $('aviso').textContent = 'Não deu para abrir o jogo. Confira a internet.'; }
  if (jogo !== j || !pronto) return;
  $('aviso').textContent = ''; j.comecar(); musica(j.musica);
  let antes = performance.now();
  const passo = agora => { if (jogo !== j) return; j.passar(Math.min(.06, Math.max(0, agora - antes) / 1000)); antes = agora; medir(); x2.save(); x2.beginPath(); x2.rect(0, 0, 1280, 720); x2.clip(); j.desenhar(g); x2.restore(); quadro = requestAnimationFrame(passo); };
  quadro = requestAnimationFrame(passo);
}
function pararJogo() { cancelAnimationFrame(quadro); jogo = null; calarMusica(); try { escuta?.abort(); } catch { } escuta = null; fecharMic(); }
tela.addEventListener('pointerdown', e => {
  if (!jogo || jogo.rodada === undefined) return; e.preventDefault(); ctx?.resume();
  const [x, y] = palco.classList.contains('girado') ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
  jogo.toque((x - enq.x) / enq.e, (y - enq.y) / enq.e);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (modo === 'video') video.pause(); escuta?.abort(); fecharMic(); ctx?.suspend(); } else if (modo === 'jogo') ctx?.resume(); });
document.addEventListener('contextmenu', e => e.preventDefault());

// ---------- instalar na tela inicial ----------
const instalado = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone, iphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let convite = null;
const convidar = texto => { if (instalado || guarda.ler('semConvite')) return; $('instalar').querySelector('p').textContent = texto; $('instalar-sim').hidden = !convite; $('instalar').hidden = false; };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); convite = e; convidar('Quer o app do Kaleo na tela inicial?'); });
if (iphone) convidar('Para ter o app no iPhone: no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.');
$('instalar-sim').onclick = () => { convite?.prompt(); $('instalar').hidden = true; };
$('instalar-nao').onclick = () => { guarda.por('semConvite', true); $('instalar').hidden = true; };

// ---------- começo ----------
if (history.state?.palco) history.replaceState(null, '');
fetch('dados.json', { cache: 'no-cache' }).then(r => r.json()).then(d => { eps = d.episodios; trailer = d.trailer; }).catch(() => { }).then(() => { if (!modo) mostrarEpisodios(); });
if (navigator.serviceWorker?.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!modo) location.reload(); }, { once: true });     // versão nova entra na hora
navigator.serviceWorker?.register('sw.js').catch(e => console.warn('sw', e.message));
if (['localhost', '127.0.0.1'].includes(location.hostname)) window.teste = { g, criar, LISTA, get jogo() { return jogo; }, semVoz: v => { semMicrofone = v; }, get voz() { return { semMicrofone, falaRuim, falaBoa, abertas, motores, aberto: !!mic }; } };
