import { cookies } from 'next/headers';
import UsersClient from './UsersClient';

export default async function UsersPage() {
  return <UsersClient lang={(await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr'} />;
}
