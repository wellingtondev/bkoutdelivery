import { Component, Input, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { collection, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../../core/firebase';
import { AuthService } from '../../core/auth.service';
interface Conversation {phone:string;waitingSince:string|null;lastInboundAt:string;lastOutboundAt:string|null;}
@Component({selector:'app-crm-conversations',standalone:true,imports:[CommonModule],template:`
<section aria-labelledby="waiting-title"><h3 id="waiting-title">Tempo de espera no WhatsApp</h3>
<p>Disponível após configurar a integração oficial. Abrir uma conversa não a marca como respondida.</p>
@if(error()){<p role="alert">{{error()}}</p>}
@for(item of waiting();track item.phone){<div class="waiting"><span>{{customerName(item.phone)}}<small>Aguardando há {{minutes(item.waitingSince)}} min</small></span><a [href]="link(item.phone)" target="_blank" rel="noopener noreferrer">Abrir conversa ↗</a></div>}
@if(!waiting().length && !error()){<p>Nenhum atendimento pendente recebido pela integração.</p>}
</section>`,styles:[`section{margin-top:24px;padding:20px;border:1px solid #34343b;border-radius:16px}p,small{color:#a1a1aa;line-height:1.5}.waiting{display:flex;justify-content:space-between;gap:16px;padding:14px 0;border-top:1px solid #34343b;overflow-wrap:anywhere}small{display:block}.waiting a{color:#ff766d}`]})
export class CrmConversationsComponent implements OnInit,OnDestroy {
 @Input() customers:{name:string;phone:string}[]=[];
 customerName(phone:string){return this.customers.find(c=>{let n=c.phone.replace(/\D/g,'');if(n.length===10||n.length===11)n='55'+n;return n===phone;})?.name||phone;}
 readonly waiting=signal<Conversation[]>([]);readonly error=signal('');readonly now=signal(Date.now());
 private unsubscribe?:()=>void;private authUnsubscribe?:()=>void;private timer?:ReturnType<typeof setInterval>;private stopped=false;
 constructor(private readonly session:AuthService){}
 async ngOnInit(){await this.session.ready();if(this.stopped)return;
 if(this.session.role!=='STORE'||this.session.userProfile?.active===false)return;
 const uid=this.session.user?.uid;if(!uid)return;
 this.authUnsubscribe=onAuthStateChanged(auth,user=>{if(user?.uid!==uid){this.unsubscribe?.();this.waiting.set([]);}});
 this.unsubscribe=onSnapshot(collection(db,'crmConversations'),snapshot=>{if(auth.currentUser?.uid!==uid)return;this.waiting.set(snapshot.docs.map(d=>d.data() as Conversation).filter(d=>/^\d{10,15}$/.test(d.phone)&&Number.isFinite(Date.parse(d.waitingSince||''))).sort((a,b)=>Date.parse(a.waitingSince!)-Date.parse(b.waitingSince!)));},()=>{this.waiting.set([]);this.error.set('Não foi possível ler os atendimentos. Confira as regras do CRM.');});
 this.timer=setInterval(()=>this.now.set(Date.now()),30000);
 }
 minutes(date:string|null){return Math.max(0,Math.floor((this.now()-Date.parse(date||''))/60000));}
 link(phone:string){return 'https://wa.me/'+phone;}
 ngOnDestroy(){this.stopped=true;this.unsubscribe?.();this.authUnsubscribe?.();if(this.timer)clearInterval(this.timer);}
}
