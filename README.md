# Revoada

Jogo de cartas para 2 a 6 pessoas, cada uma no seu celular, sem cadastro.

**Jogar:** https://ostei-ship-it.github.io/Revoada/

1. Uma pessoa escreve o nome, toca em **Criar sala** e envia o convite.
2. As outras abrem o link, escrevem o nome e entram.
3. Quando todos estiverem na lista, quem criou a sala toca em **Começar**.

Também dá para treinar com robôs.

Nome, arte e textos são originais; a mecânica de esvaziar a mão é inspirada no Odin, da Helvetiq.
As partidas passam por servidores MQTT públicos e gratuitos (HiveMQ e EMQX), cifradas com uma chave
tirada do código da sala. `mqtt.min.js` é a biblioteca mqtt.js 5.10.1 (licença MIT, em `mqtt.LICENSE.md`).
