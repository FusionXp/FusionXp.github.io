const filterButtons = document.querySelectorAll('.filter');
const entries = document.querySelectorAll('.entry');

function applyFilter(selected) {
  filterButtons.forEach(function (button) {
    const isActive = button.dataset.filter === selected;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  entries.forEach(function (entry) {
    const visible = selected === 'all' || entry.dataset.project === selected;
    entry.classList.toggle('hidden', !visible);
  });
}

filterButtons.forEach(function (button) {
  button.addEventListener('click', function () {
    applyFilter(button.dataset.filter);
  });
});

const entryObserver = new IntersectionObserver(function (items) {
  items.forEach(function (item) {
    if (item.isIntersecting) {
      item.target.classList.add('visible');
      entryObserver.unobserve(item.target);
    }
  });
}, { threshold: 0.15 });

entries.forEach(function (entry) {
  entryObserver.observe(entry);
});
