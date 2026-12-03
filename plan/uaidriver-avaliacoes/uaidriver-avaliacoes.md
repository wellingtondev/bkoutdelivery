# UaiDriver — avaliações mútuas após entregas

Ciclo: uaidriver-avaliacoes. Data2026-11-07. Origem: pedido explícito usuário durante publicação de planos. Demanda adicionada sem cancelar planosPix já implementados/validados, cujo deploy deve encerrar independentemente.

## SIM / especificação

Loja e motoboy podem avaliar contraparte após uma entrega concluída, com estrelas e comentário; apresentar essas avaliações durante oferta/aceite e foto do perfil na avaliação como referência de interaçãoiFood. Impacto complementa reputação e altera visibilidade de foto de perfil entre participantes/contextos de marketplace. Foto deixa de ser apenas owner/admin nesses contextos autorizados; CNH, documentos e comprovantes continuam privados.

Decisões operacionais:1a5estrelas inteiras, comentário opcionalaté500caracteres,1avaliação por entrega/autor, contraparte derivada pelo servidor. Avaliar é opcional e não condiciona conclusão/pagamento/cota. Pode avaliar depois no histórico. Avaliações de entregas diferentes do mesmo grupo são permitidas. Sem cadastro de cliente/contaexterna. Nenhuma integração/comunicação com iFood, apenas referênciaUX.

- [x] REQ-1: avaliação mútua só de entrega concluída própria, estrelas1-5/comentário opcional, idempotência e impossibilidade autoavaliação/forjar targetUID.
- [x] REQ-2: média/quantidade e comentários recentes visíveis nos contextos de fazer/aceitar ofertas de loja/motoboy, com Sem avaliações quando vazio.
- [x] REQ-3: foto da contraparte no formulário/cartão com iniciais se ausente, leitura autenticada emcontexto autorizado sem abrir documentos/comprovantes ou criar URLs públicas.
- [x] REQ-4: preservar avaliações e IDs mínimos do histórico após limpeza endereços/GPS; não expor endereço, telefone, recibos ou e-mail nosDTOs de reputação.
- [x] REQ-5: UI acessível/responsiva, avaliação pode ser feita depois, loading/menus/planos existentes preservados; demo3visões equivalente.
- [x] TASK-1: [task01.md](task01.md), backend/reputação/avatares/testes, REQ1-4.
- [x] TASK-2: [task02.md](task02.md), frontend/model/gateway/demo/testes, REQ1-3,5.
- [x] TASK-3: [task03.md](task03.md), integração/browser/docs/deploy, REQ1-5.

## MaestrIA / ConfIA

Angular20/Ionic/Material eFirebaseprivado existentes. Ratingserver derive storeId/driverId do registrofinanceiro deliveryHistory ou entregaCOMPLETED. Não depende de endereços/tokens apagados. Aggregate por usuário e ratingsrecentes limitados, não listar dados operacionais privados. Novo endpoint de avatar permite apenas foto (nunca kind livre) e valida contextoMarketplace/contraparte. Guardas de sessão no cliente+revogarObjectURLs. Atualizar texto de privacidade para nova visibilidade solicitada.

Matriz: autorização/estado/target/1-5/XSScomentário→testesAPI; idempotência/duploenvio/race→transaçãoreads-beforewrites; historycleanup→testeavalãopósarquivo; ofertasaggregate+avatarowner/estranho/documentos→testesprivacidade; fluxo2rolesconclui→avalia→novaoferta→exibereputação→browserDEMO390/1440. Nenhuma fixture emprodução, sem avaliações fake reais.

Vault não fornecido, reanálise local e baselineexternapreservada. Não enviar mensagens/e-mails a terceiros. FonteplanoPix congelada jázipada no deployment emandamento antes iniciar avaliação.

## FIO / entrega e evidências

Baseline87/87 anterior. Backend baseline37/37, RED6novos observado antesimplementar, final45/45 com8novos. FrontenddemoRED1observado; suiteintegrada100/100 antes2testesadicionaisprivacidade; alvofinal28/28 e suitefinal102/102 observada root e independentemente review_ratings. Semachadosbloqueantes de código.

Servidor deriva counterpartIDs do registrofinanceiro/concluído. Ratingsimutáveis porautor+entrega, retriesiguais idempotentes, aggregate atômicocomtotal/count+recent3, DTOterceirossememail/deliveryId/endereço. Fontes backend ratings.cjs e integração marketplace.cjs. Leituraavatar forçaavatar e verifica bytes1MiBJPEG/PNG/contextoapproved. CNH/recibos e regrasprivadas nãoabertos.

Frontend usaReputationComponent, modal com TrapFocus, fundoinert,1..5buttonaria, comentárioAngularinterpolado e opcional. Perfil/lojamain/ofertascards/histórico exibemreputação; drivercompleteabreprompt e loja tempendentes/hist. FotoslazyemBlobURLs revogadas emcontext/sessionchange, guards UID/email/generation e pruning; iniciaisfallback. TextoPrivacyatualizado para fotos entre participantes, documentoscontinuamprivados.

Buildfinal main-OS2UTFOQ.js/styles-QXSPJHMM.css PASS5.083s. Browser scripts/ratings-browser-qa.cjs PASS390/1440, somenteconfigDEMO comMapasbloqueados eGPSsimulado: uploadUI de foto de teste nos2perfis (Blobs só memória), retirada/código/conclusão/limpeza, driveravaliaLoja5 e lojaavaliaDriver4, comentários, envio semstars desabilitado, focoautomatico dentrodialog apósloading, perfilalvofoto visível, URLprivadaantiga revogada emtrocarole, históricoAvaliada sem novo botão, média5/4 ecomentários visíveis antesfazeroferta/aceitá-la, quota não muda poravaliar. HTMLliteral no comentário nãoexecutou código. Roteiro utiliza controle de perfis de demonstração para manterosBlobsna mesmasessão, não autentica usuáriosreais nem grava avaliações emprodução.

Ajustes do roteiro: menuOfertas contémcontador, então locator usa /^Ofertas/; início daLoja é botão daLogo e nãoitemderodapé. Ensaiosanteriores demoraram porlookup deInício no menuloja e não indicaram falha de produto. Frontendfreeze não precisou defixfoco, document.activeElement confirmado dentroautoprompt.

Capturas dist/qa/rating-driver-dialog-390.png e rating-offer-390.png, equivalentes1440, rootinspecionou: modal centralfoto circular,nome,estrelascomentário/avaliardepois; cardOfertasnomefoto★4,0/contagem/comentário com botõesAceitarRecusar; semoverflow. ReferênciaiFood entendida comopadrão de interação, não houve cópia de assets externos.

Firebase deployfunctions:uaidriver,hosting concluído (marketplace/pickupCleanup Successfulupdate eHostingreleasecomplete). Cota/planos/Pix jápublicados no ciclo anterior permanecem no build. Não houve ratingfake/contrataçãofake/arquivo real de terceiros emprodução. ChefIA doublecheck REQ1-5/tarefas aprovado com revisã oindependente, build e navegador.

## DIO / reanálise observada

REQ1confirmado por autorização,deriveId e testescompletude/duplicação/concorrência. REQ2confirmado aggregates/countercards/ofertas. REQ3confirmado photoendpointforçado e Blobguards+fotos no navegador. REQ4confirmado ratings apóscleanup real do workflow, semdadosdestinatário emDTOs. REQ5confirmado UI/history/skip/menus/quotas/demo e102testes. Certeza observado/confirmado pelasfontes e execução. Baselineexternapreservada; publicaçãoObsidianparcial porvaultausente. Nenhuma pendênciatécnica obrigatória conhecida. Teste físico nativo e regularização de chaveGoogle são demandas/pendências anteriores, não alteradas aqui.

## Retomada07/11 — visibilidade no aceite direto

Nova mensagem usuário reafirma notasaté5, comentárioopcional/salvo no perfil e exibição lojista quando motoboy envia proposta ou aceita. Observado: proposta e perfil já têm reputação; pickup-group de aceite direto não exibia cartão, apesarde DTO conterpeer. Retomada do mesmo ciclo para corrigir REQ2/TASK2, sem duplicar backend/ratings. Contextoisolado rating_accept_card apenas app.html; rootbrowserdevevalidar cartãoSTOREdriver direto e após novaofertaaceita. Dados/sistema1..5 e persistência permanecemimplementados.

Checkderevalidação reaberto para REQ2, TASK2 e integração. Responsávelcorreção /root/rating_accept_card. Evidência: inspeção app.html273-289 sem uai-reputation na retirada, enquanto jáexiste emoffers/hist/perfil.


Retomada07/11 RESOLVIDA: app.html277-280 pickup-counterparty adiciona MotoboyresponsávelparaSTORE/LojaresponsávelparaDRIVER com foto,média,comentários via permissõesexistentes. Buildmain-P7NGNOGO.js PASS4.342s. Reviewindependente102/102PASS e reinspeçãoHTML. Root scripts/ratings-browser-qa.cjs PASS390/1440 ampliado: cartãofotoDriver visível na lojaapósaceitedireto antescódigo, depoisavaliaçõesmútuas novaoferta/aceite→grupocard4,0+comentário. Perfil/histórico/comentárioopcional/até5estrelas jáimplementados, não duplicados. Hostingonly Deploycomplete, backendinalterado. REQ2 e TASK2/3revalidados ChefIA, sempendênciafuncional.

