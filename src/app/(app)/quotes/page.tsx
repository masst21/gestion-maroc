import { cookies } from 'next/headers';
import QuotesClient from './QuotesClient';

export default async function QuotesPage(props:{searchParams: Promise<{item?:string}>}) {
  const searchParams = await props.searchParams;
  return <QuotesClient itemId={typeof searchParams.item==='string'?searchParams.item:undefined} lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
