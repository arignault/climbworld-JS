<!-- GSAP & ScrollTrigger -->
<script src="https://unpkg.com/gsap/dist/gsap.min.js"></script>
<script src="https://unpkg.com/gsap/dist/ScrollTrigger.min.js"></script>

<!-- Scroll‐synced native <video> with mobile support -->
<script>
document.addEventListener('DOMContentLoaded', function() {
  const section = document.querySelector('.concept_section');
  const wrapper = document.getElementById('video_scroll');
  const video   = wrapper ? wrapper.querySelector('video') : null;

  if (!section || !video) {
    console.error('❌ Vérifiez la présence de .concept_section et #video_scroll video');
    return;
  }

  // 1) Ajout des attributs nécessaires pour autoplay sur mobile
  video.setAttribute('playsinline', '');
  video.setAttribute('webkit-playsinline', '');
  video.setAttribute('muted', '');
  video.setAttribute('autoplay', '');
  video.setAttribute('preload', 'auto');

  // 2) On force le navigateur à charger la vidéo
  video.load();

  video.addEventListener('loadedmetadata', function() {
    const duration    = video.duration;
    const fps         = 24;
    const totalFrames = Math.floor(duration * fps);
    let   lastFrame   = -1;

    // on s’assure qu’elle est bien en pause initialement
    video.pause();

    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.create({
      trigger: section,
      start:   'top top',
      end:     'bottom bottom',
      scrub:   true,
      // play/pause pour garantir le chargement sur mobile dès qu'on entre/sort
      onEnter:     () => video.play(),
      onEnterBack: () => video.play(),
      onLeave:     () => video.pause(),
      onLeaveBack: () => video.pause(),
      onUpdate(self) {
        // frame-by-frame scrubbing
        const frame = Math.floor(self.progress * totalFrames);
        if (frame !== lastFrame) {
          video.currentTime = frame / fps;
          lastFrame = frame;
        }
      }
    });

    console.log(`🎞 ScrollTrigger prêt – ${totalFrames} frames (${duration.toFixed(2)}s)`);
  });
});
</script>

<!-- Override éventuel du CSS Webflow qui cache les vidéos background sur mobile 
 <style>
@media screen and (max-width: 767px) {
  /* si Webflow cache .w-background-video sur mobile */
  #video_scroll .w-background-video,
  #video_scroll video {
    display: block !important;
    opacity: 1 !important;
    width: 100% !important;
    height: 100% !important;
    object-fit: cover !important;
  }
   s’assurer que le wrapper prend de la place
  #video_scroll {
    display: block !important;
    height: 100vh !important;
  }
}
</style> -->