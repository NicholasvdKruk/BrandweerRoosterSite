const notice = document.querySelector("#login-notice");
const loginForm = document.querySelector("#loginForm");
const passwordForm = document.querySelector("#passwordForm");
const registerForm = document.querySelector("#registerForm");
const showRegister = document.querySelector("#showRegister");
const callbackError = new URLSearchParams(location.hash.slice(1)).get("error_description");

async function initializeLogin() {
  const { data: { session }, error } = await db.auth.getSession();
  if (error) throw error;
  if (callbackError) throw new Error(callbackError);
  if (authCallbackType === "invite" || authCallbackType === "recovery") {
    if (!session) throw new Error("De uitnodigingslink is ongeldig of verlopen. Vraag een nieuwe uitnodiging.");
    loginForm.hidden = true;
    showRegister.hidden = true;
    passwordForm.hidden = false;
    document.querySelector("#login-title").textContent = "Wachtwoord instellen";
    notice.textContent = "Kies een wachtwoord voor je account.";
  } else if (session) {
    location.replace("index.html");
  } else {
    notice.textContent = "Meld je aan of vraag een account aan.";
  }
}

showRegister.addEventListener("click", () => {
  loginForm.hidden = true;
  showRegister.hidden = true;
  registerForm.hidden = false;
  document.querySelector("#login-title").textContent = "Account aanvragen";
  notice.textContent = "Bevestig je e-mailadres. Een planner moet je aanvraag daarna goedkeuren.";
});

document.querySelector("#showLogin").addEventListener("click", () => {
  registerForm.hidden = true;
  loginForm.hidden = false;
  showRegister.hidden = false;
  document.querySelector("#login-title").textContent = "Inloggen";
  notice.textContent = "Meld je aan of vraag een account aan.";
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = registerForm.querySelector('button[type="submit"]');
  button.disabled = true;
  try {
    const { data, error } = await db.auth.signUp({
      email: registerForm.elements.email.value.trim(),
      password: registerForm.elements.password.value
    });
    if (error) throw error;
    if (data.session) {
      const { error: signOutError } = await db.auth.signOut();
      if (signOutError) throw signOutError;
    }
    registerForm.reset();
    notice.textContent = "Als dit adres voor registratie in aanmerking komt, ontvang je een bevestigingsmail. Na bevestiging moet een planner je aanvraag goedkeuren.";
  } catch (error) {
    notice.textContent = `Account aanvragen is niet gelukt: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = loginForm.querySelector("button");
  button.disabled = true;
  try {
    const { error } = await db.auth.signInWithPassword({
      email: loginForm.elements.email.value.trim(),
      password: loginForm.elements.password.value
    });
    if (error) throw error;
    location.replace("index.html");
  } catch (error) {
    notice.textContent = `Inloggen is niet gelukt: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});

passwordForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = passwordForm.querySelector("button");
  button.disabled = true;
  try {
    const { error } = await db.auth.updateUser({ password: passwordForm.elements.password.value });
    if (error) throw error;
    history.replaceState(null, "", location.pathname);
    location.replace("index.html");
  } catch (error) {
    notice.textContent = `Wachtwoord instellen is niet gelukt: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});

initializeLogin().catch((error) => { notice.textContent = error.message; });
