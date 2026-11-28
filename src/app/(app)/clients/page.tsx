import { cookies } from 'next/headers';
import ClientsClient from './ClientsClient';

export default async function ClientsPage() {
  return <ClientsClient lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
