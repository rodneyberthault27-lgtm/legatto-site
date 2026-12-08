# Marcas de referência — Vida e Saúde

Seleção de 07/12/2026, conforme as dez referências visuais enviadas pelo responsável. A seção apresenta apenas os dois grupos abaixo. Todas as imagens são arquivos locais em `assets/brands/`, sem depender de carregamento em servidores de terceiros.

| Grupo | Marca | Arquivo | Procedência |
| --- | --- | --- | --- |
| Vida | Zurich | `zurich.svg` | [SVG do CDN oficial Zurich](https://edge.sitecorecloud.io/zurichinsurf8c0-zwpshared-prod-d824/media/project/zurich-headless/shared/corporate/zurich-logo-blue.svg?iar=0) |
| Vida | Azos | `azos.svg` | [SVG do cadastro oficial Azos](https://cadastro.azos.com.br/_next/static/media/logo-azos-b.1vgj0egg0f7rf.svg) |
| Vida | MetLife | `metlife.png` | [Logo do portal oficial MetLife Brasil](https://www.metlife.com.br/content/dam/metlifecom/global/icons-header/metlife_logo.png) |
| Vida | MAG Seguros | `mag.svg` | [SVG branco do CDN oficial MAG](https://d1vy2sr8ouui8f.cloudfront.net/2023/08/Marca-MAG-Branca.svg), apresentado sobre fundo escuro |
| Saúde | Omint | `omint.webp` | [Cópia da marca Omint Saúde](https://static.wixstatic.com/media/0625bc_70d8a2838730400498dd3c8bb8f69a20~mv2.webp) publicada no site da [corretora Shark Real](https://www.sharkreal.com.br/), conferida visualmente. Fonte alternativa: o arquivo do portal Omint não estava acessível durante a atualização. |
| Saúde | Alice | `alice.svg` | SVG original do cabeçalho de [alice.com.br](https://alice.com.br/), preservado em preto |
| Saúde | SulAmérica | `sulamerica-saude.png` | [Logo institucional do portal oficial SulAmérica](https://odontofacil.sulamerica.com.br/resources/images/logo_sulamerica.png), sem selo de aniversário |
| Saúde | Bradesco Saúde | `bradesco-saude.svg` | Campo `svgImage` da [API oficial de logos](https://www.bradescoseguros.com.br/PA_BSSI-ScosPortal-PU/logos/logo?url=https%3A%2F%2Fwww.bradescoseguros.com.br%2Fclientes%2Fprodutos%2Fplano-saude), usado pelo [portal de planos de saúde](https://www.bradescoseguros.com.br/clientes/produtos/plano-saude) |
| Saúde | Amil | `amil.png` | Ativo existente, obtido do [portal institucional Amil](https://institucional.amil.com.br/), conferido como a assinatura roxa atual |
| Saúde | Seguros Unimed | `seguros-unimed.png` | [Arquivo do CDN oficial Seguros Unimed](https://midias.segurosunimed.com.br/content/Seguros-Unimed_combox-compinheiro.png) |

Os arquivos foram preservados sem redesenhar, recolorir ou deformar as marcas. As diferenças de proporção são acomodadas com `object-fit: contain`. O SVG de Bradesco Saúde substitui na seção o PNG anterior, que não exibia corretamente o desenho.

O nome visível em cada cartão identifica a marca; por isso a imagem adjacente tem `alt=""`, evitando repetição na leitura assistiva. A seção conserva o aviso de que a presença das marcas não indica vínculo comercial específico e de que disponibilidade e condições dependem de consulta.

Validação de publicação: `node tests/build-hosting.cjs` exige os dois grupos, os dez cartões e a existência de cada imagem local na saída de produção, além das verificações de URLs, metadados e navegação já existentes.
