import {test} from 'node:test'; import assert from 'node:assert';
import {classify, draftReply} from './classifier.js';
test('french urgent leak',()=>{const c=classify("Bonjour, j'ai une fuite d'eau urgente dans la cuisine, pouvez-vous venir aujourd'hui?");assert.equal(c.language,'fr');assert.equal(c.urgency,'high');});
test('english quote',()=>{const c=classify('Hi, could I get a quote for a bathroom renovation next week?');assert.equal(c.language,'en');assert.equal(c.intent,'quote');assert.equal(c.needsApproval,true);});
test('french reply never english',()=>{const c=classify('Bonjour, je voudrais une soumission pour des travaux de toiture, merci');const d=draftReply({name:'Marie Tremblay'},c);assert.match(d,/Bonjour Marie/);});
test('english emergency',()=>{const c=classify('Urgent: no heat and pipes may freeze, please call asap');assert.equal(c.urgency,'high');assert.equal(c.language,'en');});
