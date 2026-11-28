import { cookies } from 'next/headers';
import ZakatClient from './ZakatClient';

export default async function ZakatPage() {
  return <ZakatClient lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
