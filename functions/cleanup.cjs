'use strict';

const ACTIVE_STATUSES = ['WAITING', 'OUT_FOR_DELIVERY'];
const MAX_ROUTE_STOPS = 100;
const TIME_ZONE = 'America/Sao_Paulo';
const partsFormatter = new Intl.DateTimeFormat('en-CA', {timeZone:TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});

function validDate(value) {
  if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
  const parsed=new Date(`${value}T12:00:00Z`);
  return Number.isFinite(parsed.getTime())&&parsed.toISOString().slice(0,10)===value;
}
function localTime(now) {
  if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw new Error('Invalid cleanup clock.');
  const parts=partsFormatter.formatToParts(now);
  const get=type=>parts.find(part=>part.type===type).value;
  return {day:[get('year'),get('month'),get('day')].join('-'),hour:Number(get('hour'))};
}
function deliveryDay(delivery,shipment={}) {
  if(validDate(delivery.deliveryDate))return delivery.deliveryDate;
  const value=delivery.createdAt;
  try {
    let created;
    if(value instanceof Date)created=value;
    else if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value))created=new Date(value);
    else if(value&&typeof value.toDate==='function')created=value.toDate();
    else if(value&&typeof value.seconds==='number')created=new Date(value.seconds*1000);
    if(created instanceof Date&&Number.isFinite(created.getTime()))return localTime(created).day;
  } catch { /* Malformed legacy timestamps fall back to the source shipment date. */ }
  return validDate(shipment.date)?shipment.date:null;
}
function isExpired(delivery,shipment,now) {
  if(!ACTIVE_STATUSES.includes(delivery.status))return false;
  const day=deliveryDay(delivery,shipment);
  if(!day)return false;
  const current=localTime(now);
  return day<current.day||(day===current.day&&current.hour>=22);
}
function safeId(value) {return typeof value==='string'&&value.length>0&&!value.includes('/');}
function ownsTracking(snapshot,shipmentId,deliveryId) {
  if(!snapshot.exists)return false;
  const data=snapshot.data();
  return data.deliveryId===deliveryId&&data.shipmentId===shipmentId;
}

async function cleanupDelivery(db,deliveryRef,now) {
  const path=deliveryRef.path.split('/');
  if(path.length!==4||path[0]!=='shipments'||path[2]!=='deliveries'||!safeId(path[1])||!safeId(path[3]))throw new Error('Invalid delivery reference.');
  const [,shipmentId,,deliveryId]=path;
  return db.runTransaction(async transaction=>{
    const shipment=await transaction.get(db.doc(`shipments/${shipmentId}`));
    const snapshot=await transaction.get(deliveryRef);
    if(!snapshot.exists)return false;
    const data=snapshot.data();
    if(!isExpired(data,shipment.data()||{},now))return false;
    const token=data.trackingToken??data.trackingCode;
    const trackingRef=safeId(token)?db.doc(`tracking/${token}`):null;
    const tracking=trackingRef?await transaction.get(trackingRef):null;
    if(tracking?.exists&&!ownsTracking(tracking,shipmentId,deliveryId))throw new Error('Tracking identity does not match delivery.');
    const manifestRef=safeId(data.driverId)?db.doc(`driverLocations/${data.driverId}`):null;
    const manifest=manifestRef?await transaction.get(manifestRef):null;
    const remaining=[];
    if(manifest?.exists){
      const entries=manifest.data().routeEntries??[];
      if(!Array.isArray(entries)||entries.length>MAX_ROUTE_STOPS)throw new Error('Route manifest exceeds safe cleanup limits.');
      const seen=new Set();
      for(const entry of entries){
        if(!entry||!['id','shipmentId','trackingToken'].every(key=>safeId(entry[key])))throw new Error('Invalid route manifest.');
        if(entry.id===deliveryId&&entry.shipmentId===shipmentId)continue;
        const key=`${entry.shipmentId}/${entry.id}`;
        if(seen.has(key))continue;
        seen.add(key);
        const ref=db.doc(`shipments/${entry.shipmentId}/deliveries/${entry.id}`);
        const peer=await transaction.get(ref);
        if(!peer.exists||peer.data().status==='DELIVERED'||peer.data().driverId!==data.driverId)continue;
        const peerTrackingRef=db.doc(`tracking/${entry.trackingToken}`);
        const peerTracking=await transaction.get(peerTrackingRef);
        remaining.push({entry,ref,trackingRef:ownsTracking(peerTracking,entry.shipmentId,entry.id)?peerTrackingRef:null});
      }
    }
    // Firestore retries this read set if completion, rescheduling or a route changes concurrently.
    transaction.delete(deliveryRef);
    if(trackingRef&&ownsTracking(tracking,shipmentId,deliveryId))transaction.delete(trackingRef);
    remaining.forEach((peer,index)=>{
      transaction.update(peer.ref,{routeOrder:index+1,estimatedArrival:null});
      if(peer.trackingRef)transaction.update(peer.trackingRef,{routePosition:index+1,estimatedArrival:null});
    });
    if(manifest?.exists)transaction.update(manifestRef,{routeEntries:remaining.map(peer=>peer.entry)});
    return true;
  });
}

async function cleanupExpiredDeliveries(db,{now=new Date(),pageSize=100,maxDeletes=1000,maxDurationMs=240000,wallClock=Date.now}={}) {
  localTime(now);
  if(!Number.isInteger(pageSize)||pageSize<1||pageSize>200)throw new Error('Invalid cleanup page size.');
  const started=wallClock();
  const checkpointRef=db.doc('cleanupState/expiredDeliveries');
  const saved=(await checkpointRef.get()).data()||{};
  const stats={examined:0,deleted:0,failed:Number.isInteger(saved.failed)&&saved.failed>0?saved.failed:0};
  let checkpoint={shipmentAfter:safeId(saved.shipmentAfter)?saved.shipmentAfter:null,deliveryShipment:safeId(saved.deliveryShipment)?saved.deliveryShipment:null,deliveryAfter:safeId(saved.deliveryAfter)?saved.deliveryAfter:null,failed:stats.failed};
  let shipmentCursor=checkpoint.shipmentAfter?db.doc(`shipments/${checkpoint.shipmentAfter}`):null;
  function checkBudget(){
    if(stats.deleted>=maxDeletes||wallClock()-started>=maxDurationMs){
      const error=new Error('Cleanup work budget exhausted; retry required.');error.stats=stats;throw error;
    }
  }
  try {
    while(true){
      checkBudget();
      let query=db.collection('shipments').orderBy('__name__').limit(pageSize);
      if(shipmentCursor)query=query.startAfter(shipmentCursor);
      const shipments=await query.get();
      if(shipments.empty)break;
      for(const shipment of shipments.docs){
        checkBudget();
        let cursor=checkpoint.deliveryShipment===shipment.id&&checkpoint.deliveryAfter?db.doc(`shipments/${shipment.id}/deliveries/${checkpoint.deliveryAfter}`):null;
        while(true){
          checkBudget();
          let deliveriesQuery=shipment.ref.collection('deliveries').where('status','in',ACTIVE_STATUSES).orderBy('__name__').limit(pageSize);
          if(cursor)deliveriesQuery=deliveriesQuery.startAfter(cursor);
          const deliveries=await deliveriesQuery.get();
          if(deliveries.empty)break;
          for(const snapshot of deliveries.docs){
            checkBudget();
            stats.examined++;
            if(isExpired(snapshot.data(),shipment.data(),now)){
              try {if(await cleanupDelivery(db,snapshot.ref,now))stats.deleted++;}
              catch {stats.failed++;}
            }
            checkpoint={shipmentAfter:checkpoint.shipmentAfter,deliveryShipment:shipment.id,deliveryAfter:snapshot.id,failed:stats.failed};
          }
          cursor=deliveries.docs.at(-1);
          if(deliveries.size<pageSize)break;
        }
        checkpoint={shipmentAfter:shipment.id,deliveryShipment:null,deliveryAfter:null,failed:stats.failed};
      }
      shipmentCursor=shipments.docs.at(-1);
      if(shipments.size<pageSize)break;
    }
    // A completed sweep starts afresh next time, including any failed records behind its cursor.
    checkpoint={shipmentAfter:null,deliveryShipment:null,deliveryAfter:null,failed:0};
    if(stats.failed){const error=new Error('Some delivery cleanup operations failed; retry required.');error.stats=stats;throw error;}
    await checkpointRef.delete();
    return stats;
  } catch(error){
    await checkpointRef.set(checkpoint);
    if(!error.stats)error.stats=stats;
    throw error;
  }
}

module.exports={ACTIVE_STATUSES,TIME_ZONE,deliveryDay,isExpired,cleanupDelivery,cleanupExpiredDeliveries};
