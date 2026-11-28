import { cookies } from 'next/headers';
import AccountingClient from './AccountingClient';

export default async function AccountingPage() {
  return <AccountingClient lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
