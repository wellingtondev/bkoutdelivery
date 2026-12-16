# CRM-EST-20261216
skill_name: cim
skill_version: 1.0.1
skill_source: C:/Users/Pc Gamer/.codex/skills/cim/SKILL.md

SIM → FIO. Solicitação da loja para baixar estoque na venda. Antes, normalizedItems preservava apenas descrição, quantidade e preço. O datalist perdia a identificação da variação.
Plano FIO. Vincular por ID explícito, ajustar saldo na transação das vendas com ou sem entrega, estornar pela diferença, rejeitar falta de saldo. Sem migração de vendas antigas. Validar com testes e build.
FIO → DIO CRM-EST-20261216. Build Angular OK, test:features 259/259. Revisão local parcial. crm.service.ts aplica adjustSaleStock nas duas criações e em changeSale. crm.component.html vincula por seleção. Testes simulados de saldo, variações, repetição, edição e estorno. Pendente validação em produção. Sem alterações nas regras.
