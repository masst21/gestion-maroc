const assert=require('node:assert/strict');
const XLSX=require('xlsx');
assert.equal(XLSX.version,'0.20.3');
const rows=[['Référence','Désignation','Quantité'],['000123','Article test',2],['000124','منتج',3]];
for(const bookType of ['xlsx','xls','csv']){
 const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows),'Test');
 const buf=XLSX.write(book,{type:'buffer',bookType});
 const copy=XLSX.read(buf,{type:'buffer',raw:true});
 const data=XLSX.utils.sheet_to_json(copy.Sheets[copy.SheetNames[0]],{header:1,raw:false});
 assert.equal(data[1][0],'000123');
 assert.equal(data[2][1],'منتج');
 assert.equal(Number(data[2][2]),3);
}
console.log('Spreadsheet formats round-trip test passed');
