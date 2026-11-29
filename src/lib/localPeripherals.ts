export type LocalConfig={receiptPrinter:string;labelPrinter:string;autoReceipt:boolean};
export type LocalPrinter={name:string;displayName:string};
export type LocalResult={ok:boolean;printed?:boolean;error?:string};
type Bridge={
 read:()=>Promise<{config:LocalConfig;printers:LocalPrinter[]}>;
 save:(config:LocalConfig)=>Promise<LocalResult>;
 test:()=>Promise<LocalResult>;
 receipt:(id:string)=>Promise<LocalResult>;
};
export function localPeripherals():Bridge|undefined{return typeof window==='undefined'?undefined:(window as Window&{storePeripherals?:Bridge}).storePeripherals;}
