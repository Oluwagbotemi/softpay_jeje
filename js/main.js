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
