import { cookies } from 'next/headers';
import ArticlesClient from './ArticlesClient';

export default function ArticlesPage({searchParams}:{searchParams:{item?:string}}) {
  return <ArticlesClient itemId={typeof searchParams.item==='string'?searchParams.item:undefined} lang={cookies().get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
