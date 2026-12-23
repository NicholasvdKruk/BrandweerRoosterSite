const notice = document.querySelector("#login-notice");
const loginForm = document.querySelector("#loginForm");
const passwordForm = document.querySelector("#passwordForm");
const callbackError = new URLSearchParams(location.hash.slice(1)).get("error_description");

async function initializeLogin() {
  const { data: { session }, error } = await db.auth.getSession();
  if (error) throw error;
  if (callbackError) throw new Error(callbackError);
  if (authCallbackType === "invite" || authCallbackType === "recovery") {
    if (!session) throw new Error("De uitnodigingslink is ongeldig of verlopen. Vraag een nieuwe uitnodiging.");
    loginForm.hidden = true;
    passwordForm.hidden = false;
    document.querySelector("#login-title").textContent = "Wachtwoord instellen";
    notice.textContent = "Kies een wachtwoord voor je account.";
  } else if (session) {
    location.replace("index.html");
  } else {
    notice.textContent = "Gebruik het account waarvoor je een uitnodiging hebt ontvangen.";
  }
}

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
