// frontend/lib/companyLogo.ts
import { supabase } from "./supabaseClient";
import { apiUrl } from "./apiUrl";

// authedFetch forces a JSON content type, which breaks multipart uploads,
// so this sends the token directly and lets the browser set the boundary.
export async function uploadCompanyLogo(file: File) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not signed in");
  const form = new FormData();
  form.append("file", file);
  return fetch(apiUrl("/api/companies/me/logo"), {
    method: "POST",
    headers: { Authorization: `Bearer ${session.access_token}` },
    body: form,
  });
}