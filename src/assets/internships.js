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

// The application is written as an email and opened in the student's own email app.
const form = document.getElementById('application');
const sent = document.getElementById('sent');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const v = (id) => document.getElementById(id).value.trim();
  const subject = `Internship application: ${v('track')}, ${v('name')}`;
  const body = [
    'Hello Gapreelabs,',
    '',
    `I would like to apply for the ${v('track')} internship.`,
    '',
    `Name: ${v('name')}`,
    `Email: ${v('email')}`,
    `College: ${v('college')}`,
    `Year of study: ${v('year')}`,
    `Track: ${v('track')}`,
    `Resume or portfolio: ${v('link')}`,
    '',
  ].join('\r\n');
  const to = form.dataset.to;
  const href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const again = document.createElement('a');
  again.href = href;
  again.textContent = 'Open the email again';
  sent.replaceChildren(`Your email app should now open with your application written out. Press Send there to apply. If nothing opened, email these details to ${to}. `, again);
  window.location.href = href;
});
