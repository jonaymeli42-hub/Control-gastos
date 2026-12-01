import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLedgerRepository} from '../ledger-repository.js';
import {emptyLedger} from '../ledger-model.js';

test('repository persists an optional monthly funding classification atomically and reads it back',async()=>{
 let document=null,sets=0;
 const snapshot=()=>({exists:()=>document!==null,data:()=>structuredClone(document)});
 const sdk={doc:()=>({path:'test-ledger'}),getDocFromServer:async()=>snapshot(),runTransaction:async(_db,callback)=>callback({get:async()=>snapshot(),set:(_ref,value)=>{document=structuredClone(value);sets++;}}),serverTimestamp:()=> 'server-time'};
 const repository=createLedgerRepository({},'test-user',sdk),ledger=emptyLedger();
 ledger.operations.push({id:'outside-1',kind:'income',incomeSource:'contribution',description:'Aporte Nano',fundingTarget:{type:'card',targetId:'visa-1',targetName:'Visa'},legs:[{location:'virtual',date:'2026-11-09',cents:30000000}]});
 const saved=await repository.save(ledger,0,'mutation-1');
 assert.equal(sets,1);assert.equal(saved.revision,1);
 const loaded=await repository.read();assert.deepEqual(loaded.ledger,ledger);
 assert.deepEqual(loaded.ledger.operations[0].fundingTarget,{type:'card',targetId:'visa-1',targetName:'Visa'});
});
