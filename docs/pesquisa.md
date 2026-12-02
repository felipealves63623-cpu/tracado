# Pesquisa: gráficos, carros e física

Levantamento feito em 27 de novembro de 2026 para evoluir o Traçado. Não é uma lista completa. Confira a licença na página de cada projeto antes de usar.

## O que entrou no jogo

| Fonte | O que foi usado | Licença |
| --- | --- | --- |
| Project Chrono (`projectchrono/chrono`) | formato Pacejka 2002 e coeficientes de pneu dos arquivos `.tir` (carro de passeio, utilitário e caminhão) | BSD-3-Clause |
| TUMFTM `racetrack-database` | 7 traçados novos (a base tem 25) | LGPL-3.0 |
| Poly Haven | texturas e céus que você baixou | CC0 |
| SolidCraft (`tangency-labs/solidcraft`) | usado como alvo: abre STEP, IGES, 3MF, STL, OBJ, glTF e `.sc` | MIT ou Apache-2.0 |

## Bibliotecas de gráficos

| Biblioteca | Licença | Observação |
| --- | --- | --- |
| Three.js (`mrdoob/three.js`) | MIT | a mais popular; tem WebGPU |
| Babylon.js (`BabylonJS/Babylon.js`) | Apache-2.0 | motor completo; tem WebGPU |
| PlayCanvas (`playcanvas/engine`) | MIT | leve, boa em celular; tem WebGPU |

Nenhuma foi colocada no jogo. Ele tem renderizador próprio em um único arquivo, e trocar de motor significaria reescrever a parte gráfica. Se um dia o jogo virar um projeto com modelos 3D detalhados, Three.js ou Babylon.js passam a valer a pena.

## Bibliotecas de física

| Biblioteca | Observação |
| --- | --- |
| Rapier (`dimforge/rapier`) | roda em WebAssembly; tem controlador de veículo por raios |
| JoltPhysics.js (`jrouwe/JoltPhysics.js`) | porta do motor Jolt; licença MIT |
| Ammo.js (`kripken/ammo.js`) | porta do Bullet |
| cannon-es (`pmndrs/cannon-es`) | licença MIT; parece sem manutenção |

São motores de corpos rígidos: ajudam em colisões, mas o modelo de pneu, motor e suspensão de um simulador continua por conta do jogo. Por isso a física própria foi mantida e melhorada.

## Referências de dinâmica de veículo

- Project Chrono: modelos de pneu e veículos completos.
- CommonRoad vehicle models: modelos de veículo para pesquisa (licença não conferida).
- `BrianN92/Pacejka-tire-model`: implementação da fórmula de Pacejka (licença não conferida).
- TUMFTM `Open-Car-Dynamics`: simulação de dinâmica de carro de corrida (licença não conferida).

## Modelos de carro e texturas livres

| Pacote | Licença | Observação |
| --- | --- | --- |
| Kenney Car Kit | CC0 | mais de 40 modelos em OBJ, FBX e glTF, estilo simples |
| Quaternius LowPoly Cars | CC0 | estilo simples |
| rgsdev Free Low Poly Vehicles Pack | CC0 | estilo simples |
| Poly Haven | CC0 | texturas, céus HDR e modelos |
| ambientCG | CC0 | texturas e materiais |

Os pacotes de carros são mais simples que os modelos que o jogo já gera, então não entraram.

## Simuladores abertos

Speed Dreams e TORCS têm código GPL e artes sob a Free Art License. Nada deles foi copiado.

## O que não entra

Carros, pistas, texturas, sons e dados do Assetto Corsa, mods de terceiros e cópias de carros reais ficam de fora.

## Arrancada (levantamento de 2 de dezembro de 2026)

- Distâncias usadas no Brasil: 201 m (1/8 de milha) e 402 m (1/4 de milha); a CBA também prevê 804 m. Fontes: normas de arrancada da CBA (2024 a 2026, `cba.org.br`), lidas só pelos trechos de busca.
- Largada: pré-estágio e estágio acesos nas duas faixas; árvore Pro (três amarelas juntas e verde 0,4 s depois) ou Sportsman (amarelas em sequência; no jogo 0,5 s entre elas, como na NHRA). Sair antes do verde acende a vermelha e perde a disputa.
- Tempo de reação: do verde até o carro sair do feixe de estágio. O tempo da pista começa nessa saída; parciais de 60 pés (18,288 m), 201 m e 402 m, com velocidade na chegada. Vence quem cruza a chegada primeiro (reação + tempo).
- Mata-mata com chave de 8 a partir dos tempos de classificação.
- Não foi encontrada nenhuma prova brasileira chamada "Armagedom"/"Armageddon"; o modo segue o formato geral acima.

## Gráficos (mesma data)

- Filament (Google): pintura com GGX, Fresnel-Schlick e camada de verniz (clear coat); EnvBRDF analítico para celular.
- ACES (aproximação de Narkowicz) e cuidados de precisão em GPUs de celular.
- O Poly Haven não estava acessível desta vez; as melhorias foram feitas nos shaders, sem novas fotos.
