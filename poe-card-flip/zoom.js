// Screenshot zoom viewer for the PoE Card Flip page.
// Click the screenshot → it opens on a dimmed background (the page behind is not clickable).
// Click the image → zoom in at that point, drag or scroll to look around; click again → fit to screen.
// Close: × button, Esc, or a click on the dark area around the image.
(function () {
  const dialog = document.getElementById("zoom");
  const trigger = document.querySelector("[data-zoom]");
  if (!dialog || !trigger || typeof dialog.showModal !== "function") return;

  const stage = dialog.querySelector(".zoom-stage");
  const img = dialog.querySelector(".zoom-img");
  const closeBtn = dialog.querySelector(".zoom-close");
  const ZOOM = 2; // zoomed size relative to the fitted size

  let zoomed = false;
  let drag = null;
  let moved = false;

  function visibleShot() {
    // the screenshot that matches the current theme
    return [...trigger.querySelectorAll("img")].find((el) => el.offsetParent !== null) || trigger.querySelector("img");
  }

  function setZoom(on, clientX, clientY) {
    if (on === zoomed) return;
    if (on) {
      const box = img.getBoundingClientRect();
      // where on the image was clicked, 0..1
      const fx = clientX != null ? (clientX - box.left) / box.width : 0.5;
      const fy = clientY != null ? (clientY - box.top) / box.height : 0.5;
      const width = Math.max(box.width * ZOOM, img.naturalWidth);
      zoomed = true;
      stage.classList.add("zoomed");
      img.style.width = width + "px";
      // keep the clicked point under the cursor
      const margin = parseFloat(getComputedStyle(img).marginLeft) || 0;
      const sx = margin + fx * img.offsetWidth - (clientX != null ? clientX : stage.clientWidth / 2);
      const sy = margin + fy * img.offsetHeight - (clientY != null ? clientY : stage.clientHeight / 2);
      stage.scrollTo(sx, sy);
    } else {
      zoomed = false;
      stage.classList.remove("zoomed");
      img.style.width = "";
      stage.scrollTo(0, 0);
    }
  }

  trigger.addEventListener("click", () => {
    const shot = visibleShot();
    img.src = shot.currentSrc || shot.src;
    img.alt = shot.alt;
    setZoom(false);
    dialog.showModal();
    document.documentElement.style.overflow = "hidden"; // no page scrolling behind
    closeBtn.focus();
  });

  dialog.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    setZoom(false);
    trigger.focus();
  });

  closeBtn.addEventListener("click", () => dialog.close());

  // Click on the image toggles zoom; click on the dark area closes.
  dialog.addEventListener("click", (e) => {
    if (moved) {
      moved = false;
      return; // that was the end of a drag, not a click
    }
    if (e.target === img) {
      setZoom(!zoomed, e.clientX, e.clientY);
    } else if (e.target === stage || e.target === dialog) {
      dialog.close();
    }
  });

  // Drag to pan when zoomed (mouse). Touch devices scroll natively.
  stage.addEventListener("pointerdown", (e) => {
    if (!zoomed || e.pointerType !== "mouse" || e.button !== 0) return;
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
    // `moved` stays true until the click event that follows this pointerup clears it
    setTimeout(() => { moved = false; }, 0);
  });
})();
