 'use strict';
const crypto=require('node:crypto');
function validSignature(raw,header,secret){if(!secret||!Buffer.isBuffer(raw)||!/^sha256=[a-f0-9]{64}$/i.test(header||''))return false;const actual=Buffer.from(header.slice(7),'hex'),expected=crypto.createHmac('sha256',secret).update(raw).digest();return actual.length===expected.length&&crypto.timingSafeEqual(actual,expected);}
function parseEvents(body,config){
 const events=[];if(body?.object!=='whatsapp_business_account')return events;
 for(const entry of body.entry||[]){if(entry.id!==config.accountId)continue;
  for(const change of entry.changes||[]){const value=change.value;if(value?.metadata?.phone_number_id!==config.phoneNumberId||value.messaging_product!=='whatsapp')continue;
   const direction=change.field==='messages'?'in':change.field==='smb_message_echoes'?'out':null;if(!direction)continue;
   for(const message of (direction==='in'?value.messages:value.message_echoes)||[]){
    if(!message.id||typeof message.id!=='string'||['edit','revoke','reaction','system','unsupported'].includes(message.type))continue;
    const rawPhone=direction==='in'?message.from:message.to;
    const phone=/^\d{10,15}$/.test(rawPhone||'')?rawPhone:'';
    const userId=(direction==='in'?message.from_user_id:message.to_user_id)||null;if(!phone&&typeof userId!=='string')continue;
    const timestamp=Number(message.timestamp);if(!Number.isFinite(timestamp)||timestamp<=0||timestamp>253402300799)continue;
    const key=phone||'uid_'+crypto.createHash('sha256').update(userId).digest('hex');
    events.push({key,id:message.id,phone,userId,direction,at:new Date(timestamp*1000).toISOString()});
   }
  }
 }return events;
}
function nextConversation(old,event,nextUnanswered){
 const state={phone:event.phone,userId:event.userId||null,lastInboundAt:null,lastOutboundAt:null,waitingSince:null,...old};
 if(event.direction==='in'){
  state.lastInboundAt=!state.lastInboundAt||event.at>state.lastInboundAt?event.at:state.lastInboundAt;
  if(!state.lastOutboundAt||event.at>state.lastOutboundAt)state.waitingSince=!state.waitingSince||event.at<state.waitingSince?event.at:state.waitingSince;
 }else if(!state.lastOutboundAt||event.at>state.lastOutboundAt){
  state.lastOutboundAt=event.at;
  state.waitingSince=state.lastInboundAt&&state.lastInboundAt>event.at?nextUnanswered:null;
 }
 state.updatedAt=!state.updatedAt||event.at>state.updatedAt?event.at:state.updatedAt;
 return state;
}
function createWebhook({getConfig,persist}){return async(req,res)=>{
 const config=getConfig();if(!config.appSecret||!config.verifyToken||!config.accountId||!config.phoneNumberId)return res.status(503).send('Integration not configured');
 if(req.method==='GET'){return req.query?.['hub.mode']==='subscribe'&&req.query?.['hub.verify_token']===config.verifyToken&&typeof req.query?.['hub.challenge']==='string'?res.status(200).send(req.query['hub.challenge']):res.status(403).send('Forbidden');}
 if(req.method!=='POST')return res.status(405).send('Method not allowed');
 if(!validSignature(req.rawBody,req.get('x-hub-signature-256'),config.appSecret))return res.status(403).send('Forbidden');
 try{const body=JSON.parse(req.rawBody.toString('utf8'));for(const event of parseEvents(body,config))await persist(event);return res.status(200).send('EVENT_RECEIVED');}catch{return res.status(500).send('Unable to process event');}
};}
function firestorePersistence(db){return async event=>{
 const at=Date.parse(event.at),now=Date.now();if(at<now-30*86400000||at>now+300000)return;
 const ref=db.collection('crmConversations').doc(event.key);
 const eventId=crypto.createHash('sha256').update(event.direction+':'+event.id).digest('hex');
 const eventRef=ref.collection('events').doc(eventId);
 await db.runTransaction(async tx=>{
  const seen=await tx.get(eventRef);if(seen.exists)return;
  const snapshot=await tx.get(ref),old=snapshot.exists?snapshot.data():null;
  let nextUnanswered=null;
  if(event.direction==='out'&&(!old?.lastOutboundAt||event.at>old.lastOutboundAt)&&old?.lastInboundAt>event.at){
   const future=await tx.get(ref.collection('inbound').where('at','>',event.at).orderBy('at').limit(1));
   nextUnanswered=future.empty?old.lastInboundAt:future.docs[0].data().at;
  }
  const expiresAt=new Date(now+90*86400000);
  tx.set(eventRef,{at:event.at,expiresAt});
  if(event.direction==='in')tx.set(ref.collection('inbound').doc(eventId),{at:event.at,expiresAt});
  tx.set(ref,nextConversation(old,event,nextUnanswered));
 });
};}
module.exports={validSignature,parseEvents,nextConversation,createWebhook,firestorePersistence};
