# Retirada e rastreamento UaiDriver

Cycle ID uaidriver-retirada-tracking. Solicitação em 07/11/2026. Escopo confirmado pelo usuário nas três respostas.

- [x] REQ-1 Motoboy aceitar a taxa anunciada ou loja aceitar a oferta, com reserva atômica.
- [x] REQ-2 Rastrear deslocamento para retirada e exigir código para iniciar as entregas.
- [x] REQ-3 Rastrear cada entrega até sua conclusão, com posição atualizada.
- [x] REQ-4 Limpar dados ao concluir o conjunto, preservando consistência e entregas em andamento.

## Decisões confirmadas

1. Apagar endereços, links e GPS ao concluir o grupo, preservando histórico resumido e valores.
2. Código visível à loja e link público por entrega.
3. Grupo de retirada por loja e motoboy. Novas reservas após confirmar a retirada entram em um novo grupo.

## Tasks e contextos

- [x] task01 Backend, transações, código de retirada, aceite direto, GPS e limpeza. Responsável uai_backend, arquivos backend e firebase.json.
- [x] task02 Interface, estados, gateway e mocks. Responsável uai_frontend, arquivos app.ts, app.html, styles.css, gateway.ts, model.ts, demo.ts e demo.test.cjs.
- [x] task03 Mapa e visualização pública de tracking, coordenador GPS, testes integrados e publicação. Responsável root. Validação independente pelo contexto validation.

## Contrato de integração

Grupo `pickupGroups` com storeId, driverId, status `TO_PICKUP | IN_TRANSIT | COMPLETED`, deliveryIds, activeDeliveryId opcional e location atual. Código guardado fora do documento de leitura direta e retornado apenas à loja pelo snapshot.

Entregas com pickupGroupId e trackingToken. Estados `OPEN | ASSIGNED | PICKED_UP | IN_TRANSIT | COMPLETED | CANCELLED`. Após confirmar o código, a primeira entrega do grupo fica IN_TRANSIT e as demais PICKED_UP. Ao concluir, a próxima inicia. O tracking público revela GPS somente enquanto a própria entrega está em trajeto.

Ações `acceptDelivery {deliveryId, expectedFeeCents}`, `preparePickup {deliveryId}` para registros anteriores sem grupo, `confirmPickup {groupId, code}`, `updateLocation {groupId, lat, lng, accuracy, sampledAt}` e complete existente. Aceite de oferta pela loja usa o mesmo agrupamento. Código com seis dígitos, validação e limite de tentativas no servidor.

Snapshot inclui pickupGroups, resumos históricos em deliveries com endereço ausente e dados de geolocalização atual. Firestore tracking/{token} permite somente get público por token imprevisível, sem listagem/escrita. Grupo privado acessível por get apenas aos participantes autenticados e aprovados, sem código público. O navegador usa listeners para GPS e tracking.

Links públicos em `#track/TOKEN`, hospedados no Firebase Hosting do UaiDriver. GPS real depende de permissão do dispositivo e página aberta, com estado de posição desatualizada.

Limpeza financeira e encerramento devem ser idempotentes, com grupos limitados e exclusão paginada de ofertas se necessário. Nenhuma limpeza de grupo pode remover entregas de outro motoboy ou de uma retirada futura.

## Evidências

O projeto anterior BKOUT será consultado para localizar geolocalização, rastreamento e limpeza. A implementação só seguirá após resolver as decisões que alteram retenção, visibilidade e agrupamento.

## Entrega e revalidação

ChefIA marcou os requisitos após validação independente de validation/ConfIA e conferência da implementação no repositório. Foram consultados LocationService e os modelos de tracking do BKOUT; a nova implementação mantém o contexto Firebase próprio do UaiDriver.

Suíte integrada observada pelo coordenador teve 32 testes aprovados. A versão final do backend, incluindo regressões adicionais de disputa entre aceites e deduplicação de histórico, teve 21 testes aprovados em revisão independente. Frontend teve oito testes e GPS dois cenários de cancelamento/resposta tardia. Compilação de produção aprovada.

Chrome em 390 e 1440 pixels executou cadastro com documentos, aprovação, oferta, aceite direto, um grupo de duas entregas, código, GPS simulado, tracking público, conclusão sequencial, expiração do link e total financeiro preservado. Roteiro bloqueia execução fora do modo demo.

Publicação real concluída em 07/11/2026. marketplace e pickupCleanup em us-central1, geração 2, estado ACTIVE. Regras Firestore e Storage publicadas e Hosting liberado em https://uaidriver-9ab23.web.app/. Primeiro deploy do novo gatilho encontrou propagação de permissões Eventarc; repetição posterior criou-o com sucesso. As tentativas automáticas da limpeza foram habilitadas com --force, após verificação de idempotência e escopo autorizado.

Verificações remotas sem inserir dados fictícios no Firebase: master recebeu role MASTER, anônimo recebeu401, não havia cadastros ou grupos. Link de tracking inexistente abriu a tela de encerramento sem login; get anônimo por token devolveu404 e listagem de trackings403. Google Maps no domínio público carregou tiles.

Limites operacionais: GPS exige app aberto e permissão; não houve ensaio físico de percurso com aparelho. Grupos comportam até 20 entregas e reservas posteriores formam nova retirada. A política apaga somente dados operacionais das entregas e conserva os resumos financeiros confirmados pelo usuário. Vault ausente impede publicação de baseline Obsidian.
