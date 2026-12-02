const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('es');
const isCardCategory=category=>category?.id==='card'||/^tarjetas?$/.test(normalize(category?.name));
const isLoansCategory=category=>category?.id==='loans'||/^prestamos?\b/.test(normalize(category?.name));

export function createExternalFundingTarget({source,purpose,targetId,targetName}={}){
 if(!['contribution','loan'].includes(source))return null;
 if(purpose==='loans')return {type:'loans'};
 if(purpose==='category'&&typeof targetId==='string'&&targetId)return {type:'category',targetId};
 if(purpose==='card'&&typeof targetId==='string'&&targetId&&typeof targetName==='string'&&targetName.trim())return {type:'card',targetId,targetName};
 return null;
}

function incomeDestination(operation){
 if(operation.paymentLink?.role==='income')return operation.paymentLink.targetType==='card'?{type:'card',targetId:operation.paymentLink.targetId,targetName:operation.paymentLink.targetName}:{type:'loans'};
 const target=operation.fundingTarget;
 return target?.type==='card'||target?.type==='category'?target:target?.type==='loans'?{type:'loans'}:null;
}
function expenseCard(operation){
 if(operation.paymentLink?.role==='payment'&&operation.paymentLink.targetType==='card')return {targetId:operation.paymentLink.targetId,targetName:operation.paymentLink.targetName};
 if(operation.paymentTarget?.type==='card')return operation.paymentTarget;
 return null;
}

export function loanDescriptions(ledger){
 const descriptions=new Map();
 for(const op of ledger.operations){
  if(op.kind!=='income'||!['contribution','loan'].includes(op.incomeSource))continue;
  const destination=incomeDestination(op);
  if(destination?.type!=='loans')continue;
  const text=String(op.description||'').trim();if(text)descriptions.set(normalize(text),text);
 }
 return [...descriptions.values()].sort((a,b)=>a.localeCompare(b,'es'));
}

export function externalFundingSummary(ledger,month){
 const result={contributionCard:0,loanCard:0,contributionLoans:0,loanLoans:0,unclassified:0,cards:[],categories:[]};
 const cards=new Map(),categoryTargets=new Map(),categoryNames=new Map(ledger.categories.map(category=>[category.id,category.name]));
 for(const op of ledger.operations){if(op.kind!=='income'||!['contribution','loan'].includes(op.incomeSource))continue;const source=op.paymentLink?.role==='income'?op.paymentLink.fundingType:op.incomeSource;for(const leg of op.legs){if(leg.date.slice(0,7)!==month||leg.cents<=0)continue;const target=incomeDestination(op);if(target?.type==='card'){const field=source==='loan'?'loanCard':'contributionCard';result[field]+=leg.cents;const key=normalize(target.targetName)||target.targetId;let item=cards.get(key);if(!item){item={targetId:target.targetId,targetName:target.targetName||'Tarjeta',contribution:0,loan:0};cards.set(key,item);}item[source==='loan'?'loan':'contribution']+=leg.cents;}else if(target?.type==='loans')result[source==='loan'?'loanLoans':'contributionLoans']+=leg.cents;else if(target?.type==='category'){let item=categoryTargets.get(target.targetId);if(!item){item={targetId:target.targetId,targetName:categoryNames.get(target.targetId)||target.targetName||'Categoría',contribution:0,loan:0};categoryTargets.set(target.targetId,item);}item[source==='loan'?'loan':'contribution']+=leg.cents;}else result.unclassified+=leg.cents;}}
 result.cards=[...cards.values()].sort((a,b)=>a.targetName.localeCompare(b.targetName,'es'));
 result.categories=[...categoryTargets.values()].sort((a,b)=>a.targetName.localeCompare(b.targetName,'es'));
 return result;
}

export function personalFinanceSummary(ledger,month){
 const categories=new Map(ledger.categories.map(category=>[category.id,category]));
 let ownIncome=0,temporaryIncome=0,totalExpenses=0,loanFunds=0,loanPayments=0,unclassifiedFunds=0,unclassifiedCardPayments=0;
 const categoryFunds=new Map(),categoryExpenses=new Map(),loanPaymentRows=[];
 const cardOperations=[];
 for(const op of ledger.operations){
  for(const leg of op.legs){if(leg.date.slice(0,7)!==month)continue;
   if(op.kind==='income'&&leg.cents>0){
    if(op.incomeSource==='own')ownIncome+=leg.cents;
    else if(op.incomeSource==='temporary')temporaryIncome+=leg.cents;
    else if(['contribution','loan'].includes(op.incomeSource)){
     const destination=incomeDestination(op);
     if(destination?.type==='card')cardOperations.push({target:destination,kind:'funds',amount:leg.cents});
     else if(destination?.type==='loans')loanFunds+=leg.cents;
     else if(destination?.type==='category')categoryFunds.set(destination.targetId,(categoryFunds.get(destination.targetId)||0)+leg.cents);
     else unclassifiedFunds+=leg.cents;
    }
   }
   if(op.kind==='expense'&&leg.cents<0){
    const amount=-leg.cents;totalExpenses+=amount;categoryExpenses.set(op.categoryId,(categoryExpenses.get(op.categoryId)||0)+amount);const category=categories.get(op.categoryId);
    if(isCardCategory(category)){
     const card=expenseCard(op);if(card)cardOperations.push({target:card,kind:'payments',amount,categoryId:op.categoryId});else unclassifiedCardPayments+=amount;
    }else if(isLoansCategory(category)){loanPayments+=amount;loanPaymentRows.push({categoryId:op.categoryId,amount});}
   }
  }
 }
 const parents=new Map(),find=key=>{const parent=parents.get(key);if(parent===undefined){parents.set(key,key);return key;}if(parent===key)return key;const root=find(parent);parents.set(key,root);return root;},unite=(a,b)=>{const left=find(a),right=find(b);if(left!==right)parents.set(right,left);};
 const identity=target=>{const id=target.targetId?`id:${target.targetId}`:null,name=normalize(target.targetName),label=name?`name:${name}`:null;if(id)find(id);if(label)find(label);if(id&&label)unite(id,label);return id||label;};
 for(const item of cardOperations)identity(item.target);
 const cards=new Map();
 for(const item of cardOperations){const key=find(identity(item.target));let bucket=cards.get(key);if(!bucket){bucket={targetId:item.target.targetId,targetName:item.target.targetName||'Tarjeta',funds:0,payments:0,paymentRows:[],applied:0,ownContribution:0,surplus:0};cards.set(key,bucket);}if(item.kind==='funds')bucket.funds+=item.amount;else{bucket.payments+=item.amount;bucket.paymentRows.push(item);}}
 let cardFunds=0,cardPayments=0,cardApplied=0,cardSurplus=0;const previouslyAppliedByCategory=new Map(),applyAcrossCategories=(rows,amount)=>{let remaining=amount;for(const row of rows){if(remaining<=0)break;const applied=Math.min(row.amount,remaining);previouslyAppliedByCategory.set(row.categoryId,(previouslyAppliedByCategory.get(row.categoryId)||0)+applied);remaining-=applied;}};
 for(const bucket of cards.values()){
  bucket.applied=Math.min(bucket.funds,bucket.payments);bucket.ownContribution=Math.max(0,bucket.payments-bucket.funds);bucket.surplus=Math.max(0,bucket.funds-bucket.payments);
  applyAcrossCategories(bucket.paymentRows,bucket.applied);
  cardFunds+=bucket.funds;cardPayments+=bucket.payments;cardApplied+=bucket.applied;cardSurplus+=bucket.surplus;
 }
 const loansApplied=Math.min(loanFunds,loanPayments),loansOwnContribution=Math.max(0,loanPayments-loanFunds),loansSurplus=Math.max(0,loanFunds-loanPayments);
 applyAcrossCategories(loanPaymentRows,loansApplied);
 const categoryReconciliation=[...categoryFunds].map(([categoryId,funds])=>{const category=categories.get(categoryId),payments=categoryExpenses.get(categoryId)||0,previouslyApplied=previouslyAppliedByCategory.get(categoryId)||0,remainingPayments=Math.max(0,payments-previouslyApplied),applied=Math.min(funds,remainingPayments);return {categoryId,categoryName:category?.name||'Categoría',funds,payments,previouslyApplied,applied,totalApplied:previouslyApplied+applied,ownContribution:remainingPayments-applied,surplus:Math.max(0,funds-applied)};}).sort((a,b)=>a.categoryName.localeCompare(b.categoryName,'es'));
 const categoryApplied=categoryReconciliation.reduce((sum,item)=>sum+item.applied,0),categorySurplus=categoryReconciliation.reduce((sum,item)=>sum+item.surplus,0);
 const externalApplied=cardApplied+loansApplied+categoryApplied,surplus=cardSurplus+loansSurplus+categorySurplus;
 return {ownIncome,temporaryIncome,totalExpenses,cardFunds,cardPayments,cardApplied,cardSurplus,loansFunds:loanFunds,loansPayments:loanPayments,loansApplied,loansSurplus,loansOwnContribution,categoryApplied,categoryReconciliation,externalApplied,surplus,unclassifiedFunds,unclassifiedCardPayments,ownIncomeReal:ownIncome,ownExpensesReal:totalExpenses-externalApplied,personalResult:ownIncome-(totalExpenses-externalApplied),cards:[...cards.values()].map(({paymentRows,...item})=>item).sort((a,b)=>a.targetName.localeCompare(b.targetName,'es'))};
}

export {isCardCategory,isLoansCategory};
