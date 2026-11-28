import { cookies } from 'next/headers';
import SalesClient from './SalesClient';

export default async function SalesPage(props:{searchParams: Promise<{item?:string}>}) {
  const searchParams = await props.searchParams;
  return <SalesClient itemId={typeof searchParams.item==='string'?searchParams.item:undefined} lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
