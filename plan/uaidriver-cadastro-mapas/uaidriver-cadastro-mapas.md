# UaiDriver: identidade, cadastro e mapas
Cycle ID: uaidriver-cadastro-mapas. Escopo autorizado pelo usuário na retomada.
Origem: solicitacao e duas imagens do usuario. Imagem Firebase e fonte da configuracao publica; imagem do app e referencia visual. App anterior preservado.
Configuracao Web `uaidriver-9ab23` e etapa previamente aprovada do ciclo uaidriver-mobile e independente da entrevista abaixo.

- [x] REQ-01: Integrar U e D destacados à marca UaiDriver, com as demais letras brancas e sem placa preta no formulário.
- [x] REQ-02: Exigir telefone válido de lojista e motoboy e modelo da moto no cadastro de motoboy, com ícone de moto.
- [x] REQ-03: Enviar o documento da moto em nome do motoboy pela função autenticada. O master confirma a titularidade no painel. A CNH é conferida pelo chat ou WhatsApp, fora do formulário. Cadastros anteriores mantêm o fluxo original.
- [x] REQ-04: Reusar o carregador e a chave Web do Google Maps do Blackout no modo Firebase, sem acessar o banco do Blackout. O modo de demonstração mantém o Leaflet.

## Decisão sobre os documentos
O arquivo da moto fica no Storage privado, sujeito à política de retenção do projeto. A duração de retenção continua pendente.

## Evidências locais

Os 18 testes automatizados passaram, incluindo cadastro, validação do arquivo, proteção do objeto e confirmação de titularidade. A reanálise observou o envio pelo backend e as regras de leitura restritas ao titular ou ao master verificado. O servidor na porta 4211 devolveu a configuração do projeto `uaidriver-9ab23`. A execução ponta a ponta no Firebase e a autorização da origem no Google Maps seguem pendentes.

## Dependencias e limites
Cloud Storage e regras privadas para documentos; funcao marketplace precisa deploy separado; autenticacao e Firestore criados nao confirmam Storage ou funcao publicados. Checagem de titularidade manual, sem OCR/validador externo. Nao publicar nem alterar faturamento automaticamente. Vault nao informado.

## Retomada — cadastro sem Storage

O usuário suspendeu o envio da foto do documento. O formulário, a aprovação e o backend foram ajustados para operar sem Storage, inclusive para perfis pendentes que tinham a marca de envio. Telefone e modelo da moto permanecem no cadastro, e a conferência é feita por chat ou WhatsApp. O Firestore cria as coleções nas gravações normais.

A consulta de leitura ao Identity Toolkit devolveu HTTP 400 com `API_KEY_INVALID` para a chave atual. A tentativa de publicar apenas as regras do Firestore e a função no projeto `uaidriver-9ab23` foi interrompida pela falta de autenticação na CLI. A configuração oficial e a publicação devem ser retomadas após o login.

## Retomada — fluxo de acesso e painéis

As referências orientaram a abertura, o login, a seleção de perfil, os formulários, a confirmação de envio e a navegação dos painéis. A confirmação informa que a conta ainda depende de e-mail verificado e aprovação. Histórico e totais usam as entregas concluídas que cada conta já pode consultar. O fluxo continua com ofertas e reserva da entrega pelo lojista.

A configuração Web fornecida nesta retomada substituiu a chave anterior. O Identity Toolkit retornou HTTP 200 na consulta ao projeto e `INVALID_LOGIN_CREDENTIALS` no login com dados fictícios. A função `marketplace` respondeu HTTP 404. A CLI ainda precisa de uma conta autorizada para publicar o backend.

## Retomada — abertura e layout móvel

A abertura tem três cartões com navegação por gesto horizontal ou pelos indicadores. A arte do motoboy mostra a marca na bag. Os cartões ilustrados apresentam consulta do status e cadastro de lojas. Na seleção de perfil, ambos os botões ocupam a mesma largura e a marca está centralizada no celular.

## Retomada — piloto local com dados fictícios

O comando `npm.cmd run start:demo` serve uma configuração isolada na porta 4212 e reaproveita os dados locais de lojista, motoboy e master. O roteiro de teste cobre cadastro pendente, aprovação, oferta, aceite e conclusão. A publicação do backend ficou para depois do piloto local.
