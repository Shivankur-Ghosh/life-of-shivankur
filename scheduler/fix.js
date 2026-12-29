const modalRoot = document.getElementById('modalRoot');
modalRoot.addEventListener('click', (event) => {
  const close = event.target.closest('[data-action="close-modal"]');
  if (close || event.target.classList.contains('modal-backdrop')) modalRoot.innerHTML = '';
});
modalRoot.addEventListener('submit', (event) => {
  if (!event.target || event.target.id !== 'contentForm') return;
  const form = event.target;
  if (form.elements.status.value !== 'scheduled') return;
  if (form.elements.date.value && form.elements.time.value) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  const error = document.getElementById('composerError');
  error.textContent = 'Choose a publishing date and time.';
  error.hidden = false;
}, true);
