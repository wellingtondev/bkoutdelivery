# ConfIA - UaiDriver mobile

Cycle ID: uaidriver-mobile-20261106.
Data: 2026-11-06. Escopo e oferta individual confirmados pelo usuario.
Decisao: APPROVED para codigo e testes locais revisados; verificacao de build/browser e artefatos nativos deve acompanhar a integracao final. Nenhum deploy ou submissao alegado.

## Rastreabilidade

| Requisito | Cenario | Teste/evidencia | Estado |
| --- | --- | --- | --- |
| REQ-01 | Tela UaiDriver com login e cadastros loja/motoboy | Templates Ionic/Angular Material; demo.test de cadastro | PASS local; browser a integrar |
| REQ-02 | Cadastro pendente, aprovacao/rejeicao master e e-mail confirmado | Testes de identidade master, autorizacao e papeis; regras Firestore fechadas; verificacao no resume | PASS local |
| REQ-03 | Loja aprovada cadastra retirada, entrega, taxa e pagamento | Testes backend de validacao/cancelamento; campos de retirada e entrega conferidos no template | PASS local |
| REQ-04 | Mapa mostra lojas, contagens e taxas sem destino antes do aceite | Testes backend/demo de projecao publica e destino exclusivo; mapa consulta apenas stores e resumo de entregas abertas | PASS local; browser a integrar |
| REQ-05 | Contraproposta individual e reserva atomica a um unico motoboy | Testes backend/demo de concorrencia, privacidade e oferta alterada; template envia valor esperado | PASS local |
| REQ-06 | Projetos nativos, protecao de release, configuracao e roteiro de publicacao | Firebase e Capacitor dedicados, Android/iOS presentes, testes check-release e README | PASS configuracao; builds nativos, assinatura e submissao em aberto |

## Revisao intermediaria

Primeira execucao independente de `node --test uaidriver/backend/marketplace.test.cjs`: 4/5 aprovados, reproduzindo o red TDD de aceitar uma oferta com valor desatualizado. Aprovacao final depende da implementacao do campo expectedFeeCents no backend e no cliente, mais verificacao da retomada de verificacao de e-mail.

As regras do Firestore dedicadas negam acesso direto. O backend libera operacoes de loja/motoboy apenas para perfil aprovado e identidade com e-mail confirmado; master vem do e-mail verificado do token, sem cadastro publico desse papel. Projecao OPEN devolve apenas id, storeId, feeCents e status. Aceite transacional usa o estado atual da entrega e da oferta. Nao ha integracao com a limpeza do Blackout Delivery nem expiracao das ofertas neste contrato.

## Revalidacao de backend e demo

- `node --test uaidriver/backend/marketplace.test.cjs`: 5/5 aprovados depois da correcao. Cobre master/e-mail, limites de papeis, dados privados, concorrencia, exclusao solicitada e valor desatualizado. O mock serializa transacoes; nao constitui teste de retries reais do Firestore.
- Execucao independente de demo.ts transpilado com localStorage em memoria: novo cadastro pendente, aprovacao master, oferta, aceite, destino visivel somente ao atribuido e conclusao. Segundo exercicio altera o valor da proposta entre leitura e aceite; valor antigo rejeitado e destino permanece privado ate aceite do valor atual.
- Template envia expectedFeeCents no aceite; demo e backend validam. Retomada por foco/visibilitychange atualiza e-mail ainda nao verificado e recarrega snapshot. Controle de geracao e e-mail impede snapshot atrasado de substituir sessao/estado mais recente. Privacy/deletion URLs possuem tipos compativeis com template.
- Verificacao do backend real do Firebase, entrega de e-mails, instalacao em dispositivo, assinatura e publicacao permanecem distintas desta validacao offline.

## Testes e limites finais desta revisao

`node --test uaidriver/backend/marketplace.test.cjs uaidriver/src/demo.test.cjs uaidriver/scripts/check-release.test.cjs`: 11/11 aprovados independentemente (5 backend, 4 demo, 2 release). Importacao independente do SDK instalado confirmou callable v2 na regiao us-central1.

Release guard bloqueia demo, projeto Blackout delivery-bkout, configuracao placeholder, regiao divergente, tiles publicos OSM e URLs ausentes/invalidas para privacidade e exclusao. Wrapper de deploy seleciona explicitamente o mesmo projectId validado. Modo demo usa dados no armazenamento do navegador e nao instancia Firebase. O mapa renderiza dados da retirada e usa atribuicao sanitizada; texto de loja nao entra como HTML.

O coordenador conduz build Angular, verificacao de navegador e sincronizacao/build Capacitor. Esta revisao nao comprova APK/AAB/IPA instalavel, assinatura, Firebase publicado, email real, provedor de mapa de producao, politicas publicadas, projeto dedicado criado ou revisao das lojas. iOS exige macOS/Xcode; publicacao exige contas e credenciais proprias. Vault Obsidian nao identificado.
