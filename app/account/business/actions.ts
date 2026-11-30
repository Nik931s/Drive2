'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabaseServer';
import { createAdminClient } from '@/lib/supabaseAdmin';
import { sendEmail, siteUrl } from '@/lib/email';

type Result = { ok: true } | { ok: false; error: string };

export async function submitBusinessApplication(input: {
  companyName: string;
  companyNumber: string;
  tradingAddress: string;
  phone: string;
  proofPath: string;
}): Promise<Result> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: 'Please log in first.' };

  const companyName = input.companyName.trim();
  const tradingAddress = input.tradingAddress.trim();
  const phone = input.phone.trim();
  const companyNumber = input.companyNumber.trim();

  if (!companyName || !tradingAddress || !phone) {
    return { ok: false, error: 'Please fill in company name, trading address and phone number.' };
  }
  // The file must live in this user's own folder in the bucket.
  if (!input.proofPath || !input.proofPath.startsWith(`${user.id}/`)) {
    return { ok: false, error: 'Proof of trading is missing or invalid.' };
  }

  const admin = createAdminClient();

  const { data: profile } = await admin
    .from('profiles')
    .select('business_status, full_name')
    .eq('id', user.id)
    .single();

  if (profile?.business_status === 'pending') {
    return { ok: false, error: 'Your application is already being reviewed.' };
  }
  if (profile?.business_status === 'approved') {
    return { ok: false, error: 'Your business account is already approved.' };
  }

  const { error } = await admin
    .from('profiles')
    .update({
      account_type: 'business',
      business_status: 'pending',
      company_name: companyName,
      company_number: companyNumber || null,
      trading_address: tradingAddress,
      business_phone: phone,
      proof_path: input.proofPath,
      business_submitted_at: new Date().toISOString(),
      business_reviewed_at: null,
      business_reviewed_by: null,
      rejection_reason: null,
    })
    .eq('id', user.id);

  if (error) return { ok: false, error: 'Could not save your application. Please try again.' };

  // Emails (never block the submission if they fail)
  if (user.email) {
    await sendEmail({
      to: user.email,
      subject: 'We’ve received your business application',
      text:
        `Hi ${profile?.full_name || 'there'},\n\n` +
        `Thanks for applying for a business account for ${companyName}. ` +
        `We’re reviewing your proof of trading and will email you once it has been checked.\n\n` +
        `Until then you can browse and bid as normal, but business selling features stay locked.`,
    });
  }
  if (process.env.ADMIN_NOTIFY_EMAIL) {
    await sendEmail({
      to: process.env.ADMIN_NOTIFY_EMAIL,
      subject: `New business application: ${companyName}`,
      text: `${companyName} has applied for a business account.\n\nReview it: ${siteUrl()}/admin?tab=business`,
    });
  }

  revalidatePath('/account/business');
  revalidatePath('/admin');
  return { ok: true };
}
