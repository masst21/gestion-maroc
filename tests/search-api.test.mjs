import assert from 'node:assert/strict';
const base='http://127.0.0.1:3100';
async function login(email){const r=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password:'Synthetic-test-password-123!'})});assert.equal(r.status,200);return r.headers.get('set-cookie').match(/gm_session=[a-f0-9]{64}/)[0];}
async function search(cookie,q,category='all'){const r=await fetch(base+'/api/search',{method:'POST',headers:{'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify({q,category})});assert.match(r.headers.get('cache-control'),/no-store/);return {status:r.status,data:await r.json()};}
const admin=await login('catalog-test@example.invalid'),other=await login('catalog-other@example.invalid'),accountant=await login('search-accountant@example.invalid');
assert.equal((await search(null,'LEGACY')).status,403);
assert.equal((await search(admin,'x')).status,400);
assert.equal((await search(admin,'LEGACY','bad')).status,400);
assert.equal((await search(admin,'LEGACY','articles')).data.results[0].id,'test-article');
assert.equal((await search(admin,'000123456789')).data.results[0].id,'test-article');
assert.deepEqual((await search(other,'LEGACY')).data.results,[]);
assert.deepEqual((await search(accountant,'LEGACY','articles')).data.results,[]);
assert.deepEqual((await search(admin,'LEGACY','quotes')).data.results,[]);
assert.deepEqual((await search(admin,'%%')).data.results,[]);
console.log('Global search: auth, role, store, barcode, input and category tests passed');
