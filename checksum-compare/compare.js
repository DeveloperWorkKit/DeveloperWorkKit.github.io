'use strict';

function parseChecksums(text) {
  if (text.length > 2_000_000) throw new Error('목록 한 개당 200만 자까지 비교할 수 있습니다.');
  const records = new Map();
  for (const [index, line] of text.replace(/^\uFEFF/, '').split(/\r?\n/).entries()) {
    if (!line.trim()) continue;
    const match = /^([a-f0-9]{64})(?:\t| [ *])(.+)$/i.exec(line);
    if (!match || /[\u0000-\u001f]/.test(match[2])) throw new Error((index + 1) + '행의 SHA-256 또는 경로 형식을 확인하세요.');
    const path = match[2];
    if (records.has(path)) throw new Error((index + 1) + '행에 중복 경로가 있습니다.');
    records.set(path, match[1].toLowerCase());
  }
  if (!records.size) throw new Error('비교할 목록이 비어 있습니다.');
  return records;
}

function compareChecksums(before, after) {
  const expected = parseChecksums(before);
  const actual = parseChecksums(after);
  const result = { same: 0, changed: [], missing: [], added: [] };
  for (const [path, hash] of expected) {
    if (!actual.has(path)) result.missing.push(path);
    else if (actual.get(path) !== hash) result.changed.push(path);
    else result.same++;
  }
  for (const path of actual.keys()) if (!expected.has(path)) result.added.push(path);
  return result;
}

async function readChecksumFile(file) {
  if (file.size === 0 || file.size > 6_000_000) throw new Error('0바이트보다 크고 6 MB 이하인 목록 파일을 선택하세요.');
  const bytes = await file.arrayBuffer();
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw new Error('UTF-8로 저장한 목록 파일을 선택하세요.'); }
  parseChecksums(text);
  return text;
}

if (typeof module !== 'undefined') module.exports = { compareChecksums, readChecksumFile };
if (typeof document !== 'undefined') {
  const get = id => document.getElementById(id);
  const form = get('checksum-form');
  const output = get('comparison');
  const status = get('comparison-status');
  const example = ['a', 'b'].map(hex => hex.repeat(64));
  const inputs = ['reference', 'observed'];
  const generations = new Map(inputs.map(id => [id, 0]));
  const advance = id => {
    const next = generations.get(id) + 1;
    generations.set(id, next);
    return next;
  };
  const submit = form.querySelector('button[type="submit"]');
  const loading = new Set();
  function clearResult() {
    output.hidden = true;
    status.textContent = '';
    delete status.dataset.state;
  }
  function clearLoading(id) {
    loading.delete(id);
    submit.disabled = loading.size > 0;
  }
  get('comparison-example').addEventListener('click', () => {
    for (const id of inputs) {
      advance(id);
      clearLoading(id);
      get(id + '-file').value = '';
      get(id + '-file-status').textContent = '';
    }
    get('reference').value = example[0] + '\t문서/안내.txt\n' + example[1] + '\t문서/보관.txt';
    get('observed').value = example[0] + '\t문서/안내.txt\n' + example[1] + '\t문서/추가.txt';
    clearResult();
    status.textContent = '합성 예시를 입력했습니다. 목록 비교를 선택하세요.';
  });
  for (const id of inputs) {
    get(id).addEventListener('input', () => {
      advance(id);
      clearLoading(id);
      get(id + '-file').value = '';
      get(id + '-file-status').textContent = '';
      clearResult();
    });
    get(id + '-file').addEventListener('change', async event => {
      const picker = event.currentTarget;
      const file = picker.files[0];
      if (!file) return;
      const generation = advance(id);
      loading.add(id);
      submit.disabled = true;
      clearResult();
      const fileStatus = get(id + '-file-status');
      fileStatus.textContent = '목록 파일을 읽는 중입니다.';
      delete fileStatus.dataset.state;
      try {
        const text = await readChecksumFile(file);
        if (generation !== generations.get(id)) return;
        get(id).value = text;
        fileStatus.textContent = '목록을 불러왔습니다.';
        fileStatus.dataset.state = 'success';
      } catch (error) {
        if (generation === generations.get(id)) {
          fileStatus.textContent = error.message + ' 이전 입력값을 유지했습니다.';
          fileStatus.dataset.state = 'error';
        }
      } finally {
        if (generation === generations.get(id)) {
          picker.value = '';
          clearLoading(id);
        }
      }
    });
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (loading.size > 0) return;
    output.hidden = true;
    try {
      const result = compareChecksums(get('reference').value, get('observed').value);
      status.textContent = `일치 ${result.same}개 · 변경 ${result.changed.length}개 · 누락 ${result.missing.length}개 · 추가 ${result.added.length}개`;
      status.dataset.state = result.changed.length || result.missing.length || result.added.length ? 'warning' : 'success';
      for (const key of ['changed', 'missing', 'added']) {
        const paths = result[key];
        get(key).textContent = paths.length
          ? paths.slice(0, 200).join('\n') + (paths.length > 200 ? '\n… 상위 200개 표시' : '')
          : '해당 없음';
      }
      output.hidden = false;
    } catch (error) {
      status.textContent = error.message;
      status.dataset.state = 'error';
    }
  });
}
