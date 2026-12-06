/* y2k.glitter — interaction layer
   scroll reveals · magnetic buttons · card tilt · rail drag · sparkle trail · notify form */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- header scroll state (rAF-throttled) ---------- */
  const header = document.querySelector("[data-header]");
  if (header) {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        header.classList.toggle("is-scrolled", window.scrollY > 8);
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- mobile nav drawer ---------- */
  const navToggle = document.querySelector("[data-nav-toggle]");
  const drawer = document.getElementById("nav-drawer");
  if (navToggle && drawer) {
    const setOpen = (open) => {
      navToggle.setAttribute("aria-expanded", String(open));
      drawer.hidden = !open;
    };
    navToggle.addEventListener("click", () => {
      setOpen(navToggle.getAttribute("aria-expanded") !== "true");
    });
    drawer.addEventListener("click", (e) => {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setOpen(false);
    });
  }

  /* ---------- scroll reveals ---------- */
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (reduceMotion) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach((el) => io.observe(el));

    // Backstop: IO never fires for an element that was never intersecting and then
    // got scrolled past (anchor jump, fast flick, deep-link). Show anything above view.
    const pending = new Set(revealEls);
    let raf = 0;
    const sweep = () => {
      raf = 0;
      for (const el of pending) {
        if (el.getBoundingClientRect().bottom < 0) {
          el.classList.add("is-visible");
          io.unobserve(el);
          pending.delete(el);
        }
      }
      if (pending.size === 0) window.removeEventListener("scroll", onScrollSweep);
    };
    const onScrollSweep = () => { if (!raf) raf = requestAnimationFrame(sweep); };
    window.addEventListener("scroll", onScrollSweep, { passive: true });
    // one sweep after load catches deep-linked anchors
    requestAnimationFrame(sweep);
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- card tilt (pointer-fine, motion allowed) ---------- */
  const tilts = document.querySelectorAll("[data-tilt]");
  if (finePointer && !reduceMotion) {
    tilts.forEach((el) => {
      let raf = 0;
      const move = (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          el.style.transform = `perspective(700px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 7).toFixed(2)}deg) translateY(-4px)`;
          raf = 0;
        });
      };
      const reset = () => {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        el.style.transform = "";
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", reset);
    });
  }

  /* ---------- magnetic buttons ---------- */
  const magnetics = document.querySelectorAll("[data-magnetic]");
  if (finePointer && !reduceMotion) {
    magnetics.forEach((el) => {
      const strength = 0.32;
      let raf = 0;
      const move = (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - (r.left + r.width / 2)) * strength;
          const y = (e.clientY - (r.top + r.height / 2)) * strength;
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          raf = 0;
        });
      };
      const reset = () => {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        el.style.transform = "";
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", reset);
    });
  }

  /* ---------- the rail: drag, wheel, keyboard ---------- */
  const viewport = document.querySelector("[data-rail-viewport]");
  if (viewport) {
    let down = false, startX = 0, startScroll = 0, moved = 0;

    viewport.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return; // native touch scrolling
      down = true; moved = 0;
      startX = e.clientX; startScroll = viewport.scrollLeft;
      viewport.classList.add("is-dragging");
      viewport.setPointerCapture(e.pointerId);
    });
    viewport.addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      viewport.scrollLeft = startScroll - dx;
    });
    const endDrag = (e) => {
      if (!down) return;
      down = false;
      viewport.classList.remove("is-dragging");
      if (e && e.pointerId != null && viewport.hasPointerCapture(e.pointerId)) {
        viewport.releasePointerCapture(e.pointerId);
      }
      // suppress the click that follows a real drag
      if (moved > 6) {
        const swallow = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
        viewport.addEventListener("click", swallow, { capture: true, once: true });
      }
    };
    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);

    // vertical wheel → horizontal rail
    viewport.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        const before = viewport.scrollLeft;
        viewport.scrollLeft += e.deltaY;
        // only hijack while the rail can still move that direction
        if (viewport.scrollLeft !== before) e.preventDefault();
      }
    }, { passive: false });

    viewport.addEventListener("keydown", (e) => {
      const step = viewport.clientWidth * 0.8;
      if (e.key === "ArrowRight") { viewport.scrollBy({ left: step, behavior: reduceMotion ? "auto" : "smooth" }); e.preventDefault(); }
      if (e.key === "ArrowLeft")  { viewport.scrollBy({ left: -step, behavior: reduceMotion ? "auto" : "smooth" }); e.preventDefault(); }
    });

    /* ---------- rail progress: transform-only, rAF-throttled ---------- */
    const progress = document.querySelector("[data-rail-progress]");
    const fill = document.querySelector("[data-rail-fill]");
    if (progress && fill) {
      let praf = 0;
      const paint = () => {
        praf = 0;
        const max = viewport.scrollWidth - viewport.clientWidth;
        const pct = max > 0 ? Math.min(1, Math.max(0, viewport.scrollLeft / max)) : 0;
        fill.style.transform = `scaleX(${pct.toFixed(4)})`;
        progress.setAttribute("aria-valuenow", String(Math.round(pct * 100)));
      };
      viewport.addEventListener("scroll", () => { if (!praf) praf = requestAnimationFrame(paint); }, { passive: true });
      window.addEventListener("resize", () => { if (!praf) praf = requestAnimationFrame(paint); }, { passive: true });
      requestAnimationFrame(paint);
    }
  }

  /* ---------- dm prefill: each card's link names its piece ---------- */
  document.querySelectorAll(".card__dm").forEach((link) => {
    const card = link.closest(".card");
    const name = card && card.querySelector(".card__name");
    if (!name) return;
    const msg = `hi y2k.glitter! i'd like to reserve the ${name.textContent.trim()} — is it still available? ✦`;
    link.href = `${link.href.split("?")[0]}?text=${encodeURIComponent(msg)}`;
    link.setAttribute("aria-label", `dm to reserve the ${name.textContent.trim()} on whatsapp`);
  });

  /* ---------- hero starfield: pink + gold twinkles ---------- */
  const starLayer = document.querySelector("[data-starfield]");
  if (starLayer) {
    const glyphs = ["✦", "✧", "⋆", "✶", "✧", "✦"];
    const colors = ["var(--star-pink)", "var(--star-gold)"];
    const rand = (min, max) => min + Math.random() * (max - min);
    const count = 18;
    for (let i = 0; i < count; i++) {
      const s = document.createElement("span");
      s.className = "star";
      s.textContent = glyphs[i % glyphs.length];
      s.style.left = `${rand(1, 99).toFixed(2)}%`;
      s.style.top = `${rand(2, 98).toFixed(2)}%`;
      s.style.color = colors[i % colors.length];
      s.style.fontSize = `${rand(7, 16).toFixed(1)}px`;
      s.style.setProperty("--twinkle-dur", `${rand(4.5, 9).toFixed(2)}s`);
      s.style.setProperty("--drift-dur", `${rand(9, 16).toFixed(2)}s`);
      s.style.animationDelay = `${rand(0, 6).toFixed(2)}s, ${rand(0, 8).toFixed(2)}s`;
      if (reduceMotion) s.style.animation = "none";
      starLayer.appendChild(s);
    }
  }

  /* ---------- cute click burst on CTAs (hearts + sparkles) ---------- */
  const burstBits = ["♥", "✦", "✧", "♡", "⋆"];
  document.querySelectorAll("a[data-magnetic]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (reduceMotion) return;
      const colors = ["#f2a9c4", "#e8b84b"];
      for (let i = 0; i < 6; i++) {
        const b = document.createElement("span");
        b.className = "burst-bit";
        b.textContent = burstBits[Math.floor(Math.random() * burstBits.length)];
        b.style.left = `${e.clientX}px`;
        b.style.top = `${e.clientY}px`;
        const ang = (Math.PI * 2 * i) / 6 + Math.random() * 0.8;
        const dist = 34 + Math.random() * 26;
        b.style.setProperty("--bx", `${(Math.cos(ang) * dist).toFixed(1)}px`);
        b.style.setProperty("--by", `${(Math.sin(ang) * dist - 14).toFixed(1)}px`);
        b.style.setProperty("--burst-color", colors[i % colors.length]);
        b.style.animationDelay = `${(i * 20).toFixed(0)}ms`;
        document.body.appendChild(b);
        setTimeout(() => b.remove(), 900);
      }
    });
  });

/* ---------- ambient sparkle field: self-driven asterisks ---------- */
  const ambient = document.querySelector("[data-ambient]");
  if (ambient) {
    const rand = (min, max) => min + Math.random() * (max - min);
    // gold-dominant with pink accents, like the reference field
    const SPARKS = 88;
    for (let i = 0; i < SPARKS; i++) {
      const s = document.createElement("span");
      s.className = "ambient__spark";
      const size = rand(5, 11);
      s.style.setProperty("--x", `${rand(0, 100).toFixed(2)}%`);
      s.style.setProperty("--y", `${rand(0, 100).toFixed(2)}%`);
      s.style.setProperty("--size", `${size.toFixed(1)}px`);
      s.style.setProperty("--arm", `${rand(1.1, 1.8).toFixed(2)}px`);
      s.style.setProperty("--spark-color", Math.random() < 0.72 ? "#e8b84b" : "#f2a9c4");
      s.style.setProperty("--peak", rand(0.3, 0.6).toFixed(2));
      s.style.setProperty("--twinkle-dur", `${rand(2.8, 6).toFixed(2)}s`);
      s.style.setProperty("--float-dur", `${rand(10, 20).toFixed(2)}s`);
      s.style.setProperty("--delay", `${rand(0, 6).toFixed(2)}s`);
      s.style.setProperty("--drift-x", `${rand(-20, 20).toFixed(1)}px`);
      s.style.setProperty("--drift-y", `${rand(-26, -8).toFixed(1)}px`);
      ambient.appendChild(s);
    }
    // a few floating sticker accents, like the reference's scattered emojis
    const stickers = ["🦋", "🌷", "🌸", "✿"];
    for (let i = 0; i < 4; i++) {
      const st = document.createElement("span");
      st.className = "ambient__sticker";
      st.textContent = stickers[i % stickers.length];
      st.style.setProperty("--x", `${rand(6, 92).toFixed(1)}%`);
      st.style.setProperty("--y", `${rand(8, 88).toFixed(1)}%`);
      st.style.setProperty("--sticker-size", `${rand(14, 20).toFixed(1)}px`);
      st.style.setProperty("--sticker-peak", rand(0.35, 0.55).toFixed(2));
      st.style.setProperty("--sticker-dur", `${rand(8, 13).toFixed(2)}s`);
      st.style.setProperty("--delay", `${rand(0, 5).toFixed(2)}s`);
      ambient.appendChild(st);
    }
  }

  /* ---------- sparkle cursor: subtle extras only (desktop) ---------- */
  const cursor = document.querySelector("[data-cursor]");
  if (cursor && finePointer && !reduceMotion) {
    let x = innerWidth / 2, y = innerHeight / 2, raf = 0;
    let lastTrail = 0;
    const place = () => {
      cursor.style.transform = `translate(${x}px, ${y}px)`;
      raf = 0;
    };
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX; y = e.clientY;
      cursor.classList.add("is-active");
      if (!raf) raf = requestAnimationFrame(place);
      const hot = e.target.closest("a, button, [data-tilt], input");
      cursor.classList.toggle("is-hot", Boolean(hot));
      // soft trail dot every ~90ms — garnish, never the main effect
      const now = e.timeStamp;
      if (now - lastTrail > 90) {
        lastTrail = now;
        const dot = document.createElement("span");
        dot.className = "sparkle-dot";
        dot.textContent = Math.random() > 0.5 ? "✦" : "✧";
        dot.style.left = `${x + (Math.random() * 14 - 7)}px`;
        dot.style.top = `${y + (Math.random() * 14 - 7)}px`;
        document.body.appendChild(dot);
        setTimeout(() => dot.remove(), 720);
      }
    }, { passive: true });
    document.addEventListener("pointerleave", () => cursor.classList.remove("is-active"));

    /* desktop-only: cursor nudges the whole field a few px (parallax garnish) */
    if (ambient) {
      let tx = 0, ty = 0, cx = 0, cy = 0, praf = 0;
      const loop = () => {
        cx += (tx - cx) * 0.06;
        cy += (ty - cy) * 0.06;
        ambient.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
        if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) {
          praf = requestAnimationFrame(loop);
        } else {
          praf = 0;
        }
      };
      const kick = () => { if (!praf) praf = requestAnimationFrame(loop); };
      window.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse") return;
        tx = (e.clientX / innerWidth - 0.5) * -18;   // ±9px, gentle
        ty = (e.clientY / innerHeight - 0.5) * -18;
        kick();
      }, { passive: true });
    }
  }

  /* ---------- notify form ---------- */
  const form = document.querySelector("[data-notify]");
  const status = document.querySelector("[data-notify-status]");
  if (form && status) {
    const input = form.querySelector('input[type="email"]');
    const say = (msg, kind) => {
      status.textContent = msg;
      status.className = `notify__status notify__status--${kind}`;
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const value = (input.value || "").trim();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
      if (!ok) {
        say("that email looks a little off — try again? ✦", "err");
        input.focus();
        return;
      }
      say(`you're on the list — new finds will ping you first ༘⋆`, "ok");
      form.reset();
    });
  }
})();