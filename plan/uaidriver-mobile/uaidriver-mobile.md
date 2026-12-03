# UaiDriver mobile

Cycle ID: uaidriver-mobile-20261106. Estado: implementacao local validada; ciclo parcial por configuracao/provas nativas e publicacao pendentes.
Origem: solicitacao do usuario de 2026-11-06 e imagem UaiPod como referencia visual, sem instrucoes operacionais na imagem.
Projeto: aplicativo mobile separado do Blackout Delivery, em Ionic + Angular + Angular Material, com Capacitor para Android/iOS. Vault nao identificado.

## Requisitos propostos
- [ ] REQ-01: Marca UaiDriver, tela inicial com entrada e cadastros separados para lojista e motoboy.
- [ ] REQ-02: Cadastros pendentes de aprovacao; usuario master wellingtonfelipi@yahoo.com.br aprova/rejeita. A autorizacao do papel master precisa ser aplicada no servidor, sem autopromocao pelo aplicativo.
- [ ] REQ-03: Lojista aprovado informa endereco de retirada e cadastra entregas com destino, taxa individual e forma de pagamento. Quantidade disponivel deriva das entregas abertas. Sem mapa de clientes nem zonas de preco.
- [ ] REQ-04: Motoboy aprovado visualiza lojas no mapa, quantidades e taxas disponiveis. Enderecos de destinatarios ficam privados ate existir atribuicao.
- [x] REQ-05: Contraproposta por entrega; aceite transacional reserva ao motoboy pelo valor vigente e libera o destino. Validacao local em validation.md e delivery.md.
- [ ] REQ-06: Preparar builds nativos, identidade visual, configuracoes de permissoes e roteiro de assinatura/publicacao. Envio as lojas depende de contas, credenciais e ambiente nativo; nao implica publicacao automatica.

## Entrevista
1. Pergunta: oferta por entrega ou por lote da loja? Proposta inicial: oferta por entrega, com aceite reservando-a para o motoboy e liberando o destino.
   Resposta: "Aceito sugestão pode gerar o APP". Oferta individual, aceite reserva a entrega e libera o destino apenas ao motoboy atribuido.

## Limites e riscos
Separar projeto mobile e ambiente de dados do app atual. Usar imagem como referencia estetica, sem reutilizar o logotipo UaiPod. Contas e chaves de assinatura nao devem ser gravadas no repositorio. Pagamento informado nao significa intermediacao financeira.

## Tasks
- [x] TASK-01 Backend e acesso - task01.md - REQ-02 a REQ-05, validado localmente.
- [x] TASK-02 Aplicativo Ionic/Angular/Material - task02.md - REQ-01 a REQ-05, validado localmente.
- [ ] TASK-03 Integracao e preparacao mobile - task03.md - REQ-06. Build web e sync aprovados; validacao nativa, assinatura e publicacao pendentes.

REQ-01 a REQ-04 verificados localmente; ativacao do Firebase de producao e publicacao nao confirmadas. Relatorios: delivery.md, validation.md e dio.md.
