# UaiDriver — Uberaba, pinos e GPS obrigatório

Ciclo: uaidriver-uberaba-localizacao. Data: 2026-11-07.

## SIM / especificação

Origem: pedido explícito e imagens do usuário. Confirmado: mapa inicial Uberaba para loja e motoboy, mesma API Google BKOUT, localização correta com pino exato, ícones moto da logo e lojinha, motoboy deve permitir GPS para acompanhar a retirada. Impacto: altera experiência de localização. Sem dúvidas materiais que impeçam implementar. Autorização decorre do pedido para aplicar mudanças, sem nova entrevista.

Observado: loader/chave já compartilhados com BKOUT; centro e fixtures antigos em Belo Horizonte; texto e coordenadas são campos independentes. Coordenadas existentes customizadas não devem ser substituídas por adivinhação. App obtém GPS do dispositivo com permissão nativa, Google exibe mapa/busca. Não escopo: background nativo com app fechado, migração destrutiva de dados reais, regras financeiras/backend.

- [x] REQ-1: Uberaba como centro padrão e Google para ambas visões.
- [x] REQ-2: busca/salvamento sem alegar número exato quando Google só reconheceu rua; ajuste manual preservado; lojas e moto reconhecíveis.
- [x] REQ-3: motorista aprovado solicita GPS, operações de aceite/oferta/retirada exigem posição atual; negativa mostra orientação e tentar novamente.
- [x] REQ-4: GPS automaticamente compartilhado com todas retiradas ativas, loja recebe posição em tempo real; não publicar sem grupo, logout encerra.
- [x] REQ-5: dados fictícios iniciais em Uberaba; migração somente fixtures BH intactos, sem apagar cadastros/customizações.
- [x] TASK-1: mapa/busca/ícones — REQ-1,REQ-2.
- [x] TASK-2: GPS/integração — REQ-1,REQ-3,REQ-4.
- [x] TASK-3: demo — REQ-5.

## MaestrIA e cenários ConfIA

Angular20/Ionic/Material/Firebase existentes; mapa Google e Places compartilhados. GPS foreground permissionado; nenhum local padrão representa posição do motorista. Sem grupo ativo, GPS só em memória local. Grupos privados existentes recebem amostras autenticadas via updateLocation. Salvos reais preservados e corrigidos pelo lojista via Editar.

REQ1/2 → mapa vazio, loja, ícone motorista, rua sem número, escolha com número, clique manual → testes mapa/Places e Chrome Google real.
REQ3/4 → permissão concedida/negada/revogada, amostra antiga, aceite e vários grupos, logout → testes GPS/app e fluxo navegador entre loja/motorista.
REQ5 → seed e migração seletiva → demo.test.cjs.

Contextos: TASK1 /root/uberaba_map arquivos mapa/busca/ícones; TASK2 /root/driver_gps app/live-location e testes; TASK3 root somente demo.ts/demo.test.cjs. Revisão final independente após integração. Artefatos task01-03 no mesmo diretório.

## Evidências

Baseline antes da edição: npm.cmd test 38/38 pass. Vault ausente: publicação Obsidian parcial; baseline externa preservada.

## Entrega FIO / evidências

2026-11-07. Baseline38/38 antes mudanças. ConfIA independente /root/review_uberaba reexecutou suite final49/49, sem achados bloqueantes. TASK2 GPS:2/2baseline, RED novos cenários observado,4/4verde e app3/3. TASK3: novo caso migração RED observado em BH, depois9/9verde. TASK1 endereço+mapa10/10verde; não há evidência RED própria anterior à implementação, limitação de processo preservada.

Build integrado final npm.cmd run build: main-OGIAWR6K.js, sucesso3.518s,1.62MB raw/400.43KB transferidos. Somente Hosting publicado em uaidriver-9ab23, Deploy complete. Backend e dados reais/customizados preservados.

scripts/uberaba-browser-qa.cjs: Google real, GPS do navegador simulado. PASS390/1440: endereço67 preservado, resultado sem número usa preview sem salvarpoint, clique/persistência exata, Uberaba, ícones, GPS sem botão manual, movimento refletido loja, envio a dois grupos, encerramento logout. PASSdenied: aceite bloqueado, sem coordenada falsa e sem repetição automática de prompt após6s. Roteiro usa somente config.mode demo, sem criar dados de produção. Primeiro ensaio selecionou outra loja por ordem da lista; roteiro corrigido para escolher Café da Praça explicitamente. Espera visual em aba background corrigida trazendo loja ao primeiro plano, sem alteração fonte.

scripts/browser-qa.cjs atualizado para GPS automático/Google: PASS390/1440 cadastro,documentos,aprovação,oferta,aceite,código,tracking,conclusão sequencial,limpeza,financeiro; isolamento de projeto Firebase validado. scripts/address-browser-qa.cjs aponta ao novo roteiro integrado.

Capturas observadas: uaidriver/dist/qa/uberaba-shop-390.png e uberaba-driver-390.png, equivalentes1440. Root inspecionou screenshot loja: moto e lojinha distintos, Uberaba, código e posição na mesma retirada, identidade e viewport mobile preservadas; sem overflow horizontal nos dois viewports. A imagem do usuário representa problema funcional, não novo layout a replicar pixel a pixel.

ChefIA double check aprovado: REQ-1 a REQ-5 cobertos, tasks isoladas e revisão independente concluídas, sem bloqueios técnicos.

## DIO / reanálise AS-IS

REQ1 confirmado pelo centroUberaba, loaderBKOUT e bindingsGoogle. REQ2 confirmado por preview distinto point, street_number e marcador SVG original. REQ3 confirmado pelas guardas app e observaçãoGPS permissionada. REQ4 confirmado por lista de grupos e browser entre duas telas. REQ5 confirmado por migração seletiva testada preservando customizações. Fontes observadas: implementação, revisão independente e execuçãoChrome. Baseline Obsidian preservada; publicação externa parcial por vault ausente.

Limitações: posição física depende do GPS e precisão informada pelo dispositivo, não da coordenada padrão do mapa; foreground exige app aberto. Não houve ensaio em aparelho físico. Pinos personalizados antigos não foram sobrescritos automaticamente: loja deve Editar, buscar endereço, conferir entrada e Salvar retirada para corrigi-los.
