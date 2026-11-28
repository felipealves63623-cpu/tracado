# Traçado

Simulador de corrida para celular, em um único arquivo HTML. Carros e cenários originais, física própria e corrida online entre amigos.

Jogue em: https://felipealves63623-cpu.github.io/tracado/

## O que tem

- 6 carros: cupê turbo, hatch de copa (tração dianteira), sedã de rali (integral), gran turismo, fórmula e caminhão.
- 5 pistas: Interlagos, Jacarepaguá (traçado antigo), Serra Verde (original), Spielberg e Norisring.
- Física de 4 rodas com relevo: transferência de peso, pneus (temperatura, pressão, desgaste), turbo, câmbio, ABS, controle de tração e pista molhada.
- Gráficos em WebGL 2: sombras, reflexos, chuva, fumaça, marcas de pneu, 4 climas e 5 câmeras.
- Volta rápida com carro fantasma e corrida com até 7 adversários.
- Online: sala por código ou convite, até 6 pessoas, com ou sem carros do computador.
- Garagem com acerto, ECU programável e dinamômetro para cada carro.

## Como jogar

Abra o endereço acima (ou o `index.html`) em um navegador com WebGL 2, de preferência com o celular deitado.

| Ação | Toque | Teclado |
| --- | --- | --- |
| Direção | arrastar o volante (ou botões) | setas ou A/D |
| Acelerar e frear | pedais deslizantes: mais alto, mais força | W/S ou setas |
| Marchas (câmbio manual) | ▲ ▼ | E/Q |
| Câmera, pausa, voltar à pista | botões no topo | C, P, R |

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
```

| Arquivo | Conteúdo |
| --- | --- |
| `src/dados.js` | traçados convertidos (gerado por `ferramentas/pistas.py`) |
| `src/track.js` | pistas, relevo e zebras |
| `src/cars.js` | fichas dos carros |
| `src/phys.js` | motor, ECU, pneus, carro e piloto automático |
| `src/gfx.js` | shaders e texturas |
| `src/models.js` | carros e cenário 3D |
| `src/render.js` | renderização |
| `src/audio.js` | som |
| `src/garage.js` | garagem e dinamômetro |
| `src/net.js` | modo online |
| `src/app.js` | telas, controles, corrida, câmeras e painel |
| `src/shell.html` | páginas e estilos |

## Créditos e licenças

- **Interlagos, Spielberg e Norisring:** [TUMFTM/racetrack-database](https://github.com/TUMFTM/racetrack-database), licença LGPL-3.0, com dados © colaboradores do [OpenStreetMap](https://www.openstreetmap.org/copyright). Os arquivos de origem e a licença estão em `dados/`; a versão convertida está em `src/dados.js`.
- **Jacarepaguá:** [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), licença MIT, © Tomislav Bacinger. Licença em `dados/`.
- O relevo e o cenário das pistas são aproximações feitas para o jogo. Nomes de pistas servem apenas para identificar o traçado; o jogo não tem ligação com os autódromos.
- Carros, anúncios, sons e texturas foram feitos para o jogo.
- As fontes em `fontes/` (Anton e Roboto) mantêm as licenças delas.
