# TASK-01 - Limpeza no servidor
Cycle ID: limpeza-entregas-22h-20261103. Requisitos REQ-01, REQ-02, REQ-04.
Escopo autorizado: functions/** e tests/delivery-cleanup.test.cjs. Contexto isolado /root/cleanup_backend.
Dependencia: especificacao confirmada e baseline160 verde. Independente da task02; nao alterar fonte Angular.
Arquitetura: Firebase Functions v2 scheduler Node22, America/Sao_Paulo. A cada15 minutos com corte diario22h e recuperacao de antigos durante dia. Paginacao por remessa/status, transacao idempotente com revalidacao de conclusao/data e token proprio; remove entrega/tracking/manifesto e limpa ETA restante sem alterar entregas concluidas.
Criticos: nenhum delete de futuro/concluida/desconhecido; corrida com confirmacao/reschedule aborta exclusao; falha de uma entrega nao impede outras e provoca retry observado; operacoes/volume limitados; respeitar dados legados sem inventar data.
TEST-01 corte21:59/22:00/fuso/meia-noite/legado; TEST-02 transacao/tracking/rota; TEST-03 concorrencia/retry/idempotencia/paginacao.
## Checklist
- [x] Arquitetura - validado; MaestrIA, promovido ChefIA; fonte firebase.json/servico/regras e documentacao oficial, cursor persistente admin-only para limites de execucao.
- [x] TDD - validado; testes vermelhos para backend ausente antes de implementar, regressao de tracking/cursor vermelha antes de corrigir; evidencias do contexto /root/cleanup_backend, promovido ChefIA.
- [x] Implementacao - validado; CodIA /root/cleanup_backend, 10/10 focados, lock de dependencias e importacao real SDK; promovido ChefIA.
- [x] Validacao independente - validado; /root/validation, validation.md,15/15 focados integrados. Double check ChefIA em delivery.md.

Falha de validacao - status: resolvida. Motivo: tracking sem IDs tratado como proprio. Evidencia: revisao ConfIA. Acao: abortar candidato sem gravacao se tracking existente nao comprova ambos IDs.
Falha de validacao - status: resolvida. Motivo: varredura com limite reiniciava sempre em prefixo futuro. Evidencia: revisao ConfIA e regressao de budget. Acao: persistir cursor admin-only em cleanupState/expiredDeliveries, inclusive remessas vazias.
Limites: rotas invalidas/maiores100 ou tracking ambiguo exigem correcao operacional e retry; sem exclusao parcial. Nenhuma execucao/deploy remoto. Node22 e alvo; testes locais Node24.15 e Firestore simulado.
