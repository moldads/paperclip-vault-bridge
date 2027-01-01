import test from 'node:test';
import assert from 'node:assert/strict';
import { readFromPaperclip } from '../src/api.js';
import { buildSnapshot, markdownCell } from '../src/snapshot.js';
const company = {id:'00000000-0000-4000-8000-000000000001',name:'Example'};
const goal = {id:'00000000-0000-4000-8000-000000000002',companyId:company.id,title:'First | [link] <script>',status:'planned',parentId:null,description:'NOT FOR EXPORT'};
const origin='http://localhost:3114';
const request = async (rows, args, {url=origin, status=200}={}) => {
  const oldFetch=globalThis.fetch, oldLocation=globalThis.location;
  const calls=[];
  globalThis.location={href:url};
  globalThis.fetch=async (path, options) => {
    calls.push([String(path), options]);
    return new Response(JSON.stringify(rows), {status});
  };
  try {return {result:await readFromPaperclip({origin,...args}), calls};}
  finally {globalThis.fetch=oldFetch;if(oldLocation===undefined)delete globalThis.location;else globalThis.location=oldLocation;}
};
test('returns minimal company list through one local GET', async()=>{
  const {result,calls}=await request([{...company,secret:'hidden'}],{mode:'companies'});
  assert.deepEqual(result,[company]);
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],origin+'/api/companies');
  assert.equal(calls[0][1].method,'GET');assert.equal(calls[0][1].redirect,'error');
  assert.equal(calls[0][1].credentials,'same-origin');
});
test('returns only selected-company minimal goal fields',async()=>{
  const {result,calls}=await request([goal],{mode:'goals',companyId:company.id});
  assert.equal(calls[0][0],origin+'/api/companies/'+company.id+'/goals');
  assert.equal(calls[0][1].method,'GET');
  assert.deepEqual(result,[{id:goal.id,title:goal.title,status:goal.status,parentId:null}]);
  assert.ok(!JSON.stringify(result).includes('NOT FOR EXPORT'));
});
test('rejects cross-company data',async()=>{
  await assert.rejects(request([{...goal,companyId:'00000000-0000-4000-8000-000000000099'}],{mode:'goals',companyId:company.id}),/cross-company/);
});
test('rejects duplicate goals',async()=>{
  await assert.rejects(request([goal,{...goal,id:goal.id}],{mode:'goals',companyId:company.id}),/duplicate/);
});
test('rejects missing auth and malformed response',async()=>{
  await assert.rejects(request([],{mode:'companies'},{status:401}),/401/);
  await assert.rejects(request({data:[]},{mode:'companies'}),/Unexpected/);
});
test('rejects non-local or switched origin',async()=>{
  await assert.rejects(request([],{mode:'companies'},{url:'https://example.org'}),/original local/);
  await assert.rejects(request([],{mode:'companies'},{url:'http://127.0.0.1:9999'}),/original local/);
});
test('rejects invalid ID before fetching',async()=>{
  await assert.rejects(request([],{mode:'goals',companyId:'../other'}),/valid company/);
});
test('markdown escapes table separators, HTML and links',()=>{
  const {markdown,filename,counts}=buildSnapshot(company,[goal],new Date('2027-01-01T00:00:00Z'));
  assert.match(markdown,/First \\\| \\\[link\\\] &lt;script&gt;/);
  assert.ok(!markdown.includes('NOT FOR EXPORT'));
  assert.equal(counts.planned,1);
  assert.equal(filename,'paperclip-goals-00000000-2027-01-01T00-00-00-000Z.md');
  assert.equal(markdownCell('a\nb'),'a b');
});
test('empty snapshot is valid',()=>{
  const {markdown,counts}=buildSnapshot(company,[]);
  assert.match(markdown,/Total: 0/);
  assert.deepEqual(counts,{planned:0,active:0,achieved:0,cancelled:0,other:0});
});
test('unfamiliar status is counted, absent parent is marked',()=>{
  const {markdown,counts}=buildSnapshot(company,[{...goal,status:'new-status',parentId:'00000000-0000-4000-8000-000000000099'}]);
  assert.equal(counts.other,1);assert.match(markdown,/not returned/);
});
