# UaiDriver — loading e resolução de perfil no login

Ciclo: uaidriver-loading-login. Data:2026-11-07. Origem: pedido explícito usuário e imagens mostrando cadastro transitório antes painel.

## SIM / especificação

Confirmado: loading logo UaiDriver com círculo em volta para login e demais chamadas visíveis; aguardar respostaAPI antes exibir resultado. Impacto altera feedback e evita falso cadastro. Observado: perform já controla busy, mas template combina gateway.email com perfilnull enquanto snapshot ainda não retornou. Perfil desconhecido não equivale a cadastro ausente.

Sem dúvidas materiais: aplicar pedido autorizado. Vault não fornecido, preservar baseline externa e registrar reanálise local. Sem backend/novos cadastros em produção. Atualizações automáticasGPS/polling permanecem silenciosas, não bloquear interface a cada atualização.

- [x] REQ-1: overlay logo+círculo animado durante ações foreground até sucesso/erroAPI, inclusive login/início/upload/refresh/logout.
- [x] REQ-2: cadastro somente após perfilnull confirmado por snapshot bem-sucedido, sem flash de formulário enquanto pendente.
- [x] REQ-3: erroAPI encerra loading, apresenta erro/retry sem interpretar falha como ausência de cadastro; evita cliques duplicados e preserva acessibilidade/reducedmotion.
- [x] TASK-1: [task01.md](task01.md) cobre REQ1-3.

## MaestrIA / ConfIA

StackAngular20/Ionic/Material existente. Usar busy para operações performforeground e estado explícito resolução de sessão/perfil. Não incluir GPS/polling no overlay. Mesmo logoSVG utilizado no restante app. Testar pendência signIn e snapshot separadas, perfil existente/ausente, falha seguida retry, limpeza finally e bloqueio de duplicação. Browser com Promises adiadas no gateway DEMO, sem tempo artificial em produção.

Contexto isolado /root/loading_auth: app.ts/html/styles.css e testes/loading component. Root cuida browser/documentação/deploy; revisão independente ao fim.

## Evidências

Pendentes.

## FIO / validação final e entrega

Baseline49/49 antes alteração. RED observado2falhas novas antesimplementação; source implementada e testes alvo finais6/6verdes. ConfIA independente /root/review_loading executou55/55, sem achados bloqueantes. Cenários: login adiando autenticação e snapshot separadamente; erroperfil não é ausência; nulllegítimo permitecadastro; erroforeground limpa busy e não anuncia sucesso; duplicação bloqueada; backgroundfailure mantémperfil; resposta de outra sessão descartada; login snapshotfail oferece retry.

Build final main-ZWP4PTKD.js e styles-UTECB6YK.css, sucesso3.851s. Sem tempo artificial de loading em produção. Busy persiste até finalizar ação e carga de estado, com finally tanto em sucesso quanto erro.

Browser scripts/loading-browser-qa.cjs emDEMO: PASS390/1440 GoogleChrome. SignIn e snapshot controlados por Promises no gatewaydemo: overlay comlogo visível em ambas etapas, headingCadastrarLoja ausente mesmo noDOM, resolve somente apósperfil. RefreshAPI pendente/sucesso/erro, duplicação bloqueada, backgroundsemoverlay, login snapshotfail com retry pelo botão Carregar perfil novamente. Nenhum dado de produção criado.

Capturas dist/qa/loading-login-390.png e loading-login-1440.png. Root inspecionou390: logoSVG original centrada em anelroxo, fundo da tela, textoCarregando, sem formulário transitório ou overflow. Pedido visual do usuário atendido sem mudar identidade.

Browser regressão scripts/browser-qa.cjs PASS390/1440: cadastro/documentos/aprovação/oferta/aceite/código/GPS/tracking/limpeza/financeiro; isolamento de projetoFirebase validado. API realtimeGPS/polling não dispara overlay.

DeployHosting somente uaidriver-9ab23, versão https://uaidriver-9ab23.web.app/. ChefIA doublecheck: REQ1-3 e task01 aprovados com revisão independente e browser. Sem pendências técnicas.

## DIO / reanálise observada

REQ1 confirmado pela estruturaAPIloading e busyforeground com logo+anel. REQ2 confirmado por profileResolved dependente do snapshotready e e-mail correspondente, needsProfileResolution antes do ramo cadastro. REQ3 confirmado por retry, performfinally, inert de conteúdo e reducedmotion. Evidência observável no repositório e navegador; certeza observado/confirmado. Baseline externa preservada e publicaçãoObsidian parcial por vault ausente. Sem alteraçãobackend.
