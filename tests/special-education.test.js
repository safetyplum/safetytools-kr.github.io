/*
 * assets/special-education.js 단위 테스트
 *   node tests/special-education.test.js          (Node, 있으면)
 *   python3 work/special-education-engine/run-tests.py   (QuickJS)
 *
 * 시행규칙 별표 4(2026.12.8. 시행)·제26조·제27조, 안전보건교육규정 제3조의2의
 * 시간 계산이 계획서의 케이스와 맞는지 확인한다.
 */
(function (g) {
  'use strict';

  if (!g.SpecialEduCalc && typeof require === 'function') {
    require('../assets/special-education.js');
  }
  var C = g.SpecialEduCalc;

  var results = [];

  function t(name, fn) {
    var d = { name: name, ok: true, detail: [] };
    try {
      fn(d);
    } catch (e) {
      d.ok = false;
      d.detail.push('EXCEPTION ' + (e && e.message ? e.message : e));
    }
    results.push(d);
  }

  function eq(label, actual, want) {
    if (String(actual) !== String(want)) {
      throw new Error(label + ': ' + actual + ' ≠ ' + want);
    }
  }

  function ok(label, cond) {
    if (!cond) throw new Error(label + ': 조건 불충족');
  }

  /* 기본 입력 — 상용·상시·일반 작업 1개 */
  function P(over) {
    var o = {
      subject: 'worker',
      employment: 'regular',
      nature: 'regular',
      workKind: 'general',
      workCount: 1,
      startDate: '2026-12-15'
    };
    for (var k in over) o[k] = over[k];
    return C.compute(o);
  }

  /* ── 기본 시간 ───────────────────────────────────────── */
  t('01 상용·상시 1개 작업 → 16시간 / 투입 전 4 / 잔여 12', function (d) {
    var r = P();
    eq('총시간', r.totalHours, 16);
    eq('투입 전', r.preHours, 4);
    eq('잔여', r.remainHours, 12);
    eq('분할 가능', r.splitAllowed, true);
    d.detail.push('근거: ' + r.basis[0]);
    ok('근거 별표 4 제1호 라목', r.basis.join('|').indexOf('별표 4 제1호 라목') > -1);
  });

  t('02 계약기간 14일(2주) 기간제도 16시간', function () {
    var r = P({ employment: 'regular', contractDays: 14 });
    eq('총시간', r.totalHours, 16);
    eq('고용형태', r.inputs.employment, 'regular');
    eq('투입 전', r.preHours, 4);
  });

  t('03 계약기간 3일 → 일용 기준 2시간, 분할 불가', function (d) {
    var r = P({ contractDays: 3 });
    eq('고용형태', r.inputs.employment, 'daily');
    eq('총시간', r.totalHours, 2);
    eq('분할 가능', r.splitAllowed, false);
    eq('투입 전', r.preHours, 2);
    eq('잔여', r.remainHours, 0);
    eq('마감', r.deadline, '');
    d.detail.push(r.notes[0]);
  });

  t('04 일용·제39호 타워크레인 신호 → 8시간 전부 투입 전', function () {
    var r = P({ employment: 'daily', workKind: 'tower' });
    eq('총시간', r.totalHours, 8);
    eq('투입 전', r.preHours, 8);
    eq('잔여', r.remainHours, 0);
    eq('마감', r.deadline, '');
  });

  t('05 일용·일반 작업 → 2시간', function () {
    var r = P({ employment: 'daily' });
    eq('총시간', r.totalHours, 2);
    eq('투입 전', r.preHours, 2);
  });

  t('06 단기간·간헐적 작업 → 2시간 전부 투입 전', function () {
    var r = P({ nature: 'short' });
    eq('총시간', r.totalHours, 2);
    eq('투입 전', r.preHours, 2);
    eq('잔여', r.remainHours, 0);
    ok('단기간·간헐적 정의 안내', r.notes.join(' ').indexOf('2개월 이내') > -1 && r.notes.join(' ').indexOf('60일') > -1);
  });

  t('07 관리감독자 → 16시간, 근거 별표 4 제1호의2 라목', function () {
    var r = P({ subject: 'supervisor' });
    eq('총시간', r.totalHours, 16);
    ok('관리감독자 근거', r.basis.join('|').indexOf('제1호의2 라목') > -1);
  });

  t('08 특수형태근로종사자 → 16시간, 근거 별표 4 제3호 나목', function () {
    var r = P({ subject: 'contractor' });
    eq('총시간', r.totalHours, 16);
    ok('특고 근거', r.basis.join('|').indexOf('제3호 나목') > -1);
  });

  /* ── 작업 수 ─────────────────────────────────────────── */
  t('09 작업 2개 동시 배치 → 24시간 / 투입 전 6 / 잔여 18', function (d) {
    var r = P({ workCount: 2 });
    eq('총시간', r.totalHours, 24);
    eq('투입 전', r.preHours, 6);
    eq('잔여', r.remainHours, 18);
    ok('2025.7.14 회신 안내', r.notes.join(' ').indexOf('2025.7.14') > -1);
    d.detail.push('공통 8 + 개별 8×2 = ' + r.totalHours + '시간');
  });

  t('10 작업 3개 → 32시간 / 투입 전 8', function () {
    var r = P({ workCount: 3 });
    eq('총시간', r.totalHours, 32);
    eq('투입 전', r.preHours, 8);
    eq('잔여', r.remainHours, 24);
  });

  t('11 작업 5개 → 48시간', function () {
    eq('총시간', P({ workCount: 5 }).totalHours, 48);
  });

  t('12 작업 수는 5개로 제한', function () {
    eq('총시간', P({ workCount: 9 }).totalHours, 48);
  });

  t('13 일용은 작업 수와 무관하게 2시간', function () {
    var r = P({ employment: 'daily', workCount: 3 });
    eq('총시간', r.totalHours, 2);
    eq('작업수', r.inputs.workCount, 1);
  });

  /* ── 감면 ────────────────────────────────────────────── */
  t('14 경력자 50% → 8시간 / 투입 전 4 + 3개월 내 4', function (d) {
    var r = P({ careerReduction: true });
    eq('총시간', r.totalHours, 8);
    eq('투입 전', r.preHours, 4);
    eq('잔여', r.remainHours, 4);
    ok('제27조 제5항 제2호 근거', r.basis.join('|').indexOf('제27조 제5항 제2호') > -1);
    ok('비례해석 2시간 병기', r.notes.join(' ').indexOf('투입 전 2시간') > -1);
    d.detail.push('1/4 비례해석: 투입 전 2시간 + 3개월 내 6시간');
  });

  t('15 50인 미만 도매·숙박·음식점업 50% → 8시간', function () {
    var r = P({ smallBizReduction: true });
    eq('총시간', r.totalHours, 8);
    eq('투입 전', r.preHours, 4);
    eq('잔여', r.remainHours, 4);
    ok('별표 4 비고 3 근거', r.basis.join('|').indexOf('비고 3') > -1);
  });

  t('16 두 단축 동시 체크 — 기본은 한 번만(8시간)', function () {
    var r = P({ careerReduction: true, smallBizReduction: true });
    eq('총시간', r.totalHours, 8);
    ok('중복 미적용 안내', r.notes.join(' ').indexOf('겹쳐 적용하지 않고') > -1);
  });

  t('17 두 단축 중복 적용 체크 → 4시간', function () {
    var r = P({ careerReduction: true, smallBizReduction: true, doubleReduction: true });
    eq('총시간', r.totalHours, 4);
    eq('투입 전', r.preHours, 4);
    eq('잔여', r.remainHours, 0);
  });

  /* ── 방사선 ──────────────────────────────────────────── */
  t('18 제33호 방사선 — 직장교육 8시간 차감 → 8시간', function () {
    var r = P({ workKind: 'radiation', radHours: 8 });
    eq('총시간', r.totalHours, 8);
    eq('투입 전', r.preHours, 4);
    eq('잔여', r.remainHours, 4);
    ok('제27조 제3항 제3호 근거', r.basis.join('|').indexOf('제27조 제3항 제3호') > -1);
  });

  t('19 방사선 차감 시간이 법정 시간보다 크면 0시간', function () {
    var r = P({ workKind: 'radiation', radHours: 24 });
    eq('총시간', r.totalHours, 0);
    eq('투입 전', r.preHours, 0);
    eq('마감', r.deadline, '');
    ok('초과 안내', r.notes.join(' ').indexOf('0시간이 되었으니') > -1);
  });

  t('20 일반 작업에는 방사선 차감이 적용되지 않는다', function () {
    eq('총시간', P({ workKind: 'general', radHours: 8 }).totalHours, 16);
  });

  /* ── 면제 ────────────────────────────────────────────── */
  t('21 같은 도급인 동일 업무 → 0시간 면제', function () {
    var r = P({ sameContractor: true });
    eq('총시간', r.totalHours, 0);
    eq('투입 전', r.preHours, 0);
    eq('잔여', r.remainHours, 0);
    eq('마감', r.deadline, '');
    eq('집체 최소', r.inPersonMin, 0);
    eq('면제 구분', r.exemption, 'contractor');
  });

  t('22 일용근로자 1주 이내 재종사 → 0시간 면제', function () {
    var r = P({ employment: 'daily', dailyReentry: true });
    eq('총시간', r.totalHours, 0);
    eq('면제 구분', r.exemption, 'reentry');
  });

  t('23 상용근로자의 1주 재종사 면제는 인정하지 않는다', function () {
    var r = P({ employment: 'regular', dailyReentry: true });
    eq('총시간', r.totalHours, 16);
    eq('면제', r.exempted, false);
    ok('적용 대상 안내', r.notes.join(' ').indexOf('일용근로자·1주 이하 기간제에만 적용') > -1);
  });

  /* ── 교육형태 3분의 2 ────────────────────────────────── */
  t('24 16시간 → 집체·현장·실시간 최소 11시간, 원격 5시간', function () {
    var r = P();
    eq('집체 최소', r.inPersonMin, 11);
    eq('원격 최대', r.remoteMax, 5);
  });

  t('25 8시간 → 최소 6시간 / 원격 2시간', function () {
    var r = P({ careerReduction: true });
    eq('집체 최소', r.inPersonMin, 6);
    eq('원격 최대', r.remoteMax, 2);
  });

  t('26 24시간 → 최소 16시간 / 원격 8시간', function () {
    var r = P({ workCount: 2 });
    eq('집체 최소', r.inPersonMin, 16);
    eq('원격 최대', r.remoteMax, 8);
  });

  t('27 채용 시 교육 간주 안내가 결과에 붙는다', function () {
    var r = P();
    ok('제26조 제1항 안내', r.notes.join(' ').indexOf('채용 시 교육(8시간)') > -1);
    ok('교육형태 안내', r.notes.join(' ').indexOf('3분의 2') > -1);
  });

  /* ── 3개월 기한 ──────────────────────────────────────── */
  t('28 2026-12-15 투입 → 3개월 만료 2027-03-15, 권장 2027-03-08', function (d) {
    var r = P({ startDate: '2026-12-15' });
    eq('마감', r.deadline, '2027-03-15');
    eq('권장', r.recommendedBy, '2027-03-08');
    d.detail.push('민법 제157조 초일 불산입·제160조');
  });

  t('29 월말 투입일 2026-11-30 → 2027-02-28 (2월 말일)', function () {
    var r = P({ startDate: '2026-11-30' });
    eq('마감', r.deadline, '2027-02-28');
    eq('권장', r.recommendedBy, '2027-02-21');
  });

  t('30 2027-05-31 → 2027-08-31, 2027-11-30 → 2028-02-29(윤년)', function () {
    eq('5월 말일', C.addMonths('2027-05-31', 3), '2027-08-31');
    eq('윤년 2월', C.addMonths('2027-11-30', 3), '2028-02-29');
    eq('12월 말일', C.addMonths('2026-12-31', 3), '2027-03-31');
  });

  t('31 투입일이 없으면 마감을 계산하지 않는다', function () {
    var r = P({ startDate: '' });
    eq('마감', r.deadline, '');
    eq('권장', r.recommendedBy, '');
  });

  t('32 잘못된 날짜(2026-02-30)는 무시한다', function () {
    var r = P({ startDate: '2026-02-30' });
    eq('마감', r.deadline, '');
    eq('파싱', C.parseDate('2026-02-30'), null);
  });

  t('33 일용 1주 이하에는 3개월 기한이 없다', function () {
    eq('마감', P({ employment: 'daily' }).deadline, '');
  });

  t('34 날짜 더하기·빼기', function () {
    eq('7일 전', C.addDays('2027-03-01', -7), '2027-02-22');
    eq('연 경계', C.addDays('2026-12-31', 1), '2027-01-01');
    eq('윤일', C.addDays('2028-02-28', 1), '2028-02-29');
  });

  /* ── 기타 ────────────────────────────────────────────── */
  t('35 시간 표기', function () {
    eq('정수', C.hours(4), '4');
    eq('소수', C.hours(4.5), '4.5');
    eq('반올림', C.hours(4.666), '4.67');
  });

  t('36 결과에 대상·고용형태·작업 이름이 남는다', function () {
    var r = P();
    eq('대상', r.labels.subject, '근로자');
    eq('고용형태', r.labels.employment, '상용·1주 초과 기간제');
    eq('작업성격', r.labels.nature, '상시 작업');
    eq('작업종류', r.labels.kind, '제1~38호 일반 작업');
  });

  t('37 근거 문구에 3분의 2 조항이 포함된다', function () {
    ok('근거', P().basis.join('|').indexOf('안전보건교육규정 제3조의2 제2항 제3호') > -1);
  });

  t('38 단기간·간헐적은 대상별 근거 조문으로 표시된다', function () {
    ok('특고', P({ subject: 'contractor', nature: 'short' }).basis.join('|').indexOf('제3호 나목') > -1);
    ok('관리감독자', P({ subject: 'supervisor', nature: 'short' }).basis.join('|').indexOf('제1호의2 라목') > -1);
    ok('근로자', P({ nature: 'short' }).basis.join('|').indexOf('제1호 라목') > -1);
  });

  var pass = 0, fail = 0;
  for (var i = 0; i < results.length; i++) { if (results[i].ok) pass++; else fail++; }
  var out = { total: results.length, pass: pass, fail: fail, results: results };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = out;
    if (typeof process !== 'undefined' && process.argv && /special-education\.test\.js$/.test(process.argv[1] || '')) {
      results.forEach(function (r) {
        console.log((r.ok ? '  ✓ ' : '  ✗ ') + r.name);
        r.detail.forEach(function (x) { console.log('      ' + x); });
      });
      console.log('\n결과: ' + pass + '개 통과 / ' + fail + '개 실패 (총 ' + results.length + ')');
    }
    if (typeof process !== 'undefined' && fail) process.exitCode = 1;
  }

  g.__SPECIAL_EDU_TEST = out;
  return out;
})(typeof globalThis !== 'undefined' ? globalThis : this);
