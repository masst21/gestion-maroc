import { cookies } from 'next/headers';
import QuotesClient from './QuotesClient';

export default function QuotesPage({searchParams}:{searchParams:{item?:string}}) {
  return <QuotesClient itemId={typeof searchParams.item==='string'?searchParams.item:undefined} lang={cookies().get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
