# UaiDriver — busca do endereço de retirada

Ciclo: uaidriver-endereco-google. Data: 2026-11-07.

## SIM — contexto da mudança

Origem: usuário solicita sugestões Google no endereço da loja, como BKOUT Delivery, para marcar o ponto exato. Impacto: complementa localização de retirada. Certeza: confirmado pelo pedido explícito. Atual observado: campo textual independente do mapa. Esperado: selecionar sugestão atualiza endereço e coordenadas, com ajuste manual da entrada.

Projeto: uaidriver. Vault não fornecido; publicação Obsidian indisponível, preservando baseline externa. Entrada parcial documentada sem nova entrevista: pedido claro autoriza a implementação, sem dúvidas materiais. Não escopo: backend, valores, rastreamento, regras geográficas de exclusividade Uberaba.

## Escopo e aceite

- [x] REQ-1: digitar endereço apresenta sugestões Google Places em português.
- [x] REQ-2: seleção preenche endereço e coordenadas, centraliza mapa e mantém ajuste manual.
- [x] REQ-3: buscas obsoletas/canceladas não sobrescrevem seleção; erros permitem marcação manual.
- [x] TASK-1: [task01.md](task01.md), REQ-1 a REQ-3.

## Arquitetura / MaestrIA

Angular 20/Ionic/Material existentes. Reutilizar carregador Google existente e padrão Places New do BKOUT, sem sua limitação regional. Componente/helper isolado, integração somente frontend. Sugestões com debounce e sessões Places. Persistência existente de endereço e ponto preservada.

## ConfIA — matriz

REQ-1 → consulta e limites de sugestões → testes helper e navegador.
REQ-2 → detalhes/seleção + integração mapa → testes helper, build e navegador.
REQ-3 → corrida, coordenadas inválidas e erro Google → testes helper e revisão independente.

## Contextos

TASK-1: agente /root/address_search, arquivos uaidriver/src relacionados a endereço e mapa. Root integra documentação e validação. Revisão final independente após entrega do agente.

## Evidências

2026-11-07, ChefIA double check: implementação e revisão independente /root/review_address aprovadas, sem bloqueios técnicos restantes.

- npm.cmd test: 33 testes preexistentes passaram após primeira edição; revisor independente executou suite final 38/38. Não houve baseline anterior à edição nem RED observado: limitação de processo registrada, sem alegação de TDD completo.
- node --test src/address-search.test.cjs: 5/5, sessão Places Brasil, detalhes/coordenadas inválidas, corrida de consultas, edição/destruição durante seleção e fallback de erro.
- npm.cmd run build: final main-R7QPLRLJ.js, sucesso18.552s.
- scripts/address-browser-qa.cjs: Google real retornou Rua Cláudio Francisco da Silva, Tutunas, Uberaba. PASS390 e1440: seleção, coordenadas, centro, zoom17, ajuste por clique, limpeza ao editar e ausência de overflow/pageerrors. O script valida modo demo antes de operar e não cria dados de produção.
- Capturas: uaidriver/dist/qa/address-suggestions-390.png e address-google-390.png, versões1440 também disponíveis. Comparação com imagem fornecida: identidade/campo de retirada preservados; lista Google abaixo do campo, orientação e mapa com ajuste manual. Root inspecionou capturas390, sem cortes horizontais; aproximação da entrada confirmada.
- Deploy Hosting somente, projeto uaidriver-9ab23: sucesso, versão publicada https://uaidriver-9ab23.web.app/. Sem alteração backend.

## DIO — reanálise observável

REQ-1 confirmado: campo da loja utiliza sugestões Google em português. REQ-2 confirmado: seleção informa endereço/coordenadas, mapa aproxima e clique ajusta. REQ-3 confirmado: edição/seleção invalida ponto anterior e geração impede callbacks antigos; erro orienta marcação manual. Fontes observadas: componente/helper, integração app, mapa, testes e navegador real. Baseline externa preservada; publicação Obsidian parcial por vault ausente. Nenhuma decisão humana adicional necessária.
