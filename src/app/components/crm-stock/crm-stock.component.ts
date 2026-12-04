import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CrmService } from '../../core/crm.service';
@Component({selector:'app-crm-stock',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./crm-stock.component.html',styleUrl:'./crm-stock.component.css'})
export class CrmStockComponent {
 categoryMode:'root'|'child'='root';productRoot='';variation='';
 get subcategories(){return this.categories.filter(c=>c.parentId===this.productRoot);}
 search='';filter='';categoryName='';parentId='';productName='';categoryId='';quantity=0;busy=false;message='';editingId='';amount=0;mode:'add'|'set'='add';
 constructor(public crm:CrmService){}
 get categories(){return [...this.crm.stockCategories()].sort((a,b)=>this.categoryLabel(a.id).localeCompare(this.categoryLabel(b.id)));}
 get roots(){return this.categories.filter(c=>!c.parentId);}
 categoryLabel(id:string):string{const c=this.crm.stockCategories().find(c=>c.id===id);const parent=this.crm.stockCategories().find(p=>p.id===c?.parentId);return c?(parent?parent.name+' / ':'')+c.name:'Sem categoria';}
 get products(){return this.crm.stockProducts().filter(p=>(!this.search||(p.name+' '+(p.variation??'')).toLocaleLowerCase().includes(this.search.toLocaleLowerCase()))&&(!this.filter||p.categoryId===this.filter||this.crm.stockCategories().find(c=>c.id===p.categoryId)?.parentId===this.filter)).sort((a,b)=>a.name.localeCompare(b.name));}
 get units(){return this.crm.stockProducts().reduce((sum,p)=>sum+p.quantity,0);}
 get empty(){return this.crm.stockProducts().filter(p=>p.quantity===0).length;}
 async run(action:()=>Promise<void>,success:string){if(this.busy)return;this.busy=true;this.message='';try{await action();this.message=success;}catch(e){this.message=e instanceof Error?e.message:'Não foi possível salvar.';}finally{this.busy=false;}}
 addCategory(){return this.run(async()=>{if(this.categoryMode==='child'&&!this.parentId)throw new Error('Selecione a categoria principal.');await this.crm.addStockCategory(this.categoryName,this.categoryMode==='child'?this.parentId:'');this.categoryName='';},'Categoria cadastrada.');}
 addProduct(){return this.run(async()=>{await this.crm.addStockProduct(this.productName,this.categoryId,this.quantity,this.variation);this.productName='';this.quantity=0;this.variation='';},'Produto cadastrado.');}
 deleteProduct(id:string,name:string){if(this.busy||!window.confirm('Excluir '+name+' do estoque? As vendas já lançadas serão preservadas.'))return;return this.run(async()=>{await this.crm.deleteStockProduct(id);if(this.editingId===id)this.editingId='';},'Produto excluído.');}
 adjust(id:string,mode:'add'|'set',quantity:number){this.editingId=id;this.mode=mode;this.amount=mode==='add'?1:quantity;}
 saveStock(){return this.run(async()=>{await this.crm.changeStock(this.editingId,this.amount,this.mode);this.editingId='';},'Estoque atualizado.');}
}
