import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

function normalizeSupabaseUrl(url) {
  return url?.replace(/\/rest\/v1\/?$/, "").replace(/\/$/, "");
}

export async function GET(request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || requestUrl.origin;
  const supabaseUrl = normalizeSupabaseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const supabasePublishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  function redirectWithError(message) {
    const redirectUrl = new URL(siteUrl);
    redirectUrl.searchParams.set("auth_error", message);
    return NextResponse.redirect(redirectUrl);
  }

  if (!supabaseUrl || !supabasePublishableKey) {
    return redirectWithError("Supabase is not configured for this deployment.");
  }

  if (code) {
    const cookieStore = cookies();
    const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        },
      },
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return redirectWithError("Google sign-in could not be completed.");
    }
  }

  return NextResponse.redirect(siteUrl);
}
