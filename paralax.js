<script type="module">
(() => {
  // Sections horizontales (adapte si besoin)
  const HORIZ_SELS = ['.section-height', '.section_height', '[data-horizontal-section="true"]'];

  function waitForGSAP(cb){
    if (window.gsap && window.ScrollTrigger) return cb();
    let i=0, t=setInterval(() => {
      if (window.gsap && window.ScrollTrigger){ clearInterval(t); cb(); }
      else if (++i > 60){ clearInterval(t); console.warn('⚠️ GSAP/ScrollTrigger manquants'); }
    }, 100);
  }

  waitForGSAP(() => {
    const G = gsap;
    G.registerPlugin(ScrollTrigger);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    // ---------- helpers communs ----------
    const findHorizSection = (el) => {
      for (const sel of HORIZ_SELS){ const s = el.closest(sel); if (s) return s; }
      return null;
    };

    // "50", "50vw", "-30vh", "120px" → px (défauts: X→50vw, Y→25vh)
    function toPxWithDefault(val, axis){
      let s = String(val ?? '').trim();
      if (!s) s = axis === 'x' ? '50vw' : '25vh';
      const m = s.match(/^(-?\d*\.?\d+)\s*(px|vw|vh)?$/i);
      if (!m) return 0;
      const num  = parseFloat(m[1]);
      const unit = (m[2] || (axis === 'x' ? 'vw' : 'vh')).toLowerCase();
      if (unit === 'px') return num;
      if (unit === 'vw') return (num/100) * innerWidth;
      if (unit === 'vh') return (num/100) * innerHeight;
      return num;
    }

    // Parse angle "12", "-15", "9deg" -> nombre
    const parseDeg = (v) => {
      if (v == null) return null;
      const m = String(v).trim().match(/^(-?\d*\.?\d+)/);
      return m ? parseFloat(m[1]) : null;
    };

    // Dernière combo-classe rotate_±Xdeg → X
    function classRotateDeg(el){
      let v = null;
      el.classList.forEach(cls => {
        const m = cls.match(/^rotate_(-?\d+)deg$/);
        if (m) v = parseFloat(m[1]);
      });
      return v;
    }

    // ============ 1) PARALLAX (identique à ta dernière spec) ============
    document.querySelectorAll('[data-parallax]').forEach((el) => {
      if (el.dataset.parallaxInit === '1') return;
      el.dataset.parallaxInit = '1';

      const horizSection = findHorizSection(el);
      const axis = horizSection ? 'x' : 'y';
      const raw  = el.getAttribute('data-parallax');

      G.set(el, { willChange: 'transform', force3D: true });

      if (axis === 'x'){
        const trigger = horizSection || el;
        const ampPx = () => toPxWithDefault(raw, 'x');
        G.fromTo(el,
          { x: () =>  ampPx() },
          {
            x: () => -ampPx(),
            ease: 'none',
            scrollTrigger: {
              trigger,
              start: 'top top',
              end: 'bottom bottom',
              scrub: true,
              invalidateOnRefresh: true
            }
          }
        );
      } else {
        const ampPx = () => toPxWithDefault(raw, 'y');
        G.fromTo(el,
          { y: () =>  ampPx() },
          {
            y: () => -ampPx(),
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
              invalidateOnRefresh: true
            }
          }
        );
      }
    });

    // ============ 2) ROTATION (nouvelle logique from/to + power4) ============
    // Utilise: data-rotate-from="…"  data-rotate-to="…"
    // - si 'to' absent → fallback sur combo-classe rotate_±Xdeg
    // - easing: power4.out
    // - horizontal: sur 30% du début de la section ; vertical: de top bottom → top center
    document.querySelectorAll('[data-rotate-from], [data-rotate-to], [class*="rotate_"]').forEach((el, i) => {
      if (el.dataset.rotateInit === '1') return;

      // Lire start/end
      let fromDeg = parseDeg(el.getAttribute('data-rotate-from'));
      let toDeg   = parseDeg(el.getAttribute('data-rotate-to'));
      if (toDeg == null) {
        const cls = classRotateDeg(el);
        if (cls != null) toDeg = cls;
      }
      // Si on n'a ni from ni to valides → skip
      if (fromDeg == null && toDeg == null) return;

      // Valeurs par défaut si un des deux manque
      if (fromDeg == null && toDeg != null) fromDeg = toDeg * 2; // départ ×2 comme demandé
      if (toDeg == null && fromDeg != null) toDeg = fromDeg * 0.5; // sécurité

      el.dataset.rotateInit = '1';

      const horizSection = findHorizSection(el);
      const trigger = horizSection ? (horizSection) : el;

      // Fenêtre d’animation courte puis stable
      const st = horizSection ? 'top top'    : 'top bottom';
      // Horizontal: 30% de la section (relative au viewport) → "+=30%"
      // Vertical: jusqu’au centre de l’écran
      const en = horizSection ? '+=30%' : 'top center';

      // État initial + setup
      G.set(el, { rotation: fromDeg, willChange: 'transform', force3D: true });

      gsap.fromTo(el,
        { rotation: fromDeg },
        {
          rotation: toDeg,
          ease: 'power4.out',
          scrollTrigger: {
            trigger,
            start: st,
            end:   en,
            scrub: true,
            invalidateOnRefresh: true
          }
        }
      );
      // après cette zone, la rotation reste à 'toDeg' (pas d’autre tween).
    });

    // Refresh (vw/vh → px, etc.)
    const refresh = () => ScrollTrigger.refresh();
    addEventListener('load', refresh);
    addEventListener('resize', () => {
      clearTimeout(window.__parlx_rot_rid);
      window.__parlx_rot_rid = setTimeout(refresh, 120);
    });
  });
})();
</script>