import { Component, OnDestroy, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { collection, doc, onSnapshot, setDoc, updateDoc, deleteField } from 'firebase/firestore';
import { db } from '../../core/firebase';
import { CrmService } from '../../core/crm.service';
import { crmKey, CrmCustomer } from '../../core/crm';
import { Fiado, installments, ledgerRows } from '../../core/fiado';
import { saoPauloDay } from '../../core/shipment-calendar';

const currency=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const month=new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'});
@Component({selector:'app-fiado',standalone:true,imports:[FormsModule],templateUrl:'./fiado.component.html',styleUrl:'./fiado.component.css'})
export class FiadoComponent implements OnDestroy {
  readonly accounts=signal<(Fiado & {id:string})[]>([]);
  readonly loading=signal(true);
  readonly unavailable=signal(false);
  readonly busy=signal(false);
  readonly error=signal('');
  readonly ledger=computed(()=>this.accounts().map(a=>{
    const rows=ledgerRows(a);
    const balance=rows.reduce((sum,r)=>sum+(r.paid?0:r.cents),0);
    return {...a,rows,balance,next:rows.find(r=>!r.paid)?.date??''};
  }).sort((a,b)=>(a.next||'z').localeCompare(b.next||'z')||a.name.localeCompare(b.name)));
  readonly balance=computed(()=>this.ledger().reduce((sum,a)=>sum+a.balance,0));
  private readonly ref=collection(db,'crmFiado');
  private readonly stop=onSnapshot(this.ref,snap=>{
    this.accounts.set(snap.docs.map(d=>({...d.data() as Fiado,id:d.id})));
    this.loading.set(false);
  },()=>{this.loading.set(false);this.unavailable.set(true);});
  open=false;
  search='';
  lookup='';
  draft=this.empty();
  preview:ReturnType<typeof installments>=[];
  constructor(public crm:CrmService){}
  ngOnDestroy(){this.stop();}
  empty(){return {name:'',phone:'',address:'',value:null as number|null,first:saoPauloDay(),count:1,interval:30,monthly:true};}
  money(cents:number){return currency.format(cents/100);}
  date(day:string){return day.split('-').reverse().join('/');}
  monthLabel(day:string){return month.format(new Date(day+'T12:00:00Z'));}
  matches(c:{name:string;phone:string},q:string){
    const digits=q.replace(/\D/g,'');
    return crmKey(c.name).includes(crmKey(q))||!!digits&&c.phone.includes(digits);
  }
  get filtered(){return this.ledger().filter(a=>this.matches(a,this.search));}
  suggestions(){return this.crm.customers().filter(c=>this.matches(c,this.lookup)).slice(0,6);}
  choose(c:CrmCustomer){Object.assign(this.draft,{name:c.name,phone:c.phone,address:c.address});this.lookup='';}
  reset(){this.draft=this.empty();this.preview=[];this.lookup='';this.open=false;this.error.set('');}
  calculate(){
    const d=this.draft;
    if(!d.monthly&&!(d.interval>0)){this.preview=[];return;}
    this.preview=installments(Math.round((d.value??0)*100),d.count,d.first,d.monthly?0:d.interval);
  }
  async save(){
    if(this.busy()||this.unavailable())return;
    const d=this.draft,phone=d.phone.replace(/\D/g,'');
    if(!d.name.trim()||!d.address.trim()||!/^\d{10,15}$/.test(phone)){
      this.error.set('Confira nome, telefone com DDD e endereço.');return;
    }
    const cents=Math.round((d.value??0)*100);
    const dates=this.preview.map(r=>r.date);
    if(!dates.length||dates.length!==d.count||this.preview.reduce((n,r)=>n+r.cents,0)!==cents||
      dates.some((date,i)=>!date||date.length!==10||(i>0&&date<=dates[i-1]))){
      this.error.set('Confira o valor e os vencimentos. Use datas em ordem crescente.');return;
    }
    const data:Fiado={name:d.name.trim(),address:d.address.trim(),phone,cents,dates,paid:{},createdAt:new Date().toISOString()};
    this.busy.set(true);this.error.set('');
    try{await setDoc(doc(this.ref),data);this.reset();this.search='';}
    catch{this.error.set('Não foi possível salvar o fiado. Confira a conexão e as permissões.');}
    finally{this.busy.set(false);}
  }
  async toggle(id:string,i:number,paid:boolean){
    if(this.busy()||(!paid&&!window.confirm('Reabrir esta parcela?')))return;
    this.busy.set(true);this.error.set('');
    try{await updateDoc(doc(this.ref,id),'paid.'+i,paid?saoPauloDay():deleteField());}
    catch{this.error.set('Não foi possível atualizar o pagamento.');}
    finally{this.busy.set(false);}
  }
}
