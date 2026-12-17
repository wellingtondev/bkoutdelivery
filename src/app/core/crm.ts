import { validDeliveryDate, saoPauloDay } from './shipment-calendar';
export interface CrmCustomer {id:string;name:string;phone:string;address:string;productType:string;productTypes?:string[];deliveryNotes?:string;favoriteFlavors:string[];deliveryFee?:10|12|15;lat?:number;lng?:number;createdAt:string;}
export type CustomerInput=Omit<CrmCustomer,'id'|'createdAt'>;
export interface CrmSaleItem {stockProductId?:string;name:string;quantity:number;unitPrice:number;}
export interface CrmSale {paymentMethod?:'PIX'|'CASH'|'DEBIT'|'CREDIT';installments?:1|2|3;id:string;customerId:string;date:string;items:CrmSaleItem[];deliveryFee:number;orderValue:number;notes:string;createdAt:string;}
export type SaleInput=Omit<CrmSale,'id'|'createdAt'|'orderValue'>;
export const crmKey=(name:string):string=>name.trim().replace(/\s+/g,' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
function text(value:unknown,max:number,label:string,required=true):string {if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim()))throw new Error(`${label} inválido.`);return value.trim();}
function money(value:number):number {if(!Number.isFinite(value)||value<0||value>10000000)throw new Error('Informe um valor válido entre zero e R$ 10.000.000.');return Math.round((value+Number.EPSILON)*100)/100;}
export function normalizedItems(items:CrmSaleItem[]):CrmSaleItem[]{if(!Array.isArray(items)||!items.length||items.length>100)throw new Error('Informe de 1 a 100 itens.');return items.map(item=>{if(!Number.isInteger(item.quantity)||item.quantity<1||item.quantity>10000)throw new Error('A quantidade deve ser um número inteiro entre 1 e 10000.');const id=item.stockProductId;
 if(id!==undefined&&(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(id)))throw new Error('Produto de estoque inválido.');
 return {...(id?{stockProductId:id}:{}),name:text(item.name,id?263:160,'Nome do item'),quantity:item.quantity,unitPrice:money(item.unitPrice)};});}
export function saleOrderValue(items:CrmSaleItem[]):number {const cents=normalizedItems(items).reduce((sum,item)=>sum+Math.round(item.unitPrice*100)*item.quantity,0);return money(cents/100);}
export function normalizeCustomer(input:CustomerInput):CustomerInput{
 const phone=text(input.phone,30,'Telefone').replace(/\D/g,'');if(phone.length<10||phone.length>15)throw new Error('Informe o telefone com DDD.');
 if(!Array.isArray(input.favoriteFlavors)||input.favoriteFlavors.length>30)throw new Error('Informe até 30 sabores.');
 const flavors=new Map<string,string>();for(const value of input.favoriteFlavors){const flavor=text(value,80,'Sabor');flavors.set(crmKey(flavor),flavor);}
 const rawTypes=input.productTypes??(input.productType?[input.productType]:[]);
 if(!Array.isArray(rawTypes)||rawTypes.length>30)throw new Error('Informe até 30 tipos de produto.');
 const types=new Map<string,string>();for(const value of rawTypes){const name=text(value,160,'Tipo de produto');types.set(crmKey(name),name);}
 const result:CustomerInput={name:text(input.name,160,'Nome'),phone,address:text(input.address,500,'Endereço'),productType:[...types.values()][0]??'',productTypes:[...types.values()],favoriteFlavors:[...flavors.values()]};
 if(input.deliveryNotes!==undefined)result.deliveryNotes=text(input.deliveryNotes,500,'Observação de entrega',false);
 if(input.deliveryFee!==undefined){if(![10,12,15].includes(input.deliveryFee))throw new Error('Taxa deve ser 10, 12 ou 15.');result.deliveryFee=input.deliveryFee;}
 if(input.lat!==undefined||input.lng!==undefined){if(!Number.isFinite(input.lat)||!Number.isFinite(input.lng)||Math.abs(input.lat!)>90||Math.abs(input.lng!)>180)throw new Error('Coordenadas inválidas.');result.lat=input.lat;result.lng=input.lng;}return result;
}
export function normalizeSale(input:SaleInput,today=saoPauloDay()):SaleInput&{orderValue:number}{
 const customerId=text(input.customerId,128,'Cliente');if(customerId.includes('/'))throw new Error('Cliente inválido.');
 if(!validDeliveryDate(input.date)||input.date>today)throw new Error('Informe uma data válida que não seja futura.');
 const payment:Pick<CrmSale,'paymentMethod'|'installments'>={};
 if(input.paymentMethod!==undefined){if(!['PIX','CASH','DEBIT','CREDIT'].includes(input.paymentMethod))throw new Error('Forma de pagamento inválida.');payment.paymentMethod=input.paymentMethod;if(input.paymentMethod==='CREDIT'){if(!input.installments||![1,2,3].includes(input.installments))throw new Error('Selecione crédito em 1x, 2x ou 3x.');payment.installments=input.installments;}}
 const items=normalizedItems(input.items);return {...payment,customerId,date:input.date,items,deliveryFee:money(input.deliveryFee),orderValue:saleOrderValue(items),notes:text(input.notes,2000,'Observação',false)};
}
export function customerStats(customerId:string,sales:CrmSale[],month:string,today=saoPauloDay()){
 const own=sales.filter(s=>s.customerId===customerId&&validDeliveryDate(s.date)&&s.date<=today);
 const lastPurchase=own.reduce<string|null>((last,s)=>!last||s.date>last?s.date:last,null);
 const selected=own.filter(s=>s.date.slice(0,7)===month);
 const sum=(field:'orderValue'|'deliveryFee')=>selected.reduce((total,s)=>total+(Number.isFinite(s[field])?Math.round(s[field]*100):0),0)/100;
 return {lastPurchase,daysSincePurchase:lastPurchase?Math.floor((Date.parse(today+'T12:00:00Z')-Date.parse(lastPurchase+'T12:00:00Z'))/86400000):null,monthOrderValue:sum('orderValue'),monthDeliveryFee:sum('deliveryFee')};
}
export function purchaseIndex(sales:CrmSale[],today:string){
 const index=new Map<string,CrmSale[]>();
 for(const sale of sales){
  if(sale.date>today||!validDeliveryDate(sale.date))continue;
  const rows=index.get(sale.customerId)??[];
  rows.push(sale);index.set(sale.customerId,rows);
 }
 return index;
}
export function inactivityAlerts(customers:CrmCustomer[],sales:CrmSale[],today:string){
 const latest=new Map<string,string>();
 for(const s of sales)if(s.date<=today&&validDeliveryDate(s.date)&&s.date>(latest.get(s.customerId)??''))latest.set(s.customerId,s.date);
 const now=Date.parse(today);
 return customers.flatMap(c=>{
  const lastPurchase=latest.get(c.id);
  if(!lastPurchase)return [];
  const days=(now-Date.parse(lastPurchase))/86400000;
  return days>=7?[{id:c.id,name:c.name,phone:c.phone,lastPurchase,days,flavorLabel:c.favoriteFlavors?.filter(Boolean).join(', ')||'',productLabel:c.productTypes?.join(', ')||c.productType||'Não informado'}]:[];
 }).sort((a,b)=>b.days-a.days);
}
export function inactiveCustomers(customers:CrmCustomer[],sales:CrmSale[],today=saoPauloDay()):CrmCustomer[]{
 const byId=new Map(customers.map(c=>[c.id,c]));
 return inactivityAlerts(customers,sales,today).map(a=>byId.get(a.id)!);
}
export function topProducts(sales:CrmSale[],month:string):{name:string;quantity:number;revenue:number}[]{
 const groups=new Map<string,{name:string;quantity:number;revenue:number}>();
 for(const sale of sales.filter(s=>validDeliveryDate(s.date)&&s.date.slice(0,7)===month))for(const item of sale.items){if(!item.name?.trim()||!Number.isFinite(item.quantity)||!Number.isFinite(item.unitPrice))continue;const key=crmKey(item.name),row=groups.get(key)??{name:item.name.trim(),quantity:0,revenue:0};row.quantity+=item.quantity;row.revenue+=Math.round(item.unitPrice*100)*item.quantity;groups.set(key,row);}
 return [...groups.values()].map(row=>({...row,revenue:row.revenue/100})).sort((a,b)=>b.quantity-a.quantity||b.revenue-a.revenue||a.name.localeCompare(b.name));
}

export function topCustomers(customers:CrmCustomer[],sales:CrmSale[],month:string){
 return customers.map(customer=>{const own=sales.filter(s=>s.customerId===customer.id&&validDeliveryDate(s.date)&&s.date.slice(0,7)===month&&s.date<=saoPauloDay());return {customer,total:own.reduce((sum,s)=>sum+Math.round(s.orderValue*100),0)/100,purchases:own.length};}).filter(row=>row.purchases>0).sort((a,b)=>b.total-a.total||b.purchases-a.purchases||a.customer.name.localeCompare(b.customer.name));
}
