# UaiDriver — falha Google Places e cadastro manual

Ciclo: uaidriver-places-manual. Data2026-11-07. Origem: usuário informa erro Places no domínio publicado e pede alternativa manual para incluir entregas.

## SIM / especificação

Confirmado: endereço destino pode ser informado manualmente quando Googlefalha/nãoencontra, sem bloquear criaçãoentrega. Impacto complementa entrada de destino, sem inventar coordenadas nem alterar endereço retirada. Investigar origem real antesatribuir culpa à chave. Backend observado já aceita destino textual com destination opcional. Não trocar chave compartilhada do BKOUT àscegas.

- [x] REQ-1: opção explícita Digitar endereço manualmente visívelsempre no destino, preserva texto, interrompe sugestões/consultas, permite retorno à busca.
- [x] REQ-2: modo manual cria entrega com texto e valores sem obrigar pino, sem coordenada falsa; modoGoogle e retirada continuam exigindo ponto; reset no sucesso/logout.
- [x] REQ-3: testar falha real/diagnósticoGoogle e validar interface com APIsbloqueadas, sucesso/erro e responsividade.
- [x] TASK-1: [task01.md](task01.md) frontend/teses, agenteisolado manual_destination.
- [x] TASK-2: [task02.md](task02.md) diagnóstico/scriptsQA/docs root, arquivossem sobreposição.

## MaestrIA e ConfIA

Reutilizar AddressField com allowManual/manual/manualChange sódestino. AppdestinationManual controla validação; omitir destination do payload se ausente. Backend/FirebaseFunctions nãoalterados. Guardasdemoconfig nos testes impedem dados emprodução. Revisor independente review_manual.

Baseline62/62 antesimpl, RED3 observado, fontefinal65/65verde declaradoagente. Browsermanual: SDKGooglebloqueado → erro → escolha manual → endereço/fee publicados semcoords; modoGoogleguard e reset/toggle; larguras390/1440.

## Diagnóstico observado

scripts/places-origin-probe.cjs consultou diretamente Places com chave compartilhada em origens https://uaidriver-9ab23.web.app e localhost: sucesso,1sugestão AvenidaAlfredodeFaria87. Portanto, não observado API_KEY_INVALID neste teste.

scripts/places-hosted-ui-probe.cjs abriu bundle publicado no domínio real com configDEMO interceptado e semlogin/gravaçõesreais. ConsoleGoogle acusou: Maps Demo Key limit reached, daily quota Maps JavaScript2D atingida (projeto608723869660), seguido de TypeError SDKgetRootNode. Primeiro teste de DOM só verificou opção visível, texto vazio; não comprova autocomplete UI funcionando. Cota do mapa e sucesso doPlacesisolado são fatos distintos; causa exata do erro intermitente no dispositivo do usuário não foi reproduzida integralmente. Chave própria de produção com restrições/origem e APIs corretas é necessária para remover limitação demo; não foi fornecida/criada chave nova nem alterado faturamento/BKOUT.

Vault ausente, reanálise local e baselineexterna preservada. Manual fallback deve funcionar mesmo Google indisponível.

## FIO / evidências de entrega

TASK1baseline62/62, RED3observado,13/13alvo e65/65suíte validada independentemente review_manual. Semachadosbloqueantes. Buildmain-YW5KFEJU.js, sucesso5.184s. Payloadmanualomite destination, não adiciona coordcentro/loja. Backenddestinationoptional já observado, semdeployFunctions.

scripts/manual-address-browser-qa.cjs PASS390/1440 local e PASS390/1440 no domínio https://uaidriver-9ab23.web.app apósdeploy. GoogleJS/gstatic bloqueados deliberadamente → erroPlaces → escolha manual preservatexto → publicarfee13,50 sempino → listaentregas e dadoscom endereço sem destination → resetmodo. ConfigDEMOinterceptado no cenário remoto antesFirebaseinit; nenhum usuário/entrega real criado. Capturasmanual-destination390/1440 emdist/qa, rootinspecionou390 após animaçõesestabilizadas, layoutmobile/barra/buttonPublicar visíveis. ModoGoogle/loja validações preservadas por testes e revisão.

Hosting publicado uaidriver-9ab23 Deploycomplete. ChefIA doublecheck REQ1-3 e tasksaprovadas. A regularização da chave de produção continua pendente, não resolvida pelo fallback e não alegada como concluída. CotaMapsdemonstrada e sucessoPlacesdireto não são evidência de chaveinválida. FontesGoogle: https://developers.google.com/maps/documentation/javascript/get-api-key e https://developers.google.com/maps/documentation/places/web-service/get-api-key .

## DIO / reanálise observada

REQ1 confirmado por toggle/input/output/cancelamento. REQ2 confirmado por guardGoogle/manual e payloadomitido em navegador, semcoordfalsa. REQ3 confirmado por probesorigempublicada e cenárioGooglebloqueado. Certeza observado/confirmado por código eexecução. Baseline externa preservada, publicaçãoObsidian parcial por vaultausente. Pendências: chave própria de produção/regularizaçãoMaps e reprodução exata do erro no aparelho usuário, sem bloqueio para cadastro manual.
