# CRM e WhatsApp — ativação opcional
Implementação local, sem implantação ou envio de mensagens durante o desenvolvimento.

## Atalhos disponíveis
A aba WhatsApp abre WhatsApp Web em outra aba. Mensagens compartilhadas abrem o seletor de contato/grupo, e o usuário confirma o envio. Nenhum clique é registrado como resposta do atendente. Clientes e vendas do CRM são independentes das remessas históricas.

## Publicar CRM
Publicar o build Angular e as regras `firestore.rules` deste projeto. As coleções crmCustomers, crmSales, crmFlavors e crmConversations só podem ser lidas por STORE ativo. As vendas são imutáveis nesta versão. Nenhum dado de demonstração é publicado no build normal.

## Eventos reais e tempo de espera
Requer WhatsApp Business Platform com webhook de mensagens e, para respostas pelo aplicativo Business, suporte a Coexistence e `smb_message_echoes`. Não basta conectar WhatsApp Web. Se o provedor não entregar ecos das respostas, o contador não será encerrado automaticamente: é necessário adaptar o conector antes de ativar o monitoramento.
1. Configure no Firebase Functions as secrets `CRM_WHATSAPP_APP_SECRET` (segredo do aplicativo Meta) e `CRM_WHATSAPP_VERIFY_TOKEN` (valor aleatório forte escolhido por você), usando `firebase functions:secrets:set NOME`. Nunca coloque esses valores no Angular ou Git.
2. Configure os parâmetros `CRM_WHATSAPP_ACCOUNT_ID` e `CRM_WHATSAPP_PHONE_NUMBER_ID` para os IDs reais da conta e do número. Ambos devem corresponder aos eventos; configuração ausente recusa as requisições.
3. Implante somente a função opcional com `firebase deploy --only functions:crmWhatsAppWebhook` no projeto correto, após configurar faturamento e conta Meta. Copie a URL devolvida pelo deploy.
4. Cadastre essa URL na Meta, com o token de verificação, e assine os campos `messages` e `smb_message_echoes` quando disponíveis na conta Coexistence. Configure permissões e modo de produção conforme Meta/provedor.
5. Ative TTL no campo `expiresAt` dos grupos de coleções `events` e `inbound`, usados como metadados privados. Eventos são retidos por 90 dias; timestamps recebidos com mais de 30 dias ou mais de 5 minutos no futuro são ignorados.
6. Teste uma mensagem de entrada, uma segunda mensagem (não deve reiniciar a espera), uma resposta real e um replay. Valide também resposta recebida com atraso. Só depois considere o monitoramento ativo.

O servidor valida assinatura HMAC do corpo bruto, conta e número. Conteúdo das mensagens não é armazenado, apenas identificadores e timestamps. Recebimentos, leituras e simples abertura de conversa não contam como resposta. Metadados privados não são acessíveis pelo cliente. A interface mostra espera em minutos a partir da primeira mensagem não respondida; a distância entre recebimento dos eventos e envio real pode causar atraso temporário. Contatos sem telefone disponibilizado pela plataforma ainda exigem adaptação de identificação na interface; não são vinculados a um cliente por suposição.

Referências: https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview ; https://faq.whatsapp.com/5913398998672934/
