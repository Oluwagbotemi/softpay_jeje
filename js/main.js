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

// Text that fills with colour as it scrolls into view:
// letter by letter in .fill-text, word by word in .lead
function scrollFill(text, unit) {
  const parts = [];
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => {
    node.replaceWith(...node.textContent.split(unit).filter(Boolean).map((piece) => {
      if (!piece.trim()) return piece;
      const span = document.createElement('span');
      span.textContent = piece;
      parts.push(span);
      return span;
    }));
  });

  // Starts as the text enters the screen, ends in the upper part of it
  function fill() {
    const box = text.getBoundingClientRect();
    const start = Math.min(innerHeight * 0.85, box.top + scrollY);
    const end = innerHeight * 0.35 - box.height;
    const filled = Math.round((start - box.top) / (start - end) * parts.length);
    parts.forEach((part, i) => part.classList.toggle('is-filled', i < filled));
  }
  addEventListener('scroll', fill, { passive: true });
  addEventListener('resize', fill);
  fill();
  return parts;
}
document.querySelectorAll('.fill-text').forEach((heading) => {
  heading.setAttribute('aria-label', heading.innerText.replace(/\s+/g, ' '));
  scrollFill(heading, '').forEach((letter) => letter.setAttribute('aria-hidden', 'true'));
});
document.querySelectorAll('.lead').forEach((text) => scrollFill(text, /(\s+)/));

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
