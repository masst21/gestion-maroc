import { sessionUserId } from '@/lib/session';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import bcrypt from 'bcryptjs';

export async function GET() {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({error:'Unauthorized'},{status:401});
  const user = await prisma.user.findUnique({ where: { id: userId } });
  // Seul un admin peut voir les utilisateurs
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const users = await prisma.user.findMany({
    where: { storeId: user.storeId },
    select: { id: true, fullName: true, email: true, role: true, isActive: true },
    orderBy: { fullName: 'asc' },
  });
  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({error:'Unauthorized'},{status:401});
  const admin = await prisma.user.findUnique({ where: { id: userId } });
  if (!admin || admin.role !== 'admin') return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body=await req.json().catch(()=>null);
  if(!body||typeof body.fullName!=='string'||!body.fullName.trim()||body.fullName.length>200||typeof body.email!=='string'||body.email.length>254||!/^\S+@\S+\.\S+$/.test(body.email.trim())||typeof body.password!=='string'||body.password.length<10||Buffer.byteLength(body.password,'utf8')>72||!['admin','manager','cashier','accountant','user'].includes(body.role))return NextResponse.json({error:'Nom, email, rôle ou mot de passe invalide (10 caractères minimum)'},{status:400});
  const {password,role}=body,fullName=body.fullName.trim(),email=body.email.trim().toLowerCase();
  
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ error: 'Cet email existe déjà' }, { status: 400 });

  const newUser = await prisma.user.create({
    data: {
      storeId: admin.storeId,
      fullName,
      email,
      password: await bcrypt.hash(password, 10),
      role,
    },
  });
  return NextResponse.json({id:newUser.id,fullName:newUser.fullName,email:newUser.email,role:newUser.role,isActive:newUser.isActive});
}