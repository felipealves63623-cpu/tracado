# PQP Pisa no Freio Zé

<img src="icons/icon-192.png" alt="Ícone do jogo" width="96">

Simulador de corrida para celular, em um único arquivo HTML. Carros e cenários originais, física própria e corrida online entre amigos.

Jogue em: https://felipealves63623-cpu.github.io/tracado/

## Instalar no iPhone

1. Abra o endereço do jogo no **Safari**.
2. Toque no botão **Compartilhar** (quadrado com a seta; em algumas versões fica dentro do menu ••• ).
3. Escolha **Adicionar à Tela de Início**. Se aparecer a opção de abrir como app da web, deixe ligada.
4. Confira o nome **PQP Pisa no Freio Zé** e toque em **Adicionar**.

O jogo abre em tela cheia, com o ícone próprio e sem as barras do navegador. O iPhone corta nomes compridos embaixo do ícone. O app da Tela de Início guarda os dados separados do Safari, então o progresso salvo no navegador pode não aparecer nele. É preciso internet para abrir.

No Android (Chrome): menu ⋮ e **Instalar app** ou **Adicionar à tela inicial**.

Os arquivos de instalação são `manifest.json`, `apple-touch-icon.png`, `favicon.ico` e a pasta `icons/` (1024, 512, 192, 180, versões com máscara e favicons). Para redesenhar: `python3 ferramentas/icone.py` e depois `python3 build.py`.

## Biblioteca de assets

Catálogo de carros, peças, pistas, texturas, céus, efeitos e sons pesquisados para o jogo: https://felipealves63623-cpu.github.io/tracado/biblioteca/

Os arquivos baixados ficam no ramo [`biblioteca`](https://github.com/felipealves63623-cpu/tracado/tree/biblioteca) (cada um com origem e licença). Nenhum deles foi integrado ao jogo.

## O que tem

- Carreira com 10 campeonatos, prêmio em dinheiro, compra de carros, conserto de batidas e 11 conquistas.
- 9 carros: cupê turbo, hatch de copa, hatch e sedã turbo no estilo dos anos 90, sedã de rali, sedã de rali dos anos 90 levantado (Lince 2.2T: tração traseira, 2.2 turbo e pneu misto 245/75 R16), gran turismo, fórmula e caminhão.
- 14 pistas: Interlagos, Jacarepaguá (traçado antigo), Serra Verde (original), Spielberg, Norisring, Monza, Spa, Silverstone, Nürburgring GP, Brands Hatch, Montreal, Zandvoort e duas de rali misto com trechos de terra e de asfalto (Serra da Canastra e Estrada Real, traçados originais).
- Piso de terra: pneus de pista perdem cerca de um terço da aderência; o pneu misto do Lince quase não perde, mas agarra menos no asfalto.
- Física de 4 rodas com relevo: pneu no formato Pacejka 2002 (carga e esforço combinado), 4 compostos, combustível, desgaste, temperatura dos freios, danos, vácuo, turbo, câmbio, ABS, controle de tração e de estabilidade.
- Parada nos boxes para trocar pneus, abastecer e consertar.
- Gráficos em WebGL 2: sombras, reflexos, chuva, corrida à noite com faróis e postes, desfoque de velocidade, fumaça, marcas de pneu, 5 climas e 5 câmeras.
- Replay com câmeras de TV e modo foto.
- Volta rápida com carro fantasma e corrida com até 7 adversários.
- **Arrancada** em reta de duas faixas (201 m ou 402 m): burnout com trava de linha para aquecer os pneus, estágio automático, árvore Pro (amarelas juntas, verde 0,4 s depois) ou Sportsman (amarelas em sequência a cada 0,5 s), largada com 2-step, luz vermelha se queimar, desclassificação ao cruzar a linha central, tempo de reação, parciais de 18 m (60 pés), 100 m, 201 m e 402 m com velocidade final. Racha 1 contra 1 ou mata-mata de 8 (quartas, semi e final) com prêmio na carreira; as outras disputas da chave rodam com a mesma física.
- **Freio de mão** (trava as rodas traseiras e pisa a embreagem nos carros de tração traseira) e física de drift: o esterço cresce com o ângulo de deriva para permitir contraesterço, e a aerodinâmica muda com o carro de lado.
- **Aerodinâmica**: arrasto e pressão por eixo com a asa, perda de pressão e mais arrasto com o carro de lado, efeito solo com o carro baixo, pressão que muda com o mergulho da frente, vácuo e força lateral do ar que alinha o carro.
- **Aba de desenvolvedor** (menu ou pausa → Física): massa, distribuição de peso, altura do centro de gravidade, inércia, aderência geral, dianteira e traseira, aderência depois do limite, tração, resposta do pneu, potência, freio, freio de mão, blocante, esterço, molas, amortecedores, arrasto, downforce, equilíbrio aerodinâmico e efeito solo. Pré-ajustes (drift, arrancada, grip, pesado, leve), copiar e colar ajustes e telemetria ao vivo. Vale só para o seu carro e nunca no online.
- Online: sala por código ou convite, até 6 pessoas, com ou sem carros do computador.
- Garagem com acerto, ECU programável e dinamômetro para cada carro.

## Versão para PC com volante e force feedback

Para jogar com volante (testado no projeto para o Logitech G920) e sentir o force feedback, use a versão de PC para Windows 10/11. No navegador o volante também funciona, mas sem força: o navegador não manda force feedback para volantes.

1. Instale o **Logitech G HUB** e ligue o volante.
2. Baixe o instalador em [Releases](https://github.com/felipealves63623-cpu/tracado/releases) (`PQP-Pisa-no-Freio-Ze-Setup-….exe`) ou o `.zip` portátil (é só extrair e abrir `PQP-Pisa-no-Freio-Ze.exe`).
3. O programa não tem assinatura digital, então o Windows pode mostrar "O Windows protegeu o computador": toque em **Mais informações** e **Executar assim mesmo**.
4. No jogo: **Opções e ajudas → Volante → Calibrar volante** e siga os passos (volante, acelerador, freio, embreagem, borboletas, câmera, pausa e câmbio H; os opcionais podem ser pulados).
5. Ajuste o giro (o mesmo configurado no G HUB e quanto girar para esterçar tudo), a força geral, o peso da direção e o tremor de zebra e terra. Se o volante puxar para o lado errado, ligue **Inverter força**.

O force feedback vem da física do jogo: peso da direção pelo torque de alinhamento dos pneus dianteiros (fica leve quando a frente escorrega), tremor em zebra, terra, grama e brita, e trancos nas batidas. `F11` alterna a tela cheia. O progresso da versão de PC fica separado do salvo no navegador.

Como gerar: `pc/build.sh` (instalador e zip; no Linux sem Wine use `ALVOS=zip pc/build.sh`). O GitHub Actions (`.github/workflows/pc.yml`) gera e publica tudo ao enviar uma tag `pc-v*`. O volante é lido por `pc/volante/volante.c` (DirectInput), que o programa (`pc/main.js`) roda em segundo plano.

## Como jogar

Abra o endereço acima (ou o `index.html`) em um navegador com WebGL 2, de preferência com o celular deitado.

| Ação | Toque | Teclado |
| --- | --- | --- |
| Direção | arrastar o volante, botões ou **giroscópio** (o celular vira o volante) | setas ou A/D |
| Freio de mão | botão FREIO DE MÃO | espaço ou H |
| Acelerar e frear | pedais deslizantes (mais alto, mais força) ou toque = 100%. No giroscópio o freio fica no lado esquerdo da tela e o acelerador no direito | W/S ou setas |
| Marchas (câmbio manual) | ▲ ▼ | E/Q |
| Câmera, pausa, voltar à pista | botões no topo | C, P, R |
| Boxes (escolhe o pneu; para na próxima passagem pela linha) | botão Boxes | B |

No modo giroscópio, segure o celular deitado como um volante. O centro é ajustado sozinho na largada; para recentralizar use **Pausa → Centralizar volante** ou **Opções → Centralizar agora**. No iPhone o Safari pede permissão de movimento na primeira vez.

### Online com amigos

1. Toque em **Online com amigos**, escreva um apelido e crie a sala.
2. Envie o convite (ou o código de 5 caracteres).
3. Quem criou escolhe pista, clima, voltas e carros do computador, e dá a largada.

As mensagens passam por um servidor MQTT público e gratuito (EMQX ou HiveMQ). Ele é de terceiros: pode ficar fora do ar e, por ser público, outras pessoas podem conseguir ler as mensagens (apelidos, carros e posições). Não escreva dados pessoais. Quem criou a sala precisa ficar com o jogo aberto.

## Como alterar

Edite os arquivos em `src/` e gere o jogo de novo:

```sh
python3 build.py
node testes/fisica.js              # todos os carros e pistas
node testes/fisica.js onca serra   # um carro em uma pista
node ferramentas/exportar3d.js 3d quati,gaviao   # carros em OBJ, STL e GLB
```

A pasta `3d/` traz o Quati S e o Gavião GT para abrir no SolidCraft ou em outro programa 3D (veja `3d/LEIA-ME.txt`). O levantamento de bibliotecas e arquivos de referência está em `docs/pesquisa.md`.

| Arquivo | Conteúdo |
| --- | --- |
| `src/dados.js` | traçados convertidos (gerado por `ferramentas/pistas.py`) |
| `src/track.js` | pistas, relevo e zebras |
| `src/cars.js` | fichas dos carros |
| `src/phys.js` | motor, ECU, pneus, carro e piloto automático |
| `src/gfx.js` | shaders e texturas |
| `arte/` | fotos já reduzidas, embutidas no jogo pelo `build.py` (gerado por `ferramentas/arte.py`) |
| `src/models.js` | carros e cenário 3D |
| `src/render.js` | renderização |
| `src/audio.js` | som |
| `src/garage.js` | garagem e dinamômetro |
| `src/net.js` | modo online |
| `src/carreira.js` | campeonatos, prêmios e conquistas |
| `src/app.js` | telas, controles, corrida, câmeras, replay e painel |
| `src/shell.html` | páginas e estilos |

## Créditos e licenças

- **Interlagos, Spielberg, Norisring, Monza, Spa, Silverstone, Nürburgring, Brands Hatch, Montreal e Zandvoort:** [TUMFTM/racetrack-database](https://github.com/TUMFTM/racetrack-database), licença LGPL-3.0, com dados © colaboradores do [OpenStreetMap](https://www.openstreetmap.org/copyright). Os arquivos de origem e a licença estão em `dados/`; a versão convertida está em `src/dados.js`.
- **Pneu:** o formato das curvas e os coeficientes de carga e esforço combinado partem dos arquivos de pneu do [Project Chrono](https://github.com/projectchrono/chrono) (BSD-3-Clause, © 2016 Project Chrono Development Team), calibrados para cada carro do jogo. Licença em `dados/LICENSE-Chrono-BSD3.txt`.
- **Jacarepaguá:** [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), licença MIT, © Tomislav Bacinger. Licença em `dados/`.
- O relevo e o cenário das pistas são aproximações feitas para o jogo. Nomes de pistas servem apenas para identificar o traçado; o jogo não tem ligação com os autódromos.
- **Fotos de asfalto, grama, concreto e dos céus (Meio-dia, Nublado e Chuva):** [Poly Haven](https://polyhaven.com), licença CC0: `asphalt_02`, `rocky_terrain_02`, `granular_concrete`, `kloofendal_48d_partly_cloudy` e `overcast_soil`. Foram tratadas e reduzidas por `ferramentas/arte.py`; o resultado está em `arte/`.
- Carros, anúncios, sons e as demais texturas foram feitos para o jogo.
- As fontes em `fontes/` (Anton e Roboto) mantêm as licenças delas.
