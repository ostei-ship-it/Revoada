// Regras da Revoada, sem nada de tela ou rede. Carta = cor * 9 + (número - 1), de 0 a 53.
const Regras = (() => {
  const num = c => c % 9 + 1, cor = c => Math.floor(c / 9);
  const combina = cs => cs.length > 0 &&
    (cs.every(c => num(c) === num(cs[0])) || cs.every(c => cor(c) === cor(cs[0])));
  // Os números viram algarismos, do maior para o menor: 3 e 6 valem 63.
  const valor = cs => +cs.map(num).sort((a, b) => b - a).join('');

  // Devolve '' se a jogada vale, ou o motivo de não valer.
  function erro(e, cs) {
    const mao = e.maos[e.vez];
    if (!cs.length) return 'Escolha uma ou mais cartas.';
    if (new Set(cs).size !== cs.length || !cs.every(c => mao.includes(c))) return 'Carta fora da mão.';
    if (!combina(cs)) return 'As cartas precisam ter a mesma cor ou o mesmo número.';
    const n = e.mesa.length;
    if (!n) return cs.length === 1 || cs.length === mao.length ? '' : 'Quem abre joga só uma carta.';
    if (cs.length !== n && cs.length !== n + 1) return `Jogue ${n} ou ${n + 1} cartas.`;
    return valor(cs) > valor(e.mesa) ? '' : `Precisa valer mais que ${valor(e.mesa)}.`;
  }

  function embaralha(a, sorte = Math.random) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(sorte() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function distribui(e, sorte) {
    const b = embaralha([...Array(54).keys()], sorte);
    e.maos = {};
    e.ordem.forEach((j, i) => e.maos[j.id] = b.slice(i * 9, i * 9 + 9));
    e.mesa = []; e.dono = null; e.passes = 0; e.fase = 'jogo';
    return e;
  }
  function nova(jogadores, limite, v = 1, sorte) {
    const ordem = embaralha(jogadores.map(({id, nome}) => ({id, nome})), sorte);
    const e = {v, ordem, limite, rodada: 1, vez: ordem[0].id, pontos: {}, ganhos: {}, aviso: null};
    ordem.forEach(j => e.pontos[j.id] = 0);
    return distribui(e, sorte);
  }
  const copia = e => JSON.parse(JSON.stringify(e));
  const proximo = e => e.ordem[(e.ordem.findIndex(j => j.id === e.vez) + 1) % e.ordem.length].id;

  // pega: carta da jogada anterior que vai para a mão (obrigatória se havia mesa e sobrou mão).
  function joga(e, cs, pega) {
    const m = erro(e, cs);
    if (m) throw Error(m);
    e = copia(e); e.v++;
    const eu = e.vez, mao = e.maos[eu].filter(c => !cs.includes(c));
    const levou = mao.length && e.mesa.length ? pega : null;
    if (levou !== null) {
      if (!e.mesa.includes(levou)) throw Error('Escolha a carta que vai para a sua mão.');
      mao.push(levou);
    }
    e.maos[eu] = mao; e.mesa = cs.slice().sort((a, b) => num(b) - num(a)); e.dono = eu; e.passes = 0;
    e.aviso = {tipo: 'jogou', quem: eu, n: cs.length, levou};
    if (mao.length) { e.vez = proximo(e); return e; }
    e.ganhos = {};
    e.ordem.forEach(j => e.pontos[j.id] += e.ganhos[j.id] = e.maos[j.id].length);
    e.fase = Object.values(e.pontos).some(p => p >= e.limite) ? 'fim' : 'rodada';
    return e;
  }
  function passa(e) {
    if (!e.mesa.length) throw Error('Quem abre não pode passar.');
    e = copia(e); e.v++; e.passes++;
    const eu = e.vez;
    e.vez = proximo(e);
    e.aviso = {tipo: 'passou', quem: eu};
    if (e.passes >= e.ordem.length - 1) {
      e.vez = e.dono; e.mesa = []; e.dono = null; e.passes = 0;
      e.aviso = {tipo: 'limpou', quem: e.vez};
    }
    return e;
  }
  function rodada(e, sorte) {
    e = copia(e); e.v++; e.rodada++; e.vez = e.dono; e.aviso = null;
    return distribui(e, sorte);
  }

  // Robô: experimenta todas as jogadas e fica com a que deixa a mão mais curta e mais "combinada".
  function robo(e) {
    const mao = e.maos[e.vez], opcoes = [];
    for (let b = 1; b < 1 << mao.length; b++) {
      const cs = mao.filter((_, i) => b >> i & 1);
      if (erro(e, cs)) continue;
      const resto = mao.filter(c => !cs.includes(c));
      if (!resto.length) return joga(e, cs, null);
      for (const p of e.mesa.length ? e.mesa : [null]) {
        const m = p === null ? resto : [...resto, p];
        let nota = m.length * 3 + valor(cs) / 10 ** cs.length;
        for (let k = 0; k < 6; k++) nota -= m.filter(c => cor(c) === k).length ** 2 / 3;
        for (let k = 1; k < 10; k++) nota -= m.filter(c => num(c) === k).length ** 2 / 3;
        opcoes.push([nota, cs, p]);
      }
    }
    if (!opcoes.length) return passa(e);
    opcoes.sort((a, b) => a[0] - b[0]);
    return joga(e, opcoes[0][1], opcoes[0][2]);
  }
  return {num, cor, combina, valor, erro, nova, joga, passa, rodada, robo};
})();
if (typeof module !== 'undefined') module.exports = Regras;
