# Evidência técnica — CRM
cycle_id: crm-loja-20261203
producer: FIO
status: conditional
Data lógica: 03/12/2026
Baseline: 210 testes verdes antes das alterações.
Domínio/serviço: vermelho inicial relatado pelos agentes por ausência dos módulos, depois oito testes verdes. UI inicialmente falhou após integração por mock do componente e Error de contexto VM; corrigido no isolamento. Template inicialmente falhou por bloco @if, resolvido; build final passou.
REQ-1: crm-domain/crm-service/crm-ui testam campos, coordenadas, edição e preferências; UI real de prévia em 390px salvou Cliente de validação manual com sabor selecionado.
REQ-2: testes soma em centavos, campos inválidos, cliente inexistente e rejeição sem perder formulário. UI fixture registrou 2 itens a R$25 = R$50, taxaR$10 e totalR$60.
REQ-3: tests limite estrito >15dias, mês e ranking normalizado. UI mostrou Ana20dias, depois venda atual última compra03/12, mêsR$50 +taxasR$10, alerta1→0, ranking2un/R$50.
REQ-4: storeGuard na rota /loja/crm, botão na loja, serviço valida perfilSTOREativo fresco e limpa apóslogout, regrascoleçõesSTORE. Screenshots CUA desktop e mobile confirmaram marca/lobo, abas, cards e empilhamento. Referência do usuário era localização do botão, não mockup pixel-exato de CRM.
REQ-5: links wa.me e WhatsAppWeb sem envio automático. 8 testes de assinatura, bindingconta/número, GET, payloadraw, timer, replay/outoforder e persistência. Servidor/opção de configuração prontos, NÃO implantados. CUA não enviou mensagens.
Limitações: nenhum Firebase emulator ou evento WhatsApp real; Google Places reutiliza integração existente, não foi consultado em cadastro real nesta validação. Revisão independente pós-implementação não concluída: agentes interrompidos por limite de uso. Testes executados e revisão integrada pelo coordenador; não alegar aprovação independente. Interface testada com fixture, não conta produção.

## Incremento: aviso de sete dias (03/12/2026)
Origem: usuário pediu sininho no CRM e painel da loja, exemplo Gabriela há7dias. Regra interpretada como >=7 dias, substitui >15 anterior. Componente compartilhado somente nos dois headers; badge e lista por nome/dias, atualiza via snapshot e data local a cada minuto. Sem histórico não gera aviso; nova compra retira aviso. Serviço usa contagem de consumidores para não interromper listeners ao navegar entre CRM/painel. Testes acrescentados para limite7, nova compra e lifecycle compartilhado. Validação técnica em execução; nenhuma regra Firestore nova necessária.


## Incremento: venda integrada à remessa — 03/12/2026
Solicitação: selecionar remessa ao lançar venda e criar entrega preenchida com o cliente do CRM, redirecionando à remessa.
Implementado: transação única CRM/entrega/tracking, chave idempotente por formulário, cópia do cadastro e pagamento, taxa manual preservada e navegação por data/remessa. Endereço manual sem coordenadas continua permitido. Regras locais aceitam os vínculos novos; publicação não executada.
Validação focal: 15 testes CRM passaram, incluindo gravação conjunta, ausência de gravações com remessa inexistente, repetição idempotente, endereço manual e redirecionamento. Build de produção aprovado. Revisão independente e validação de regras no emulador continuam pendentes conforme limitações anteriores do ciclo.
Validação final do incremento: 238 testes passaram; build de produção aprovado.


## Ajuste visual da loja — 03/12/2026
Custos de entrega inicia recolhido via details nativo. Menu movido para faixa abaixo do título, com aparência do CRM, ações preservadas e duas colunas no celular. Removido agrupamento duplicado de rotas em aberto.

## Alterar e excluir vendas — 03/12/2026
Implementado na lista de vendas: edição de itens, data, taxa e observações; cliente e vínculo de remessa preservados. Transação sincroniza valores/itens na entrega e tracking, preservando status e pagamento. Exclusão confirmada remove venda, entrega e tracking atomicamente, inclusive registros concluídos; totais reativos refletem a remoção. Vendas antigas sem entrega também suportadas. Regras limitam operações à loja ativa e preservam vínculo na edição. Publicação das regras pendente; emulador e revisão independente não executados.

## Estoque no CRM — incremento
Escopo solicitado: categorias e subcategorias, produtos associados, entrada e correção de unidades, consulta rápida. Implementado em componente próprio com busca, filtro incluindo subcategorias, totais e saldo zerado destacado. Saldos inteiros não negativos e limite de 1.000.000; entradas via transação. Apenas loja ativa acessa coleções stockCategories/stockProducts. Vendas permanecem independentes do estoque, informado na interface. Publicação de regras, emulador e revisão independente pendentes. Ciclo parcial conforme limitações já registradas.

## Entrega opcional na venda — 04/12/2026
Escolha explícita Sim/Não antes de salvar. Não salva somente CRM com chave idempotente, permanece na aba e não altera/vincula entrega manual. Sim mantém fluxo existente. Edição de venda preservada. Sem mudança de regras.

## Taxa do endereço no CRM — 04/12/2026
Antes, CRM localizava endereço mas não cotava zonas. Agora calcula a partir das coordenadas selecionadas e zonas vigentes; mostra badge no cadastro e card. Override opcional 10/12/15 persistido no cliente, removido ao mudar endereço. Venda utiliza taxa na seleção do cliente. Sem ponto/zonas fica não definida, nunca presume valor. Regras atualizadas requerem publicação.

Mapa de zonas no cadastro: botão expansível, polígonos das zonas vigentes e ponto do endereço selecionado. Badge de taxa permanece visível; mapa somente leitura. Estados sem coordenadas/configuração e erro explícitos.

## Mapa CRM e ranking mensal
Mapa passa a consultar somente crmCustomers, um ponto por cadastro válido; marcadores de entregas removidos da visualização sem exclusão de registros. Ranking por soma de pedidos sem taxas no mês, somente clientes cadastrados. Empates usam quantidade de compras e nome. Indicação para premiação, sem emissão automática de cupom pois valor/regras não definidos.

## Calendário de vendas
Filtro por dia e mês, contagem no calendário e totais separados de pedidos/taxas. Vendas expansíveis com edição e exclusão existentes. Edição leva ao formulário preenchido. Datas de compra civis, sem conversão de fuso. Sem alteração de regras.

## Resumo de venda WhatsApp
Botão nas vendas abre modal editável com cadastro, itens, totais, remessa/pagamento vinculados, contagem/ranking do mês da venda e ordinal diário por criação/id. Ordinal é posição das vendas existentes, pode mudar com exclusão anterior (explicado no modal). Não envia mensagem. Sem vínculo, informa campos ausentes para preenchimento manual. Clipboard com seleção alternativa.

## Tipos múltiplos no cliente
Seleção por chips, cadastro de novo tipo adiciona à seleção sem substituir anteriores. Lista productTypes persistida, productType legado preservado como primeiro item. Clientes antigos usam fallback. Busca, card e resumo WhatsApp exibem todos. Regras locais atualizadas; publicação pendente.

Pagamento agora independente da criação de entrega. Forma e parcelas persistidas em crmSales, edição sincroniza metadata da entrega preservando status pago. WhatsApp usa forma da venda primeiro, fallback legado entrega. Regras precisam publicação.

## Observação do endereço do cliente
Campo opcional até 500 caracteres independente do endereço/Google. Novas entregas do CRM copiam snapshot das instruções para notes junto da observação da venda; edição da venda preserva instruções. Não altera entregas anteriores nem tracking público. Regras locais atualizadas.

## Subcategorias e consulta do estoque
Cadastro explícito categoria/subcategoria, produto seleciona principal e depois subcategoria. Vendas oferecem sugestões do estoque via datalist, com saldo/categoria e texto manual livre; preço e baixa seguem manuais. Loading Blackout em carregamento/salvamento CRM e estoque, respeitando movimento reduzido.

## Variações e exclusão do estoque
Campo opcional de variação por registro, saldo independente; busca CRM inclui descrição da variação. Exclusão de produto com confirmação, restrita à loja ativa, sem apagar vendas históricas. Regras locais atualizadas requerem publicação.

## Múltiplas variações por produto
Formulário com tipo de variação, opções e saldo individual; gravação transacional conjunta, validação de duplicatas/quantidades. Listagem agrupada por categoria/nome, ajuste e exclusão por opção. Mantém schema existente, sem nova regra.

## Cards compactos do estoque
Produtos recolhidos por padrão via details/summary nativos, cabeçalho com categoria, nome, opções e unidades. Conteúdo expandido com variações e ações compactas. Sem alteração de dados/regras.

## Adicionar opção a produto existente
Botão no card expandido abre formulário de tipo/opção/saldo inicial, reutiliza cadastro transacional de variações e mantém saldos existentes. Detecta opção repetida no catálogo carregado e orienta incluir estoque. Sem mudança de regras.

Cadastro de nova variação movido para dialog modal nativo, com produto identificado, cancelar/fechar, bloqueio enquanto salva e erros dentro do modal. Card permanece compacto.

## Clientes compactos
Cards começam recolhidos via details/summary nativos com nome/telefone; expansão revela endereço, preferências, estatísticas e ações. Grid não estica card vizinho; sem mudança de dados ou regras.

## Detalhes do produto em modal
Botão + do card abre dialog com variações, saldos e ações; listagem continua compacta. Detalhes acompanham sinais do estoque; fechamento bloqueado ao salvar. Clientes não alterados.

## Reposição de estoque
Seção compacta recolhível com contagem sempre visível, limite editável na sessão (padrão 3), lista global por menor saldo e destaque de zerados. Botão Repor abre modal do produto com inclusão de saldo da opção escolhida. Sem novas regras.

## Notificações por usuário e desempenho — 15/12/2026
Sininho e central compartilham alertas. Cada leitura grava a data da última compra em users/{uid}/crmAlertReads/{customerId}. O indicador de inativos continua independente das leituras. A nova compra inicia outro período. O calendário agrupa vendas por data e os cartões reaproveitam estatísticas por cliente. Build aprovado, 257 testes passaram com Firestore simulado, incluindo troca de conta e novo período. Mediana de 35 execuções locais de inactiveCustomers para 104 clientes e 114 vendas sintéticas caiu de 1,918 ms para 0,156 ms. Sem validação de produção ou publicação de regras. A nota da Vercel depende de novas visitas após o deploy.
