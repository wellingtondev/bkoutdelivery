# TASK-01 - Backend UaiDriver
Cycle ID: uaidriver-mobile-20261106. REQ-02/03/04/05.
Contexto isolado: /root/uai_backend; arquivos uaidriver/backend/**.
Firebase dedicado, callable autenticada; e-mail master verificado; clientes nao leem/escrevem diretamente Firestore. Aceite atomico por entrega, dados publicos do mapa sem destinos e leitura privada por dono/atribuido. Testes offline de permissoes, concorrencia/aceite e projecoes.
- [x] Arquitetura: callable e transacoes, contrato api.md.
- [x] TDD: red inicial e red por preco desatualizado observados antes da correcao; /root/uai_backend.
- [x] Implementacao: callable e regras, 5/5 testes, lockfile e importacao SDK real sem deploy.
- [x] Validacao independente: /root/validation, validation.md; ChefIA reconciliou delivery.md.
