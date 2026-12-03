# Limpeza automatica das entregas as 22h
Cycle ID: limpeza-entregas-22h-20261103.
Status: implementado e validado localmente; ativacao remota pendente. Usuario confirmou "Confirmado e pode aplicar" em 2026-11-03.
Projeto: H:/delivery/bkoutdelivery. Vault: nao identificado.
Origem: usuario solicita apagar automaticamente entregas nao concluidas ate22h do mesmo dia para nao reaparecerem no dia seguinte.

## Escopo proposto
- [x] REQ-01: Implementacao local as22h no fuso America/Sao_Paulo, excluir nao concluidas do dia ou anteriores; preservar futuras e DELIVERED. ChefIA, validation.md e delivery.md. Ativacao remota pendente.
- [x] REQ-02: Remover tracking e referencias de rota sem alterar concluidas; revalidar status na transacao. ChefIA, TEST-02/03 e validation.md.
- [x] REQ-03: Backend agendado sem dependencia do navegador e filtro no painel. ChefIA, SDK real importado e TEST-05/06. Publicacao pendente, nao declarado ativo em producao.
- [x] REQ-04: Legados sem inventar datas e recuperacao com cursor. ChefIA, TEST-01/03/04 e validation.md.

## Entrevista
1. Pergunta: Confirma exclusao definitiva as22h de todas as nao concluidas do dia agendado, inclusive em rota e ja pagas, preservando concluidas e futuras?
   Resposta: "Confirmado e pode aplicar"; inclui em rota e pagas, preserva concluidas e futuras.

## Evidencias de descoberta
- firebase.json configura apenas regras Firestore; nao ha diretorio functions na raiz.
- Painel motoboy filtra status/dono, mas inclui pendencias de dias anteriores.
- Exclusao manual existente e transacional e remove tracking/ajusta manifesto e estimativas.
- Dia da entrega existente prioriza deliveryDate, createdAt em SaoPaulo e data legada da remessa.
## Tasks
- [x] TASK-01: Rotina agendada, exclusao transacional e recuperacao - task01.md - REQ-01, REQ-02, REQ-04; validado localmente.
- [x] TASK-02: Retirar vencidas da lista operacional do motoboy - task02.md - REQ-03, REQ-04; validado localmente.

## Arquitetura aprovada
Angular20/Firebase12 existentes preservados. Adicionar backend Firebase Functions Node22, agendamento v2 America/Sao_Paulo a cada15 minutos (inclui22:00); execucoes antes22h removem apenas dias anteriores, apos22h tambem o dia atual. Cada exclusao revalida data/status da entrega e documentos associados em transacao. Consulta por remessa e status evita exigir indice collection-group novo. Processamento paginado e sequencial, repeticao idempotente. Timestamps legados seguem prioridade deliveryDate/createdAt/data remessa. Sem data conhecida nao apagar.
Frontend usa helper puro e relogio reativo (atualiza com tela aberta e ao retomar aba), sem excluir pelo navegador. Servidor nao depende da presenca de usuarios. Separacao de implementacao: /root/cleanup_backend e /root/cleanup_frontend; coordenador integra e revisor independente ConfIA valida.
Baseline observada: node --test tests/*.test.cjs 160/160 antes das alteracoes.
Double check ChefIA: tarefas e requisitos tecnicos locais reconciliados com validation.md e delivery.md. Suite175/175, build exit0, browser desktop/mobile PASS. Publicacao Firebase e consolidacao Obsidian nao realizadas nem incluidas nesta confirmacao tecnica local.
## Dependencias
Agendamento requer backend configurado e publicacao. Nao ha evidencia local de scheduler implantado ou autenticacao para deploy. Publicacao Obsidian depende do vault.
