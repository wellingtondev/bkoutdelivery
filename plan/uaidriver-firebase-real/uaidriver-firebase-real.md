# UaiDriver com Firebase real

Cycle ID uaidriver-firebase-real. Solicitação autorizada pelo usuário em 07/11/2026, após upgrade informado para Blaze.

- [x] REQ-1 Publicar marketplace e regras no projeto uaidriver-9ab23 e usar o modo Firebase real.
- [x] REQ-2 Permitir seleção e atualização de foto de perfil.
- [x] REQ-3 Exigir CNH e documento da moto para novos motoboys, com consulta privada pelo master e conferência manual.
- [x] REQ-4 Usar o Google Maps na visão real.

Documento da foto foi interpretado como documento da moto pelo histórico do cadastro. A foto de perfil é opcional. CNH e documento da moto ficam privados e são requeridos somente para novos cadastros. Os perfis anteriores poderão enviar documentos pelo perfil e continuam funcionando. Os arquivos não serão publicados por links de download.

## Tasks

- [x] task01 Backend, validação de arquivos, controle de acesso e regras Storage. Contexto uai_backend, arquivos backend e firebase.json.
- [x] task02 Formulários, perfil, consulta de documentos e gateway. Contexto uai_frontend, arquivos src.
- [x] task03 Integração, publicação, revalidação independente e orientação. Contexto root e validation.

## Dependências

A CLI não tem conta autorizada na primeira verificação. O usuário foi solicitado a concluir o login. Nenhuma credencial privada será solicitada no chat.

## Evidências de entrega

Root/ChefIA validou a integração após revisão independente de validation/ConfIA. A suíte final teve 21 testes aprovados. O Chrome executou cadastro com foto, CNH e documento da moto, consulta e confirmação pelo master e fluxo da entrega em 390 e 1440 pixels. A compilação de produção passou.

Na publicação real, Firestore e Storage receberam as regras, e a função marketplace foi criada em us-central1, Node 22, geração 2, estado ACTIVE. O timeout local de descoberta precisou de 120 segundos. A execução sem login devolveu 401 UNAUTHENTICATED; a conta master verificada recebeu 200 com role MASTER e zero cadastros. A leitura do avatar inexistente devolveu NOT_FOUND, e a listagem pública do Storage foi bloqueada com 403. O painel master e o seletor de foto foram observados no Chrome com a função real. O Google Maps real em localhost disparou tilesloaded.

A CLI publicou a função mas encerrou com pendência da política de artefatos. A revisão automática bloqueou a exclusão de imagens de build após sete dias sem autorização específica. Após aprovação explícita do usuário, a política de sete dias foi aplicada com sucesso. Essa política se refere aos builds do Artifact Registry.

Não foram inseridos cadastros, documentos pessoais ou entregas fictícias no Firebase. A primeira submissão de documentos reais pelo usuário permanece uma validação operacional. O prazo de retenção dos documentos ainda depende da política do produto. O vault não foi informado, portanto não houve publicação de baseline no Obsidian.
