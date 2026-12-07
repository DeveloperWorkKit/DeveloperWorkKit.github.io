'use strict';

function inputLines(text) {
  if (text.length > 250000) throw Error('입력을 25만 자 이내로 줄이세요.');
  const lines = text.split(/\r\n|\r|\n/);
  if (lines.at(-1) === '') lines.pop();
  if (!lines.length) throw Error('분석할 내용을 입력하세요.');
  if (lines.length > 10000) throw Error('일만 줄씩 나누어 입력하세요.');
  return lines;
}

function cleanList(text, { trim, removeBlanks, unique, sort }) {
  const lines = inputLines(text);
  const trimmed = trim ? lines.map(line => line.trim()) : lines;
  const kept = removeBlanks ? trimmed.filter(line => line.trim()) : trimmed;
  const result = unique ? [...new Set(kept)] : kept;
  if (sort) result.sort(new Intl.Collator('ko').compare);
  return { text: result.join('\n'), input: lines.length, output: result.length,
    blanks: trimmed.length - kept.length, duplicates: kept.length - result.length };
}

function formatMac(text) {
  const input = text.trim();
  const patterns = [
    /^[\da-f]{12}$/i, /^(?:[\da-f]{2}:){5}[\da-f]{2}$/i,
    /^(?:[\da-f]{2}-){5}[\da-f]{2}$/i, /^(?:[\da-f]{4}\.){2}[\da-f]{4}$/i
  ];
  if (!patterns.some(pattern => pattern.test(input))) {
    throw Error('12자리 16진수 MAC 주소를 입력하세요. 콜론, 하이픈, 점 표기를 각각 사용할 수 있습니다.');
  }
  const compact = input.replace(/[:.-]/g, '').toUpperCase();
  const bytes = compact.match(/../g);
  const first = Number.parseInt(bytes[0], 16);
  return { compact, colon: bytes.join(':'), hyphen: bytes.join('-'), dotted: compact.match(/.{4}/g).join('.'),
    group: Boolean(first & 1), local: Boolean(first & 2), broadcast: compact === 'FFFFFFFFFFFF' };
}

function validWindowsName(name) {
  return name.length > 0 && name.length <= 255 && !/[<>:"/\\|?*\u0000-\u001f]/u.test(name)
    && !/[. ]$/u.test(name)
    && !/^(?:CON|PRN|AUX|NUL|CONIN\$|CONOUT\$|(?:COM|LPT)[1-9¹²³])$/iu.test(name.split('.')[0].trimEnd());
}

function previewRename(text, { prefix, suffix, find, replacement }) {
  if ([prefix, suffix, find, replacement].some(value => value.length > 255)) {
    throw Error('변경 규칙의 각 입력을 255자 이내로 줄이세요.');
  }
  const names = inputLines(text);
  if (names.length > 2000) throw Error('파일명은 2,000개씩 나누어 입력하세요.');
  const key = name => name.toUpperCase();
  const counts = new Map();
  for (const source of names) counts.set(key(source), (counts.get(key(source)) || 0) + 1);
  const targets = new Map();
  const entries = names.map(source => {
    if (!validWindowsName(source)) return { source, target: '', state: '원본 이름 오류' };
    const dot = source.lastIndexOf('.');
    const stem = dot > 0 ? source.slice(0, dot) : source;
    const extension = dot > 0 ? source.slice(dot) : '';
    const renamed = find ? stem.replaceAll(find, () => replacement) : stem;
    const target = prefix + renamed + suffix + extension;
    if (!validWindowsName(target)) return { source, target: target.slice(0, 255), state: '결과 이름 오류' };
    targets.set(key(target), (targets.get(key(target)) || 0) + 1);
    return { source, target, state: '' };
  });
  return entries.map(row => {
    if (row.state) return row;
    const source = key(row.source), target = key(row.target);
    if (counts.get(source) > 1 || targets.get(target) > 1 || (source !== target && counts.has(target))) {
      return { ...row, state: '이름 충돌' };
    }
    return { ...row, state: row.source === row.target ? '변경 없음' : source === target ? '대소문자만 변경' : '변경 가능' };
  });
}

const logLevels = new Map([
  ['TRACE', 'TRACE'], ['DEBUG', 'DEBUG'], ['INFO', 'INFO'], ['INFORMATION', 'INFO'],
  ['WARN', 'WARN'], ['WARNING', 'WARN'], ['ERROR', 'ERROR'], ['ERR', 'ERROR'],
  ['FATAL', 'FATAL'], ['CRITICAL', 'FATAL']
]);
const logPrefix = /^\s*(?:(?:\[)?\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}:\d{2}(?:[.,]\d{1,9})?(?:Z|[+-]\d{2}:?\d{2})?)?\]?\s+)?(?:\[([a-z]+)\]|([a-z]+)(?=[\s:]|$))/iu;

function summarizeLog(text, filter = 'all', keyword = '') {
  const counts = { TRACE: 0, DEBUG: 0, INFO: 0, WARN: 0, ERROR: 0, FATAL: 0, UNKNOWN: 0 };
  if (filter !== 'all' && !Object.hasOwn(counts, filter)) throw Error('표시 수준을 다시 선택하세요.');
  const phrase = keyword.trim();
  if (phrase.length > 200) throw Error('검색어는 200자 이내로 입력하세요.');
  const query = phrase.toLowerCase();
  const entries = [];
  let matches = 0;
  const lines = inputLines(text);
  lines.forEach((line, index) => {
    if (!line.trim()) return;
    const prefix = logPrefix.exec(line);
    const level = logLevels.get((prefix?.[1] || prefix?.[2] || '').toUpperCase()) || 'UNKNOWN';
    counts[level]++;
    if ((filter !== 'all' && level !== filter) || (query && !line.toLowerCase().includes(query))) return;
    matches++;
    if (entries.length < 200) entries.push({ number: index + 1, level, text: line });
  });
  return { counts, entries, matches };
}

const win32 = new Map([
  [0, ['ERROR_SUCCESS', '작업이 완료되었습니다.']],
  [2, ['ERROR_FILE_NOT_FOUND', '대상 파일의 이름과 위치를 확인하세요.']],
  [3, ['ERROR_PATH_NOT_FOUND', '상위 폴더와 드라이브 연결을 확인하세요.']],
  [5, ['ERROR_ACCESS_DENIED', '현재 계정의 대상 접근 권한과 조직 정책을 확인하세요.']],
  [32, ['ERROR_SHARING_VIOLATION', '대상 파일을 사용 중인 앱을 확인하세요.']],
  [50, ['ERROR_NOT_SUPPORTED', 'Windows 버전과 파일 시스템에서 작업을 지원하는지 확인하세요.']],
  [87, ['ERROR_INVALID_PARAMETER', '작업에서 전달한 경로, 옵션 또는 입력 형식을 확인하세요.']],
  [112, ['ERROR_DISK_FULL', '대상 볼륨의 여유 공간과 사용자 할당량을 확인하세요.']],
  [1223, ['ERROR_CANCELLED', '사용자나 호출 프로그램이 작업을 취소했는지 확인하세요.']],
  [1314, ['ERROR_PRIVILEGE_NOT_HELD', '필요한 권한과 실행 계정을 확인하세요.']]
]);

function decodeWindowsCode(text, kind) {
  const input = text.trim();
  if (!/^(?:0x[\da-f]{1,8}|-?\d{1,10})$/i.test(input) || !['win32', 'hresult'].includes(kind)) {
    throw Error('10진수 또는 0x로 시작하는 32비트 16진수를 입력하세요.');
  }
  const value = Number(input);
  if (value < -2147483648 || value > 4294967295 || (value < 0 && kind === 'win32')) {
    throw Error('선택한 코드 형식의 32비트 정수 범위를 벗어났습니다.');
  }
  const unsigned = value >>> 0;
  const facility = kind === 'hresult' ? (unsigned >>> 16) & 0x7ff : null;
  const failure = kind === 'hresult' ? Boolean(unsigned & 0x80000000) : null;
  const mappedWin32 = kind === 'win32' ? unsigned : (unsigned >>> 16) === 0x8007 ? unsigned & 0xffff : null;
  return { hex: '0x' + unsigned.toString(16).toUpperCase().padStart(8, '0'),
    unsigned, signed: unsigned | 0, facility, failure, mappedWin32, known: win32.get(mappedWin32) || null };
}

if (typeof module !== 'undefined') module.exports = { cleanList, formatMac, previewRename, summarizeLog, decodeWindowsCode };

if (typeof document !== 'undefined') {
  const byId = id => document.getElementById(id);
  const form = byId('text-utility');
  const read = id => byId(id).value;
  const checked = id => byId(id).checked;
  const answer = byId('answer');
  const output = byId('output');
  const list = byId('results');

  const render = {
    cleanup() {
      const result = cleanList(read('source'), {
        trim: checked('trim'), removeBlanks: checked('blanks'), unique: checked('unique'), sort: checked('sort')
      });
      output.value = result.text;
      return `입력 ${result.input}줄 · 결과 ${result.output}줄 · 빈 줄 ${result.blanks}개, 중복 ${result.duplicates}개 제거`;
    },
    mac() {
      const mac = formatMac(read('source'));
      output.value = [mac.colon, mac.hyphen, mac.dotted, mac.compact].join('\n');
      return `${mac.broadcast ? '브로드캐스트' : mac.group ? '그룹 주소' : '개별 주소'} · ${mac.local ? '로컬 관리 비트 1' : '로컬 관리 비트 0'}`;
    },
    rename() {
      const rows = previewRename(read('source'), Object.fromEntries(
        ['prefix', 'suffix', 'find', 'replacement'].map(id => [id, read(id)])));
      output.value = rows.map(row => `${row.state} · ${row.source}${row.target ? ' → ' + row.target : ''}`).join('\n');
      const issues = rows.filter(row => row.state.includes('오류') || row.state.includes('충돌')).length;
      if (issues) answer.dataset.state = 'warning';
      return `${rows.length}개 이름 · 충돌 또는 오류 ${issues}개`;
    },
    logs() {
      const log = summarizeLog(read('source'), read('level'), read('keyword'));
      list.hidden = log.entries.length === 0;
      const nodes = log.entries.map(entry => {
        const li = document.createElement('li');
        const line = document.createElement('span');
        line.textContent = `${entry.number}행 · ${entry.level} · `;
        const content = document.createElement('code');
        content.textContent = entry.text;
        li.append(line, content);
        return li;
      });
      list.append(...nodes);
      const counts = Object.entries(log.counts).filter(([, count]) => count > 0).map(([label, count]) => `${label} ${count}개`).join(' · ');
      return `전체 수준 ${counts || '내용 없음'}\n선택 ${log.matches}줄 · 표시 ${log.entries.length}줄`
        + (log.matches === 0 ? '\n조건에 맞는 줄이 없습니다.' : '');
    },
    windows() {
      const info = decodeWindowsCode(read('source'), read('kind'));
      answer.dataset.state = 'info';
      const lines = [`16진수 ${info.hex} · 부호 없는 10진수 ${info.unsigned}`];
      if (info.facility !== null) lines.push(`부호 있는 10진수 ${info.signed} · HRESULT ${info.failure ? '실패' : '성공'} · Facility ${info.facility}`);
      if (info.mappedWin32 !== null) lines.push(`Win32 ${info.mappedWin32}`);
      lines.push(info.known ? info.known.join(' · ') : '내장 조회표에서 설명을 찾지 못했습니다. 공식 문서와 작업 로그를 확인하세요.');
      return lines.join('\n');
    }
  };

  function clear() {
    answer.textContent = '';
    delete answer.dataset.state;
    if (output) output.value = '';
    if (list) { list.replaceChildren(); list.hidden = true; }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    clear();
    try {
      answer.textContent = render[form.dataset.tool]();
      answer.dataset.state ||= 'success';
    } catch (error) {
      answer.textContent = error.message;
      answer.dataset.state = 'error';
    }
  });
  form.addEventListener('input', clear);
}
