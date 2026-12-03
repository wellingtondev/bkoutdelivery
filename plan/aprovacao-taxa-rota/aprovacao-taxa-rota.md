# Aprovação de taxa e custo de rota
Ciclo: aprovacao-taxa-rota-20261126. CIM1.0.1 SIM1.0.1 FIO1.2.1 DIO1.0.1 fontes canônicas C:/Users/Pc Gamer/.codex/skills. Entrada parcial: vault não identificado, publicação documental pendente. Checkout alvo H:/delivery/bkoutdelivery (identificado na correção anterior).
## Solicitação e escopo esperado (SIM)
- [x] REQ-1 Motoboy solicita taxa 10/12/15; taxa vigente preservada até aprovação.
- [x] REQ-2 Loja abre modal de pendências, aprova/recusa; atualizações em tempo real e autorização no Firestore.
- [x] REQ-3 Aprovação mostra cliente no Google Maps e zonas verde10/amarela12/externa15; ausência de coordenadas não inventa posição.
- [x] REQ-4 Loja visualiza rota ordenada desde retirada, distância, combustível estimado e custo/km, parâmetros editáveis.
Impacto novo confirmado pelo pedido; combustível confirmado na resposta; parâmetros iniciais e retorno a confirmar. Sem envio de mensagens, deploy ou pagamento de repasses.
## Entrevista
1. Média das taxas ou combustível/custo por km? Resposta: combustível e custo/km.
2. Consumo, preço e incluir retorno? Aguardando resposta; não usar valores inventados.
## Tasks
- [x] TASK-1 domínio/serviço de aprovação e regras (REQ1/2).
- [x] TASK-2 interfaces motoboy/loja e mapa (REQ1/2/3).
- [x] TASK-3 custo de rota (REQ4), parâmetros pendentes.
Estado: descoberta e análise; nenhuma implementação iniciada. Fonte da confirmação: solicitação direta do usuário.

## Arquitetura e decisões 26/11
Confirmação: pedido explícito e respostas da entrevista. Consumo35km/l preço6.10; retorno opcional inicialmente desligado (decisão comunicada). Baseline checkout alvo 175/175 testes verdes antes de mudanças.
Angular20/Firestore12, Google Maps existente. Preservar alterações preexistentes. Taxa vigente deliveryFee não muda em solicitação/recusa; só aprovação STORE transacional. Solicitação embutida feeChangeRequest com id, proposedFee, currentFee, requestedBy, requestedAt, status PENDING/APPROVED/REJECTED, optional decidedBy/decidedAt. Snapshot de endereço/lat/lng para evitar aprovação de destino alterado. Driver só solicita para entrega atribuída a ele, ainda em aberto. Uma pendência por entrega. Store revisão compara id e valor/destino originais. Sem dados novos no tracking público.
Rotas por motoboy e dia, ordem routeOrder; não inventar distâncias, só Google Routes distanceMeters. Somente botão calcular dispara API; abortar resultados obsoletos. Campos consumo/preço editáveis, retorno opcional. Combustível litros=km/35, custo=litros*6.10, custo/km=6.10/35; explicitar exclui manutenção e mão de obra.
## Contextos isolados FIO
TASK1 backend agente fee_backend: models/models.ts, novo core/fee-change.service.ts, firestore.rules e testes fee-change; sem editar UI.
TASK2 UI agente fee_ui: novo componente fee-approvals, driver.component.ts, delivery-map component (fitZones opcional). Não editar store: integração pelo coordenador após entrega. Contrato FeeChangeService.request(delivery,proposedFee), review(delivery,requestId,approve).
TASK3 rota agente route_cost: novo core/route-cost.ts, route-cost.service.ts, componente route-cost-summary e seus testes. Não editar store/serviço antigo. Input deliveries, shipments, driverNames, day (selectedDay).
REQ1/2 -> TEST fee-change (autorização, opções, manter taxa, aprovar, recusar, obsoleto/concorrência). REQ3 -> build/mapa fallback. REQ4 -> TEST route-cost (35/6.10, retorno, ordem, erros, distância incompleta).
Publicação de regras e deploy pendentes, sem aprovação remota alegada. Vault não identificado, somente relatório preliminar local.

3. Aprovação após conclusão? Resposta explícita: Sim, atualizar a taxa mesmo após concluir. Aprovação permanece permitida e atualiza fechamento; preserva status/pagamento/datas. Modal informa impacto. Revisão inicialmente questionou cenário; resolvido por decisão humana sem supor bloqueio temporal.

## Ampliação explícita 26/11 — custo semanal
- [x] REQ-5 Resumo semanal por motoboy das concluídas, distância/combustível total e média por dia trabalhado/entrega. Semana segunda-domingo selecionável. Sem misturar rotas abertas nos totais realizados.
- [x] TASK-4 domínio/componente semanal/testes, root contexto sequencial após integração; revisão independente delivery_map.
Método comunicado: por dia de conclusão Brasília, ordenar deliveredAt, uma partida da loja por dia, retorno final opcional. Histórico não registra retornos intermediários; apresentar estimativa e não gasto medido. Sem coordenadas não somar como zero; indicar incompletude. Consumo35/preço6.10 reutilizados dos parâmetros editáveis. TDD baseline201verde buildfinalpass.

## Encerramento local
ChefIA double check26/11: implementação local concluída e validada, validation.md. DIO preliminar dio.md. Implantação e vault não publicados; CIMparcial documental/remoto. O estado inicial de descoberta acima é histórico, superado por esta validação.
