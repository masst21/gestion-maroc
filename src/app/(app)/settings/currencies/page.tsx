import { cookies } from 'next/headers';
import CurrenciesClient from './CurrenciesClient';

export default async function CurrenciesPage() {
  return <CurrenciesClient lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
