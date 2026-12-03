# Contrato UaiDriver
Firebase Auth e callable `marketplace` em `us-central1`, payload `{action,...fields}`. IDs strings; valores inteiros em centavos BRL. Roles STORE/DRIVER/MASTER; account PENDING/APPROVED/REJECTED; delivery OPEN/ASSIGNED/COMPLETED/CANCELLED; offer PENDING/ACCEPTED/REJECTED.

- `register`: role,name,phone; email do token. Retorna sucesso.
- `snapshot`: retorna `{profile,applications,stores,deliveries,offers}`; arrays vazias quando sem acesso. Profile `{id,role,status,name,email,phone}`. Master applications mesmos campos. Lojista ve seu store e entregas; motoboy ve lojas e entregas OPEN (somente id,storeId,feeCents,status) e suas atribuidas com dados privados.
- `review`: uid,approve boolean. Apenas master de email confirmado.
- `saveStore`: address,lat,lng; nome do perfil, store.id = uid. Store `{id,name,address,lat,lng,count}` count calculado das OPEN.
- `createDelivery`: address,feeCents,paymentMethod,notes; paymentMethod PIX/CASH/CARD/OTHER. Delivery privado `{id,storeId,address,feeCents,paymentMethod,notes,status,driverId?,agreedFeeCents?}`.
- `offer`: deliveryId,feeCents. Offer `{id,deliveryId,driverId,driverName,storeId,feeCents,status}`. Uma pendente por motoboy/entrega, pode atualizar a propria.
- `decide`: offerId,accept boolean; expectedFeeCents obrigatorio no aceite. Aceite transacional reserva entrega e registra preco final, rejeitando valor alterado desde a visualizacao. Demais ofertas deixam de ser aceitas quando entrega reservada.
- `complete`: deliveryId; somente motoboy atribuido.
- `cancel`: deliveryId; lojista dono, somente aberta.
- `requestDeletion`: solicitacao da propria conta; operador atende fora do app. Sem intermediacao financeira.

Registro pode ocorrer antes da verificacao de email, mas acesso aprovado operacional exige email verificado. Cliente Firebase faz signup/signin/signout/sendEmailVerification, refresh token ao voltar; master nunca aprovado via cadastro publico.
