import { cookies } from 'next/headers';
import SalesClient from './SalesClient';

export default function SalesPage({searchParams}:{searchParams:{item?:string}}) {
  return <SalesClient itemId={typeof searchParams.item==='string'?searchParams.item:undefined} lang={cookies().get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
