# TASK-02 - Painel sem vencidas
Cycle ID: limpeza-entregas-22h-20261103. Requisitos REQ-03, REQ-04.
Escopo autorizado: src/app/core/delivery-expiration.ts, src/app/pages/driver/driver.component.ts e testes frontend relacionados. Contexto isolado /root/cleanup_frontend.
Dependencia: especificacao confirmada e baseline160 verde. Independente da task01; nao alterar backend.
Arquitetura: helper puro reaproveita deliveryDay/saoPauloDay. Hoje antes22h visivel; hoje apos22h ou dias passados removidos da lista operacional. Futuras preservadas; sem data nao inferir vencimento. Historico de concluidas intacto. Relogio reativo com timer e retomada da aba, cancelar timer/listener no destroy. Nunca excluir dados pelo navegador.
TEST-04 limites22h/fuso/legado; TEST-05 jobs/rota/grupos e atualizacao sem novo snapshot; TEST-06 limpeza de recursos e regressao confirmacao.
## Checklist
- [x] Arquitetura - validado; MaestrIA, promovido ChefIA; helper existente e filtro jobs, timer30s e focus/visibility.
- [x] TDD - validado; 4/4 vermelhos por politica ausente/clock nao implementado antes de implementar; cenario GPS removido adicionado apos achado; promovido ChefIA.
- [x] Implementacao - validado; CodIA /root/cleanup_frontend,10/10 focados incl confirm/groups; promovido ChefIA.
- [x] Validacao independente - validado; /root/validation, validation.md; QA root desktop1440/mobile390 passagem21:59para22 sem snapshot, abertas2->0 e rota2->0, historico intacto e sem overflow/pageerrors.

Falha de validacao - status: resolvida. Motivo: GPS continuava ativo se entrega sumisse no servidor antes do tick. Evidencia: revisao ConfIA e novo teste. Acao: encerrar GPS quando ID ativo ausente apos loading terminar, sem parar durante carga transitoria.
Suite integrada175/175 e build Angular exit0. Recursos timer/listeners cancelados no destroy. Nenhuma exclusao pelo navegador.
