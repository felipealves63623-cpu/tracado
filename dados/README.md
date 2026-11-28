# Dados de origem dos traçados

| Arquivo | Pista | Origem | Licença |
| --- | --- | --- | --- |
| `SaoPaulo.csv` | Interlagos | TUMFTM/racetrack-database, commit `e59595d`, com dados do OpenStreetMap | LGPL-3.0 |
| `Spielberg.csv` | Spielberg | idem | LGPL-3.0 |
| `Norisring.csv` | Norisring | idem | LGPL-3.0 |
| `Monza.csv`, `Spa.csv`, `Silverstone.csv`, `Nuerburgring.csv`, `BrandsHatch.csv`, `Montreal.csv`, `Zandvoort.csv` | pistas de mesmo nome | idem | LGPL-3.0 |
| `br-1977.geojson` | Jacarepaguá | bacinger/f1-circuits, commit `fda4a2f`, © Tomislav Bacinger | MIT |

Os arquivos não foram alterados. `ferramentas/pistas.py` reduz o número de pontos e grava `src/dados.js`.

Os coeficientes de pneu em `src/phys.js` partem dos arquivos `.tir` do Project Chrono (commit `8f15dbc`), licença BSD-3-Clause em `LICENSE-Chrono-BSD3.txt`.

A LGPL-3.0 está em `LICENSE-LGPL-3.0.txt` e completa a GPL-3.0, em `LICENSE-GPL-3.0.txt`. A licença MIT está em `LICENSE-f1-circuits-MIT.md`.
