import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabaseServer';
import SellForm from '@/components/SellForm';

export const dynamic = 'force-dynamic';

export default async function SellPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Logged-out visitors go to login first, then come back here.
  if (!user) redirect('/login?next=/sell');

  return <SellForm />;
}
