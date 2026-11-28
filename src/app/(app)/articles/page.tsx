import { cookies } from 'next/headers';
import ArticlesClient from './ArticlesClient';

export default async function ArticlesPage(props:{searchParams: Promise<{item?:string}>}) {
  const searchParams = await props.searchParams;
  return <ArticlesClient itemId={typeof searchParams.item==='string'?searchParams.item:undefined} lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
