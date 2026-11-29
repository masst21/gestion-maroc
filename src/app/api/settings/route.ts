import { sessionUserId } from '@/lib/session';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

function validLogo(value:string){
 if(value==='')return true;
 if(value.startsWith('data:')){
  if(value.length>1500000)return false;
  const match=/^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if(!match||match[1].length%4!==0)return false;
  const bytes=Buffer.from(match[1],'base64');
  if(bytes.length<33||bytes.length>1125000||bytes.toString('base64')!==match[1])return false;
  if(!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||bytes.readUInt32BE(8)!==13||bytes.toString('ascii',12,16)!=='IHDR')return false;
  const w=bytes.readUInt32BE(16),h=bytes.readUInt32BE(20);
  return w>0&&w<=512&&h>0&&h<=512;
 }
 if(value.length>2048)return false;
 try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!!url.hostname&&!url.username&&!url.password;}catch{return false;}
}

export async function GET() {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({error:'Unauthorized'},{status:401});
  
  // ✅ ICI : On ajoute include: { store: true }
  const user = await prisma.user.findUnique({ 
    where: { id: userId },
    include: { store: true } 
  });
  
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  return NextResponse.json(user.store);
}

export async function POST(req: Request) {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({error:'Unauthorized'},{status:401});
  
  // ✅ ICI AUSSI : On ajoute include: { store: true }
  const user = await prisma.user.findUnique({ 
    where: { id: userId },
    include: { store: true }
  });
  
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body=await req.json().catch(()=>null);
  if(!body||typeof body.name!=='string'||!body.name.trim()||typeof body.address!=='string'||typeof body.phone!=='string'||typeof body.logoUrl!=='string')return NextResponse.json({error:'INVALID_SETTINGS'},{status:400});
  const {name,address,phone,logoUrl}=body;
  if(logoUrl!==user.store.logoUrl&&!validLogo(logoUrl))return NextResponse.json({error:'INVALID_LOGO'},{status:400});
  
  const updated = await prisma.store.update({
    where: { id: user.storeId },
    data: { name, address, phone, logoUrl },
  });
  
  return NextResponse.json(updated);
}