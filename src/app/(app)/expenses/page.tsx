import { cookies } from 'next/headers';
import ExpensesClient from './ExpensesClient';

export default async function ExpensesPage() {
  const lang = (await cookies()).get('lang')?.value === 'ar' ? 'ar' : 'fr';
  return <ExpensesClient lang={lang} />;
}
