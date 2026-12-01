const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLocaleLowerCase('es');
const isCardCategory=category=>category?.id==='card'||/^tarjetas?$/.test(normalize(category?.name));
const isLoansCategory=category=>/^prestamos?(?:\s+bancarios?)?$/.test(normalize(category?.name));

function incomeDestination(operation){
 if(operation.paymentLink?.role==='income')return operation.paymentLink.targetType==='card'?{type:'card',targetId:operation.paymentLink.targetId,targetName:operation.paymentLink.targetName}:{type:'loans'};
 const target=operation.fundingTarget;
 return target?.type==='card'?target:target?.type==='loans'?{type:'loans'}:null;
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
 const result={contributionCard:0,loanCard:0,contributionLoans:0,loanLoans:0,unclassified:0,cards:[]};
 const cards=new Map();
 for(const op of ledger.operations){if(op.kind!=='income'||!['contribution','loan'].includes(op.incomeSource))continue;const source=op.paymentLink?.role==='income'?op.paymentLink.fundingType:op.incomeSource;for(const leg of op.legs){if(leg.date.slice(0,7)!==month||leg.cents<=0)continue;const target=incomeDestination(op);if(target?.type==='card'){const field=source==='loan'?'loanCard':'contributionCard';result[field]+=leg.cents;let item=cards.get(target.targetId);if(!item){item={targetId:target.targetId,targetName:target.targetName||'Tarjeta',contribution:0,loan:0};cards.set(target.targetId,item);}item[source==='loan'?'loan':'contribution']+=leg.cents;}else if(target?.type==='loans')result[source==='loan'?'loanLoans':'contributionLoans']+=leg.cents;else result.unclassified+=leg.cents;}}
 result.cards=[...cards.values()].sort((a,b)=>a.targetName.localeCompare(b.targetName,'es'));
 return result;
}

export function personalFinanceSummary(ledger,month){
 const categories=new Map(ledger.categories.map(category=>[category.id,category]));
 let ownIncome=0,temporaryIncome=0,totalExpenses=0,loanFunds=0,loanPayments=0,unclassifiedFunds=0,unclassifiedCardPayments=0;
 const cards=new Map();
 const cardBucket=id=>{if(!cards.has(id))cards.set(id,{targetId:id,targetName:'Tarjeta',funds:0,payments:0,applied:0,ownContribution:0,surplus:0});return cards.get(id);};
 for(const op of ledger.operations){
  for(const leg of op.legs){if(leg.date.slice(0,7)!==month)continue;
   if(op.kind==='income'&&leg.cents>0){
    if(op.incomeSource==='own')ownIncome+=leg.cents;
    else if(op.incomeSource==='temporary')temporaryIncome+=leg.cents;
    else if(['contribution','loan'].includes(op.incomeSource)){
     const destination=incomeDestination(op);
     if(destination?.type==='card'){const bucket=cardBucket(destination.targetId);bucket.targetName=destination.targetName||bucket.targetName;bucket.funds+=leg.cents;}
     else if(destination?.type==='loans')loanFunds+=leg.cents;
     else unclassifiedFunds+=leg.cents;
    }
   }
   if(op.kind==='expense'&&leg.cents<0){
    const amount=-leg.cents;totalExpenses+=amount;const category=categories.get(op.categoryId);
    if(isCardCategory(category)){
     const card=expenseCard(op);if(card){const bucket=cardBucket(card.targetId);bucket.targetName=card.targetName||bucket.targetName;bucket.payments+=amount;}else unclassifiedCardPayments+=amount;
    }else if(isLoansCategory(category))loanPayments+=amount;
   }
  }
 }
 let cardFunds=0,cardPayments=0,cardApplied=0,cardSurplus=0;
 for(const bucket of cards.values()){
  bucket.applied=Math.min(bucket.funds,bucket.payments);bucket.ownContribution=Math.max(0,bucket.payments-bucket.funds);bucket.surplus=Math.max(0,bucket.funds-bucket.payments);
  cardFunds+=bucket.funds;cardPayments+=bucket.payments;cardApplied+=bucket.applied;cardSurplus+=bucket.surplus;
 }
 const loansApplied=Math.min(loanFunds,loanPayments),loansOwnContribution=Math.max(0,loanPayments-loanFunds),loansSurplus=Math.max(0,loanFunds-loanPayments);
 const externalApplied=cardApplied+loansApplied,surplus=cardSurplus+loansSurplus;
 return {ownIncome,temporaryIncome,totalExpenses,cardFunds,cardPayments,cardApplied,cardSurplus,loansFunds:loanFunds,loansPayments:loanPayments,loansApplied,loansSurplus,loansOwnContribution,externalApplied,surplus,unclassifiedFunds,unclassifiedCardPayments,ownIncomeReal:ownIncome+surplus,ownExpensesReal:totalExpenses-externalApplied,personalResult:ownIncome+surplus-(totalExpenses-externalApplied),cards:[...cards.values()].sort((a,b)=>a.targetName.localeCompare(b.targetName,'es'))};
}

export {isCardCategory,isLoansCategory};
