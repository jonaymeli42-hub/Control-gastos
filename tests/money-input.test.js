import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseMoneyCents} from '../money-input.js';

test('accepts whole pesos and decimal pesos with comma or point',()=>{
 assert.equal(parseMoneyCents('1454995'),145499500);
 assert.equal(parseMoneyCents('1454995,50'),145499550);
 assert.equal(parseMoneyCents('1454995.50'),145499550);
 assert.equal(parseMoneyCents('1500,5'),150050);
});

test('rejects ambiguous thousands separators, too many decimals, and invalid amounts',()=>{
 for(const value of ['', '0', '-1500', '1.454.995', '1,454,995', '1454995,500', 'abc'])assert.equal(parseMoneyCents(value),null,value);
});

test('accepts surrounding whitespace but rejects values beyond safe cent precision',()=>{
 assert.equal(parseMoneyCents('  1500,00  '),150000);
 assert.equal(parseMoneyCents('90071992547410'),null);
});
