// Product cards: as you scroll, the device first tilts from lying back to
// upright, and only then do the four pills advance. The whole device always fits inside its stage.
(() => {
  const TILT = 60;          // starting angle, as in Figma
  const PERSPECTIVE = 1900; // as in Figma
  // Pinned scroll, in screen heights: stand up, short pause, pills, short pause.
  // At a steady 1100px per second the tilt lasts about 1.2s on a laptop, 1s on a phone.
  const TILT_LAPTOP = 1.4;
  const TILT_PHONE = 1.4;
  const PAUSE = 0.24;
  const PILLS = 3.2;
  const END = 0.16;
  // ms the motion takes to catch up with the scroll. Shorter with a mouse,
  // where the page scroll itself is already smoothed
  const GLIDE = window.pageScroll && matchMedia('(pointer: fine)').matches ? 80 : 180;
  const START_FILL = 0.36;  // resting fill of an active pill in the design

  const root = document.documentElement;
  // Pin only when there is room for it and the visitor accepts motion
  const canPin = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 540px)');
  const stacked = matchMedia('(max-width: 1024px)');
  const clamp = (n) => Math.min(1, Math.max(0, n));
  const ease = (n) => n * n * (3 - 2 * n);

  const scenes = [...document.querySelectorAll('.scene')].map((scene) => {
    const device = scene.querySelector('.device');
    const depth = parseFloat(getComputedStyle(device).getPropertyValue('--depth'));
    // Thin slices behind the front image give the device its thickness
    const body = device.querySelector('.device-body');
    for (let z = 2; z <= depth; z += 4) {
      const slice = document.createElement('i');
      slice.style.transform = `translateZ(${-z}px)`;
      body.append(slice);
    }
    device.querySelector('.device-port').style.height = `${depth}px`;
    return {
      scene, device, depth,
      card: scene.querySelector('.feature'),
      pin: scene.querySelector('.feature-pin'),
      stage: scene.querySelector('.stage'),
      pills: [...scene.querySelectorAll('.pill')],
      screens: [...scene.querySelectorAll('.device-screens img')],
      width: device.offsetWidth,
      height: device.offsetHeight,
      progress: null, drawn: null,
    };
  });

  // Where pinning starts and how far it lasts, in page pixels
  function measure(s) {
    if (stacked.matches) {
      const top = s.card.getBoundingClientRect().top + scrollY;
      const copy = s.card.querySelector('.feature-copy');
      const gap = parseFloat(getComputedStyle(s.pin).marginTop);
      // On phones the pin sits lower, centred, once the browser bars hide
      const offset = Math.max(0, (innerHeight - s.pin.offsetHeight) / 2);
      const natural = copy.offsetTop + copy.offsetHeight + gap;
      s.start = top + natural - offset;
      s.length = s.card.offsetHeight - parseFloat(getComputedStyle(s.card).paddingBottom) - natural - s.pin.offsetHeight;
    } else {
      s.start = s.scene.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(s.card).top);
      s.length = s.scene.offsetHeight - s.card.offsetHeight;
    }
    const tilt = stacked.matches ? TILT_PHONE : TILT_LAPTOP;
    const total = tilt + PAUSE + PILLS + END;
    s.tiltEnd = tilt / total;
    s.pillsStart = (tilt + PAUSE) / total;
    s.pillsShare = PILLS / total;
    s.stageWidth = s.stage.clientWidth;
    s.stageHeight = s.stage.clientHeight;
  }

  function drawDevice(s, amount) {
    const angle = TILT * (1 - amount) * Math.PI / 180;
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const project = (y, z) => {
      const scale = PERSPECTIVE / (PERSPECTIVE - (y * sin + z * cos));
      return { y: (y * cos - z * sin) * scale, half: s.width / 2 * scale };
    };
    const corners = [[-1, 0], [1, 0], [-1, -s.depth], [1, -s.depth]].map(([side, z]) => project(side * s.height / 2, z));
    const top = Math.min(...corners.map((c) => c.y));
    const bottom = Math.max(...corners.map((c) => c.y));
    const half = Math.max(...corners.map((c) => c.half));
    // Soft minimum of the width and height fit: never too big, and no sudden
    // change of pace when one limit takes over from the other
    const wide = half * 2 / s.stageWidth;
    const tall = (bottom - top) / s.stageHeight;
    const scale = Math.min((wide ** 10 + tall ** 10) ** -0.1, 1);
    s.device.style.transform = `translateY(${-(top + bottom) / 2 * scale}px) scale(${scale}) perspective(${PERSPECTIVE}px) rotateX(${angle}rad)`;
  }

  // The first pill shows the home screen; each later one slides its screen in
  function showScreen(s, active) {
    s.screens.forEach((screen, i) => screen.classList.toggle('is-shown', i < active));
  }

  function drawPills(s, travel) {
    const position = travel * s.pills.length;
    const active = Math.min(Math.floor(position), s.pills.length - 1);
    showScreen(s, active);
    s.pills.forEach((pill, i) => {
      const pressed = String(i === active);
      if (pill.getAttribute('aria-pressed') !== pressed) pill.setAttribute('aria-pressed', pressed);
      const from = i === 0 ? START_FILL : 0; // the first pill rests part-filled during the tilt
      pill.style.setProperty('--fill-to', from + (1 - from) * clamp(position - i));
    });
  }

  let frame = 0;
  let last = 0;
  function render(now) {
    frame = 0;
    // Same glide at any screen refresh rate
    const step = 1 - Math.exp(-Math.min(now - last, 50) / GLIDE);
    last = now;
    let moving = false;
    for (const s of scenes) {
      const target = clamp((scrollY - s.start) / s.length);
      const gap = target - (s.progress ?? target);
      // One shared progress value, so the pills can never overtake the tilt
      s.progress = Math.abs(gap) < 0.0001 ? target : s.progress + gap * step;
      if (s.progress !== target) moving = true;
      if (s.progress === s.drawn) continue;
      s.drawn = s.progress;
      drawDevice(s, ease(clamp(s.progress / s.tiltEnd)));
      drawPills(s, clamp((s.progress - s.pillsStart) / s.pillsShare));
    }
    if (moving) request();
  }
  function request() {
    if (frame || !canPin.matches) return;
    if (performance.now() - last > 100) last = performance.now(); // waking from rest
    frame = requestAnimationFrame(render);
  }

  function setup() {
    const tilt = stacked.matches ? TILT_PHONE : TILT_LAPTOP;
    root.style.setProperty('--scroll', `${(tilt + PAUSE + PILLS + END) * 100}${stacked.matches ? 'svh' : 'vh'}`);
    root.classList.toggle('has-scene', canPin.matches);
    scenes.forEach((s) => {
      measure(s);
      s.drawn = null;
      if (!canPin.matches) {
        s.pills.forEach((pill) => pill.style.removeProperty('--fill-to'));
        drawDevice(s, 0);
        showScreen(s, s.pills.findIndex((pill) => pill.getAttribute('aria-pressed') === 'true'));
      }
    });
    request();
  }

  scenes.forEach((s) => s.pills.forEach((pill, i) => pill.addEventListener('click', (e) => {
    if (!canPin.matches) return showScreen(s, i); // main.js selects the pill without the pinned scroll
    e.stopPropagation();
    const top = s.start + s.length * (s.pillsStart + s.pillsShare * (i + 0.5) / s.pills.length);
    if (window.pageScroll) window.pageScroll.scrollTo(top, { duration: 1.2 });
    else scrollTo({ top, behavior: 'smooth' });
  })));

  // Fetch the app screens a little before their card arrives, so none slides in blank
  const near = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    near.unobserve(target);
    target.querySelectorAll('.device-screens img').forEach((img) => { img.loading = 'eager'; });
  }), { rootMargin: '1200px 0px' });
  scenes.forEach((s) => near.observe(s.scene));

  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', setup);
  canPin.addEventListener('change', setup);
  // Images and fonts above can move the cards
  new ResizeObserver(setup).observe(document.body);
  setup();
})();
