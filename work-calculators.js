'use strict';

function convertTable(text, from, to, protect) {
  if (text.length > 500000 || !text.length || ![',', '\t'].includes(from) || ![',', '\t'].includes(to)) {
    throw Error('유효한 CSV 또는 TSV 입력을 50만 자 이내로 입력하세요.');
  }
  const input = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [], cell = '', quoted = false, closed = false;
  const finishField = () => { row.push(cell); cell = ''; closed = false; };
  const finishRow = () => { finishField(); rows.push(row); row = []; };
  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (input[i + 1] === '"') { cell += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (char === from) finishField();
    else if (char === '\r' || char === '\n') {
      if (char === '\r' && input[i + 1] === '\n') i++;
      finishRow();
    } else if (char === '"' && !closed && cell === '') quoted = true;
    else if (char === '"' || closed) throw Error(`${rows.length + 1}행의 따옴표 형식을 확인하세요.`);
    else cell += char;
  }
  if (quoted) throw Error('닫히지 않은 따옴표가 있습니다.');
  if (row.length || cell.length || closed || !rows.length) finishRow();
  const columns = rows[0].length;
  const mismatch = rows.findIndex(fields => fields.length !== columns);
  if (mismatch >= 0) throw Error(`${mismatch + 1}행의 열 수가 첫 행과 다릅니다.`);
  let protectedFields = 0;
  const result = rows.map(fields => fields.map(value => {
    if (protect && (/^[\t\r\n]/.test(value) || /^\s*[=+\-@＝＋－＠]/u.test(value))) {
      value = "'" + value;
      protectedFields++;
    }
    return value.includes(to) || /["\r\n]/.test(value) ? '"' + value.replaceAll('"', '""') + '"' : value;
  }).join(to)).join('\r\n');
  return { result, rows: rows.length, columns, protectedFields };
}

function subnet(input) {
  const match = /^((?:0|[1-9][0-9]{0,2})(?:\.(?:0|[1-9][0-9]{0,2})){3})\/(0|[1-9][0-9]?)$/.exec(input.trim());
  if (!match) throw Error('192.0.2.10/24처럼 IPv4 주소와 접두사를 입력하세요.');
  const octets = match[1].split('.').map(Number);
  const prefix = Number(match[2]);
  if (prefix > 32 || octets.some(value => value > 255)) throw Error('IPv4 옥텟 또는 접두사가 범위를 벗어났습니다.');
  const address = octets.reduce((first, second) => first * 256 + second, 0);
  const size = 2 ** (32 - prefix);
  const bottom = Math.floor(address / size) * size;
  const top = bottom + size - 1;
  const print = value => [24, 16, 8, 0].map(shift => (value >>> shift) & 255).join('.');
  return { network: print(bottom), mask: print(2 ** 32 - size), last: print(top),
    firstHost: print(prefix >= 31 ? bottom : bottom + 1), lastHost: print(prefix >= 31 ? top : top - 1),
    usable: prefix >= 31 ? size : size - 2, prefix };
}

const sizeUnits = Object.freeze({ MB: 10 ** 6, GB: 10 ** 9, TB: 10 ** 12, MiB: 2 ** 20, GiB: 2 ** 30, TiB: 2 ** 40 });
function estimateBackup(amount, unit, speed, speedUnit, reserve) {
  const valid = (value, min, max) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
  if (!valid(amount, .000001, 1000000) || !valid(speed, .000001, 1000000) || !valid(reserve, 0, 100)
      || !Object.hasOwn(sizeUnits, unit) || !['MB/s', 'MiB/s', 'Mbit/s'].includes(speedUnit))
    throw Error('양수 용량·속도와 0~100% 추가 여유 공간을 입력하세요.');
  const bytes = amount * sizeUnits[unit];
  const bytesPerSecond = speed * (speedUnit === 'Mbit/s' ? 125000 : speedUnit === 'MiB/s' ? sizeUnits.MiB : sizeUnits.MB);
  return { seconds: Math.ceil(bytes / bytesPerSecond), gib: bytes * (1 + reserve / 100) / sizeUnits.GiB };
}

if (typeof module !== 'undefined') module.exports = { convertTable, subnet, estimateBackup };
if (typeof document !== 'undefined') {
  const byId = id => document.getElementById(id);
  const form = byId('calculator');
  const text = id => byId(id).value;
  const num = id => byId(id).valueAsNumber;
  const render = {
    table() {
      const output = convertTable(text('source'), text('mode') === 'csv' ? ',' : '\t',
        text('mode') === 'csv' ? '\t' : ',', byId('safe').checked);
      byId('converted').value = output.result;
      return `${output.rows}행 × ${output.columns}열 · 수식으로 해석될 수 있는 ${output.protectedFields}개 필드 보호`;
    },
    subnet() {
      const result = subnet(text('address'));
      return [`네트워크 시작 ${result.network}/${result.prefix}`, `서브넷 마스크 ${result.mask}`,
        `범위 끝 ${result.last}`, `사용 가능 범위 ${result.firstHost} ~ ${result.lastHost}`,
        `사용 가능 주소 ${result.usable.toLocaleString('ko-KR')}개`,
        result.prefix === 31 ? '/31은 점대점 링크 기준입니다.' : result.prefix === 32 ? '/32는 단일 주소입니다.' : '범위 끝은 브로드캐스트 주소입니다.'].join('\n');
    },
    backup() {
      const result = estimateBackup(num('amount'), text('unit'), num('speed'), text('speed-unit'), num('reserve'));
      const hours = Math.floor(result.seconds / 3600).toLocaleString('ko-KR');
      const minutes = Math.floor(result.seconds / 60) % 60;
      return `예상 전송 시간 ${hours}시간 ${minutes}분 ${result.seconds % 60}초\n여유 공간 포함 ${result.gib.toLocaleString('ko-KR', { maximumFractionDigits: 4 })} GiB`;
    }
  };
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (byId('converted')) byId('converted').value = '';
    const answer = byId('answer');
    try {
      answer.textContent = render[form.dataset.tool]();
      answer.dataset.state = 'success';
    } catch (error) {
      answer.textContent = error.message;
      answer.dataset.state = 'error';
    }
  });
  form.addEventListener('input', () => {
    byId('answer').textContent = '';
    delete byId('answer').dataset.state;
    if (byId('converted')) byId('converted').value = '';
  });
}
