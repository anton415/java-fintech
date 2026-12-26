// CSS handles the device setting, printing and manual overrides.
// The only saved state is the preference, shared across translations.
(() => {
  const key = 'jf.book.appearance';
  const radios = document.querySelectorAll('.appearance input[type="radio"]');
  const select = value => {
    if (!['system', 'light', 'dark'].includes(value)) value = 'system';
    for (const radio of radios) radio.checked = radio.value === value;
  };
  const restore = () => {
    try { select(localStorage.getItem(key)); } catch { /* Local storage is optional. */ }
  };
  restore();
  for (const radio of radios) {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      select(radio.value);
      try { localStorage.setItem(key, radio.value); } catch { /* Keep this view usable. */ }
    });
  }
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) select(event.newValue);
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  });
})();
