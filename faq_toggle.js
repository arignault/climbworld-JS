<script type="module">
const G      = window.gsap || gsap;
const ITEM   = '.faq_items_wrapper';
const BODY   = '.faq_items_response';
const TITLE  = '.faq_items_title_round';
const TOGGLE = '[anim-attribute="faq"]';

let currentOpen = null;  // ← un seul ouvert à la fois
let busy = false;        // ← évite les conflits d'animations

function initFAQ() {
  const items = document.querySelectorAll(ITEM);
  console.log('🚀 FAQ init — items:', items.length);

  items.forEach((it, i) => {
    const body = it.querySelector(BODY);
    const titles = it.querySelectorAll(TITLE);
    it.dataset.idx = i+1;

    if (!body) return;
    // état fermé propre
    G.set(body,  { display:'none', height:0, opacity:0 });
    body.style.overflow = 'hidden';
    it.classList.remove('is-open');
    if (titles.length) G.set(titles, { fontSize:'1em' });
  });

  document.querySelectorAll(TOGGLE).forEach(tgl => {
    if (tgl.dataset.bound === '1') return;
    tgl.dataset.bound = '1';
    tgl.addEventListener('click', e => {
      e.preventDefault();
      const item = tgl.closest(ITEM);
      if (!item) return console.warn('⚠️ Toggle sans parent', ITEM);
      toggleItem(item);
    });
  });
}

// Mesure la hauteur finale (px) sans flash visuel
function measureTargetHeight(el){
  const prev = {
    display: el.style.display,
    height: el.style.height,
    overflow: el.style.overflow,
    opacity: el.style.opacity,
    visibility: el.style.visibility
  };
  el.style.display = 'block';
  el.style.height = 'auto';
  el.style.overflow = 'visible';
  el.style.visibility = 'hidden';
  const h = el.scrollHeight;
  el.style.display = prev.display;
  el.style.height = prev.height;
  el.style.overflow = prev.overflow;
  el.style.visibility = prev.visibility;
  return h;
}

function openItem(item){
  return new Promise(resolve => {
    const body   = item.querySelector(BODY);
    const titles = item.querySelectorAll(TITLE);
    if (!body) return resolve();

    // Prépare
    G.set(body, { display:'block', height:0, opacity:0 });
    body.style.overflow = 'hidden';

    const targetH = measureTargetHeight(body);
    console.log(`⬇️ OPEN [${item.dataset.idx}] targetH=${targetH}px`);

    const tl = G.timeline({
      onComplete: () => {
        G.set(body, { height:'auto' });
        body.style.overflow = 'visible';
        item.classList.add('is-open');
        currentOpen = item;
        console.log(`✅ OPENED [${item.dataset.idx}]`);
        resolve();
      }
    });

    // Hauteur 0 → targetH en expo.inOut (fluide)
    tl.to(body,  { height: targetH, duration: 0.5, ease: 'expo.inOut' }, 0);
    // Fade léger
    tl.to(body,  { opacity: 1, duration: 0.25 }, 0.05);
    // Titre 1em → 1.3em
    if (titles.length) tl.to(titles, { fontSize:'1.3em', duration: 0.25 }, 0);
  });
}

function closeItem(item){
  return new Promise(resolve => {
    const body   = item.querySelector(BODY);
    const titles = item.querySelectorAll(TITLE);
    if (!body) return resolve();

    const fromH = body.offsetHeight || 0;
    console.log(`⬆️ CLOSE [${item.dataset.idx}] fromH=${fromH}px`);

    const tl = G.timeline({
      onComplete: () => {
        G.set(body, { display:'none', height:0, opacity:0 });
        body.style.overflow = 'hidden';
        item.classList.remove('is-open');
        if (currentOpen === item) currentOpen = null;
        console.log(`✅ CLOSED [${item.dataset.idx}]`);
        resolve();
      }
    });

    tl.to(body,  { height: 0, opacity: 0, duration: 0.35, ease: 'power1.inOut' }, 0);
    if (titles.length) tl.to(titles, { fontSize:'1em', duration: 0.2 }, 0);
  });
}

async function toggleItem(item){
  if (busy) { console.log('⏳ busy, click ignoré'); return; }
  busy = true;

  try {
    if (currentOpen && currentOpen !== item) {
      // Fermer l’ancienne d’abord
      await closeItem(currentOpen);
      // Puis ouvrir la nouvelle
      await openItem(item);
    } else if (currentOpen === item) {
      // Re-clic sur la même → fermer
      await closeItem(item);
    } else {
      // Rien d’ouvert → ouvrir
      await openItem(item);
    }
  } finally {
    busy = false;
  }
}

document.addEventListener('DOMContentLoaded', initFAQ);
</script>