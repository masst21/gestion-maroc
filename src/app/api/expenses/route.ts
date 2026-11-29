import { sessionUserId } from '@/lib/session';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';

export async function GET() {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({error:'Unauthorized'},{status:401});
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive || !['admin','manager','accountant'].includes(user.role)) return NextResponse.json({error:'Forbidden'},{status:403});

  const expenses = await prisma.expense.findMany({
    where: { storeId: user.storeId },
    orderBy: { date: 'desc' },
  });
  return NextResponse.json(expenses);
}

export async function POST(req: Request) {
  const userId = await sessionUserId();
  if (!userId) return NextResponse.json({error:'Unauthorized'},{status:401});
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.isActive || !['admin','manager','accountant'].includes(user.role)) return NextResponse.json({error:'Forbidden'},{status:403});

  const body=await req.json().catch(()=>null);
  if(!body||typeof body.category!=='string'||!body.category.trim()||body.category.length>100||typeof body.description!=='string'||!body.description.trim()||body.description.length>2000||!['cash','card','bank'].includes(body.paymentMethod)||!['string','number'].includes(typeof body.amount)||String(body.amount).trim()===''||!Number.isFinite(Number(body.amount))||Number(body.amount)<=0||Number(body.amount)>1e12)return NextResponse.json({error:'INVALID_EXPENSE'},{status:400});
  const {category,description,amount,paymentMethod}=body;
  const expense = await prisma.expense.create({
    data: { storeId: user.storeId, category, description, amount: Number(amount), paymentMethod },
  });
  return NextResponse.json(expense);
}