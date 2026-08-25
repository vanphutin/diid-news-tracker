(() => {
  const slides = [...document.querySelectorAll('.slide')];
  const currentLabel = document.querySelector('#currentSlide');
  const totalLabel = document.querySelector('#totalSlides');
  const chapterLabel = document.querySelector('#chapter');
  const progressBar = document.querySelector('#progressBar');
  const notesPanel = document.querySelector('#notesPanel');
  const notesText = document.querySelector('#notesText');
  const overview = document.querySelector('#overview');
  const overviewGrid = document.querySelector('#overviewGrid');
  let current = Math.max(0, Math.min(slides.length - 1, Number(location.hash.slice(1) || 1) - 1));

  const pad = (value) => String(value).padStart(2, '0');

  function render() {
    slides.forEach((slide, index) => slide.classList.toggle('active', index === current));
    currentLabel.textContent = pad(current + 1);
    totalLabel.textContent = pad(slides.length);
    chapterLabel.textContent = slides[current].dataset.chapter || '';
    progressBar.style.width = `${((current + 1) / slides.length) * 100}%`;
    notesText.textContent =
      slides[current].querySelector('.speaker-note')?.textContent.trim() || 'Không có ghi chú.';
    [...overviewGrid.children].forEach((card, index) =>
      card.classList.toggle('current', index === current),
    );
    history.replaceState(null, '', `#${current + 1}`);
    document.title = `${pad(current + 1)} · ${slides[current].dataset.title} - DiiD News Tracker`;
  }

  function goTo(index) {
    current = Math.max(0, Math.min(slides.length - 1, index));
    render();
  }

  function toggleNotes(force) {
    const open = typeof force === 'boolean' ? force : !notesPanel.classList.contains('open');
    notesPanel.classList.toggle('open', open);
    notesPanel.setAttribute('aria-hidden', String(!open));
  }

  function toggleOverview(force) {
    const open = typeof force === 'boolean' ? force : !overview.classList.contains('open');
    overview.classList.toggle('open', open);
    overview.setAttribute('aria-hidden', String(!open));
  }

  slides.forEach((slide, index) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'overview-card';
    card.innerHTML = `<span>${pad(index + 1)} · ${slide.dataset.chapter}</span><b>${slide.dataset.title}</b><small>Open slide →</small>`;
    card.addEventListener('click', () => {
      goTo(index);
      toggleOverview(false);
    });
    overviewGrid.append(card);
  });

  document.querySelector('#previousButton').addEventListener('click', () => goTo(current - 1));
  document.querySelector('#nextButton').addEventListener('click', () => goTo(current + 1));
  document.querySelector('#notesButton').addEventListener('click', () => toggleNotes());
  document.querySelector('#closeNotesButton').addEventListener('click', () => toggleNotes(false));
  document.querySelector('#overviewButton').addEventListener('click', () => toggleOverview());
  document
    .querySelector('#closeOverviewButton')
    .addEventListener('click', () => toggleOverview(false));
  document.querySelector('#fullscreenButton').addEventListener('click', async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  });

  document.addEventListener('keydown', (event) => {
    if (['ArrowRight', 'PageDown', ' '].includes(event.key)) {
      event.preventDefault();
      goTo(current + 1);
    }
    if (['ArrowLeft', 'PageUp'].includes(event.key)) {
      event.preventDefault();
      goTo(current - 1);
    }
    if (event.key === 'Home') goTo(0);
    if (event.key === 'End') goTo(slides.length - 1);
    if (event.key.toLowerCase() === 'n') toggleNotes();
    if (event.key.toLowerCase() === 'o') toggleOverview();
    if (event.key.toLowerCase() === 'f') document.querySelector('#fullscreenButton').click();
    if (event.key === 'Escape') {
      toggleNotes(false);
      toggleOverview(false);
    }
  });

  let touchStart = null;
  document.addEventListener(
    'touchstart',
    (event) => {
      touchStart = event.changedTouches[0].clientX;
    },
    { passive: true },
  );
  document.addEventListener(
    'touchend',
    (event) => {
      if (touchStart === null) return;
      const delta = event.changedTouches[0].clientX - touchStart;
      if (Math.abs(delta) > 60) goTo(current + (delta < 0 ? 1 : -1));
      touchStart = null;
    },
    { passive: true },
  );

  window.addEventListener('hashchange', () => {
    const requested = Number(location.hash.slice(1));
    if (Number.isInteger(requested)) goTo(requested - 1);
  });

  render();
})();
