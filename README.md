# Traçado

Simulador de corrida para celular, em um único arquivo HTML. Carro (Onça RS) e pista (Autódromo Serra Verde) originais.

## O que tem

- Gráficos 3D em WebGL 2: sombras, reflexos, fumaça, marcas de pneu, 3 climas e 5 câmeras.
- Física de 4 rodas: transferência de peso, temperatura dos pneus, turbo, câmbio, ABS e controle de tração.
- Volta rápida com carro fantasma e corrida contra 5 adversários.
- Garagem com acerto do carro, ECU programável e dinamômetro.

## Como jogar

Abra o `index.html` em um navegador com WebGL 2, de preferência com o celular deitado.

| Ação | Toque | Teclado |
| --- | --- | --- |
| Direção | arrastar o volante | setas ou A/D |
| Acelerar e frear | pedais | W/S ou setas |
| Marchas (câmbio manual) | ▲ ▼ | E/Q |
| Câmera, pausa, voltar à pista | botões no topo | C, P, R |

## Como alterar

Edite os arquivos em `src/` e gere o jogo de novo:

```sh
python3 build.py
node testes/fisica.js
```

| Arquivo | Conteúdo |
| --- | --- |
| `src/track.js` | traçado da pista |
| `src/phys.js` | motor, ECU, pneus e carro |
| `src/gfx.js` | shaders e texturas |
| `src/models.js` | carro e cenário 3D |
| `src/render.js` | renderização |
| `src/audio.js` | som |
| `src/garage.js` | garagem e dinamômetro |
| `src/app.js` | controles, corrida, câmeras e painel |
| `src/shell.html` | telas e estilos |

As fontes em `fontes/` (Anton e Roboto) mantêm as licenças delas.
