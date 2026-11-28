import { cookies } from 'next/headers';
import CashClient from './CashClient';

export default async function CashPage() {
  return <CashClient lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
