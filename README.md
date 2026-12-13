# Golf Yardage Book e GPS

Dois apps de golfe para um campo só, feitos para usar no celular sem internet:

- **GPS:** mapa do buraco, distância até frente, meio e fundo do green, obstáculos à frente, score seu e de quem você marca, handicap (WHS), stableford e cartão em imagem.
- **Yardage Book:** o livro de bolso dos 18 buracos, para imprimir (PDF e folhas A3 para a gráfica) e para folhear na tela.

O primeiro campo é o Guariroba Golf Club (SP). Projeto pessoal, **sem vínculo com o clube**.

![Mapa do buraco 13](web/public/mapa/13.webp)

## O que é genérico e o que é do Guariroba

| Pasta | Genérico | Do Guariroba |
|---|---|---|
| `web/` | App de GPS e score: tela, regras de handicap, modo offline | `web/public/mapa/*.webp` (gerado) |
| `shared/` | Cartão, marcador, envio e tela de instalar, usados nos dois apps | |
| `livrinho/` | Desenho das páginas, imposição para gráfica, livro na tela | |
| `livrinho/ferramentas/` | Achar areia, água e sulcos; marcar tees com quem joga no campo | |
| `courses/guariroba/` | | Nome, cartão, traçado, linhas de jogo e mapa em números |

Há uma parte que é do Brasil, não do clube: os passos para lançar o cartão na Confederação (`shared/cartao.js`) e a tabela da Federação Paulista usada nos testes.

Para fazer outro campo: [livrinho/NOVO-CAMPO.md](livrinho/NOVO-CAMPO.md).

## Rodar o GPS

```
cd web
npm ci
npm test
npm run dev
```

GPS e modo offline exigem HTTPS ou `localhost`. `npm run build` gera um site estático; `deploy/serve.py <pasta> [porta]` serve com os cabeçalhos certos.

## Gerar o livro

Python 3.12+, Chrome, e `pip install numpy scipy shapely contourpy pillow pymupdf playwright`. Faltam aqui, de propósito, arquivos que não são nossos para redistribuir:

- `courses/guariroba/photo.png`: imagem aérea (Esri World Imagery), baixada por `livrinho/tiles.py`;
- `courses/guariroba/relief.npz`: relevo de 1 m, voo de 2023, do Instituto Geográfico e Cartográfico de SP;
- `livrinho/fonts/`: Inter e Spectral, do Google Fonts;
- o emblema do clube, que é marca dele. Os ícones daqui são neutros.

```
cd livrinho
python pagina.py      # o livro em PDF
python grafica.py     # folhas A3 para a gráfica
python mapa.py        # mapa do campo inteiro, menu dos dois apps
python tela.py        # o livro na tela
python app.py         # mapas do GPS
```

## Cuidados

- Distâncias tiradas de foto aérea e do cartão de 2020. Não foram conferidas no campo.
- O GPS mostra só distância. O livro traz desnível e quedas do green: em competição, confira a regra 4.3a e a regra local antes de usar.
- Nomes, scores e e-mail ficam só no aparelho de quem usa. O servidor (`deploy/serve.py`) conta aberturas e downloads e, se a Cloudflare informar, a cidade aproximada; não guarda endereço nem identificador.

## Licença

O código é [MIT](LICENSE): use e adapte, mantendo o crédito. A licença **não** cobre:

- o nome e o emblema do Guariroba Golf Club, que são do clube;
- os dados e mapas do campo (`courses/guariroba/`, `web/public/mapa/`), sujeitos aos termos das fontes abaixo.

## Fontes

Para outro campo, procure nelas os dados do seu e leia os termos de cada uma.

| Dado | Fonte |
|---|---|
| Contorno, greens, bancas | [OpenStreetMap](https://www.openstreetmap.org/copyright); para buscar um campo, [overpass turbo](https://overpass-turbo.eu/) |
| Imagem aérea | [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) |
| Relevo de 1 m | [IGC-SP](https://www.igc.sp.gov.br/), só no estado de São Paulo |
| Cartão | O próprio clube |

Para outros estados e países, a lista está em [livrinho/FONTES.md](livrinho/FONTES.md), quase toda ainda sem teste.

Contorno do campo: © OpenStreetMap contributors (ODbL).
