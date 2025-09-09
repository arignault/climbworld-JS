<!-- Charge la collecte des thèmes (inchangé) -->
<script src="https://cdn.jsdelivr.net/gh/lumosframework/scripts@v1.1.1/theme-collector.js"></script>

<script>
document.addEventListener("colorThemesReady", () => {
  // Sécurité
  if (!window.colorThemes) return;

  // Récupère la liste des thèmes connus
  const validThemes = Object.keys(colorThemes.themes || {});
  const isValidTheme = (name) => !!name && validThemes.includes(name);

  // -------------------------------------------------
  // 1) THÈME AU SCROLL (opt-in implicite par thème valide)
  //    -> cible tous les [data-animate-theme-to] SAUF ceux marqués data-theme-on="click"
  //    -> ignore les thèmes vides / inconnus
  // -------------------------------------------------
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);

    const scrollTargets = Array.from(document.querySelectorAll("[data-animate-theme-to]"))
      .filter(el => (el.getAttribute("data-theme-on") || "").trim().toLowerCase() !== "click")
      .filter(el => isValidTheme((el.getAttribute("data-animate-theme-to") || "").trim()));

    console.log("🎯 ScrollTheme bind:", scrollTargets.length, "thèmes connus:", validThemes);

    scrollTargets.forEach((el) => {
      const theme = (el.getAttribute("data-animate-theme-to") || "").trim();
      const brand = (el.getAttribute("data-animate-brand-to") || "").trim();

      ScrollTrigger.create({
        trigger: el,
        start: "top center",
        end: "bottom center",
        onToggle: ({ isActive }) => {
          if (!isActive) return;
          const vars = colorThemes.getTheme(theme, brand) || {};
          if (!Object.keys(vars).length) {
            console.warn("⏭️ ScrollTheme: variables vides (brand invalide?)", { theme, brand, el });
            return;
          }
          console.log("🌀 ScrollTheme →", { theme, brand, keys: Object.keys(vars).length, el });
          gsap.to("body", { duration: 0.45, ease: "power2.out", ...vars });
        }
      });
    });
  } else {
    console.warn("⚠️ GSAP/ScrollTrigger manquants: le changement de thème au scroll n'est pas initialisé.");
  }

  // -------------------------------------------------
  // 2) THÈME AU CLIC (opt-in explicite par data-theme-on="click")
  //    -> ignore thèmes vides / inconnus
  // -------------------------------------------------
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-animate-theme-to][data-theme-on='click']");
    if (!el) return;

    const theme = (el.getAttribute("data-animate-theme-to") || "").trim();
    const brand = (el.getAttribute("data-animate-brand-to") || "").trim();

    if (!isValidTheme(theme)) {
      console.warn("⏭️ ClickTheme: thème invalide/absent, ignoré →", { theme, el });
      return;
    }

    // Empêche <a href="#"> de remonter en haut si présent
    if (el.tagName === "A" || el.closest('a[href="#"]')) e.preventDefault();

    const vars = colorThemes.getTheme(theme, brand) || {};
    if (!Object.keys(vars).length) {
      console.warn("⏭️ ClickTheme: variables vides (brand invalide?)", { theme, brand, el });
      return;
    }

    console.log("🖱️ ClickTheme →", { theme, brand, keys: Object.keys(vars).length, el });

    if (window.gsap) {
      gsap.to("body", { duration: 0.45, ease: "power2.out", ...vars });
    } else {
      // Fallback sans GSAP
      for (const [prop, val] of Object.entries(vars)) {
        document.body.style.setProperty(prop, val);
      }
    }
  });
});
</script>