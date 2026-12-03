# UaiDriver — menu motoboy e preparação para publicação

Ciclo: uaidriver-menu-motoboy-release. Data2026-11-07. Origem: pedido explícito usuário com imagem motoboy.

## SIM / especificação

Confirmado: menu inferior com ícones para motoboy igual loja, gitignore e próximos passos AppStore/GooglePlay ou instalação para testar iPhone. Impacto complemento navegação e preparação/distribuição. APK éAndroid, não instala iOS; usuário pode testar web noSafari agora ou binário iOS assinado/TestFlight após preparação. Sem dúvida material para implementar menu/ignore/documentar caminhos. Não há autorização para compra de contas ou submissão às lojas, e não foram fornecidas assinaturas; não prometer binários nativos.

- [x] REQ-1: motoboy tem menu inferior fixo5ícones Início,Entregas,Ofertas,Ganhos,Perfil com seleção e sem menu superior duplicado.
- [x] REQ-2: menu preserva GPS/loading/roles/safearea e lojaexistente.
- [x] REQ-3: gitignore protege segredos, dependências e artefatos, preserva fontes e projetosnativos.
- [x] REQ-4: guia verificado com fontes oficiais para teste iPhone/Safari/TestFlight e publicação nas lojas, distinguindo pendências reais e buildnativo.
- [x] TASK-1: [task01.md](task01.md),REQ1-2,agenteisolado driver_bottomnav, arquivos app/html/css/testes.
- [x] TASK-2: [task02.md](task02.md),REQ3-4,root contexto separado arquivos gitignore/docs/scriptsQA.

## MaestrIA / ConfIA

Reutilizar navegação loja eSVG existentes. Driver5opções atuais viram barra fixa; mostrar só aprovado/verificado/perfilresolvido e fora privacy/tracking/auth. Root não edita arquivosfonte do agente. Revisorindependente ao fim. QA navegação390/360/1440, fixedviewport/botoesconteudo, roles/store/unauthed, GPSativo, loadinginert.

Gitignore validado via gitcheck-ignore em caminhos representativos, sem teste de implementação espelhado. Projetos android/ios existentes br.com.uaidriver.app; scripts native:sync/check:release observados. Checagemrelease observada falhaURLsHTTPSprivacidade/exclusão; Java local1.8, sem adb/xcodebuild resolvidos; descriçãoGPSnão aparece no Info.plist e ManifestAndroid sóINTERNET. Nativepermissões e teste físico são próximos passos, não implementados nesta task.

Vault ausente: reanálise local e preservação baselineexterna. Sem edição backend, sem publicação nativa.

## Entrega FIO e evidências

TASK1 baseline59/59, novos3casosRED observados, final62/62PASS reexecutado independentemente /root/review_driver_release, semachadosfonte. Buildmain-54LUA7UA.js/styles-QH2BEE3D.css PASS4.078s. MenuDOM existe foraioncontent,5SVGlabels e activearia, semworkspace-nav duplicado, busyinert, safearea/padding e navegaçãoperfil preservados. GPS/backend não alterados.

TASK2 .gitignore existente reforçado, não recriado destrutivamente: credenciaisAdminSDK/assinaturas/.env/instaladores/arquivosdeploy ignorados; gitcheck-ignorevalidou7caminhosprotegidos e7fontes/lockfile/projetosnativospreservados. Sem criar segredos reais ou remover arquivosrastreados. PUBLICACAO-MOBILE.md criado, revisado independentemente e referenciadoREADME. Fontesoficiais consultadasApple/Google/Capacitor com links no guia.

Checagemnpmcheck:release foi executada na pasta correta e retornou falhaURLsprivacidade/exclusão ausentes. ObservaçãoJava1.8local, semadb/xcodebuild resolvidos. Publicação binária não foi realizada; nenhuma compra/adesão/assinatura ou envio às lojas. Projetosnativos existentes sempermissõesGPS completas listados no guia como próximospassos, não prontos para lançamento.

Browser scripts/driver-nav-browser-qa.cjs usa somente configDEMO e GPSsimulado, GoogleChrome. Cenários menu360/390/1440:5itensfixos/rotas/activearia, semmenu superior, GPScontinuaao navegar, perfil nãofica sobbarra, overlayinert, privacyoculta, logoutremove menu, loja preservada apósreabrir sessão. Testede alternânciademofoi isolado comreload apóslogout para validar menuloja separadamente; isso não é evidência de distribuição nativa. Capturas dist/qa/driver-bottom-nav-360.png e equivalentes390/1440. Rootinspecionou360: identidade preservada,5ícones/rótulos no rodapé, semoverflow e baraseparada conteúdo. APIMapsindisponível emumcarregamento renderiza fallbackexistente, semmudançaGPS/mapa nesta demanda.

Hosting uaidriver-9ab23 publicado, Deploycomplete. ChefIA doublecheck REQ1-4 e tasks aprovados com revisão e evidências. Pendênciasnative explicitamente informadas no guia, fora da implementação desta demanda.

## DIO / reanálise observada

REQ1 confirmado por driverTabs/navDOM e browser. REQ2 confirmado por guards/layout/navaccount e GPSwatching durante navegação. REQ3 confirmado pelasregras e gitcheck-ignore. REQ4 confirmado pelo guia comestadoobservado e fontesprimárias, distinguindoAPKAndroid/iOSassinado/Safariweb. Baselineexterna preservada e publicaçãoObsidianparcial por vaultausente. Não declarar APK/IPA produzidos. Testefísico iOS/Android continua próximo passo.

Confirmação final navegador: PASS360/390/1440, exit0. Checagem do último botão de perfil foi feita após rolar ion-content até o fim, comprovando espaço reservado pela barra; scrollIntoViewIfNeeded isolado não detecta oclusão por elemento fixo emdesktop. Fonte de produto não precisou ser alterada. Menuverificado visualmente e nenhuma exceçãoJS no cenário final.
