# UaiDriver — planos, cotas e contratação Pix

Ciclo: uaidriver-planos-pix. Data2026-11-07. Origem: pedido usuário e quatro respostas explícitas.

## SIM / especificação confirmada

Perfis STORE e DRIVER possuem os mesmos planos/preços: FREE5entregas por mês, PREMIUM100 por R$49,99 e DELUXE500 por R$99,99. Planos pagos válidos30dias após aprovação; renovação antecipada aprovada inicia novo período/cota. Pixmanual chave wellingtonfelipi@yahoo.com.br, favorecido Wellington Felipe, NUBANK. Cartão de crédito exibido como Em breve, sem processar cobrança. Anexar comprovante privado para administrador avaliar/aprovar contratação.

Entrevista: Free5/mês ou total? Resposta5por mês. Pago30dias e renovaçãoantecipada? Sim. Contar publicação/aceite ou conclusão? Somente concluídas. Reservar vaga enquantoativa sem consumir, liberar cancelamento? Sim. Respostas confirmam escopo e aplicação. Sem recorrência/cobrança automática ou integração bancária. Comprovante não valida Pix sozinho: decisão manual masterverificado.

- [x] REQ-1: tag/painelFREE/PREMIUM/DELUXE em ambos perfis, preços e cotas coerentes, uso/reservas/saldo/validade visíveis.
- [x] REQ-2: servidor aplica quotaatomicamente; reserva loja ao publicar e motoboy ao aceitar, consome somente ao concluir; cancelamentoOPENliberavaga. Offers não consomem. Repetições/races não duplicamquota.
- [x] REQ-3: Free mensal calendárioBrasília; pago30diasdesdeaprovação; renovaçãonova não cancela entregasreservadasanteriores. Cada reserva pertence ao seu período e é honrada na conclusão, mesmo após expiração/renovação. Sem novo uso de plano expirado. Legado preservado sem apagar histórico/PII além limpeza já existente.
- [x] REQ-4: Pixmanual e cartãoEmbreve, comprovantePDF/JPEG/PNG4MiBprivadoowner/master; solicitação pendente não ativa plano.
- [x] REQ-5: mastervisualiza comprovantes e aprova/recusa, serverpreços4999/9999 e privilégio protegido; aprovação/reenvio idempotentes; não reutilizar comprovante aprovado para ativação duplicada.
- [x] REQ-6: demo espelha fluxo3visões, sem bytesprivados localStorage; loading e navegação existentes preservados; testes de limites, período, duplicação, arquivos e privacidade.
- [x] TASK-1: [task01.md](task01.md), backendplans/receipt/quota/testes, REQ2-5.
- [x] TASK-2: [task02.md](task02.md), frontend/model/gateway/demo/testes, REQ1,4,5,6 e projeçõesREQ2-3.
- [x] TASK-3: [task03.md](task03.md), validação integrada/browser/docs/deploy, REQ1-6.

## MaestrIA / contratos e fronteiras

StackAngular20/Ionic/Material/Firebase Functions/Firestore/Storage existentes. Backend é fonte de quota e preço, não cliente. Storage privado sem URLs bearer. Uma solicitação pendente por conta, conteúdo validado por tamanho/MIME/assinatura e hash. Nenhum pagamento real iniciado automaticamente; não comprarcontas nem subir nas lojas nativas nesteescopo.

Planociclo ledger por período + reservaentrega evita que renovar/expirar interrompa trajeto já autorizado; completarconsome somente quota daquele ciclo. Dados legados devem ser tratados explicitamente na implementação sem bloquear entregas antigas em andamento. Checkout/histórico separado do financeiro entregas.

Contratos iniciais a reconciliar pelos agentes: Snapshot subscription{planCode,limit,completed,reserved,remaining,startsAt,expiresAt,periodId} e planRequests[]; requestPlan{requestId,planCode,contentType,content};readPlanReceipt{requestId};reviewPlan{requestId,approve}. Gateway methods próprios, sem transformar recibo em documento de motoboy.

Contextos: agenteisolado plans_backend backend/*; agenteisolado plans_frontend uaidriver/src/*; root scriptsQA/docs/deploy; revisorindependente analisará integração. Evitar writes antes reads nas transações Firestore, inclusive attach/complete de pickups. Só integrar após acordoDTOentrefrentes.

## ConfIA / matriz

REQ1 → ambosperfis/cotas/preços → UI/demo/browser.
REQ2 →5/6free,100/101premium,500/501deluxe,slotcancel,conclusãoidempotente,corridaaceites → testesservertransacionais.
REQ3 → fronteiramêsBR/expiração30dias/renovaçãocomreservas/legado → testesclockcontrolado.
REQ4 → arquivosválidos/inválidos/privado/erro+loading/cardsemAPI → testsadapter/API/browser.
REQ5 → masterreal/forjado,duplicatedreview,preçoforjado,reciborepetido → testesauth/concorrência/server.
REQ6 →3visõesfake→solicita/Pix/comprovante/aprova/recusa e quota → browserisoladodemo.

Vault ausente: registros locais e baselineexternapreservada. Dados/config reais de produção não recebem fixtures de teste.

## Entrega FIO / evidências finais

Backend37/37PASS e suíte integrada87/87PASS observada root, independente review_plans87/87PASS. Baselinefrontend65antesplanos, RED3 e demo15/15final; baselinebackend21antesplanos, RED5 e37/37final. Strictfixture força leiturasFirestoreanteswrites, incluindo criação/reserva/conclusão. Cobertoslimites5/100/500, concorrênciaaceites, cancelamentos, consumo sóconcluído, mêsBrasília, validade30dias, renovação/expiração e legado.

Achados do revisor RESOLVIDOS e reinspecionados: legadoASSIGNEDsemgrupo não pode serpreso por Freeesgotado empreparePickup; excluir histórico de outrociclopago do bootstrapFree; archivevence leituraLive; limpeza uploadperdedor poruid/hash/generation inclusivecolisãorequestId; reciboaprovado não reutilizável; choosePlanlimpa anexovaloranterior; readreceiptguardemail+UID. PeríodoFreeé persistido no primeirobootstrapparaevitar varrer histórico acada5s.

Migração: entregaspréimplantação semledger OPEN/atribuídas são preservadas/grandfather. Conclusão debitaFree no mêsatual, mesmo acima5 se necessário para honrartrajeto; novasentregas têm ledger e limiteobrigatório. Reservas do períodooriginal seguemnele mesmo apósrenovar/expirar. Saldo anterior nãocumulativo; novaaprovação começa30dias/cota nova.

Browser scripts/plans-browser-qa.cjs PASS390/1440 (DEMOisolado, semdadosreais): tagFree nos2perfis, Premium4999/100loja eDeluxe9999/500motoboy, Pixdadoscorretos, cartãoEmbreve, uploadPDFfictício, pendingnãoativaplano, adminabrepreviewdemonstrativo/conferência/recusa/aprovação, retornoownercomtag/validade30dias. Comprovantedeoutroowner negado; semPDFbyteslocalStorage. Capturas plan-pending-Premium390 eDeluxe/driver390/1440; rootinspecionou390, cardslegíveis, chave/nome/bancovalorexatos, pendente e anexo visíveis com menuinferior.

Buildfinal source main-UZ5M6X3C.js e styles-INPRFTNA.css PASS4.365s. Firebase deploy functions:uaidriver,hosting concluído: marketplace e pickupCleanup Successfulupdate, Hostingreleasecomplete. Nenhuma contratação/comprovante/avaliação fictícia criada emprodução. Storageadapter real validado por testesSDKmock/privacidade; uploadfinanceirorealnãoexercitado compagamento verdadeiro. Master deve conferir Pix no banco, não sóimagem.

ChefIA doublecheck REQ1-6 e tasks aprovados, fontesindependentes e evidênciasintegradas. Solicitação adicional avaliações temciclo separado uaidriver-avaliacoes e nãoinvalida entrega dos planos.

## DIO / reanálise observada

REQ1confirmado pelaUI/DTO e navegador2roles. REQ2-3confirmados pelos ledgers/períodos transacionais e testeslimites/clock/legado. REQ4-5confirmados adapterprivado, preçosserver e masteronly, hashclaims/idempotência/rejeição. REQ6confirmado demo/hashmetadata e browser. Evidênciaobservávelcódigo/testes/deploy, semfundamentarASISsomente no pedido. Baselineexternapreservada, publicaçãoObsidianparcial por vaultausente. Sempendênciatécnicaobrigatória conhecida, piloto financeiroreal soboperaçãoadministrativa.

