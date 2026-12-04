import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CrmService } from '../../core/crm.service';
@Component({selector:'app-crm-stock',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./crm-stock.component.html',styleUrl:'./crm-stock.component.css'})
export class CrmStockComponent {
 restockLimit=3;
 get validRestockLimit(){return Number.isInteger(this.restockLimit)&&this.restockLimit>=0&&this.restockLimit<=1000000;}
 get restockProducts(){return this.validRestockLimit?this.crm.stockProducts().filter(p=>p.quantity<=this.restockLimit).sort((a,b)=>a.quantity-b.quantity||a.name.localeCompare(b.name)||(a.variation??'').localeCompare(b.variation??'')):[];}
 replenish(p:{id:string;name:string;categoryId:string},dialog:HTMLDialogElement){this.search='';this.filter='';this.openProduct(p.categoryId+'|'+p.name.trim().toLocaleLowerCase(),dialog);this.adjust(p.id,'add',0);}
 activeProductKey='';
 get activeProduct(){return this.groups.find(g=>g.key===this.activeProductKey);}
 openProduct(key:string,dialog:HTMLDialogElement){this.activeProductKey=key;this.editingId='';this.message='';dialog.showModal();}
 closeProduct(dialog:HTMLDialogElement){if(!this.busy)dialog.close();}
 categoryMode:'root'|'child'='root';productRoot='';variation='';hasVariants=false;variantOptions=[{name:'',quantity:0}];
 selectedVariationGroup:{key:string;name:string;categoryId:string}|null=null;
 addingGroup='';newFlavor='';newFlavorQuantity=0;newVariationType='Sabor';
 openNewFlavor(group:{key:string;name:string;categoryId:string},dialog:HTMLDialogElement,variation?:string){this.selectedVariationGroup=group;this.addingGroup=group.key;this.newFlavor='';this.newFlavorQuantity=0;this.newVariationType=variation?.includes(':')?variation.split(':')[0]:'Sabor';this.message='';dialog.showModal();}
 closeVariation(dialog:HTMLDialogElement){if(this.busy)return;dialog.close();this.selectedVariationGroup=null;this.addingGroup='';}
 saveNewFlavor(group:{key:string;name:string;categoryId:string},dialog:HTMLDialogElement){return this.run(async()=>{
  const label=this.newVariationType.trim()+': '+this.newFlavor.trim();
  const key=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase();
  if(this.crm.stockProducts().some(p=>p.categoryId===group.categoryId&&key(p.name)===key(group.name)&&key(p.variation??'')===key(label)))throw new Error('Esta variação já existe. Use Incluir estoque para aumentar o saldo.');
  await this.crm.addStockVariants(group.name,group.categoryId,this.newVariationType,[{name:this.newFlavor,quantity:this.newFlavorQuantity}]);dialog.close();this.selectedVariationGroup=null;this.addingGroup='';
 },'Nova variação adicionada ao produto.');}
 get subcategories(){return this.categories.filter(c=>c.parentId===this.productRoot);}
 search='';filter='';categoryName='';parentId='';productName='';categoryId='';quantity=0;busy=false;message='';editingId='';amount=0;mode:'add'|'set'='add';
 constructor(public crm:CrmService){}
 get categories(){return [...this.crm.stockCategories()].sort((a,b)=>this.categoryLabel(a.id).localeCompare(this.categoryLabel(b.id)));}
 get roots(){return this.categories.filter(c=>!c.parentId);}
 categoryLabel(id:string):string{const c=this.crm.stockCategories().find(c=>c.id===id);const parent=this.crm.stockCategories().find(p=>p.id===c?.parentId);return c?(parent?parent.name+' / ':'')+c.name:'Sem categoria';}
 get products(){return this.crm.stockProducts().filter(p=>(!this.search||(p.name+' '+(p.variation??'')).toLocaleLowerCase().includes(this.search.toLocaleLowerCase()))&&(!this.filter||p.categoryId===this.filter||this.crm.stockCategories().find(c=>c.id===p.categoryId)?.parentId===this.filter)).sort((a,b)=>a.name.localeCompare(b.name));}
 addVariant(){if(this.variantOptions.length<30)this.variantOptions.push({name:'',quantity:0});}
 removeVariant(index:number){if(this.variantOptions.length>1)this.variantOptions.splice(index,1);}
 get groups(){const groups=new Map<string,{key:string;name:string;categoryId:string;items:ReturnType<CrmService['stockProducts']>}>();for(const p of this.products){const key=p.categoryId+'|'+p.name.trim().toLocaleLowerCase();const group=groups.get(key)??{key,name:p.name,categoryId:p.categoryId,items:[]};group.items.push(p);groups.set(key,group);}return [...groups.values()];}
 groupUnits(items:{quantity:number}[]){return items.reduce((sum,p)=>sum+p.quantity,0);}
 get units(){return this.crm.stockProducts().reduce((sum,p)=>sum+p.quantity,0);}
 get empty(){return this.crm.stockProducts().filter(p=>p.quantity===0).length;}
 async run(action:()=>Promise<void>,success:string){if(this.busy)return;this.busy=true;this.message='';try{await action();this.message=success;}catch(e){this.message=e instanceof Error?e.message:'Não foi possível salvar.';}finally{this.busy=false;}}
 addCategory(){return this.run(async()=>{if(this.categoryMode==='child'&&!this.parentId)throw new Error('Selecione a categoria principal.');await this.crm.addStockCategory(this.categoryName,this.categoryMode==='child'?this.parentId:'');this.categoryName='';},'Categoria cadastrada.');}
 addProduct(){return this.run(async()=>{if(this.hasVariants)await this.crm.addStockVariants(this.productName,this.categoryId,this.variation,this.variantOptions);else await this.crm.addStockProduct(this.productName,this.categoryId,this.quantity);this.variantOptions=[{name:'',quantity:0}];this.hasVariants=false;this.productName='';this.quantity=0;this.variation='';},'Produto cadastrado.');}
 deleteProduct(id:string,name:string){if(this.busy||!window.confirm('Excluir '+name+' do estoque? As vendas já lançadas serão preservadas.'))return;return this.run(async()=>{await this.crm.deleteStockProduct(id);if(this.editingId===id)this.editingId='';},'Produto excluído.');}
 adjust(id:string,mode:'add'|'set',quantity:number){this.editingId=id;this.mode=mode;this.amount=mode==='add'?1:quantity;}
 saveStock(){return this.run(async()=>{await this.crm.changeStock(this.editingId,this.amount,this.mode);this.editingId='';},'Estoque atualizado.');}
}
