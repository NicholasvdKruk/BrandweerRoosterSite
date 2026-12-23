const authCallbackType = new URLSearchParams(location.hash.slice(1)).get("type");
const db = window.supabase.createClient(
  "https://cyqyhuijzjhqimiklljs.supabase.co",
  "sb_publishable_Q2dCWpnLualnwThYxxK6JA_-FLJN02V"
);

async function requireMember() {
  const { data: { session }, error } = await db.auth.getSession();
  if (error) throw error;
  if (!session) {
    location.replace("login.html");
    return null;
  }
  const result = await db.from("brandweer_profiles").select("role").eq("id", session.user.id).maybeSingle();
  if (result.error) throw result.error;
  if (!result.data) throw new Error("Je aanvraag wacht op goedkeuring door een planner. Probeer later opnieuw.");
  return { user: session.user, role: result.data.role };
}

function showError(error) {
  console.error(error);
  alert(`Er is iets misgegaan: ${error.message || error}`);
}
