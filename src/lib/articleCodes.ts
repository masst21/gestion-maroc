// Standard Code 128 symbol patterns (bar/space widths), indexes 0–106.
const patterns = [
'212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'
] as const;
type CodeArticle={id:string;reference:string;barcode:string|null};
export function resolveArticleCode<T extends CodeArticle>(articles:readonly T[],raw:string):T|undefined {
 const code=raw.trim();
 if(!code)return undefined;
 const matches=articles.filter(a=>a.barcode===code||a.reference===code);
 if(matches.length===1)return matches[0];
 if(matches.length>1)return undefined;
 if(code.startsWith('GM:'))return articles.find(a=>a.id===code.slice(3));
 return undefined;
}
export function printableArticleCode<T extends CodeArticle>(article:T,articles:readonly T[],ascii=false):string|null {
 for(const code of [article.barcode,article.reference,'GM:'+article.id]){
  if(!code||code.trim()!==code||code.length>160||(ascii&&!/^[\x20-\x7e]+$/.test(code)))continue;
  if(resolveArticleCode(articles,code)?.id===article.id)return code;
 }
 return null;
}
export function code128B(value:string){
 if(!value||! /^[\x20-\x7e]+$/.test(value)||value.length>160)return null;
 const data=Array.from(value,c=>c.charCodeAt(0)-32);
 const checksum=(104+data.reduce((sum,n,i)=>sum+n*(i+1),0))%103;
 const symbols=[104,...data,checksum,106];
 let x=10;const bars:{x:number;width:number}[]=[];
 for(const symbol of symbols){Array.from(patterns[symbol],Number).forEach((width,i)=>{if(i%2===0)bars.push({x,width});x+=width;});}
 return {bars,width:x+10,checksum,symbols};
}
