import {cookies} from 'next/headers';
import ClientsClient from '../ClientsClient';
export default async function ClientDetailsPage(props:{params: Promise<{id:string}>}) {
  const params = await props.params;
  return <ClientsClient lang={(await cookies()).get('lang')?.value==='ar'?'ar':'fr'} clientId={params.id}/>;
}
