import { type EmailOtpType } from '@supabase/supabase-js';
import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { sendWelcomeMemberEmail } from '@/lib/email';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token_hash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  const code = searchParams.get('code');
  const next = searchParams.get('next');

  let userEmail = '';
  let userName = '';

  try {
    const supabase = createClient();

    if (token_hash && type) {
      const { data, error } = await supabase.auth.verifyOtp({
        type,
        token_hash,
      });

      if (!error && data?.user?.email) {
        userEmail = data.user.email;
        userName = (data.user.user_metadata?.full_name as string) || '';
      }
    } else if (code) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error && data?.user?.email) {
        userEmail = data.user.email;
        userName = (data.user.user_metadata?.full_name as string) || '';
      }
    } else {
      // Check if session exists already
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user?.email) {
        userEmail = user.email;
        userName = (user.user_metadata?.full_name as string) || '';
      }
    }
  } catch (err) {
    console.warn('[AuthConfirm] Error exchanging token:', err);
  }

  // If this was a password recovery request, redirect directly to /reset-password
  if (type === 'recovery' || request.url.includes('recovery')) {
    const resetUrl = new URL('/reset-password', request.url);
    return NextResponse.redirect(resetUrl);
  }

  // User confirmed / logged in successfully! Send welcome aesthetic email to new member
  if (userEmail && (type === 'signup' || type === 'email')) {
    sendWelcomeMemberEmail(userEmail, userName).catch((err) =>
      console.warn('[AuthConfirm] Error sending welcome email:', err),
    );
  }

  // Construct redirect URL directly to landing page (or requested target), logged in
  const targetPath = next && next.startsWith('/') ? next : '/';
  const redirectUrl = new URL(targetPath, request.url);
  redirectUrl.searchParams.set('verified', 'true');
  redirectUrl.searchParams.set('welcome', 'true');
  if (userEmail) {
    redirectUrl.searchParams.set('email', userEmail);
  }

  return NextResponse.redirect(redirectUrl);
}
