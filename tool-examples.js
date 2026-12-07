'use strict';

for (const button of document.querySelectorAll('[data-example-fields]')) {
  button.addEventListener('click', () => {
    const fields = Object.entries(JSON.parse(button.dataset.exampleFields))
      .map(([id, value]) => [document.getElementById(id), value]);
    for (const [field, value] of fields) field.value = value;
    for (const [field] of fields) field.dispatchEvent(new Event('input', { bubbles: true }));
    fields[0][0].focus();
  });
}
