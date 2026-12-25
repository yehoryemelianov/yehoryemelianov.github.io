// The recording plays only while it is on screen, and never by itself with reduced motion.
(() => {
  const clip = document.getElementById("clip");
  if (!clip || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let mayPlay = true; // a pause made by the visitor is respected
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && mayPlay) {
      mayPlay = false;
      clip.play().catch(() => {});
    } else if (!entry.isIntersecting && !clip.paused) {
      mayPlay = true;
      clip.pause();
    }
  }, { threshold: 0.4 }).observe(clip);
})();
