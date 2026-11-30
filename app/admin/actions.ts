'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabaseAdmin';
import { sendEmail, siteUrl } from '@/lib/email';

type Result = { ok: true } | { ok: false; error: string };

export async function reviewBusiness(
  userId: string,
  decision: 'approve' | 'reject',
  reason?: string
): Promise<Result> {
  // Only admins get past this line.
  const { supabase } = await requireAdmin();
  const {
    data: { user: reviewer },
  } = await supabase.auth.getUser();

  const cleanReason = (reason || '').trim();
  if (decision === 'reject' && cleanReason.length < 5) {
    return { ok: false, error: 'Please give a reason (it is included in the email to the applicant).' };
  }

  const admin = createAdminClient();

  const { data: profile } = await admin
    .from('profiles')
    .select('business_status, company_name, full_name')
    .eq('id', userId)
    .single();

  if (!profile) return { ok: false, error: 'Applicant not found.' };
  if (profile.business_status !== 'pending') {
    return { ok: false, error: 'This application has already been reviewed.' };
  }

  const { error } = await admin
    .from('profiles')
    .update({
      business_status: decision === 'approve' ? 'approved' : 'rejected',
      rejection_reason: decision === 'reject' ? cleanReason : null,
      business_reviewed_at: new Date().toISOString(),
      business_reviewed_by: reviewer?.id ?? null,
    })
    .eq('id', userId);

  if (error) return { ok: false, error: 'Could not save the decision. Please try again.' };

  // Email the applicant. A failed email never undoes the decision.
  const { data: authUser } = await admin.auth.admin.getUserById(userId);
  const email = authUser?.user?.email;
  if (email) {
    const name = profile.full_name || 'there';
    if (decision === 'approve') {
      await sendEmail({
        to: email,
        subject: 'Your business account has been approved',
        text:
          `Hi ${name},\n\n` +
          `Good news: ${profile.company_name} has been approved. You can now list vehicles for sale.\n\n` +
          `Start selling: ${siteUrl()}/sell`,
      });
    } else {
      await sendEmail({
        to: email,
        subject: 'Update on your business application',
        text:
          `Hi ${name},\n\n` +
          `We weren’t able to approve the business application for ${profile.company_name}.\n\n` +
          `Reason: ${cleanReason}\n\n` +
          `You can correct the details and apply again here: ${siteUrl()}/account/business`,
      });
    }
  }

  revalidatePath('/admin');
  return { ok: true };
}
