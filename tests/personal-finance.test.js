import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyLedger,validateLedger,makeBackup,validateBackup,totals} from '../ledger-model.js';
import {createExternalFundingTarget,externalFundingSummary,loanDescriptions,personalFinanceSummary} from '../personal-finance.js';
import {createLinkedPaymentPair,saveLinkedPair} from '../linked-payments.js';
import {incomeOverview} from '../income-overview.js';

const leg=(date,cents,location='virtual')=>({date,location,cents});
const income=(id,date,amount,source,target,description=id)=>({id,kind:'income',incomeSource:source,description,legs:[leg(date,amount)],...(target?{fundingTarget:target}:{})});
const expense=(id,date,amount,categoryId,card)=>({id,kind:'expense',categoryId,description:id,legs:[leg(date,-amount)],...(card?{paymentTarget:card}:{})});
const card=(id,name)=>({type:'card',targetId:id,targetName:name});

test('ordinary income and expenses do not create external funding targets',()=>{
 assert.equal(createExternalFundingTarget({source:'own',purpose:'category',targetId:'food'}),null);
 assert.equal(createExternalFundingTarget({source:undefined,purpose:'category',targetId:'food'}),null);
 assert.deepEqual(createExternalFundingTarget({source:'contribution',purpose:'category',targetId:'food'}),{type:'category',targetId:'food'});
 assert.deepEqual(createExternalFundingTarget({source:'loan',purpose:'loans'}),{type:'loans'});
 assert.equal(createExternalFundingTarget({source:'contribution',purpose:'card',targetId:'visa',targetName:''}),null);
});

test('classifies personal income, sources by destination, and costs per month/card without matching individual payments',()=>{
 const ledger=emptyLedger();ledger.categories.push({id:'loans',name:'Préstamos'});
 ledger.operations=[
  income('mel','2026-11-01',100000,'own',null,'Melanie'),
  income('misa','2026-11-01',200000,'own',null,'Misa'),
  income('extra','2026-11-01',30000,'own',null,'Extra'),
  income('nano-visa','2026-11-02',300000,'contribution',card('visa','Visa Galicia Mía'),'Nano'),
  income('loan-visa','2026-11-03',500000,'loan',card('visa','Visa Galicia Mía'),'Crédito Galicia'),
  income('nano-other','2026-11-03',100000,'contribution',card('master','Master'),'Nano Master'),
  income('nano-loans','2026-11-04',300000,'contribution',{type:'loans'},'Préstamo Nano'),
  income('loan-loans','2026-11-05',100000,'loan',{type:'loans'},'Personal'),
  expense('visa-part-1','2026-11-06',400000,'card',card('visa','Visa Galicia Mía')),
  expense('visa-part-2','2026-11-07',300000,'card',card('visa','Visa Galicia Mía')),
  expense('visa-part-3','2026-11-08',300000,'card',card('visa','Visa Galicia Mía')),
  expense('master-pay','2026-11-09',250000,'card',card('master','Master')),
  expense('loan-pay','2026-11-10',550000,'loans')
 ];
 validateLedger(ledger);
 const result=personalFinanceSummary(ledger,'2026-11');
 assert.equal(result.ownIncomeReal,330000);
 assert.equal(result.totalExpenses,1800000);
 assert.equal(result.cardApplied,900000);
 assert.equal(result.loansApplied,400000);
 assert.equal(result.ownExpensesReal,500000);
 assert.equal(result.personalResult,-170000);
 const incoming=externalFundingSummary(ledger,'2026-11');
 assert.equal(incoming.contributionCard,400000);
 assert.equal(incoming.loanCard,500000);
 assert.equal(incoming.contributionLoans,300000);
 assert.equal(incoming.loanLoans,100000);
 assert.equal(incoming.cards.find(item=>item.targetId==='visa').contribution,300000);
});

test('matches the requested peso examples exactly across two cards, partial payments, and Préstamos',()=>{
 const ledger=emptyLedger();ledger.categories.push({id:'loans',name:'Préstamos'});
 ledger.operations=[
  income('mel','2026-11-01',12000000,'own',null,'Sueldo Melanie'),
  income('misa','2026-11-01',18000000,'own',null,'Sueldo Misa'),
  income('own-extra','2026-11-02',5000000,'own',null,'Otro ingreso'),
  income('nano-visa','2026-11-03',30000000,'contribution',card('visa','Visa Galicia Mía'),'Nano'),
  income('loan-visa','2026-11-04',50000000,'loan',card('visa','Visa Galicia Mía'),'Préstamo para Visa'),
  income('other-master','2026-11-04',10000000,'contribution',card('master','Master'),'Aporte para Master'),
  income('nano-loans','2026-11-05',30000000,'contribution',{type:'loans'},'Préstamo Nano'),
  income('loan-loans','2026-11-06',10000000,'loan',{type:'loans'},'Préstamo personal'),
  expense('visa-part-1','2026-11-07',40000000,'card',card('visa','Visa Galicia Mía')),
  expense('visa-part-2','2026-11-08',30000000,'card',card('visa','Visa Galicia Mía')),
  expense('visa-part-3','2026-11-09',30000000,'card',card('visa','Visa Galicia Mía')),
  expense('master-pay','2026-11-10',25000000,'card',card('master','Master')),
  expense('loans-pay','2026-11-11',55000000,'loans')
 ];
 const result=personalFinanceSummary(ledger,'2026-11'),sources=externalFundingSummary(ledger,'2026-11');
 assert.equal(result.ownIncomeReal,35000000);
 assert.equal(result.cards.find(item=>item.targetId==='visa').ownContribution,20000000);
 assert.equal(result.cards.find(item=>item.targetId==='master').ownContribution,15000000);
 assert.equal(result.loansOwnContribution,15000000);
 assert.equal(result.totalExpenses,180000000);
 assert.equal(result.externalApplied,130000000);
 assert.equal(result.ownExpensesReal,50000000);
 assert.equal(result.personalResult,-15000000);
 assert.equal(sources.contributionCard,40000000);
 assert.equal(sources.loanCard,50000000);
 assert.equal(sources.contributionLoans,30000000);
 assert.equal(sources.loanLoans,10000000);
});

test('applies November loan funds to loan-category payments and leaves only the uncovered difference',()=>{
 const ledger=emptyLedger();ledger.categories.push({id:'loans',name:'Cuotas financieras'});ledger.operations=[
  income('loan-funds','2026-11-03',470000,'loan',{type:'loans'},'Dinero para préstamos'),
  expense('loan-payment','2026-11-12',527000,'loans')
 ];
 const result=personalFinanceSummary(ledger,'2026-11');
 assert.equal(result.loansFunds,470000);assert.equal(result.loansPayments,527000);assert.equal(result.loansApplied,470000);
 assert.equal(result.loansOwnContribution,57000);assert.equal(result.externalApplied,470000);assert.equal(result.surplus,0);
});

test('matches Préstamos funds with the user custom category name and exact November amounts',()=>{
 const ledger=emptyLedger();ledger.categories.push({id:'b9932fcc-efbf-42b7-a6e7-6ba860cb27b2',name:'Prestamos míos y ajenos'});ledger.operations=[
  income('external-302','2026-11-06',30200000,'contribution',{type:'loans'},'Ingreso ajeno para Préstamos'),
  income('external-105','2026-11-12',10500000,'contribution',{type:'loans'},'Ingreso ajeno para Préstamos'),
  expense('loan-payments','2026-11-30',52705784,'b9932fcc-efbf-42b7-a6e7-6ba860cb27b2')
 ];
 const result=personalFinanceSummary(ledger,'2026-11');
 assert.equal(result.loansFunds,40700000);assert.equal(result.loansPayments,52705784);assert.equal(result.loansApplied,40700000);
 assert.equal(result.loansOwnContribution,12005784);assert.equal(result.loansSurplus,0);
});

test('applies external funds only to the selected expense category in the same month',()=>{
 const ledger=emptyLedger();ledger.categories.push({id:'health',name:'Salud'});ledger.operations=[
  income('health-funds','2026-11-02',100000,'contribution',{type:'category',targetId:'health'},'Ajeno para Salud'),
  expense('health-payment','2026-11-08',75000,'health'),
  expense('food-payment','2026-11-09',30000,'food'),
  expense('health-next-month','2026-12-02',10000,'health')
 ];
 validateLedger(ledger);
 const november=personalFinanceSummary(ledger,'2026-11'),december=personalFinanceSummary(ledger,'2026-12'),funding=externalFundingSummary(ledger,'2026-11');
 assert.equal(november.categoryApplied,75000);assert.equal(november.externalApplied,75000);assert.equal(november.surplus,25000);assert.equal(november.ownExpensesReal,30000);
 assert.deepEqual(november.categoryReconciliation,[{categoryId:'health',categoryName:'Salud',funds:100000,payments:75000,previouslyApplied:0,applied:75000,totalApplied:75000,ownContribution:0,surplus:25000}]);
 assert.deepEqual(funding.categories,[{targetId:'health',targetName:'Salud',contribution:100000,loan:0}]);
 assert.equal(december.categoryApplied,0);assert.equal(december.surplus,0);assert.equal(december.ownExpensesReal,10000);
});

test('does not double apply category funds to expenses already covered by card or Préstamos funds',()=>{
 const ledger=emptyLedger();ledger.categories.push({id:'loans',name:'Préstamos'});ledger.operations=[
  income('visa-funds','2026-11-01',50000,'contribution',card('visa','Visa')),
  income('card-category-funds','2026-11-02',60000,'contribution',{type:'category',targetId:'card'},'Ajeno para Tarjeta'),
  expense('visa-payment','2026-11-05',100000,'card',card('visa','Visa')),
  income('loans-funds','2026-11-06',30000,'loan',{type:'loans'},'Préstamo para pagos'),
  income('loans-category-funds','2026-11-07',40000,'contribution',{type:'category',targetId:'loans'},'Ajeno para Préstamos'),
  expense('loans-payment','2026-11-10',100000,'loans')
 ];
 const result=personalFinanceSummary(ledger,'2026-11');
 assert.equal(result.cardApplied,50000);assert.equal(result.loansApplied,30000);assert.equal(result.categoryApplied,90000);
 assert.equal(result.externalApplied,170000);assert.equal(result.surplus,10000);assert.equal(result.ownExpensesReal,30000);
 assert.deepEqual(result.categoryReconciliation.map(item=>[item.categoryId,item.previouslyApplied,item.applied,item.totalApplied,item.ownContribution]),[['loans',30000,40000,70000,30000],['card',50000,50000,100000,0]]);
});

test('keeps unspent external funds separate from personal income and does not carry them into a different month',()=>{
 const ledger=emptyLedger();ledger.operations=[income('own-october','2026-10-01',200000,'own',null,'Sueldo'),income('fund','2026-10-05',400000,'contribution',card('visa','Visa')) ,expense('paid','2026-10-12',350000,'card',card('visa','Visa')),expense('later','2026-11-12',100000,'card',card('visa','Visa'))];
 const october=personalFinanceSummary(ledger,'2026-10'),november=personalFinanceSummary(ledger,'2026-11');
 assert.equal(october.cardSurplus,50000);assert.equal(october.surplus,50000);assert.equal(october.ownIncomeReal,200000);assert.equal(october.ownExpensesReal,0);assert.equal(october.personalResult,200000);
 assert.equal(november.cardFunds,0);assert.equal(november.ownExpensesReal,100000);assert.equal(november.personalResult,-100000);
});

test('matches card funding and payments when duplicate agenda entries use different IDs or letter casing',()=>{
 const ledger=emptyLedger();ledger.operations=[
  income('fund','2026-11-01',100000,'contribution',card('master-canonical','MASTER GALICIA MIA')),
  expense('payment','2026-11-10',80000,'card',card('master-legacy','Master Galicia Mía'))
 ];
 const result=personalFinanceSummary(ledger,'2026-11'),funding=externalFundingSummary(ledger,'2026-11');
 assert.equal(result.cards.length,1);assert.equal(result.cardApplied,80000);assert.equal(result.cardSurplus,20000);assert.equal(result.ownExpensesReal,0);
 assert.equal(funding.cards.length,1);assert.equal(funding.contributionCard,100000);
});

test('manual passes and temporary loans appear in the entries total without becoming personal income',()=>{
 const ledger=emptyLedger();ledger.operations=[
  income('own','2026-11-01',200000,'own',null,'Sueldo'),
  income('temporary','2026-11-02',60000,'temporary',null,'Temporal'),
  {id:'pass',kind:'month',description:'Desde octubre',legs:[leg('2026-10-31',-25000),leg('2026-11-03',25000)]}
 ];
 const personal=personalFinanceSummary(ledger,'2026-11'),overview=incomeOverview(ledger,'2026-11');
 assert.equal(personal.ownIncomeReal,200000);assert.equal(personal.temporaryIncome,60000);
 assert.equal(overview.ownIncome,200000);assert.equal(overview.temporaryIncome,60000);assert.equal(overview.carriedIncome,25000);assert.equal(overview.totalIncome,285000);
});

test('external card funds left after a payment appear in monthly entries but not personal income',()=>{
 const ledger=emptyLedger();ledger.operations=[
  income('own','2026-12-01',200000,'own',null,'Sueldo'),
  income('fund','2026-12-02',100000,'contribution',card('naranja','Naranja')),
  expense('payment','2026-12-03',50000,'card',card('naranja','Naranja'))
 ];
 const personal=personalFinanceSummary(ledger,'2026-12'),overview=incomeOverview(ledger,'2026-12');
 assert.equal(personal.ownIncomeReal,200000);assert.equal(personal.externalApplied,50000);assert.equal(personal.surplus,50000);
 assert.equal(overview.totalIncome,200000);assert.equal(overview.totalIncome+personal.surplus,250000);
});

test('reproduces the November summary without counting the external difference as personal income',()=>{
 const ledger=emptyLedger();ledger.categories.push({id:'loans',name:'Préstamos'});ledger.operations=[
  income('own','2026-11-01',403780561,'own',null,'Ingresos propios'),
  income('contribution-visa','2026-11-02',247884000,'contribution',card('visa','Visa Galicia mia'),'Ajeno para Visa'),
  income('loan-visa','2026-11-03',1328556200,'loan',card('visa','Visa Galicia mia'),'Préstamo para Visa'),
  income('contribution-loans','2026-11-04',40700000,'contribution',{type:'loans'},'Ajeno para Préstamos'),
  expense('historic-card-payment','2026-11-05',1725932718,'card'),
  expense('other-costs','2026-11-06',275548740,'food')
 ];
 const result=personalFinanceSummary(ledger,'2026-11');
 assert.equal(result.totalExpenses,2001481458);
 assert.equal(result.surplus,1617140200);
 assert.equal(result.unclassifiedCardPayments,1725932718);
 assert.equal(result.ownIncomeReal,403780561);
 assert.equal(result.ownExpensesReal,2001481458);
 assert.equal(result.personalResult,-1597700897);
});

test('transfers, manual month passes, savings, and temporary loans do not become personal income or spending',()=>{
 const ledger=emptyLedger(),base=personalFinanceSummary(ledger,'2026-11');
 ledger.operations=[
  {id:'transfer-1',kind:'transfer',description:'Transferencia',legs:[leg('2026-11-01',-50000,'cash'),leg('2026-11-01',50000)]},
  {id:'pass-1',kind:'month',description:'Pase manual',legs:[leg('2026-10-31',-30000),leg('2026-11-01',30000)]},
  {id:'saving-out-1',kind:'saving-out',description:'Ahorro',legs:[leg('2026-11-02',-20000)]},
  {id:'saving-in-1',kind:'saving-in',description:'Desde ahorro',legs:[leg('2026-11-03',20000)]},
  income('temporary-1','2026-11-04',100000,'temporary',null,'Temporal')
 ];
 const month=personalFinanceSummary(ledger,'2026-11');
 assert.equal(month.ownIncomeReal,base.ownIncomeReal);assert.equal(month.ownExpensesReal,base.ownExpensesReal);assert.equal(totals(ledger,'2026-11').balance,130000);
 ledger.operations=ledger.operations.filter(operation=>operation.id!=='temporary-1');
 assert.equal(totals(ledger,'2026-11').balance,30000);
});

test('keeps unknown historical funds transparent and never guesses their origin or card',()=>{
 const ledger=emptyLedger();ledger.operations=[income('legacy','2026-11-05',500000,'contribution',null,'Aporte antiguo'),expense('unknown-card','2026-11-07',300000,'card')];
 const result=personalFinanceSummary(ledger,'2026-11');
 assert.equal(result.unclassifiedFunds,500000);assert.equal(result.unclassifiedCardPayments,300000);assert.equal(result.cardApplied,0);assert.equal(result.ownIncomeReal,0);assert.equal(result.ownExpensesReal,300000);
});

test('loan descriptions remain available after payments and later months',()=>{
 const ledger=emptyLedger();ledger.categories.push({id:'loans',name:'Préstamos'});ledger.operations=[income('one','2026-10-01',10000,'loan',{type:'loans'},'Préstamo Nano'),income('two','2026-11-01',10000,'contribution',{type:'loans'},'Préstamo Galicia Mel'),income('unknown','2026-11-02',10000,'contribution',null,'No adivinar este destino'),expense('paid','2026-11-04',20000,'loans')];
 assert.deepEqual(loanDescriptions(ledger),['Préstamo Galicia Mel','Préstamo Nano']);
});

test('new target fields validate and reject incompatible or malformed historical edits',()=>{
 const ledger=emptyLedger();ledger.operations=[income('fund','2026-11-05',20000,'loan',card('visa','Visa'))];assert.doesNotThrow(()=>validateLedger(ledger));
 const bad=structuredClone(ledger);bad.operations[0].fundingTarget.targetId='';assert.throws(()=>validateLedger(bad));
 const wrong=structuredClone(ledger);wrong.operations[0].fundingTarget={type:'loans',targetId:'visa'};assert.throws(()=>validateLedger(wrong));
 const expenseLedger=emptyLedger();expenseLedger.operations=[expense('pay','2026-11-06',20000,'card',card('visa','Visa'))];assert.doesNotThrow(()=>validateLedger(expenseLedger));
 const categoryTarget=emptyLedger();categoryTarget.operations=[income('category-fund','2026-11-05',20000,'contribution',{type:'category',targetId:'food'})];assert.doesNotThrow(()=>validateLedger(categoryTarget));
 const invalidCategory=structuredClone(categoryTarget);invalidCategory.operations[0].fundingTarget.targetId='missing';assert.throws(()=>validateLedger(invalidCategory));
});

test('optional classifications round trip through JSON backup while old records stay valid',async()=>{
 const ledger=emptyLedger();ledger.operations=[income('fund','2026-11-05',20000,'loan',card('visa','Visa')),income('category-fund','2026-11-06',30000,'contribution',{type:'category',targetId:'food'})];
 const backup=await makeBackup({ledger,revision:7});const restored=await validateBackup(backup);
 assert.deepEqual(restored,ledger);assert.equal(restored.operations[0].fundingTarget.targetName,'Visa');assert.deepEqual(restored.operations[1].fundingTarget,{type:'category',targetId:'food'});
 const historical={...emptyLedger(),operations:[{id:'old',kind:'income',incomeSource:'contribution',description:'Ingreso antiguo',legs:[leg('2020-01-01',9000)]}]};
 assert.doesNotThrow(()=>validateLedger(historical));
});

test('legacy linked payments from the published version remain matched by card or loans destination',()=>{
 const ledger=emptyLedger();ledger.categories.push({id:'bank-loan',name:'Préstamo bancario'});
 const cardPair=createLinkedPaymentPair({incomeId:'old-income-card',paymentId:'old-payment-card',linkId:'old-link-card',fundingType:'loan',targetType:'card',targetId:'visa',targetName:'Visa',location:'virtual',date:'2026-11-02',cents:50000000,incomeDescription:'Crédito anterior',categoryId:'card'});
 const loanPair=createLinkedPaymentPair({incomeId:'old-income-loan',paymentId:'old-payment-loan',linkId:'old-link-loan',fundingType:'contribution',targetType:'bank-loan',targetId:'loan',targetName:'Préstamo bancario',location:'virtual',date:'2026-11-03',cents:20000000,incomeDescription:'Aporte anterior',categoryId:'bank-loan'});
 saveLinkedPair(ledger.operations,cardPair);saveLinkedPair(ledger.operations,loanPair);
 const result=personalFinanceSummary(ledger,'2026-11'),sources=externalFundingSummary(ledger,'2026-11');
 assert.equal(result.cardApplied,50000000);assert.equal(result.loansApplied,20000000);assert.equal(result.surplus,0);assert.equal(result.ownExpensesReal,0);
 assert.equal(sources.loanCard,50000000);assert.equal(sources.contributionLoans,20000000);
});
