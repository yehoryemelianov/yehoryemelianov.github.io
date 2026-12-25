// Gallery: swipe the strip, use the arrows or the thumbnails.
// Click a slide -> it opens on a dimmed background; click the image -> zoom in at that point,
// drag or scroll to look around, click again -> fit to screen. Arrow keys browse, Esc closes.
(function () {
  const gallery = document.getElementById("gallery");
  const dialog = document.getElementById("zoom");
  if (!gallery || !dialog || typeof dialog.showModal !== "function") return;

  const track = gallery.querySelector(".g-track");
  const slides = [...track.querySelectorAll(".g-slide")];
  const caption = gallery.querySelector(".g-caption");
  const thumbs = gallery.querySelector(".g-thumbs");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const last = slides.length - 1;
  let current = 0;

  /* ---------- Strip on the page ---------- */
  function mark(i) {
    current = i;
    caption.textContent = slides[i].dataset.caption;
    gallery.querySelector(".g-prev").disabled = i === 0;
    gallery.querySelector(".g-next").disabled = i === last;
    [...thumbs.children].forEach((b, n) => b.setAttribute("aria-current", String(n === i)));
  }

  function go(i, smooth) {
    const n = Math.max(0, Math.min(last, i));
    track.scrollTo({ left: n * track.clientWidth, behavior: smooth && !calm ? "smooth" : "instant" });
  }

  slides.forEach((slide, i) => {
    const media = slide.firstElementChild;
    const button = document.createElement("button");
    const picture = new Image();
    button.type = "button";
    button.setAttribute("aria-label", "Show: " + slide.dataset.caption);
    picture.src = media.poster || media.src;
    picture.alt = "";
    button.append(picture);
    button.addEventListener("click", () => go(i, true));
    thumbs.append(button);
    slide.addEventListener("click", () => openViewer(i));
  });

  gallery.querySelector(".g-prev").addEventListener("click", () => go(current - 1, true));
  gallery.querySelector(".g-next").addEventListener("click", () => go(current + 1, true));
  track.addEventListener("scroll", () => {
    const i = Math.max(0, Math.min(last, Math.round(track.scrollLeft / track.clientWidth)));
    if (i !== current) mark(i);
  }, { passive: true });
  window.addEventListener("resize", () => go(current, false));
  mark(0);
  gallery.classList.add("ready");

  // The recording plays only while it is on screen, and never by itself with reduced motion.
  const clip = track.querySelector("video");
  let clipVisible = false;
  function syncClip() {
    if (clipVisible && !dialog.open && !calm) clip.play().catch(() => {});
    else clip.pause();
  }
  new IntersectionObserver((entries) => {
    clipVisible = entries[entries.length - 1].isIntersecting;
    syncClip();
  }, { threshold: 0.4 }).observe(clip);

  /* ---------- Zoom viewer ---------- */
  const stage = dialog.querySelector(".zoom-stage");
  const count = dialog.querySelector(".zoom-count");
  const closeBtn = dialog.querySelector(".zoom-close");
  const prev = dialog.querySelector(".g-prev");
  const next = dialog.querySelector(".g-next");
  const ZOOM = 2; // zoomed size relative to the fitted size
  let shown = 0;
  let media = null;
  let zoomed = false;
  let drag = null;
  let moved = false;
  let touch = null;

  function setZoom(on, x, y) {
    if (on === zoomed) return;
    if (on) {
      const box = media.getBoundingClientRect();
      const fx = (x - box.left) / box.width; // where on the image was clicked, 0..1
      const fy = (y - box.top) / box.height;
      zoomed = true;
      stage.classList.add("zoomed");
      media.style.width = Math.max(box.width * ZOOM, media.naturalWidth || media.videoWidth || 0) + "px";
      const margin = parseFloat(getComputedStyle(media).marginLeft) || 0;
      stage.scrollTo(margin + fx * media.offsetWidth - x, margin + fy * media.offsetHeight - y);
    } else {
      zoomed = false;
      stage.classList.remove("zoomed");
      media.style.width = "";
      stage.scrollTo(0, 0);
    }
  }

  function show(i) {
    if (i < 0 || i > last) return;
    if (zoomed) setZoom(false);
    shown = i;
    const source = slides[i].firstElementChild;
    media = source.cloneNode();
    media.className = "zoom-img";
    media.draggable = false;
    media.removeAttribute("loading");
    if (media.tagName === "VIDEO") {
      media.muted = true; // cloning does not copy the muted state
      media.controls = calm;
    }
    stage.replaceChildren(media);
    if (media.tagName === "VIDEO" && !calm) media.play().catch(() => {});
    count.textContent = i + 1 + " / " + slides.length;
    prev.disabled = i === 0;
    next.disabled = i === last;
    if (dialog.open && (document.activeElement === document.body || document.activeElement.disabled)) closeBtn.focus();
  }

  function openViewer(i) {
    show(i);
    dialog.showModal();
    document.documentElement.style.overflow = "hidden"; // no page scrolling behind
    closeBtn.focus();
    syncClip();
  }

  dialog.addEventListener("close", () => {
    if (dialog.open) return; // the event is late and the viewer has been opened again
    document.documentElement.style.overflow = "";
    if (zoomed) setZoom(false);
    stage.replaceChildren();
    go(shown, false); // the page stays on the slide that was open
    slides[shown].focus({ preventScroll: true });
    syncClip();
  });

  closeBtn.addEventListener("click", () => dialog.close());
  prev.addEventListener("click", () => show(shown - 1));
  next.addEventListener("click", () => show(shown + 1));
  dialog.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    show(shown + (e.key === "ArrowLeft" ? -1 : 1));
  });

  // Click on the image toggles zoom; click on the dark area closes.
  dialog.addEventListener("click", (e) => {
    if (moved) {
      moved = false;
      return; // that was the end of a drag, not a click
    }
    if (e.target === media) {
      if (!media.controls) setZoom(!zoomed, e.clientX, e.clientY);
    } else if (e.target === stage || e.target === dialog) {
      dialog.close();
    }
  });

  // Drag to pan when zoomed (mouse). Touch devices scroll natively.
  stage.addEventListener("pointerdown", (e) => {
    if (!zoomed || e.pointerType !== "mouse" || e.button !== 0) return;
    e.preventDefault();
    drag = { x: e.clientX, y: e.clientY, sl: stage.scrollLeft, st: stage.scrollTop };
    moved = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!moved && Math.abs(dx) + Math.abs(dy) > 4) {
      moved = true;
      stage.classList.add("dragging");
    }
    if (moved) {
      stage.scrollLeft = drag.sl - dx;
      stage.scrollTop = drag.st - dy;
    }
  });
  window.addEventListener("pointerup", () => {
    if (!drag) return;
    drag = null;
    stage.classList.remove("dragging");
    setTimeout(() => { moved = false; }, 0); // after the click that follows this pointerup
  });

  // Swipe between slides in the viewer when not zoomed.
  stage.addEventListener("touchstart", (e) => {
    touch = !zoomed && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  stage.addEventListener("touchend", (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(shown + (dx < 0 ? 1 : -1));
  }, { passive: true });
})();
