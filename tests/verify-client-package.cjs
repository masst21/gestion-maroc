const assert=require('node:assert/strict');
const asar=require('@electron/asar');
const file=process.argv[2];
const list=asar.listPackage(file).map(p=>p.split(String.fromCharCode(92)).join('/').replace(/^\//,''));
for(const name of ['electron/remote/main.cjs','electron/remote/setup.html','electron/remote/setup.js','electron/remote/preload.cjs','electron/remote/url.cjs','electron/remote/pos-preload.cjs','electron/peripherals.cjs','package.json'])assert.ok(list.includes(name),'Missing '+name);
const meta=JSON.parse(asar.extractFile(file,'package.json'));
assert.equal(meta.main,'electron/remote/main.cjs');
assert.ok(!list.some(p=>/(^|\/)\.env($|\.)/.test(p)||/(^|\/)prisma\/dev\.db$/.test(p)||/cameras\.private\.json$/.test(p)||p.startsWith('deployment/')||p.startsWith('.next/')),'Unexpected private or server files');
console.log('Client archive entry and isolation verified');
