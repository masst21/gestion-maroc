import { cookies } from 'next/headers';
import SettingsClient from './SettingsClient';

export default async function SettingsPage() {
  return <SettingsClient lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
