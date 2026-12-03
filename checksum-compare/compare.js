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

if (typeof module !== 'undefined') module.exports = { compareChecksums };
if (typeof document !== 'undefined') {
  const get = id => document.getElementById(id);
  const form = get('checksum-form');
  const output = get('comparison');
  const status = get('comparison-status');
  const example = ['a', 'b'].map(hex => hex.repeat(64));
  get('comparison-example').addEventListener('click', () => {
    get('reference').value = example[0] + '\t문서/안내.txt\n' + example[1] + '\t문서/보관.txt';
    get('observed').value = example[0] + '\t문서/안내.txt\n' + example[1] + '\t문서/추가.txt';
    output.hidden = true;
    status.textContent = '합성 예시를 입력했습니다. 목록 비교를 선택하세요.';
  });
  for (const id of ['reference', 'observed']) get(id).addEventListener('input', () => {
    if (output.hidden && !status.textContent) return;
    output.hidden = true;
    status.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    output.hidden = true;
    try {
      const result = compareChecksums(get('reference').value, get('observed').value);
      status.textContent = `일치 ${result.same}개 · 변경 ${result.changed.length}개 · 누락 ${result.missing.length}개 · 추가 ${result.added.length}개`;
      for (const key of ['changed', 'missing', 'added']) {
        const paths = result[key];
        get(key).textContent = paths.length
          ? paths.slice(0, 200).join('\n') + (paths.length > 200 ? '\n… 상위 200개 표시' : '')
          : '해당 없음';
      }
      output.hidden = false;
    } catch (error) {
      status.textContent = error.message;
    }
  });
}
