import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyLedger,validateLedger,totals,makeBackup,validateBackup} from '../ledger-model.js';
import {paymentTargets,createLinkedPaymentPair,saveLinkedPair,removeLinkedPair,linkedPairFor} from '../linked-payments.js';

const agenda={version:1,months:{
 '2026-10':{cards:[{id:'card-1',label:'VISA Galicia',fields:[]}],debts:[{id:'loan-1',label:'Préstamo Banco Uno',fields:[{id:'f1',label:'Cuota',value:'10'}]}]},
 '2026-11':{cards:[{id:'card-2',label:'visa galicia',fields:[]}],debts:[{id:'loan-2',label:'Préstamo Banco Uno',fields:[]}]}
}};
const pair=(fundingType,targetType='card',cents=57100000)=>createLinkedPaymentPair({incomeId:'income-1',paymentId:'payment-1',linkId:'link-1',fundingType,targetType,targetId:targetType==='card'?'card-1':'loan-1',targetName:targetType==='card'?'VISA Galicia':'Préstamo Banco Uno',location:'virtual',date:'2026-11-17',cents,incomeDescription:'Ropa financiada',categoryId:targetType==='card'?'card':'bank-loan'});

test('agenda targets are deduplicated across months and bank loans are available',()=>{
 assert.deepEqual(paymentTargets(agenda,'card'),[{id:'card-2',name:'visa galicia'}]);
 assert.deepEqual(paymentTargets(agenda,'bank-loan'),[{id:'loan-2',name:'Préstamo Banco Uno'}]);
});

for(const [fundingType,targetType] of [['loan','card'],['contribution','card'],['contribution','bank-loan']]){
 test(`${fundingType} linked to ${targetType} creates one exact pair and does not inflate own income`,()=>{
  const ledger=emptyLedger(),created=pair(fundingType,targetType);
  saveLinkedPair(ledger.operations,created);
  ledger.categories.push({id:'bank-loan',name:'Préstamo bancario'});
  validateLedger(ledger);
  const result=totals(ledger,'2026-11','virtual');
  assert.equal(ledger.operations.length,2);
  assert.equal(result.balance,0);
  assert.equal(result.income,0);
  assert.equal(result.contributions,57100000);
  assert.equal(result.expense,57100000);
  assert.equal(result.netExpense,0);
  assert.deepEqual(linkedPairFor(ledger.operations,'payment-1'),created);
 });
}

test('multiple partial payments remain separate pairs and deleting either side deletes only that pair',()=>{
 const ledger=emptyLedger(),first=pair('loan','card',20000000),second=pair('loan','card',37100000);
 second.income.id='income-2';second.payment.id='payment-2';second.income.paymentLink.id='link-2';second.payment.paymentLink.id='link-2';
 saveLinkedPair(ledger.operations,first);saveLinkedPair(ledger.operations,second);
 validateLedger(ledger);
 removeLinkedPair(ledger.operations,'payment-1');
 assert.deepEqual(ledger.operations.map(item=>item.id),['income-2','payment-2']);
 validateLedger(ledger);
});

test('editing a pair replaces both halves; backup export and import preserve the link',async()=>{
 const ledger=emptyLedger(),original=pair('loan');saveLinkedPair(ledger.operations,original);
 const updated=pair('loan','card',60000000);saveLinkedPair(ledger.operations,updated);validateLedger(ledger);
 const backup=await makeBackup({ledger,revision:3});
 const restored=await validateBackup(backup);
 assert.equal(restored.operations.length,2);
 assert.equal(restored.operations[0].paymentLink.id,'link-1');
 assert.equal(restored.operations[0].legs[0].cents,60000000);
 assert.equal(restored.operations[1].legs[0].cents,-60000000);
});

test('orphan, mismatched, and invalid own-income links are rejected',()=>{
 const linked=pair('loan');
 assert.throws(()=>validateLedger({...emptyLedger(),operations:[linked.income]}),/único pago asociado/);
 const mismatched=structuredClone(linked);mismatched.payment.legs[0].cents+=1;
 assert.throws(()=>validateLedger({...emptyLedger(),operations:[mismatched.income,mismatched.payment]}),/coincidir en importe/);
 const own=structuredClone(linked);own.income.incomeSource='own';
 assert.throws(()=>validateLedger({...emptyLedger(),operations:[own.income,own.payment]}),/inválido|no puede contarse/);
});
