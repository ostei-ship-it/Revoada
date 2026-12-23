// Sala entre celulares, sem servidor próprio. Cada mensagem fica "retida" em servidores MQTT
// públicos e gratuitos, então quem bloqueia a tela ou perde o sinal recebe o estado atual ao voltar.
// Tudo vai cifrado com uma chave tirada do código da sala.
const SERVIDORES = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
async function abreSala(codigo, {recebe, situacao}) {
  const hash = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  const chave = await crypto.subtle.importKey('raw', await hash('revoada-chave:' + codigo), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const base = 'revoada/' + [...new Uint8Array(await hash('revoada-sala:' + codigo))].slice(0, 12)
    .map(b => b.toString(16).padStart(2, '0')).join('') + '/';
  const teste = new URLSearchParams(location.search).get('servidor');
  const clientes = (teste ? [teste] : SERVIDORES).map(url => {
    const c = mqtt.connect(url, {reconnectPeriod: 2500, connectTimeout: 10000, keepalive: 25, queueQoSZero: false});
    const muda = () => situacao(clientes.some(x => x.connected));
    c.on('connect', () => { c.subscribe(base + '#', {qos: 1}); setTimeout(muda); });
    c.on('close', () => setTimeout(muda));
    c.on('error', () => {});
    c.on('message', async (topico, dados) => {
      if (!dados.length) return;
      try {
        const claro = await crypto.subtle.decrypt({name: 'AES-GCM', iv: dados.slice(0, 12)}, chave, dados.slice(12));
        recebe(topico.slice(base.length), JSON.parse(new TextDecoder().decode(claro)));
      } catch { /* mensagem de estranhos ou corrompida */ }
    });
    return c;
  });
  // O celular corta a conexão de quem vai para outro app, às vezes sem avisar. Na volta, abre uma nova.
  let saiu = 0, fechada = false;
  const volta = () => {
    if (document.hidden) { saiu = Date.now(); return; }
    if (!saiu || Date.now() - saiu < 3000) return;
    saiu = 0;
    clientes.forEach(c => c.end(true, () => fechada || c.reconnect()));
  };
  const restaura = e => { if (e.persisted) { saiu = 1; volta(); } };
  document.addEventListener('visibilitychange', volta);
  addEventListener('pageshow', restaura);
  return {
    async envia(topico, obj) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cifrado = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, chave, new TextEncoder().encode(JSON.stringify(obj))));
      const tudo = new Uint8Array(12 + cifrado.length);
      tudo.set(iv); tudo.set(cifrado, 12);
      clientes.forEach(c => c.connected && c.publish(base + topico, mqttBytes(tudo), {qos: 1, retain: true}));
    },
    fecha() { fechada = true; removeEventListener('pageshow', restaura); document.removeEventListener('visibilitychange', volta); clientes.forEach(c => c.end(true)); }
  };
}
// A versão de navegador do mqtt.js traz o próprio Buffer.
const mqttBytes = u => (mqtt.Buffer || window.Buffer || {from: x => x}).from(u);
