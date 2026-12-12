import { supabase } from "./supabaseClient.js";

export async function getCurrentUserAndProfile() {
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData?.session?.user || null;

  if (!user) {
    return { user: null, profile: null };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return { user, profile };
}

export async function signInWithEmail(email, password) {
  return await supabase.auth.signInWithPassword({ email, password });
}

export async function signUpWithEmail({ fullName, email, password }) {
  return await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName }
    }
  });
}

export async function signOutUser() {
  return await supabase.auth.signOut();
}