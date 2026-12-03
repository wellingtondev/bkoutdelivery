# UaiDriver — busca de destino e menu inferior

Ciclo: uaidriver-destino-menu. Data2026-11-07. Origem: pedido explícito usuário e imagens visão loja.

## SIM / especificação confirmada

Adicionar sugestões Google no endereço da entrega como na retirada. Mover ações Nova entrega,Entregas,Histórico,Ofertas,Financeiro para menu inferior fixo com ícones, semelhante navegação mobileInstagram, mantendo identidadeUaiDriver. Impacto: complementa endereçamento e altera navegação loja. Pedido claro autoriza implementação sem nova entrevista; motoboy/master preservam funções compatíveis. Vault não informado, baseline externa preservada.

- [x] REQ-1: destino usa mesmo GooglePlaces da loja, seleciona endereço e ponto, com ajuste manual; resultados sem número permitem prévia e exigem confirmação manual.
- [x] REQ-2: loja recebe menu inferior fixo com5ações e ícones; Nova entrega abre formulário separado da listaEntregas; Histórico/Ofertas/Financeiro acessíveis e opção ativa indicada.
- [x] REQ-3: remover botões/cartões redundantes superiores da loja; manter acesso início/retirada e perfil; menu respeita safearea e não encobre conteúdo nem aparece em login/master/tracking.
- [x] REQ-4: preservar loading,permite cancelamento de buscas obsoletas, publicação só com destino válido, navegação responsiva e acessível.
- [x] TASK-1: [task01.md](task01.md) cobreREQ1-4.

## MaestrIA / ConfIA

Angular20/Ionic/Material existentes. Parametrizar AddressField reutilizável para label/help/name/IDs sem copiar Places. Destino tem previewCenter distinto de ponto confirmado. Nova seção formulário separa lista. ÍconesSVG locais sem dependência rede. Navbar loja fixa fora scroll com espaço correspondente no conteúdo e safearea; loading impede interação. Motoboy conserva rotas atuais.

Cenários: Google real destino número, rua sem número e erro, edição invalida ponto; menu5ações+seleção, abrir formulário/lista, persistir destino publicado, manter bar após scroll e último botão visível, logout esconde menu, regressãoGPS/loading. Browser390/1440 e larguraestreita360. Root prepara scripts e revisão independente; implementação única isolada agente /root/destination_bottomnav app/address-field/styles e testes. Sem backend ou dados reais novos.

## Evidências

Pendentes.

## FIO / entrega técnica

Baseline55/55 anteseditar. RED3casos de navegação observado antesimplementação. Suite59/59 validada independentemente /root/review_destination_nav apóscorreçãoDOM. Testes destinos incluem contexto/IDs, guardpoint, resetpreview e preservação draft na navegação. Buildfinal main-IMNCST6S.js, sucesso4.821s. Fonte anterior main-UNLTU4PK.js invalidada pelo achado abaixo, nunca publicada.

FalhaConfIA resolvida: markupnavbar não havia sido inserido por substituição silenciosa, embora getters/CSS compilassem. Root browser timeout e revisão rg semmarkup detectaram. Agente corrigiu inserção poríndice com assert, revisor reinspecionou nav foraioncontent e repetiu59/59. Histórico preservado task01.

Browser scripts/destination-nav-browser-qa.cjs: PASS360/390/1440 Google real Avenida Alfredo de Faria87 Uberaba. Sugestões destino, número preservado, edição invalida point, clique manual, publicação com destino/valores persistidos, cincoitensfixos/aria-current, formulário/lista separados, botãoPublicar acima da barra, sem overflow, início pela logo e perfil peloavatar, logout semmenu. Guardconfig.demo impede gravação em produção.

Root inspecionou screenshots dist/qa/destination-suggestions-360.png e bottom-menu-form-390.png: campoGoogle com atribuição, cincoícones alinhados no rodapé com indicadorroxo, rótulos legíveis em360, identidadepreservada, botãoPublicar visível e espaço inferior reservado. Capturas também390/1440. Referência do usuário define fluxo/layoutmobile, sem protótipo exato de rodapé fornecido.

DeployHosting somente projeto uaidriver-9ab23 concluído https://uaidriver-9ab23.web.app/. Backend preservado. Script de regressão browser-qa.cjs adaptado à navegação nova da loja; driver mantém workspace-nav.

## DIO / reanálise

REQ1 confirmado em AddressField parametrizado e destino integrado ao Places existente, point e previewseparados. REQ2 confirmado por menuDOM e navegador em3larguras. REQ3 confirmado por remoção cartõessuperiores, logoInício, avatarperfil e padding/safearea. REQ4 confirmado por guarda publicação, loadinginert e revisão independente. Certeza observado/confirmado pelasfontes e execução, não pelo pedido isolado. Baseline externa preservada; publicaçãoObsidian parcial por vault ausente. Sem pendência funcional conhecida.

Regressão completa final scripts/browser-qa.cjs PASS390/1440 e isolamentoFirebase: cadastro/documentos/aprovação/oferta/aceite/código/GPS/tracking/conclusão sequencial/limpeza/financeiro. Ensaios intermediários detectaram sincronização do roteiro ao voltar da aba de tracking: DOM ainda mostrava botão da entrega anterior enquanto estado já era próxima. Roteiro agora traz a aba à frente, aguarda GPS atual e correspondência do DOM com a entrega emtrajeto antes concluir. Sem alteração de código de produto por esse ajuste. Carregamento visual Google foi validado separadamente no roteiro destino em3larguras, e não é pré-condição da regressão de negócios.
