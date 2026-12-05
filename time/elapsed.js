'use strict';

function parseClock(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!match) throw new Error('시작과 종료의 날짜·시간을 모두 입력하세요.');
  const [year, month, day, hour, minute, second = 0] = match.slice(1).filter(part => part !== undefined).map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59)
    throw new Error('날짜 또는 시간의 범위를 확인하세요.');
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, 0);
  if (date.getUTCDate() !== day || date.getUTCMonth() !== month - 1)
    throw new Error('달력에 있는 날짜를 입력하세요.');
  return date.getTime();
}

function elapsedBetween(start, end) {
  const seconds = (parseClock(end) - parseClock(start)) / 1000;
  const total = Math.abs(seconds);
  return { seconds, days: Math.floor(total / 86400), hours: Math.floor(total / 3600) % 24,
    minutes: Math.floor(total / 60) % 60, remainder: total % 60 };
}

if (typeof module !== 'undefined') module.exports = { elapsedBetween };
if (typeof document !== 'undefined') {
  const form = document.getElementById('elapsed-form');
  const start = document.getElementById('elapsed-start');
  const end = document.getElementById('elapsed-end');
  const result = document.getElementById('elapsed-result');
  form.addEventListener('input', () => { result.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    try {
      const duration = elapsedBetween(start.value, end.value);
      if (duration.seconds === 0) {
        result.textContent = '시작과 종료가 같은 시각입니다. 차이 0초';
        return;
      }
      const direction = duration.seconds < 0 ? '종료가 시작보다 빠름' : '종료가 시작보다 늦음';
      result.textContent = `${direction} · ${duration.days}일 ${duration.hours}시간 ${duration.minutes}분 ${duration.remainder}초`;
    } catch (error) {
      result.textContent = error.message;
    }
  });
}
