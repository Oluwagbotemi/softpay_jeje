// Smooth scrolling for the whole page: mouse wheel, keyboard and menu links.
// Touch screens keep their own natural scrolling.
if (window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  window.pageScroll = new Lenis({ autoRaf: true, lerp: 0.08, smoothKeyboard: true, anchors: { duration: 1.4 } });
}

// Mobile menu
const burger = document.querySelector('.burger');
const header = document.querySelector('.header');

function setMenu(open) {
  header.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', String(open));
}

burger.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
document.querySelectorAll('.nav a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('click', (e) => { if (!header.contains(e.target)) setMenu(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && header.classList.contains('is-open')) {
    setMenu(false);
    burger.focus();
  }
});

// Feature pills: one selected per list
document.querySelectorAll('.pills').forEach((list) => {
  list.addEventListener('click', (e) => {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    list.querySelectorAll('.pill').forEach((p) => p.setAttribute('aria-pressed', String(p === pill)));
  });
});

// Heading that fills with colour letter by letter as it scrolls into view
document.querySelectorAll('.fill-text').forEach((heading) => {
  heading.setAttribute('aria-label', heading.innerText.replace(/\s+/g, ' '));
  const letters = [];
  [...heading.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).forEach((node) => {
    const parts = [...node.textContent].map((char) => {
      if (!char.trim()) return char;
      const span = document.createElement('span');
      span.textContent = char;
      span.setAttribute('aria-hidden', 'true');
      letters.push(span);
      return span;
    });
    node.replaceWith(...parts);
  });

  // Starts as the heading enters the screen, ends in the upper part of it
  function fill() {
    const box = heading.getBoundingClientRect();
    const start = Math.min(innerHeight * 0.85, box.top + scrollY);
    const end = innerHeight * 0.35 - box.height;
    const filled = Math.round((start - box.top) / (start - end) * letters.length);
    letters.forEach((letter, i) => letter.classList.toggle('is-filled', i < filled));
  }
  addEventListener('scroll', fill, { passive: true });
  addEventListener('resize', fill);
  fill();
});

// Intro video: no autoplay for visitors who prefer reduced motion
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const intro = document.querySelector('.intro');
  intro.autoplay = false;
  intro.pause();
  intro.controls = true;
}

// Customer stories: a card lights up on hover. On touch screens the first tap
// lights it up and the next one opens the story.
const stories = [...document.querySelectorAll('.story')];
const activateStory = (card) => stories.forEach((s) => s.classList.toggle('is-active', s === card));
stories.forEach((card) => {
  card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') activateStory(card); });
  card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') activateStory(null); });
  card.addEventListener('click', (e) => {
    const noStoryYet = card.getAttribute('href') === '#stories'; // placeholder link
    if (noStoryYet || !card.classList.contains('is-active')) {
      e.preventDefault();
      e.stopPropagation();
    }
    activateStory(card);
  });
});
document.addEventListener('click', (e) => { if (!e.target.closest('.story')) activateStory(null); });
