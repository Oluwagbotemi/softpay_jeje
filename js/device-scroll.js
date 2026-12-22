// Product cards: as you scroll, the device tilts from lying back to upright
// and the four pills advance. The whole device always fits inside its stage.
(() => {
  const TILT = 60;          // starting angle, as in Figma
  const PERSPECTIVE = 1900; // as in Figma
  const TILT_END = 0.25;    // share of the pinned scroll spent standing up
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
    for (let z = 2; z <= depth; z += 2) {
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
      width: device.offsetWidth,
      height: device.offsetHeight,
      tilt: null, travel: null,
    };
  });

  // Where pinning starts and how far it lasts, in page pixels
  function measure(s) {
    if (stacked.matches) {
      const top = s.card.getBoundingClientRect().top + scrollY;
      const copy = s.card.querySelector('.feature-copy');
      const gap = parseFloat(getComputedStyle(s.pin).marginTop);
      s.start = top + copy.offsetTop + copy.offsetHeight + gap;
      s.length = s.card.offsetHeight - parseFloat(getComputedStyle(s.card).paddingBottom) - (s.start - top) - s.pin.offsetHeight;
      s.lead = innerHeight * 0.4; // begin to rise while the text scrolls away
    } else {
      s.start = s.scene.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(s.card).top);
      s.length = s.scene.offsetHeight - s.card.offsetHeight;
      s.lead = 0;
    }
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
    const scale = Math.min(s.stageWidth / (half * 2), s.stageHeight / (bottom - top), 1);
    s.device.style.transform = `translateY(${-(top + bottom) / 2 * scale}px) scale(${scale}) perspective(${PERSPECTIVE}px) rotateX(${angle}rad)`;
  }

  function drawPills(s, travel) {
    const position = Math.min(travel * s.pills.length, s.pills.length - 0.001);
    const active = Math.floor(position);
    s.pills.forEach((pill, i) => {
      const pressed = String(i === active);
      if (pill.getAttribute('aria-pressed') !== pressed) pill.setAttribute('aria-pressed', pressed);
    });
    s.pills[active].style.setProperty('--fill-to', START_FILL + (1 - START_FILL) * (position - active));
  }

  let frame = 0;
  function render() {
    frame = 0;
    let moving = false;
    for (const s of scenes) {
      const scrolled = scrollY - s.start;
      const targets = {
        tilt: clamp((scrolled + s.lead) / (s.length * TILT_END + s.lead)),
        travel: clamp(scrolled / s.length),
      };
      for (const key of ['tilt', 'travel']) {
        const gap = targets[key] - (s[key] ?? targets[key]);
        // Glide towards the scroll position so mouse wheels feel smooth too
        s[key] = Math.abs(gap) < 0.0005 ? targets[key] : s[key] + gap * 0.16;
        if (s[key] !== targets[key]) moving = true;
      }
      drawDevice(s, ease(s.tilt));
      drawPills(s, s.travel);
    }
    if (moving) request();
  }
  const request = () => { if (!frame && canPin.matches) frame = requestAnimationFrame(render); };

  function setup() {
    root.classList.toggle('has-scene', canPin.matches);
    scenes.forEach((s) => {
      measure(s);
      if (!canPin.matches) {
        s.pills.forEach((pill) => pill.style.removeProperty('--fill-to'));
        drawDevice(s, 0);
      }
    });
    request();
  }

  scenes.forEach((s) => s.pills.forEach((pill, i) => pill.addEventListener('click', (e) => {
    if (!canPin.matches) return; // main.js handles selection without the pinned scroll
    e.stopPropagation();
    scrollTo({ top: s.start + s.length * (i + 0.5) / s.pills.length, behavior: 'smooth' });
  })));

  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', setup);
  canPin.addEventListener('change', setup);
  // Images and fonts above can move the cards
  new ResizeObserver(setup).observe(document.body);
  setup();
})();
