<script type="module">
(() => {
  const G = window.gsap, ST = window.ScrollTrigger;
  if (!G || !ST) { console.warn("GSAP/ScrollTrigger requis"); return; }
  G.registerPlugin(ST);

  let H_TRIGGERS = [];

  function initHorizontalSections() {
    // cleanup
    H_TRIGGERS.forEach(t => t.kill());
    H_TRIGGERS = [];

    document.querySelectorAll('.section-height').forEach((section, i) => {
      const trackFlex = section.querySelector('.track-flex');
      const sticky    = section.querySelector('.sticky-element') || section;
      if (!trackFlex) { console.warn(`⚠️ .track-flex introuvable (section ${i+1})`); return; }

      // mesures
      const scrollWidth  = trackFlex.scrollWidth;
      const visibleWidth = section.clientWidth;
      const shiftWidth   = Math.max(scrollWidth - visibleWidth, 0);

      // hauteur = distance horizontale + 1 viewport
      section.style.height = `${shiftWidth + window.innerHeight}px`;
      section.setAttribute('data-horizontal-section','true');

      // ✅ tween "conteneur" (EXPOSE à containerAnimation)
      const containerTween = G.to(trackFlex, { x: -shiftWidth, ease: 'none' });

      const st = ST.create({
        trigger: section,
        start: 'top top',
        end:   `+=${shiftWidth}`,
        scrub: true,
        pin: sticky,
        pinSpacing: true,
        animation: containerTween,
        invalidateOnRefresh: true,
        // markers: true,
        onUpdate: (self) => {
          // Log utile au debug
          const x = -shiftWidth * self.progress;
          console.log(`↔️ H${i+1} progress=${self.progress.toFixed(3)} x=${x.toFixed(1)}px`);
        }
      });

      // petit raccourci pour le script titres
      section._containerTween = containerTween;

      H_TRIGGERS.push(st);
    });
  }

  window.addEventListener('load',  () => { initHorizontalSections(); ST.refresh(); });
  window.addEventListener('resize', () => { initHorizontalSections(); ST.refresh(); });
})();
</script>