document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-password-toggle]");
  if (!button) return;

  const input = button.closest(".password-input-wrap").querySelector("input");
  const isVisible = input.type === "password";
  input.type = isVisible ? "text" : "password";
  button.setAttribute("aria-label", isVisible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
  button.setAttribute("aria-pressed", String(isVisible));
  button.querySelector(".password-toggle-slash").hidden = !isVisible;
});
