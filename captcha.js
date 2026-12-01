(function () {
  const widgetStates = new WeakMap();
  let siteKeyPromise;
  let turnstilePromise;

  async function getSiteKey() {
    if (!siteKeyPromise) {
      siteKeyPromise = fetch("/api/public-config", { cache: "no-store" })
        .then(async (response) => {
          const config = await response.json();
          if (!response.ok || typeof config.turnstileSiteKey !== "string") {
            throw new Error(config.error || "Konfigurasi CAPTCHA belum tersedia.");
          }
          return config.turnstileSiteKey;
        });
    }
    return siteKeyPromise;
  }

  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve();
    if (!turnstilePromise) {
      turnstilePromise = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.addEventListener("load", () => {
          if (window.turnstile) resolve();
          else reject(new Error("Widget CAPTCHA gagal dimuat."));
        }, { once: true });
        script.addEventListener("error", () => reject(new Error("Widget CAPTCHA tidak dapat dihubungi.")), { once: true });
        document.head.append(script);
      });
    }
    return turnstilePromise;
  }

  async function renderWidget(container) {
    const form = container.closest("form");
    const message = form.querySelector("[data-captcha-message]");
    const state = { token: "", widgetId: null, message };
    widgetStates.set(container, state);

    try {
      const siteKey = await getSiteKey();
      await loadTurnstile();
      state.widgetId = window.turnstile.render(container, {
        sitekey: siteKey,
        callback(token) {
          state.token = token;
          message.textContent = "";
        },
        "expired-callback"() {
          state.token = "";
        },
        "error-callback"() {
          state.token = "";
          message.textContent = "Verifikasi CAPTCHA bermasalah. Muat ulang halaman lalu coba lagi.";
        }
      });
    } catch (error) {
      container.textContent = "Verifikasi CAPTCHA tidak dapat dimuat.";
      message.textContent = error.message || "Verifikasi CAPTCHA tidak dapat dimuat.";
    }
  }

  function getWidget(form) {
    const container = form.querySelector("[data-turnstile]");
    return container ? widgetStates.get(container) : null;
  }

  window.turnstileCaptcha = {
    render(form) {
      const container = form.querySelector("[data-turnstile]");
      if (container && !widgetStates.has(container)) renderWidget(container);
    },
    token(form) {
      const state = getWidget(form);
      return state ? state.token : "";
    },
    reset(form) {
      const container = form.querySelector("[data-turnstile]");
      const state = getWidget(form);
      if (!state) return;
      state.token = "";
      if (state.widgetId !== null && window.turnstile) {
        window.turnstile.reset(state.widgetId);
      }
      if (state.message) state.message.textContent = "";
    }
  };
})();
