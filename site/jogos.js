// Os 6 jogos do Kaleo para o toque. Mesmas regras e desenhos do app da TV: sem tempo, sem jeito de perder, 5 estrelas e festa.
// Aqui a criança toca direto no desenho; não há seta de escolha, só uma dica quando ela fica parada.

const CORES = ['vermelho', 'azul', 'amarelo', 'verde', 'roxo'], TINTAS = ['#E8402F', '#3FA0E8', '#FFCB3D', '#5DB075', '#A66BD1'];
const RODADAS = 5, sin = Math.sin, abs = Math.abs, sorte = n => Math.floor(Math.random() * n);
const lim = v => Math.max(0, Math.min(1, v)), suave = v => (v = lim(v), v * v * (3 - 2 * v)), mistura = (a, b, u) => a + (b - a) * u;
const mola = v => (v = lim(v) - 1, 1 + 2.7 * v ** 3 + 1.7 * v ** 2), treme = v => v < 0 || v > 1 ? 0 : sin(v * Math.PI * 6) * (1 - v);
const sorteio = (l, n) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = sorte(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n); };

export const LISTA = [
  { id: 'baloes', nome: 'Estoura Balão', ensina: 'Contar de 1 a 5' }, { id: 'sombra', nome: 'De Quem é a Sombra?', ensina: 'Formas' },
  { id: 'meias', nome: 'O Par da Meia', ensina: 'Cores' }, { id: 'esconde', nome: 'Esconde-Esconde', ensina: 'Atenção e memória' },
  { id: 'banda', nome: 'A Banda', ensina: 'Música e ritmo' }, { id: 'quebra', nome: 'Quebra-Cabeça', ensina: 'Montar e encaixar' }];

class Jogo {
  musica = 'tema';
  constructor(som) { this.som = som; this.t = 0; this.agenda = []; this.soltos = []; }
  get imagens() { return [...this.desenhos, 'seta', 'coracao', 'estrela_p', 'estrela_v', 'oba', 'kaleo_feliz', 'pretinho_feliz', 'geraldo_feliz', 'daphne_feliz']; }
  comecar() { this.rodada = 0; this.festa = false; this.estrelaEm = -9; this.soltos = []; this.nova(); }
  nova() { this.agenda = []; this.ocupado = false; this.tr = 0; this.parado = 0; this.montar(); }
  toque(x, y) {
    this.parado = 0;
    if (this.festa) { if (this.t - this.festaEm > 2.5) this.comecar(); else this.confete(3); return; }
    if (!this.ocupado) this.tocar(x, y);
  }
  mover() { }
  soltar() { }
  passar(dt) {
    this.t += dt; this.tr += dt; this.parado += dt;
    for (const d of [...this.agenda]) if (this.t >= d.em && this.agenda.includes(d)) { this.agenda.splice(this.agenda.indexOf(d), 1); d.faz(); }
    for (const s of this.soltos) { s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.soltos = this.soltos.filter(s => this.t - s.nasc <= s.vida);
    if (this.festa && this.t - this.festaEm < 5 && Math.random() < dt * 14) this.confete(1);
  }
  desenhar(g) {
    g.fundo(this.fundo);
    if (this.festa) this.turma(g); else this.cena(g);
    for (const s of this.soltos) {
      const v = (this.t - s.nasc) / s.vida, a = Math.min(1, (1 - v) * 3);
      if (s.img) g.img(s.img, s.x, s.y, s.tam, s.tam, s.giro * (this.t - s.nasc), a); else g.circulo(s.x, s.y, s.tam, s.cor, a);
    }
    for (let i = 0; i < RODADAS; i++) {
      const acesa = i < this.rodada, k = .85 * (acesa && i === this.rodada - 1 ? 1 + .9 * (1 - lim((this.t - this.estrelaEm) / .5)) : 1);
      g.img(acesa ? 'estrela_p' : 'estrela_v', 524 + i * 58, 58, k, k, 0, acesa ? 1 : .8);
    }
  }
  depois(s, faz) { this.agenda.push({ em: this.t + s, faz }); }
  acertou(pausa) {
    this.ocupado = true; this.rodada++; this.estrelaEm = this.t;
    this.depois(pausa, () => {
      if (this.rodada < RODADAS) return this.nova();
      this.festa = true; this.festaEm = this.t; this.ocupado = false; this.som('festa'); this.confete(40);
    });
  }
  solto(img, x, y, vida, o) { this.soltos.push({ img, x, y, vida, nasc: this.t, vx: 0, vy: 0, g: 0, tam: 1, giro: 0, ...o }); }
  coracoes(x, y, n) { for (let i = 0; i < n; i++) this.solto('coracao', x + (i - (n - 1) / 2) * 46, y, 1.2 + Math.random() * .4, { vy: -150 - Math.random() * 90, vx: (Math.random() - .5) * 50, tam: .35 + Math.random() * .25 }); }
  estilhacos(x, y, cor, n) { for (let i = 0; i < n; i++) { const a = Math.PI * 2 * i / n, v = 190 + Math.random() * 170; this.solto(null, x, y, .55 + Math.random() * .3, { vx: Math.cos(a) * v, vy: sin(a) * v - 60, g: 500, tam: 6 + Math.random() * 7, cor: TINTAS[cor] }); } }
  confete(n) { for (let i = 0; i < n; i++) this.solto(null, Math.random() * 1280, -20 - Math.random() * (n > 5 ? 200 : 20), 5, { vy: 130 + Math.random() * 130, vx: (Math.random() - .5) * 80, tam: 7 + Math.random() * 8, cor: TINTAS[sorte(5)] }); }
  turma(g) {
    const u = this.t - this.festaEm, k = 1.15 * mola(u / .5);
    [['daphne_feliz', 155], ['kaleo_feliz', 446], ['geraldo_feliz', 722], ['pretinho_feliz', 1076]].forEach(([q, x], i) => { const p = abs(sin(u * 5 + i * .8)); g.img(q, x, 670 - 46 * p, .9, .9 - .05 * (1 - p)); });
    g.img('oba', 640, 290, k, k, sin(u * 3) * 3);
  }
  /** Seta pulando em cima da resposta, só depois de 6 s sem tocar. */
  dica(g, x, y, rot = 0) { if (this.parado > 6 && !this.ocupado) { const k = .95 + .2 * sin(this.t * 8); g.img('seta', x, y - (rot ? -1 : 1) * 9 * abs(sin(this.t * 4)), k, k, rot); } }
  /** O desenho mais perto do dedo, com folga para dedo pequeno. */
  perto(x, y, l, folga) { let m = -1, d = folga; l.forEach((p, i) => { if (!p) return; const q = Math.hypot(p[0] - x, p[1] - y); if (q < d) { d = q; m = i; } }); return m; }
}

/** Contar: cada balão estourado vira o próximo número. */
class Baloes extends Jogo {
  fundo = 'ceu'; desenhos = ['kaleo', ...CORES.map(c => 'balao_' + c), 'n1', 'n2', 'n3', 'n4', 'n5'];
  montar() { this.n = Math.min(5, this.rodada + 1); this.conta = 0; this.fim = 0; this.b = sorteio([0, 1, 2, 3, 4], this.n).map(cor => ({ cor, foi: 0, num: 0 })); }
  x(i) { return 640 + (i - (this.n - 1) / 2) * (this.n > 4 ? 218 : 240); }
  y(i) { return 400 + (i % 2) * 34 + 12 * sin(this.t * 1.6 + i * 1.3) + 500 * (1 - suave(this.tr / .9 - i * .08)); }
  tocar(x, y) {
    const i = this.perto(x, y, this.b.map((b, i) => !b.num && [this.x(i), this.y(i) - 170]), 190); if (i < 0) return;
    const b = this.b[i]; b.foi = this.t; b.num = ++this.conta;
    this.som('pop'); this.som('conta' + this.conta); this.estilhacos(this.x(i), this.y(i) - 190, b.cor, 14);
    if (this.conta < this.n) return;
    this.fim = this.t; this.depois(.75, () => { this.som('certo'); this.coracoes(640, 190, 5); }); this.acertou(3);
  }
  cena(g) {
    const t = this.t, ok = this.fim > 0 && t - this.fim > .7, p = ok ? abs(sin((t - this.fim) * 6)) : 0;
    g.img(ok ? 'kaleo_feliz' : 'kaleo', 640, 706 - 36 * p, .85, .85);
    this.b.forEach((b, i) => {
      if (!b.num) return g.img('balao_' + CORES[b.cor], this.x(i), this.y(i), 1, 1, 3 * sin(t * 1.3 + i));
      const k = mola((t - b.foi) / .35) * (ok ? .62 + .1 * sin(t * 7 + i) : .62); g.img('n' + b.num, this.x(i), 330 + (i % 2) * 34, k, k);
    });
    const i = this.b.findIndex(b => !b.num); if (i >= 0) this.dica(g, this.x(i), this.y(i) - 285);
  }
}

/** Formas: de quem é a sombra no muro? */
class Sombra extends Jogo {
  static T = ['kaleo', 'pretinho', 'geraldo_frente', 'daphne', 'sapo', 'flor', 'balao_vermelho', 'meia_azul', 'sol', 'estrela', 'bola'];
  fundo = 'muro'; desenhos = Sombra.T.flatMap(s => [s, 'sombra_' + s]); certo = '';
  montar() {
    const antes = this.certo, facil = this.rodada < 2;
    do { this.op = sorteio(facil ? Sombra.T.slice(0, 5) : Sombra.T, facil ? 2 : 3); this.certo = this.op[sorte(this.op.length)]; } while (this.certo === antes || (this.op.includes('sol') && this.op.includes('bola')));
    this.fora = this.op.map(() => false); this.foi = 0; this.erro = -1; this.errou = -9;
  }
  x(i) { return 640 + (i - (this.op.length - 1) / 2) * 350; }
  tam(g, s, alt) { return Math.min(alt / g.alt(s), alt * 1.25 / g.larg(s)); }
  tocar(x, y) {
    const i = this.perto(x, y, this.op.map((_, i) => !this.fora[i] && [this.x(i), 575]), 210); if (i < 0) return;
    if (this.op[i] === this.certo) { this.foi = this.t; this.som('pula'); this.depois(.55, () => { this.som('certo'); this.coracoes(640, 130, 5); }); this.acertou(2.9); }
    else { this.som('nao'); this.erro = i; this.errou = this.t; this.fora[i] = true; }
  }
  cena(g) {
    const t = this.t, ks = this.tam(g, 'sombra_' + this.certo, 270), u = this.foi ? suave((t - this.foi) / .5) : 0, e = mola(this.tr / .4);
    if (u < 1) g.img('sombra_' + this.certo, 640, 372, ks * e, ks * e, this.foi ? 0 : 2.2 * sin(t * 2.4));
    this.op.forEach((s, i) => {
      const k = this.tam(g, s, 225), x = this.x(i) + (i === this.erro ? 16 * treme((t - this.errou) / .6) : 0);
      if (this.foi && s === this.certo) { const p = u >= 1 ? abs(sin((t - this.foi) * 6)) : 0, z = mistura(k, ks, u); return g.img(s, mistura(x, 640, u), mistura(688, 372, u) - 90 * sin(u * Math.PI) - 18 * p, z, z); }
      const z = k * (this.fora[i] || this.ocupado ? 1 : 1 + .015 * sin(t * 3 + i)); g.img(s, x, 688, z, z, 0, this.foi ? .5 : this.fora[i] ? .35 : 1);
      if (s === this.certo) this.dica(g, x, 688 - g.alt(s) * k - 6);
    });
  }
}

/** Cores: qual do varal é o par da meia de baixo? */
class Meias extends Jogo {
  fundo = 'varal'; desenhos = ['pregador', ...CORES.flatMap(c => ['meia_' + c, 'meia_' + c + '_feliz', 'cor_' + c])]; certa = -1;
  montar() {
    const n = this.rodada < 2 ? 2 : 3, antes = this.certa;
    do { this.op = sorteio([0, 1, 2, 3, 4], n); this.certa = this.op[sorte(n)]; } while (this.certa === antes);
    this.fora = this.op.map(() => false); this.foi = 0; this.erro = -1; this.errou = -9;
  }
  x(i) { return 640 + (i - (this.op.length - 1) / 2) * 330; }
  corda(x) { const q = (x - 640) / 680; return 133 - 46 * q * q; }
  tocar(x, y) {
    const i = this.perto(x, y, this.op.map((_, i) => !this.fora[i] && [this.x(i) + 25, this.corda(this.x(i)) + 120]), 185); if (i < 0) return;
    if (this.op[i] === this.certa) { this.foi = this.t; this.sel = i; this.som('pula'); this.depois(.6, () => { this.som('certo'); this.coracoes(640, 290, 5); }); this.acertou(3.1); }
    else { this.som('nao'); this.erro = i; this.errou = this.t; this.fora[i] = true; }
  }
  cena(g) {
    const t = this.t, c = 'meia_' + CORES[this.certa], f = this.foi, u = f ? suave((t - f) / .6) : 0, p = u >= 1 ? abs(sin((t - f) * 6)) : 0, cara = c + (u >= 1 ? '_feliz' : '');
    this.op.forEach((o, i) => {
      const x = this.x(i), y = this.corda(x) + 208, r = 3 * sin(t * 1.8 + i) + (i === this.erro ? 12 * treme((t - this.errou) / .6) : 0), a = this.fora[i] ? .4 : 1;
      if (!(f && o === this.certa)) g.img('meia_' + CORES[o], x, y, 1.05, 1.05, r, f ? a * (1 - u) : a);
      g.img('pregador', x, this.corda(x) + 26, 1, 1);
      if (o === this.certa) this.dica(g, x + 10, y + 40, 180);
    });
    g.img(cara, mistura(610, 480, u), 694 - 30 * p, 1.12, 1.12, u >= 1 ? 5 * sin((t - f) * 6) : 0);
    if (!f) return;
    const x = this.x(this.sel), k = 1 + .12 * u; g.img(cara, mistura(x, 760, u), mistura(this.corda(x) + 208, 694, u) - 30 * p, k, k, u >= 1 ? -5 * sin((t - f) * 6) : 0);
    if (u >= 1) { const z = 1.1 * mola((t - f - .6) / .35); g.img('cor_' + CORES[this.certa], 640, 400, z, z); }
  }
}

/** Atenção e memória: um amigo se esconde; o lugar nunca repete em seguida e o meio aparece uma vez só. */
class Esconde extends Jogo {
  static A = ['pretinho_frente', 'geraldo_frente', 'daphne_frente', 'sapo'];
  fundo = 'quintal'; desenhos = ['caixa', 'arbusto', 'cesto', ...Esconde.A, 'achei', 'sapo_feliz'];
  montar() {
    if (!this.rodada) do { this.roteiro = sorteio([0, 0, 1, 2, 2], 5); } while (this.roteiro.some((v, i, l) => i && v === l[i - 1]));
    this.quem = sorteio(Esconde.A.filter(a => a !== this.quem), 1)[0]; this.lugar = sorteio(['caixa', 'arbusto', 'cesto'], 3); this.onde = this.roteiro[this.rodada];
    this.fora = [false, false, false]; this.foi = 0; this.erro = -1; this.errou = -9; this.some = this.rodada < 3 ? 2.3 : 0;
    if (this.some) { this.ocupado = true; this.depois(.9, () => this.som('pula')); this.depois(this.some, () => { this.ocupado = false; this.parado = 0; }); }
  }
  x(i) { return 640 + (i - 1) * 390; }
  tocar(x, y) {
    const i = this.perto(x, y, [0, 1, 2].map(i => !this.fora[i] && [this.x(i), 530]), 215); if (i < 0) return;
    if (i === this.onde) { this.foi = this.t; this.som('achei'); this.depois(.3, () => this.coracoes(this.x(i), 330, 5)); this.acertou(2.9); }
    else { this.som('nao'); this.erro = i; this.errou = this.t; this.fora[i] = true; }
  }
  espia() { const q = this.tr - this.some, ciclo = this.erro >= 0 || this.parado > 5 ? 1.7 : 2.6; if (q < .5) return 0; const f = (q - .5) % ciclo; return f < 1.1 ? sin(f / 1.1 * Math.PI) : 0; }
  cena(g) {
    const t = this.t, q = this.quem, alt = q === 'sapo' ? 150 : 215, k = alt / g.alt(q), cavado = 462 + alt, X = this.x(this.onde);
    const atras = (x, y) => { g.cortar(580); g.img(q, x, y, k, k); g.soltar(); };
    const um = i => g.img(this.lugar[i], this.x(i) + (i === this.erro ? 14 * treme((t - this.errou) / .6) : 0), 640, 1, 1, 0, this.fora[i] ? .5 : 1), moveis = () => [0, 1, 2].forEach(um);
    if (!this.foi) {
      if (this.tr < this.some) {
        const a = k * suave(this.tr / .4), p = suave((this.tr - .9) / .8), y = mistura(700, cavado, p) - 330 * sin(p * Math.PI);
        if (p < .5) { moveis(); return g.img(q, mistura(640, X, p), y - 14 * abs(sin(this.tr * 8)) * (1 - p), a, a); }
        atras(mistura(640, X, p), y);
      } else atras(X, cavado - 92 * this.espia());
    }
    moveis();
    if (!this.foi) return this.parado > 9 && this.dica(g, X, 330);
    const v = t - this.foi, u = suave(v / .45), y = mistura(cavado, 690, u) - 260 * sin(u * Math.PI);
    if (u < .4) { atras(X, y); um(this.onde); } else g.img(q === 'sapo' ? 'sapo_feliz' : q, X, y - 24 * (u >= 1 ? abs(sin(v * 6)) : 0), k * 1.1, k * 1.1);
    if (v > .25) { const z = 1.1 * mola((v - .25) / .35); g.img('achei', 640, 250, z, z, -4); }
  }
}

/** Música livre: cada amigo é um instrumento; 12 toques valem uma estrela. */
class Banda extends Jogo {
  static N = [1, 3, 4, 5, 4, 6, 5, 3, 4, 2, 3, 1];
  fundo = 'palco'; musica = 'base'; desenhos = ['daphne', 'pretinho', 'geraldo', 'sapo', 'sapo_feliz', 'kaleo_tambor', 'kaleo_toca', 'xilofone', 'maraca', 'nota']; q = [-9, -9, -9, -9, -9]; xilo = 0;
  montar() { this.toques = 0; }
  tocar(x, y) {
    const b = this.perto(x, y, [[660, 200], [250, 430], [1040, 440], [640, 645], [640, 445]], 230); if (b < 0) return;
    this.q[b] = this.t; this.som(['xilo' + Banda.N[this.xilo % 12], 'latido', 'chocalho', 'sapo', 'tambor'][b]); if (!b) this.xilo++;
    const [nx, ny] = [[700, 110], [330, 330], [1090, 330], [760, 610], [640, 330]][b]; this.solto('nota', nx, ny, 1.1, { tam: .7 + Math.random() * .4, vx: (Math.random() - .5) * 90, vy: -120 });
    if (++this.toques >= 12) { this.toques = 0; const ultima = this.rodada + 1 >= RODADAS; this.acertou(ultima ? 1 : 0); if (!ultima) this.ocupado = false; }
  }
  cena(g) {
    const t = this.t, f = b => 1 - lim((t - this.q[b]) / .33), r = .015 * sin(t * Math.PI / .3);
    const m = (b, a, z, x, y, k) => g.img(f(b) > 0 ? z : a, x, y - 34 * sin(f(b) * Math.PI), k * (1 - r), k * (1 + r));
    m(0, 'daphne', 'daphne_feliz', 620, 298, .78); g.img('xilofone', 735, 312, .72, .72);
    m(1, 'pretinho', 'pretinho_feliz', 250, 545, 1); m(2, 'geraldo', 'geraldo_feliz', 1010, 545, .92); g.img('maraca', 1150, 540, .9, .9, 26 * sin(f(2) * 18) * f(2));
    m(4, 'kaleo_tambor', 'kaleo_toca', 640, 548, .92); m(3, 'sapo', 'sapo_feliz', 640, 712, .72);
    if (this.parado > 6) { const [x, y] = [[620, 90], [270, 260], [1000, 270], [640, 580], [640, 290]][Math.floor(t / 1.6) % 5]; this.dica(g, x, y); }
  }
}

/** Quebra-cabeça com as cenas dos episódios: arrastar a peça até o lugar. Também dá para tocar na peça e depois no lugar. */
class Quebra extends Jogo {
  static F = [[2, 1], [3, 1], [2, 2], [2, 2], [2, 2]];
  static CENAS = ['01', '02', '07', '08', '09', '10', '11', '13', '14', '17', '19', '21', '22'];      // cenas em que toda peça tem algum desenho
  static Q = { x: 56, y: 150, w: 768, h: 432 };
  fundo = 'ceu'; desenhos = []; leva = -5; pega = -1; arrasta = false;
  extras = sorteio(Quebra.CENAS, 10).map(n => `capas/${n}.jpg`);
  comecar() { this.leva = (this.leva + 5) % 10; super.comecar(); }
  montar() {
    const [c, l] = Quebra.F[this.rodada], n = c * l, col = n === 2 ? 1 : 2, lin = Math.ceil(n / col), lugar = sorteio([...Array(n).keys()], n), q = Quebra.Q;
    this.c = c; this.l = l; this.cena_ = this.extras[this.leva + this.rodada]; this.pw = q.w / c; this.ph = q.h / l; this.pega = -1; this.arrasta = false; this.pronto = 0;
    this.menor = Math.min(1, .88 * 392 / col / this.pw, .88 * 500 / lin / this.ph);
    this.p = lugar.map((v, i) => { const x = 860 + 392 / col * (v % col + .5), y = 116 + 500 / lin * (Math.floor(v / col) + .5); return { c: i % c, l: Math.floor(i / c), bx: x, by: y, x, y: y + 40, k: .1, dentro: false }; });
  }
  casa(p) { return [Quebra.Q.x + (p.c + .5) * this.pw, Quebra.Q.y + (p.l + .5) * this.ph]; }
  noQuadro(x, y) { const q = Quebra.Q; return x > q.x - 30 && x < q.x + q.w + 20 && y > q.y - 30 && y < q.y + q.h + 30; }
  tocar(x, y) {
    if (this.pega >= 0 && this.noQuadro(x, y)) return this.colocar(x, y);
    const i = this.perto(x, y, this.p.map(p => !p.dentro && [p.bx, p.by]), 170); if (i < 0) return;
    this.pega = i; this.arrasta = true; this.de = [x, y]; this.andou = false; this.som('move');
  }
  mover(x, y) {
    if (!this.arrasta) return; this.parado = 0;
    if (Math.hypot(x - this.de[0], y - this.de[1]) > 24) this.andou = true;
    if (this.andou) { const p = this.p[this.pega]; p.x = x; p.y = y; }
  }
  soltar() { if (!this.arrasta) return; this.arrasta = false; const p = this.p[this.pega]; if (this.andou) this.colocar(p.x, p.y); }      // sem arrastar, a peça fica escolhida
  serve(p, x, y) { const [cx, cy] = this.casa(p); return abs(x - cx) < Math.max(100, this.pw * .55) && abs(y - cy) < Math.max(100, this.ph * .55); }
  colocar(x, y) {
    const p = this.p[this.pega]; this.pega = -1; this.arrasta = false;
    if (!this.serve(p, x, y)) { if (this.noQuadro(x, y)) this.som('nao'); return; }
    p.dentro = true; [p.x, p.y] = this.casa(p); p.k = 1.08; this.som('pop'); this.estilhacos(p.x, p.y, sorte(5), 8);
    if (this.p.every(p => p.dentro)) { this.pronto = this.t; this.depois(.4, () => { this.som('certo'); this.coracoes(440, 200, 6); }); this.acertou(3.2); }
  }
  passar(dt) {
    super.passar(dt); if (this.festa) return; const u = 1 - Math.exp(-dt * 13);
    this.p.forEach((p, i) => {
      const mao = this.arrasta && this.andou && i === this.pega, [x, y] = p.dentro ? this.casa(p) : [p.bx, p.by];
      if (!mao) { p.x = mistura(p.x, x, u); p.y = mistura(p.y, y, u); }
      p.k = mistura(p.k, p.dentro || mao ? 1 : this.menor * (i === this.pega ? 1.12 + .03 * sin(this.t * 8) : 1), u);
    });
  }
  peca(g, p, x, y, k, alfa = 1, borda = 5) {
    const w = this.pw * k, h = this.ph * k;
    if (borda) g.ret(x - w / 2 - borda, y - h / 2 - borda, w + 2 * borda, h + 2 * borda, '#FFFFFF', alfa, 10);
    g.parte(this.cena_, p.c / this.c, p.l / this.l, 1 / this.c, 1 / this.l, x - w / 2, y - h / 2, w, h, alfa);
  }
  cena(g) {
    const q = Quebra.Q, t = this.t, v = this.pronto ? t - this.pronto : 0, mao = this.pega >= 0 ? this.p[this.pega] : null;
    g.ret(q.x - 14, q.y - 14, q.w + 28, q.h + 28, '#FFFFFF', 1, 22);
    if (v > .35) {
      const z = 1 + .025 * abs(sin(v * 5)); g.parte(this.cena_, 0, 0, 1, 1, q.x + q.w / 2 * (1 - z), q.y + q.h / 2 * (1 - z), q.w * z, q.h * z);
      const e = mola((v - .35) / .4); return g.img('kaleo_feliz', 1056, 660 - 40 * abs(sin(v * 6)), 1.1 * e, 1.1 * e);
    }
    g.parte(this.cena_, 0, 0, 1, 1, q.x, q.y, q.w, q.h, .3);
    for (let i = 1; i < this.c; i++) g.ret(q.x + i * this.pw - 2, q.y, 4, q.h, '#FFFFFF', .9); for (let i = 1; i < this.l; i++) g.ret(q.x, q.y + i * this.ph - 2, q.w, 4, '#FFFFFF', .9);
    if (mao && this.arrasta && this.serve(mao, mao.x, mao.y)) { const [x, y] = this.casa(mao); g.ret(x - this.pw / 2, y - this.ph / 2, this.pw, this.ph, '#FFCB3D', .65); }
    for (const p of this.p) if (p.dentro) this.peca(g, p, p.x, p.y, p.k, 1, 0);
    g.ret(852, 108, 408, 516, '#FFFFFF', .45, 26);
    for (const p of this.p) if (!p.dentro && p !== mao) this.peca(g, p, p.x, p.y, p.k);
    if (mao) this.peca(g, mao, mao.x, mao.y, mao.k, 1, 8);
    if (this.parado > 6 && !this.ocupado) {      // dica: a peça mostra o caminho
      const p = mao || this.p.find(p => !p.dentro), f = (this.parado - 6) % 2.6, w = suave(f / 1.5), [x, y] = this.casa(p); this.peca(g, p, mistura(p.bx, x, w), mistura(p.by, y, w), mistura(this.menor, 1, w), .6 * Math.min(1, f * 4, (2.6 - f) * 3));
    }
  }
}
const CLASSES = { baloes: Baloes, sombra: Sombra, meias: Meias, esconde: Esconde, banda: Banda, quebra: Quebra };
export const criar = (id, som) => new CLASSES[id](som);
