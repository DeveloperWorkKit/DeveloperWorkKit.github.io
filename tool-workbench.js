'use strict';

for (const form of document.querySelectorAll('[data-tool-workbench]')) {
  const source = form.querySelector('#source');
  const output = form.querySelector('textarea[readonly]');
  const feedback = form.querySelector('[data-tool-feedback]');
  const samples = [...form.querySelectorAll('[data-tool-sample]')];
  const status = (message, state = '') => {
    feedback.textContent = message;
    feedback.dataset.state = state;
  };

  form.addEventListener('input', () => status(''));
  form.addEventListener('reset', () => source.dispatchEvent(new Event('input', { bubbles: true })));

  form.querySelector('[data-load-example]').addEventListener('click', () => {
    const mode = form.querySelector('#mode')?.value;
    const sample = samples.find(item => !item.dataset.mode || item.dataset.mode === mode);
    if (!sample) return;
    source.value = sample.content.textContent;
    source.dispatchEvent(new Event('input', { bubbles: true }));
    source.focus();
  });

  form.querySelector('[data-copy-output]').addEventListener('click', async () => {
    const value = output.value;
    if (!value) {
      status('먼저 결과를 만들어 주세요.', 'error');
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      if (output.value === value) status('결과를 복사했습니다.', 'success');
    } catch {
      if (output.value !== value) return;
      output.focus();
      output.select();
      status('결과를 선택했습니다. 키보드의 복사 단축키를 눌러 주세요.');
    }
  });
}
