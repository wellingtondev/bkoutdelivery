# TASK-1 — aprovacao-taxa-rota-20261126
Referência: aprovacao-taxa-rota.md, contexto isolado conforme plano.
- [x] Arquitetura implementada: contratos no plano; baseline175/175.
- [x] TDD: registrar cenário, vermelho esperado e verde.
- [x] Implementação: arquivos e evidências do agente.
- [x] Validação independente.
- [x] Double check ChefIA.

## TASK1 — evidência do agente fee_backend
Ciclo aprovacao-taxa-rota-20261126. Contexto isolado /root/fee_backend. Arquivos permitidos: src/app/models/models.ts, novo src/app/core/fee-change.service.ts, firestore.rules, novo tests/fee-change.test.cjs.
- Desenho TDD implementado: REQ1/2 -> TEST-FEE1..12 cobrem preservar taxa, opções válidas, dono/perfil/ativo/status, pendência única, aprovar/recusar, conflito com taxa/endereço/id, logout, paths inválidos, falha transacional e contrato estático de regras.
- Vermelho observado: node --test tests/fee-change.test.cjs, saída1 ENOENT fee-change.service.ts (funcionalidade ausente), antes do serviço.
- Implementação registrada: request salva apenas feeChangeRequest; review confere perfil STORE em transação, lê valor/destino originais, grava decisão e taxa juntos só se aprovado. Recusa obsoleta permitida para limpar pendência. requestedAt/decidedAt serverTimestamp.
- Verde observado: node --test tests/fee-change.test.cjs, 12/12 pass, 0 falhas (26/11/2026).
- Regras: DRIVER não altera deliveryFee/feeZone; não toma entrega de outro; só cria proposal PENDING com snapshot atual e timestamp do servidor. Atualizações operacionais preservam pendência sem aprová-la.
- Limitação: testes de regras são contratos estáticos; emulator Firestore não executado. Sem publicação de regras, commit ou deploy. Validação final independente e double check permanecem pendentes.

## Validação final local
Checks validados por revisão independente delivery_map e double check root, evidências validation.md e dio.md. Build e regressão207/207. Limitações de produção e vault mantidas separadas; não são alegadas como executadas.
