import { validDeliveryDate } from './shipment-calendar';

export interface Fiado {
  name:string;
  phone:string;
  address:string;
  cents:number;
  dates:string[];
  paid:Record<string,string>;
  createdAt:string;
}

export function installments(cents:number, count:number, first:string, interval:number) {
  if(!Number.isSafeInteger(cents)||cents<count||cents>1_000_000_000||
    !Number.isInteger(count)||count<1||count>120||!validDeliveryDate(first)||
    !Number.isInteger(interval)||interval<0||interval>365)return [];
  const start=new Date(first+'T12:00:00Z');
  return Array.from({length:count},(_,i)=>{
    const date=new Date(start);
    if(interval)date.setUTCDate(start.getUTCDate()+i*interval);
    else {
      date.setUTCMonth(start.getUTCMonth()+i+1,0);
      date.setUTCDate(Math.min(start.getUTCDate(),date.getUTCDate()));
    }
    return {date:date.toISOString().split('T')[0], cents:Math.floor(cents/count)+(i<cents%count?1:0)};
  });
}

export function ledgerRows(account:Fiado){
  const count=account.dates.length;
  return account.dates.map((date,index)=>({
    index,date,paid:account.paid[index]||'',
    cents:Math.floor(account.cents/count)+(index<account.cents%count?1:0)
  }));
}
