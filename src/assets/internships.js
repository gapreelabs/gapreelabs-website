// Track finder, and "Apply for…" links that fill in the form's track.
const list = document.querySelector('.tracks ol');
const items = [...list.children];
const found = document.getElementById('found');
const WORDS = ['', 'One track fits', 'Two tracks fit', 'Three tracks fit', 'Four tracks fit'];

document.querySelectorAll('input[name=subject]').forEach((radio) => radio.addEventListener('change', () => {
  const any = radio.value === 'any';
  const fits = items.filter((li) => any || li.dataset.fit.split(' ').includes(radio.value));
  const rest = items.filter((li) => !fits.includes(li));
  items.forEach((li) => li.classList.toggle('dim', rest.includes(li)));
  list.replaceChildren(...fits, ...rest);
  found.textContent = any ? 'All four tracks are open to you' : `${WORDS[fits.length]} best`;
}));

document.querySelectorAll('[data-track]').forEach((link) => link.addEventListener('click', () => {
  document.getElementById('track').value = link.dataset.track;
}));

document.getElementById('finder').hidden = false;
