<script type="module">
/**
 * CENTRAL BETA v2 — Parallax, Rotate, Horizontal Scroll, Video Scrub, FAQ
 * - Ne touche pas aux thèmes (website_theme_anim.js reste tel quel).
 * - iOS-friendly (toolbar Safari), anti-jank: ignoreMobileResize, debounce refresh, visualViewport fix.
 * - Init paresseuse via IntersectionObserver pour charger à l’approche.
 */
(() => {
  // -------------- utils --------------
  const qs  = (s, c=document) => c.querySelector(s);
  const qsa = (s, c=document) => Array.from(c.querySelectorAll(s));
  const on  = (t,n,h,opt={}) => t.addEventListener(n,h,{ passive:true, ...opt });
  const DBG = /[?&]debug=1/.test(location.search); // activer logs si ?debug=1

  const rafDebounce = (fn, delay=120) => {
    let rid=0, tid=0;
    return (...a) => {
      if (rid) cancelAnimationFrame(rid);
      if (tid) clearTimeout(tid);
      rid = requestAnimationFrame(() => fn(...a));
      tid = setTimeout(() => fn(...a), delay);
    };
  };

  // iOS sniff (y compris iPadOS desktop-class)
  const IS_IOS = /iP(ad|hone|od)/i.test(navigator.platform)
              || (/MacIntel/.test(navigator.platform) && navigator.maxTouchPoints > 1);

  // Fix viewport iOS (toolbar variable) → --vh pour avoir 100 * var(--vh)
  function installVhVar(){
    const set = () => {
      const h = (window.visualViewport ? visualViewport.height : window.innerHeight) * 0.01;
      document.documentElement.style.setProperty('--vh', `${h}px`);
    };
    set();
    on(window, 'resize', rafDebounce(set, 80));
    on(window, 'orientationchange', () => setTimeout(set, 150));
    if (window.visualViewport) {
      on(visualViewport, 'resize', rafDebounce(set, 50));
      on(visualViewport, 'scroll', rafDebounce(set, 50));
    }
  }

  // Lazy init proche du viewport
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const cb = e.target.__initOnce;
      if (cb) { e.target.__initOnce = null; cb(); }
      io.unobserve(e.target);
    });
  }, { rootMargin: '200px 0px' });

  // Attendre GSAP + ST
  function withGSAP(cb){
    if (window.gsap && window.ScrollTrigger) return cb(window.gsap, window.ScrollTrigger);
    let i=0, t=setInterval(() => {
      if (window.gsap && window.ScrollTrigger){ clearInterval(t); cb(window.gsap, window.ScrollTrigger); }
      else if (++i > 100){ clearInterval(t); console.warn('⚠️ GSAP/ScrollTrigger non trouvés'); }
    }, 80);
  }

  // -------------- helpers parallax/rotate --------------
  const HORIZ_SELS = ['.section-height', '.section_height', '[data-horizontal-section="true"]'];
  const findHorizSection = (el) => { for (const sel of HORIZ_SELS){ const s = el.closest(sel); if (s) return s; } return null; };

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
  const parseDeg = (v) => {
    if (v == null) return null;
    const m = String(v).trim().match(/^(-?\d*\.?\d+)/);
    return m ? parseFloat(m[1]) : null;
  };
  function classRotateDeg(el){
    let v = null;
    el.classList.forEach(cls => {
      const m = cls.match(/^rotate_(-?\d+)deg$/);
      if (m) v = parseFloat(m[1]);
    });
    return v;
  }

  // -------------- main --------------
  document.addEventListener('DOMContentLoaded', () => {
    installVhVar(); // CSS variable --vh

    withGSAP((gsap, ScrollTrigger) => {
      if (window.__CENTRAL_BETA_V2__) return; // anti double init
      window.__CENTRAL_BETA_V2__ = true;

      gsap.registerPlugin(ScrollTrigger);

      // iOS soothe: éviter refresh en boucle quand la toolbar bouge
      ScrollTrigger.config({
        autoRefreshEvents: "visibilitychange,DOMContentLoaded,load",
        ignoreMobileResize: true,
        syncInterval: 0
      });
      if (IS_IOS) {
        // normalise inertie tactile, réduit les écarts de vitesse
        try { ScrollTrigger.normalizeScroll(true); } catch(e){}
      }
      gsap.ticker.lagSmoothing(1000, 16);

      const debouncedRefresh = rafDebounce(() => ScrollTrigger.refresh(), 150);
      on(window, 'orientationchange', () => setTimeout(() => ScrollTrigger.refresh(), 200));
      on(window, 'resize', debouncedRefresh);

      // ========= VIDEO SCRUB =========
      (function videoScrub(){
        const section = qs('.concept_section');
        const wrap    = qs('#video_scroll');
        const video   = wrap ? wrap.querySelector('video') : null;
        if (!section || !video || section.dataset.videoInit === '1') return;
        section.dataset.videoInit = '1';

        video.setAttribute('playsinline','');
        video.setAttribute('webkit-playsinline','');
        video.setAttribute('muted','');
        video.setAttribute('autoplay','');
        video.setAttribute('preload','auto');

        const init = () => {
          video.load();
          video.addEventListener('loadedmetadata', () => {
            // iOS: diminuer la densité de frames pour éviter le jank
            const fps   = IS_IOS ? 18 : 24;
            const dur   = video.duration || 0;
            const total = Math.max(1, Math.floor(dur * fps));
            let last = -1;

            video.pause();
            ScrollTrigger.create({
              trigger: section,
              start: 'top top',
              end: 'bottom bottom',
              scrub: true,
              onEnter:     () => video.play(),
              onEnterBack: () => video.play(),
              onLeave:     () => video.pause(),
              onLeaveBack: () => video.pause(),
              onUpdate(self){
                const frame = Math.floor(self.progress * total);
                if (frame !== last) { video.currentTime = frame / fps; last = frame; }
              }
            });
            DBG && console.log(`🎞 Video scrub OK – ${total} frames @${fps}fps`);
          }, { once:true });
        };

        section.__initOnce = init;
        io.observe(section);
      })();

      // ========= PARALLAX =========
      (function parallaxInit(){
        qsa('[data-parallax]').forEach((el) => {
          if (el.dataset.parallaxInit === '1') return; el.dataset.parallaxInit = '1';
          el.style.willChange = 'transform';
          const horizSection = findHorizSection(el);
          const axis  = horizSection ? 'x' : 'y';
          const raw   = el.getAttribute('data-parallax');

          const build = () => {
            if (axis === 'x'){
              const trigger = horizSection || el;
              const ampPx = () => toPxWithDefault(raw, 'x');
              gsap.fromTo(el,
                { x: () =>  ampPx(), force3D:true },
                {
                  x: () => -ampPx(),
                  ease: 'none',
                  force3D:true,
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
              gsap.fromTo(el,
                { y: () =>  ampPx(), force3D:true },
                {
                  y: () => -ampPx(),
                  ease: 'none',
                  force3D:true,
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
          };

          el.__initOnce = build;
          io.observe(el);
        });
      })();

      // ========= ROTATE =========
      (function rotateInit(){
        qsa('[data-rotate-from], [data-rotate-to], [class*="rotate_"]').forEach((el) => {
          if (el.dataset.rotateInit === '1') return;

          let fromDeg = parseDeg(el.getAttribute('data-rotate-from'));
          let toDeg   = parseDeg(el.getAttribute('data-rotate-to'));
          if (toDeg == null) {
            const cls = classRotateDeg(el);
            if (cls != null) toDeg = cls;
          }
          if (fromDeg == null && toDeg == null) return;
          if (fromDeg == null && toDeg != null) fromDeg = toDeg * 2;
          if (toDeg == null && fromDeg != null) toDeg = fromDeg * 0.5;

          el.dataset.rotateInit = '1';
          el.style.willChange = 'transform';

          const horizSection = findHorizSection(el);
          const trigger = horizSection ? (horizSection) : el;
          const st = horizSection ? 'top top' : 'top bottom';
          const en = horizSection ? '+=30%' : 'top center';

          const build = () => {
            gsap.set(el, { rotation: fromDeg, force3D:true });
            gsap.fromTo(el,
              { rotation: fromDeg, force3D:true },
              {
                rotation: toDeg,
                ease: 'power4.out',
                force3D:true,
                scrollTrigger: {
                  trigger, start: st, end: en, scrub: true, invalidateOnRefresh: true
                }
              }
            );
          };

          el.__initOnce = build;
          io.observe(el);
        });
      })();

      // ========= HORIZONTAL SCROLL =========
      (function horizontalInit(){
        let H_TRIGGERS = [];
        const setup = () => {
          H_TRIGGERS.forEach(t => t.kill());
          H_TRIGGERS = [];

          qsa('.section-height').forEach((section) => {
            const trackFlex = section.querySelector('.track-flex');
            const sticky    = section.querySelector('.sticky-element') || section;
            if (!trackFlex) return;

            const scrollWidth  = trackFlex.scrollWidth;
            const visibleWidth = section.clientWidth;
            const shiftWidth   = Math.max(scrollWidth - visibleWidth, 0);

            // IMPORTANT pour iOS: calculer la hauteur avec la var --vh
            const vh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vh')) || (innerHeight*0.01);
            // hauteur = distance horizontale + 100vh (réel)
            section.style.height = `${shiftWidth + (vh*100)}px`;
            section.setAttribute('data-horizontal-section','true');

            const tween = gsap.to(trackFlex, { x: -shiftWidth, ease: 'none', overwrite:true, force3D:true });
            const st = ScrollTrigger.create({
              trigger: section,
              start: 'top top',
              end:   `+=${shiftWidth}`,
              scrub: true,
              pin: sticky,
              pinSpacing: true,
              animation: tween,
              invalidateOnRefresh: true
            });

            section._containerTween = tween;
            H_TRIGGERS.push(st);
          });
        };

        // lazy: observe la première section
        const first = qs('.section-height');
        if (first){ first.__initOnce = () => { setup(); }; io.observe(first); }

        const softRefresh = rafDebounce(() => ScrollTrigger.refresh(), 150);
        on(window, 'resize', softRefresh);
        on(window, 'orientationchange', softRefresh);
      })();

      // ========= FAQ (garde ta logique visuelle ; robustesse sélecteurs) =========
      (function faqInit(){
        // items possibles: [data-faq-item], .faq_item, .faq-item, [wb-faq="item"]
        const items = qsa('[data-faq-item], .faq_item, .faq-item, [wb-faq="item"]');
        if (!items.length) return;

        const openOneAtATime = true; // mets false si tu veux plusieurs ouverts

        items.forEach((item, i) => {
          if (item.dataset.faqInit === '1') return; item.dataset.faqInit = '1';

          const btn = qs('[data-faq-toggle], .faq_toggle, .faq-toggle, button, .faq_question, .faq-question', item);
          const panel = qs('[data-faq-content], .faq_answer, .faq-answer, [role="region"]', item);
          if (!btn || !panel) return;

          // état initial : fermé sauf si .is-open présent
          const isOpen = item.classList.contains('is-open') || item.getAttribute('aria-expanded') === 'true';
          panel.style.overflow = 'hidden';
          if (!isOpen) {
            panel.style.height = '0px';
            item.setAttribute('aria-expanded', 'false');
          } else {
            panel.style.height = panel.scrollHeight + 'px';
            item.setAttribute('aria-expanded', 'true');
          }

          const toggle = () => {
            const open = item.getAttribute('aria-expanded') === 'true';
            if (open) {
              item.setAttribute('aria-expanded', 'false');
              item.classList.remove('is-open');
              gsap.to(panel, { height: 0, duration: 0.28, ease: 'power2.out' });
            } else {
              if (openOneAtATime) {
                items.forEach((it) => {
                  if (it === item) return;
                  if (it.getAttribute('aria-expanded') === 'true') {
                    const p = qs('[data-faq-content], .faq_answer, .faq-answer, [role="region"]', it);
                    it.setAttribute('aria-expanded', 'false');
                    it.classList.remove('is-open');
                    if (p) gsap.to(p, { height: 0, duration: 0.22, ease: 'power2.inOut' });
                  }
                });
              }
              item.setAttribute('aria-expanded', 'true');
              item.classList.add('is-open');
              gsap.to(panel, { height: panel.scrollHeight, duration: 0.30, ease: 'power2.out',
                onComplete: () => { panel.style.height = 'auto'; } // pour s’adapter si texte wrappe
              });
            }
          };

          // Click + clavier
          on(btn, 'click', (e) => { e.preventDefault?.(); toggle(); }, { passive:false });
          on(btn, 'keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
          }, { passive:false });
        });
      })();

      // Refresh final (après chargement assets)
      on(window, 'load', () => ScrollTrigger.refresh());

      // Moins d’heuristiques CSS iOS
      document.documentElement.style.webkitTapHighlightColor = 'transparent';

      DBG && console.log('✅ central beta v2 prêt (iOS:', IS_IOS, ')');
    });
  });
})();
</script>