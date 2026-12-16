# Legatto — site institucional

Site estático em português. A home é editada em `index.html`; conteúdo das cinco páginas em `data/services.cjs`; layout em `styles.css` e paleta em `identidade.css`.

## Preparar publicação

Execute `node scripts/build-static.cjs`. O resultado em `dist/` é gerado do zero e inclui os serviços, privacidade, sitemap, robots e 404. Não coloque arquivos manuais em `dist/`. O projeto Sites permanece identificado em `.openai/hosting.json`.

### GitHub Pages

Cada push em `main` executa `.github/workflows/pages.yml`: valida o build, prepara o site com o endereço retornado pelo GitHub e publica somente `dist/`. O repositório é público por autorização do responsável.

Endereço público: https://www.legattoseguros.com.br/ . O endereço do GitHub Pages redireciona para esse domínio.

O build aceita `SITE_URL` para gerar canonical, imagens de compartilhamento, sitemap e links da página 404 com o subdiretório correto. Sem essa variável, mantém o endereço original do Sites. Teste: `node tests/build-hosting.cjs`.

Para reverter uma publicação com falhas, reverta o commit correspondente e aguarde o workflow, ou execute novamente um workflow do último commit aprovado. Verifique home, páginas de serviços, imagens e abertura do WhatsApp antes de considerar o deploy concluído. Nenhum banco ou migração está envolvido.

Os testes de navegador incluem `tests/retirada-auto.cjs`, `tests/hero-film.cjs`, `tests/service-pages.cjs` e `tests/game-privacy.cjs`. Use `PLAYWRIGHT_MODULE` e `CHROME_EXECUTABLE` quando precisar apontar para instalações locais. Não ativam analytics nem enviam dados de clientes.

## Fotografia e movimento — 19/10/2026

`jornada.css` preserva as composições completas do banner e das seis fotos de serviço, com legendas fora da fotografia e grade responsiva 3/2/1 colunas. Não há zoom automático contínuo nem texto sobre pessoas.

`jornada.js` usa GSAP 3.15.0, servido localmente em `assets/vendor/`, para uma entrada curta e um diagrama SVG com traço CSS ligando quatro áreas com destinos reais. Só a camada HTML do traço se transforma; o SVG não precisa ser repintado a cada quadro. Não há animação de layout, filtros, rolagem sequestrada ou loops. Sem GSAP/JavaScript, todo conteúdo continua visível. O movimento reduzido responde também a mudanças feitas durante a navegação. A barra de leitura usa fallback por transform nas páginas internas e ao mudar a preferência de movimento.

Direção técnica: skills `gsap-web`, `svg-animation`, `accessible-animation` e `60fps-animation` de https://github.com/iart-ai/web-animation-skills (referência `b6dba3eb759726845a44163ff0bad70dd9e7fbb6`). Biblioteca oficial: https://www.npmjs.com/package/gsap/v/3.15.0, sujeita à licença https://gsap.com/standard-license (aviso de copyright preservado no arquivo distribuído).

Verificação: `node tests/visual-motion.cjs`. Para inspecionar quadros determinísticos: `?t=0`, `?t=0.7`, `?t=2`; `?reduce=1` força a variante reduzida. O parâmetro é opcional e não afeta links de atendimento. Os demais serviços e a simulação mantêm suas verificações anteriores.

## Acabamento do guia de movimento — 20/10/2026

`acabamento.css` e `acabamento.js` aplicam o guia aprovado sem trocar a tecnologia ou instalar bibliotecas. A abertura usa tipografia maior, painéis geométricos e um recorte WebP transparente da família, com todos os integrantes dentro do enquadramento. Texto e legenda ficam fora da imagem.

Os títulos das seções entram uma única vez com deslocamento de 12px, sem ocultar permanentemente conteúdo. Os cards ganham uma luz discreta acompanhando o mouse e contorno equivalente ao focar links pelo teclado. No toque e com movimento reduzido, não há rastreamento do cursor.

No rodapé, partículas em Canvas 2D formam a assinatura oficial em 1,5 s, terminando na própria arte original, sem tipografia reconstruída. O efeito pausa fora da tela ou com a aba oculta, limita partículas/DPR e não mantém loop após concluir. Não foram adicionados React, Three.js, Motion ou Lenis. O GSAP local existente cuida das entradas; sem ele, o conteúdo segue visível.

A família tem entrada própria de 1,25s quando pelo menos 20% do palco ficam visíveis. Um invólucro separado responde ao cursor e à rolagem, inclusive em telas de toque, sem disputar o transform da entrada. A foto não perde opacidade e o fade antigo do banner não a oculta. O movimento é limitado ao espaço de segurança da composição, para na redução de movimento e não mantém renderização contínua. Regressão específica: `node tests/family-motion.cjs`.

Teste: `node tests/guide-effects.cjs`; `TEST_DIST=1` valida a saída de produção e `SITE_TEST_URL` aceita o endereço publicado. O teste cobre pixels realmente desenhados, pausa/conclusão das partículas, foco, toque, teclado, movimento reduzido e enquadramento responsivo. Detalhes do ativo e do prompt: [docs/movement-guide.md](docs/movement-guide.md).

## Decisões de conteúdo

- Experiência do fundador e posicionamento consultivo vêm do briefing do responsável.
- As imagens de contexto são ilustrativas. Não representam clientes ou casos reais.
- Logos são referências de mercado, não comprovação de parcerias.
- Depoimentos, CNPJ, registro profissional, endereço, horário e vídeo real só devem ser adicionados quando fornecidos e confirmados.
- Medição de visitas e cliques no WhatsApp com Umami, sem cookies, em `medicao.js` (ativa somente em www.legattoseguros.com.br). Google Analytics e pixels permanecem desativados. Ver `docs/measurement.md`.
- A simulação Sobreviva ao Mês funciona localmente, sem cadastro de contato e sem POST para API. O usuário decide quando abrir o WhatsApp.

## Fontes dos logos

A seleção atual tem dez marcas, organizadas apenas em Vida e Saúde. Os arquivos são servidos pelo próprio site; a lista e a procedência de cada um estão em [docs/fontes-logos.md](docs/fontes-logos.md). Os registros abaixo documentam os ativos de versões anteriores.

Arquivos públicos de cabeçalhos oficiais, consultados em 13/10/2026:

- Hapvida: https://www2.hapvida.com.br/
- Amil: https://institucional.amil.com.br/
- SulAmérica: https://portal.sulamericaseguros.com.br/
- Bradesco Seguros: https://www.bradescoseguros.com.br/clientes
- Porto: https://www.portoseguro.com.br/
- Zurich Santander: https://www.zurich-santander.com.br/

Três arquivos oficiais complementares, verificados em 04/12/2026:
- Bradesco Saúde: assinatura em bordô extraída da capa do [manual oficial da área do beneficiário](https://www.bradescoseguros.com.br/wcm/connect/f001fad7-e2d0-4915-a9dd-220d909a48d9/SAUD0081_Manual_Area_Logada_V06_170425.pdf?MOD=AJPERES), sem o fundo neutro da capa.
- Unimed Nacional: assinatura Unimed CNU, publicada no cabeçalho do [portal institucional](https://unimedcnu.coop.br/) (imagem institucional de ID 4972206).
- BB Seguros: [SVG usado no portal oficial de Vida](https://www.vida.bbseguros.com.br/images/bb-seguros-atual.svg).

São referências de mercado. As imagens não comprovam parceria, autorização de intermediação nem oferta de produto.

## Identidade e catálogo | 04/12/2026

A assinatura no cabeçalho, rodapé e simulador vem da referência visual da marca, com o lettering intacto e os detalhes dourados. O filme da abertura conserva a interação por rolagem e agora usa marinho, preto e dourado. As versões desktop e mobile podem ser refeitas a partir das composições em `filme/`.

Seguro Auto não integra mais o site. O pacote não inclui a rota anterior; ao atualizar hospedagem por cópia de arquivos, substitua o pacote antigo em vez de mesclar, para que o HTML aposentado não permaneça disponível. Os temas de legado, profissão e equipes foram limitados a planejamento, proteção de renda e benefícios, sem oferta de seguros patrimoniais ou de responsabilidade profissional. Não aplique mudanças de DNS nem substitua outro site sem confirmar o domínio e o diretório de publicação.
