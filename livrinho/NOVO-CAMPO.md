# Fazer o livrinho de outro campo

O código serve para qualquer campo; o que muda é a pasta `courses/<campo>/`. Copie `courses/guariroba/` com outro nome e troque os arquivos nesta ordem. Para gerar, use `COURSE=<campo>` antes de cada comando e mude o caminho em `web/tsconfig.json`.

| # | O que | Arquivo | Como |
|---|---|---|---|
| 1 | Identidade | `club.json` | Nome, título da capa, créditos, recorte do mapa geral, meridiano do fuso, jardas por pixel. |
| 2 | Cartão | `card.json` | Par, índice, rating, slope e jardas dos quatro tees. Foto do cartão sem dedo na frente; número coberto fica `null`, nunca estimado. |
| 3 | Foto aérea | `photo.png`, `photo.json` | De `livrinho/`: `python tiles.py 18 ../courses/<campo>/photo sul,oeste,norte,leste`. Lê `way.json` (contorno do campo no OSM) da mesma pasta. Confira os termos de uso da imagem. |
| 4 | Relevo de 1 m | `relief.npz` (`cm`, `box`) | É o que decide se dá para fazer quedas e desnível. Ver abaixo. |
| 5 | Greens e linhas de jogo | `lines.json` | Marcar na foto. Quem conhece o campo confirma qual green é de qual buraco. |
| 6 | Contornos | `trace.json` | `ferramentas/` abre a foto ampliada com grade de pixels. Green, fairway, água, riacho e caminho à mão; areia sai pela cor e só se confirma. |
| 7 | Emblema (opcional) | `emblem.txt` | `python ferramentas/logo.py logo.png` (ajustar o recorte). Emblema é marca do clube: pedir autorização. Sem o arquivo, o livro sai sem emblema. |
| 8 | Mapa do celular | `map.json` e `web/public/mapa/` | `python app.py` gera os dois a partir do resto. `python mapa.py` gera `course-map.json`, o mapa do campo inteiro que serve de menu. |

Depois: `python pagina.py 8 1 13` para testar três buracos e `python pagina.py` para os 18. As fontes Inter e Spectral (Google Fonts) ficam em `livrinho/fonts/`.

## De onde tirar os dados de um campo que ninguém aqui conhece
1. **OpenStreetMap:** buscar `golf=hole|green|tee|bunker|fairway|water_hazard` dentro do contorno. Varia de completo a só o contorno. Licença ODbL: citar a fonte.
2. **Cartão:** site do clube, foto ou, nos EUA, OpenGolfAPI (não testada).
3. **Foto aérea** para o que o mapa não tiver. **Relevo de 1 m** decide se há página de quedas.
4. **Apps de golfe só para conferir distâncias.** Não copiar o mapa deles: os termos costumam proibir.
5. **Quem joga lá** passa uns 20 minutos em `python ferramentas/marcar.py` (tees, pedras, drop areas). O texto que a página devolve entra em `trace.json`.

## O que confere sozinho
- `pagina.py` para se o buraco medido ficar a 40 jardas ou mais do cartão. É o melhor sinal de green trocado ou tee errado.
- Se uma marca de areia não tiver contorno na foto, `campo.py` para.

## Relevo
- O Guariroba usa o MDT 2023 do IGC-SP, de 1 m, folha `f23_mdt_b7` (Instituto Geográfico e Cartográfico de SP). Campo em outra folha ou estado: procurar primeiro o levantamento a laser do estado ou da prefeitura.
- Sem malha de 1 m não faça o mapa de quedas. Dado de satélite de 30 m tem um ponto por green. O resto do livrinho funciona, mas hoje o código exige o arquivo.
- `utm()` usa o fuso de `utm_meridian` em `club.json` (Guariroba: −45, 23S). A fórmula é a do hemisfério sul.
- `yards_per_pixel` vale para a latitude do campo. Recalcular: `yd((0, 0), (1, 0))` em `holes.py`.

## Lições do primeiro
- Pedra, arbusto e árvore pequena parecem iguais na foto. Perguntar a quem joga lá.
- Riacho estreito aparece melhor no relevo (`ferramentas/sulcos.py`) do que na foto, mas sulco não é prova de água: confirmar.
- Mancha escura oval pode ser arbusto, não lago (aconteceu entre o 4 e o 6). `ferramentas/lagos.py` testa cada lago no relevo: água é plana.
- Tee que não aparece na foto é calculado pelo cartão e sai tracejado.

