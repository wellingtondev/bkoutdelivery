# TASK-4 — REQ5
Ciclo aprovacao-taxa-rota-20261126. Contexto root semanal separado da integração concluída. Arquivos core/weekly-route-cost.ts, components/weekly-route-cost/*, tests/weekly-route-cost.test.cjs e integração route-cost-summary.
- [x] Arquitetura: agrupar concluídas por driver/dia, ordenar deliveredAt, semana MonSun; usar RouteCostService existente (Google), total só quando todas rotas válidas.
- [x] TDD.
- [x] Implementação.
- [x] Revisão independente.
- [x] Double check.

## Validação final local
Checks validados por revisão independente delivery_map e double check root, evidências validation.md e dio.md. Build e regressão207/207. Limitações de produção e vault mantidas separadas; não são alegadas como executadas.
