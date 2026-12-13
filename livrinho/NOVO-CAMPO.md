# Fazer o livrinho de outro campo

O código serve para qualquer campo; o que muda é a pasta `courses/<campo>/`. Para gerar, use `COURSE=<campo>` antes de cada comando e mude o caminho em `web/tsconfig.json`.

## O que perguntar antes de começar
1. Qual é o campo e em que cidade?
2. Tem foto do cartão, frente e verso, sem dedo cobrindo? De que ano?
3. São 18 buracos? Houve obra ou mudança recente?
4. De quais tees se quer o livro? (cabem 4 tees na página)
5. Quais são as duas cores do clube? Uma escura e uma viva; pode ser o site ou o logo.
6. GPS, livro impresso ou os dois?
7. Quem joga lá e pode dar 20 minutos?
8. É uso pessoal ou vai distribuir? Emblema pede autorização do clube; foto aérea tem termos de uso.

As respostas de 1 a 3, mais uma olhada na foto aérea e no relevo, dizem se o campo é viável.

## A ordem
Depois de cada passo, `python conferir.py`. ERRO impede o livro de sair; PERGUNTE vai para quem joga lá.

| # | O que | Arquivo | Como |
|---|---|---|---|
| 1 | Identidade e cores | `club.json` | Copie o do Guariroba. `colors`: `dark`, `accent`, `small` (o `accent` mais escuro, para número pequeno), `paper` e `names` (como o livro chama as duas cores). `tees`: nome, chave no cartão e cor. `books`: de quais tees há livro; o primeiro é o tee de base. `map_box`, `menu_bottom`, `cover_origin`, `back_origin` e `totals` são opcionais: apague. |
| 2 | Cartão | `card.json` | Par, índice, rating, slope e jardas. Número coberto fica `null`, nunca estimado. Vem antes do desenho porque confere todo o resto. |
| 3 | Foto aérea | `photo.png`, `photo.json` | De `livrinho/`: `python tiles.py 18 ../courses/<campo>/photo sul,oeste,norte,leste`. Lê `way.json` (contorno do campo no OSM) da mesma pasta. Confira os termos de uso da imagem. |
| 4 | Relevo de 1 m (opcional) | `relief.npz` (`cm`, `box`) | Sem ele o livro sai sem quedas, curvas e desnível. Ver abaixo. |
| 5 | Greens e linhas de jogo | `lines.json` | Marcar na foto. |
| 6 | Contornos | `trace.json` | `ferramentas/regioes.py` e `greens.py` abrem a foto ampliada com grade de pixels. Green, fairway, água, riacho e caminho à mão; areia sai pela cor (`areia.py`) e só se confirma. |
| 7 | Quem joga lá | `trace.json` | Responde aos PERGUNTE do `conferir.py` e marca o resto em `python ferramentas/marcar.py`. |
| 8 | Emblema (opcional) | `emblem.txt` | `python ferramentas/logo.py logo.png [esquerda topo direita base]`. Sem o arquivo, o livro sai sem emblema. |
| 9 | Três buracos | | `python pagina.py 8 1 13`, escolhendo um par 3, um 4 e um 5. |
| 10 | Livro e telas | | `python pagina.py`, `grafica.py`, `tela.py`, uma vez por tee. |
| 11 | GPS | `map.json`, `course-map.json`, `web/public/` | `python app.py`, `mapa.py` e `icone_gps.py`. |
| 12 | Uma volta com o GPS | | Só depois, a gráfica. |

As fontes Inter e Spectral (Google Fonts) ficam em `livrinho/fonts/`.

## Perguntas para quem joga lá, com o primeiro desenho na mão
- A ordem dos buracos está certa? Qual green é de qual buraco?
- Onde ficam os tees que não aparecem na foto?
- Há pedra, drop area, água escondida ou fora de limite que não aparece?
- Onde ficam a sede, o quiosque e os banheiros? Um pino no mapa resolve.

## De onde tirar os dados de um campo que ninguém aqui conhece
1. **OpenStreetMap:** buscar `golf=hole|green|tee|bunker|fairway|water_hazard` dentro do contorno. Varia de completo a só o contorno. Licença ODbL: citar a fonte.
2. **Cartão:** site do clube, foto ou, nos EUA, OpenGolfAPI (não testada).
3. **Foto aérea** para o que o mapa não tiver. **Relevo de 1 m** decide se há página de quedas.
4. **Apps de golfe só para conferir distâncias.** Não copiar o mapa deles: os termos costumam proibir.

## O que confere sozinho (`conferir.py`)
- **Cores:** contraste de cada par; se o número pequeno não dá leitura, sugere um tom.
- **Cartão:** somas, índice de 1 a 18, slope e rating possíveis, ordem dos tees.
- **Traçado:** cada tee a até 25 jardas do cartão; greens que, trocados, também bateriam com o cartão; green na água ou de tamanho estranho.
- **Sede e quiosque:** o ícone e o nome não podem cobrir green nem tee. Se cobrirem, ponha em `places` mais dois números: onde desenhar o ícone, ligado ao ponto por uma linha.
- O GPS não compila se os mapas de `web/public/mapa` forem de outro campo, e os dois scripts de publicação recusam `COURSE`: publicam no endereço do campo padrão.

## O que ainda é só do primeiro campo
- 18 buracos: campo de 9 não funciona.
- Endereço de publicação: cada campo novo precisa do seu.
- `web/public/` guarda os mapas e ícones de um campo por vez.

## Relevo
- O Guariroba usa o MDT 2023 do IGC-SP, de 1 m, folha `f23_mdt_b7` (Instituto Geográfico e Cartográfico de SP). Campo em outra folha ou estado: ver [FONTES.md](FONTES.md), que lista outros estados e países (não testados).
- Dado de satélite de 30 m não serve: tem um ponto por green.
- A malha tem de estar em UTM, no fuso do campo. O fuso, o hemisfério e as jardas por pixel são calculados pela foto.

## Lições do primeiro
- Pedra, arbusto e árvore pequena parecem iguais na foto. Perguntar a quem joga lá.
- Riacho estreito aparece melhor no relevo (`ferramentas/sulcos.py`) do que na foto, mas sulco não é prova de água: confirmar.
- Mancha escura oval pode ser arbusto, não lago (aconteceu entre o 4 e o 6). `ferramentas/lagos.py` testa cada lago no relevo: água é plana.
- Tee que não aparece na foto é calculado pelo cartão e sai tracejado.
