// Smaller interactions: floating header, dashboard, video and FAQ
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (n) => Math.min(1, Math.max(0, n));

  // Header: hides on the way down, returns on the way up
  const header = document.querySelector('.header');
  const slot = document.querySelector('.header-slot');
  const scenes = [...document.querySelectorAll('.scene')];
  const stacked = matchMedia('(max-width: 1024px)');
  const FLOAT_TOP = 24; // matches .is-floating in styles.css
  let lastY = scrollY;
  function updateHeader() {
    const box = slot.getBoundingClientRect();
    const floating = box.top < FLOAT_TOP;
    const moved = scrollY - lastY;
    if (floating) {
      header.style.left = `${box.left}px`;
      header.style.width = `${box.width}px`;
    } else {
      header.style.left = header.style.width = '';
    }
    // On its way out with the page, it stays hidden until someone scrolls up
    if (!floating || moved < -4) header.classList.add('is-shown');
    // On phones it would cover the pills of a pinned device card
    const covering = stacked.matches && scenes.some((scene) => {
      const { top, bottom } = scene.getBoundingClientRect();
      return top < 0 && bottom > innerHeight;
    });
    const menuOpen = header.classList.contains('is-open');
    if (floating && !menuOpen && (moved > 4 || covering)) header.classList.remove('is-shown');
    header.classList.toggle('is-floating', floating);
    if (Math.abs(moved) > 4) lastY = scrollY;
  }
  addEventListener('scroll', updateHeader, { passive: true });
  addEventListener('resize', updateHeader);
  updateHeader();

  // FAQ: answers slide open and closed, one at a time
  const items = [...document.querySelectorAll('.faq details')];
  items.forEach((item) => item.removeAttribute('name')); // handled here instead
  function slide(item, open) {
    if (open === (item.open && !item.classList.contains('is-closing'))) return;
    const from = item.offsetHeight;
    item.slide?.cancel();
    item.classList.toggle('is-closing', !open);
    if (open) item.open = true;
    const closedHeight = item.querySelector('summary').offsetHeight + item.offsetHeight - item.clientHeight;
    const to = open ? item.offsetHeight : closedHeight;
    const finish = () => {
      item.style.overflow = '';
      item.classList.remove('is-closing');
      item.open = open;
    };
    if (calm) return finish();
    item.style.overflow = 'hidden';
    item.slide = item.animate({ height: [`${from}px`, `${to}px`] }, { duration: 360, easing: 'cubic-bezier(.4, 0, .2, 1)' });
    item.slide.onfinish = finish;
  }
  items.forEach((item) => item.querySelector('summary').addEventListener('click', (e) => {
    e.preventDefault();
    const open = !item.open || item.classList.contains('is-closing');
    items.forEach((other) => { if (other !== item) slide(other, false); });
    slide(item, open);
  }));

  if (calm) return;

  // Intro video grows to full width as it scrolls in
  const intro = document.querySelector('.intro');
  function growVideo() {
    const arrived = clamp((innerHeight - intro.getBoundingClientRect().top) / (innerHeight * 0.7));
    intro.style.transform = arrived < 1 ? `scale(${0.86 + 0.14 * arrived})` : '';
  }
  addEventListener('scroll', growVideo, { passive: true });
  addEventListener('resize', growVideo);
  growVideo();

  // Dashboard: rows appear one by one, amounts count up and the chart draws itself
  const COUNT_MS = 1600;
  function prepare(el) {
    const text = el.textContent;
    const [, before, number, after] = text.match(/^(\D*)([\d,.]+)(\D*)$/);
    const decimals = (number.split('.')[1] || '').length;
    const value = parseFloat(number.replace(/,/g, ''));
    const show = (n) => {
      el.textContent = before + n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + after;
    };
    el.style.minWidth = `${el.offsetWidth}px`; // keeps neighbours still while digits change
    el.classList.add('is-counting');
    show(0);
    return () => {
      const began = performance.now();
      const tick = (now) => {
        const t = clamp((now - began) / COUNT_MS);
        if (t < 1) {
          show(value * (1 - (1 - t) ** 4));
          return requestAnimationFrame(tick);
        }
        el.textContent = text;
        el.style.minWidth = '';
        el.classList.remove('is-counting');
      };
      requestAnimationFrame(tick);
    };
  }
  const starts = new Map();
  const seen = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    seen.unobserve(target);
    target.classList.remove('is-waiting');
    starts.get(target).forEach((start) => start());
  }), { threshold: 0.3 });
  document.querySelectorAll('.billing-panel').forEach((panel) => {
    starts.set(panel, [...panel.querySelectorAll('.figure, dd, .total b')].map(prepare));
    panel.querySelectorAll('.row, .breakdown div, .stat, .legend').forEach((row, i) => row.style.setProperty('--i', i));
    panel.classList.add('is-waiting');
    seen.observe(panel);
  });
})();
