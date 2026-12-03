# CRM da loja
cycle_id: crm-loja-20261203
Origem: solicitação do usuário em 03/12/2026. Entrada parcial: implementação local autorizada; vault não identificado, publicação Obsidian pendente.
## Escopo
- [ ] REQ-1 Clientes: nome, telefone, endereço Google/manual, tipo de produto e sabores reutilizáveis. TASK-1/2.
- [ ] REQ-2 Vendas manuais por cliente, itens, quantidades, preços, pedido e taxa separados; sem estoque. TASK-1/2.
- [ ] REQ-3 Última compra, total mensal, alertas após 15 dias e ranking de itens. TASK-1/2.
- [ ] REQ-4 Botão CRM na loja, marca atual, acesso exclusivo STORE, UI responsiva. TASK-2/3.
- [ ] REQ-5 WhatsApp: atalhos; eventos/tempo de espera dependentes de API/provedor. TASK-3.
## Entrevista
Pergunta enviada: possui API/provedor WhatsApp com webhook? Resposta: ainda não possui; preparar integração e usar atalhos. Backend de webhook preparado sem ativar; nenhum envio automático.
## Arquitetura
Angular standalone + Firebase existentes. Novas coleções crmCustomers, crmSales, crmFlavors restritas a STORE. Venda usa itens e total calculado em centavos, data local de negócio YYYY-MM-DD. Estatísticas de vendas CRM, sem duplicar entregas existentes. Sem importação automática de entregas. Última compra e inatividade derivados do histórico CRM, clientes sem compras indicados separadamente. Meses pelo calendário local Brasília.
## Tasks e ownership
- [ ] TASK-1 task01.md: modelos, domínio, serviço e regras; agente crm_data.
- [ ] TASK-2 task02.md: página CRM; agente crm_ui.
- [ ] TASK-3 task03.md: integração de rotas/menu, WhatsApp conforme resposta, documentação e revisão; root.
Validação: baseline, testes domínio (dinheiro/datas/ranking/alertas), serviço autorização/persistência, build, revisão independente. Sem envio real de mensagens ou implantação autorizada neste ciclo.
