# Fontes de dados para outros campos

Só a do estado de São Paulo foi usada de verdade (no Guariroba). **As outras não foram testadas:** em 13/12/2026 conferimos que o endereço abre e o que a fonte diz da resolução, sem baixar nada. "A confirmar" é o que não achamos escrito numa página oficial. Antes de usar, leia a licença de cada uma.

## O que serve

- **Até 1 m:** dá para desenhar curvas, desnível e quedas do green.
- **2 a 5 m:** serve para o desnível do buraco e as curvas. Para as quedas do green, é pouco ponto: deixe a página de quedas de fora.
- **30 m (SRTM, Copernicus, ANADEM, MDE-Ar):** não serve, tem um ponto por green.

Procure o modelo do **terreno** (MDT, DTM, MNT), não o da superfície (MDS, DSM, MNS), que inclui árvores e telhados. Os scripts esperam uma malha em UTM, em metros: arquivo em outro sistema precisa ser convertido, e nuvem de pontos (LAZ) precisa antes virar malha.

## Brasil: relevo

| Onde | Fonte | Resolução e observação |
|---|---|---|
| Estado de São Paulo | [IGC-SP](https://www.igc.sp.gov.br/) | 1 m, 2023. **Usada no Guariroba** |
| Cidade de São Paulo | [PMSP LiDAR, na AWS](https://registry.opendata.aws/pmsp-lidar/) ou [GeoSampa](https://geosampa.prefeitura.sp.gov.br/) | Nuvem de pontos (LAZ), voos de 2017 e 2020. O site do GeoSampa não respondeu no teste |
| Santa Catarina | [GeoLab/UDESC](https://geolab.faed.udesc.br/index.php/downloads/download-mdt), a partir do [SIGSC](https://sigsc.sc.gov.br/) | 1 m, GeoTIFF |
| Pernambuco | [PE3D](https://pe3d.pe.gov.br/) | Laser no estado todo, um ponto a cada 1,3 m²; o site promete tudo para baixar. Malha a confirmar |
| Cidade do Rio de Janeiro | [Prefeitura, laser de 2019](https://pgeo3.rio.rj.gov.br/arcgis/rest/services/Cartografia/Modelo_Digital_de_Terreno__Lidar_2019__escala_1_10_000_/MapServer) | 5 m: só curvas e desnível |
| Espírito Santo | [Geobases](https://geobases.es.gov.br/links-para-mapes1215) | Mapeamento de 2012 a 2015. Resolução a confirmar |
| Rio Grande do Sul | [Sema](https://sema.rs.gov.br/governo-do-estado-abre-edital-para-mapeamento-topografico-com-tecnologia-de-ponta) | Edital de 2025 para levantamento a laser. Não achamos dado publicado |

Nos outros estados não achamos relevo fino aberto. Vale perguntar à prefeitura, ao órgão de terras do estado e ao próprio clube: projeto de irrigação ou reforma costuma ter topografia melhor que qualquer uma destas.

## Outros países: relevo

| Onde | Fonte | Resolução e observação |
|---|---|---|
| Uruguai | [IDEuy](https://visualizador.ide.uy/) | 2,5 m, país inteiro: curvas e desnível |
| Argentina | [IGN](https://www.ign.gob.ar/NuestrasActividades/Geodesia/ModeloDigitalElevaciones/Introduccion), no visor [Argenmap](https://mapa.ign.gob.ar/) | 5 m em algumas regiões, como a Grande Buenos Aires. Num campo de Pilar, o relevo de 5 m inclui casas e árvores: não serve para o green. Há também 50 cm, feito com drone, em poucos lugares. O mesmo voo tem foto aérea boa, com 25 cm por pixel |
| Estados Unidos | [USGS, The National Map](https://apps.nationalmap.gov/downloader/) | 1 m onde houver laser (a confirmar por região) |
| Canadá | [CanElevation, na AWS](https://registry.opendata.aws/canelevation-dem/) | 1 m, principalmente no sul do país |
| México | [INEGI](https://inegi.org.mx/contenidos/temas/relieve/continental/doc/lidar_terreno.pdf) | 5 m, parte do país |
| Portugal continental | [DGT](https://cdd.dgterritorio.gov.pt/) | 50 cm e 2 m; parece exigir cadastro grátis |
| Espanha | [CNIG](https://centrodedescargas.cnig.es/CentroDescargas/home) | 2 m e nuvem de pontos |
| França | [IGN, MNT LiDAR HD](https://www.data.gouv.fr/datasets/mnt-lidar-hd) | 50 cm |
| Inglaterra | [Environment Agency](https://environment.data.gov.uk/survey) | 1 m, a confirmar |
| Escócia | [Scottish Remote Sensing Portal](https://remotesensingdata.gov.scot/) | Cobertura e resolução a confirmar |
| País de Gales | [DataMapWales](https://datamap.gov.wales/) | 1 m, a confirmar |
| Holanda | [AHN](https://www.ahn.nl/) | 50 cm, a confirmar |
| Suíça | [swissALTI3D](https://www.swisstopo.admin.ch/en/height-model-swissalti3d) | 50 cm |
| Noruega | [Høydedata](https://hoydedata.no/LaserInnsyn2/) | 1 m |
| Austrália | [Elvis](https://elevation.fsdf.org.au/) | Varia por região, a confirmar |
| Nova Zelândia | [LINZ](https://data.linz.govt.nz/) | 1 m, onde houver laser |

Na província de Buenos Aires, um levantamento a laser da bacia do rio Luján, que inclui Pilar, foi [licitado em 2025](https://www.gba.gob.ar/infraestructura/noticias/provincia_licit%C3%B3_el_relevamiento_a%C3%A9reo_%E2%80%9Clidar%E2%80%9D_para_la_cuenca_del_r%C3%ADo_luj%C3%A1n); não achamos o resultado publicado.

Para os demais, dois bons pontos de partida: [OpenTopography](https://opentopography.org/) e a lista [Awesome-DEM](https://github.com/DahnJ/Awesome-DEM).

## Qualquer lugar

| Dado | Fonte | Observação |
|---|---|---|
| Traçado | [OpenStreetMap](https://wiki.openstreetmap.org/wiki/Tag:leisure%3Dgolf_course), buscando no [overpass turbo](https://overpass-turbo.eu/) | De campo completo a só o contorno. Licença ODbL: citar a fonte |
| Foto aérea | [Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) | Cobre o mundo; a nitidez e a data mudam muito de lugar para lugar |
| Cartão | O clube; nos Estados Unidos, talvez a [OpenGolfAPI](https://opengolfapi.org/) | Conferir sempre com o cartão do clube |

## Campos já marcados no OpenStreetMap

Contagem de 13/12/2026: campos com 9 ou mais greens **e** 9 ou mais tees marcados. A precisão não foi conferida. Na República Dominicana, dados de maio de 2026.

| País | Campos |
|---|---|
| Espanha | 184, dos quais 128 com 18 ou mais de cada |
| Argentina | 19 |
| Brasil | 7 |
| República Dominicana | 4 |

Muitos outros têm só os greens, o que já adianta bastante: os tees saem da foto e do cartão.

Testou alguma? Conte numa *issue*: qual campo, se baixou e se encaixou na foto.
