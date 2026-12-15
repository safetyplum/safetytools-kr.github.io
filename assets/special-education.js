/*!
 * 세이프티툴즈 — 특별안전보건교육 시간·일정 계산 엔진 (assets/special-education.js)
 *
 *   1) 기본 시간 — 시행규칙 별표 4 (2026.12.8. 시행)
 *      · 제1호 라목      : 그 밖의 근로자 16시간 / 단기간·간헐적 2시간 /
 *                          일용·계약 1주 이하 2시간(제39호 타워크레인 신호 8시간)
 *      · 제1호의2 라목   : 관리감독자 16시간 / 단기간·간헐적 2시간
 *      · 제3호 나목      : 특수형태근로종사자
 *      · 작업 2개 이상 동시 배치 : 공통 8시간 + 작업별 8시간 (고용노동부 2025.7.14. 회신)
 *      · 분할 : 최초 작업 종사 전 1/4 이상, 나머지는 작업 시작일부터 3개월 이내
 *
 *   2) 감면·면제
 *      · 경력자 50%            — 시행규칙 제27조 제5항 제2호
 *      · 50인 미만 도매·숙박·음식점업·영 별표 1 제1호 사업 50% — 별표 4 비고 3
 *      · 같은 도급인 사업장 동일 업무 — 제27조 제5항 제3호 (면제)
 *      · 일용근로자 1주일 이내 재종사 — 별표 4 제1호 비고 2 (면제)
 *      · 제33호 방사선 — 제27조 제3항 제3호 (원자력안전법 신규 직장교육 시간 차감)
 *
 *   3) 교육형태 — 안전보건교육규정(고시 제2025-77호) 제3조의2 제2항 제3호
 *      특별교육은 총 교육시간의 3분의 2 이상을 집체·현장·비대면 실시간으로
 *      (인터넷 원격교육은 3분의 1까지)
 *
 *   4) 3개월 기한 — 민법 제157조(초일 불산입)·제160조(역에 의한 계산)
 *
 * 브라우저에서는 window.SpecialEduCalc, 테스트(Node)에서는 module.exports 로 쓴다.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SpecialEduCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var LABELS = {
    subject: { worker: '근로자', supervisor: '관리감독자', contractor: '특수형태근로종사자' },
    employment: { regular: '상용·1주 초과 기간제', daily: '일용·1주 이하 기간제' },
    nature: { regular: '상시 작업', short: '단기간·간헐적 작업' },
    kind: { general: '제1~38호 일반 작업', tower: '제39호 타워크레인 신호 작업', radiation: '제33호 방사선 작업' }
  };

  function num(v, d) {
    var x = Number(v);
    return isFinite(x) ? x : d;
  }

  function pad2(v) { return (v < 10 ? '0' : '') + v; }
  function fmtDate(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }

  /* 시간 표기 — 4.5 → "4.5", 4 → "4" */
  function hours(v) {
    var r = Math.round(num(v, 0) * 100) / 100;
    return String(r);
  }

  function parseDate(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s == null ? '' : s).trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var t = new Date(Date.UTC(y, mo - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
    return t;
  }

  /* 월 단위 더하기 — 그 달에 같은 날이 없으면 말일로 맞춘다 (민법 제160조) */
  function addMonths(dateStr, months) {
    var t = parseDate(dateStr);
    if (!t) return '';
    var total = t.getUTCFullYear() * 12 + t.getUTCMonth() + num(months, 0);
    var ny = Math.floor(total / 12);
    var nm = total - ny * 12 + 1;
    var lastDay = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
    return fmtDate(ny, nm, Math.min(t.getUTCDate(), lastDay));
  }

  function addDays(dateStr, days) {
    var t = parseDate(dateStr);
    if (!t) return '';
    t.setUTCDate(t.getUTCDate() + num(days, 0));
    return fmtDate(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }

  function compute(input) {
    var src = input || {};
    var subject = LABELS.subject[src.subject] ? src.subject : 'worker';
    var employment = src.employment === 'daily' ? 'daily' : 'regular';
    var nature = src.nature === 'short' ? 'short' : 'regular';
    var kind = (src.workKind === 'tower' || src.workKind === 'radiation') ? src.workKind : 'general';
    var count = Math.max(1, Math.min(5, Math.round(num(src.workCount, 1))));
    var contractDays = Math.max(0, num(src.contractDays, 0));
    var start = parseDate(src.startDate) ? String(src.startDate) : '';

    var notes = [];
    var basis = [];
    var flags = [];

    /* 계약기간 7일 이하는 일용 기준으로 본다 */
    if (contractDays > 0 && contractDays <= 7) employment = 'daily';
    /* 일용·단기간은 작업 하나를 기준으로 시간을 정한다 */
    if (employment === 'daily' || nature === 'short') count = 1;

    var base, splitAllowed;

    if (employment === 'daily') {
      base = kind === 'tower' ? 8 : 2;
      splitAllowed = false;
      basis.push('시행규칙 별표 4 제1호 라목 — 일용근로자·계약기간 1주일 이하 기간제');
      notes.push('일용근로자·1주 이하 기간제는 교육을 나눌 수 없어 법정 시간 전체를 작업 투입 전에 마쳐야 합니다(별표 4 제1호 라목).');
      if (kind === 'tower') {
        flags.push('타워크레인 신호 일용 8시간');
        notes.push('제39호 타워크레인 신호 작업은 일용근로자도 2시간이 아니라 8시간입니다.');
      }
    } else if (nature === 'short') {
      base = 2;
      splitAllowed = false;
      if (subject === 'supervisor') {
        basis.push('시행규칙 별표 4 제1호의2 라목 — 관리감독자(단기간·간헐적 작업 2시간)');
      } else if (subject === 'contractor') {
        basis.push('시행규칙 별표 4 제3호 나목 — 특수형태근로종사자(단기간·간헐적 작업 2시간)');
      } else {
        basis.push('시행규칙 별표 4 제1호 라목 — 단기간 작업·간헐적 작업');
      }
      notes.push('단기간 작업은 2개월 이내에 끝나는 1회성 작업, 간헐적 작업은 연간 총 작업일수가 60일을 초과하지 않는 작업입니다(안전보건교육규정 제3조의2 제2항 제1호 다목). 2시간은 나눌 수 없어 전부 투입 전에 실시합니다.');
    } else {
      base = count === 1 ? 16 : 8 + 8 * count;
      splitAllowed = true;
      if (subject === 'supervisor') {
        basis.push('시행규칙 별표 4 제1호의2 라목 — 관리감독자');
      } else if (subject === 'contractor') {
        basis.push('시행규칙 별표 4 제3호 나목 — 특수형태근로종사자');
      } else {
        basis.push('시행규칙 별표 4 제1호 라목 — 일용·1주 이하 기간제를 제외한 그 밖의 근로자');
      }
      if (count > 1) {
        flags.push('작업 ' + count + '개 동시 배치');
        notes.push('동시에 맡는 특별교육 대상 작업이 ' + count + '개이면 공통내용 8시간은 한 번만 하고 작업마다 개별 8시간을 더해 총 ' + base + '시간입니다(고용노동부 2025.7.14. 회신). 작업이 나중에 한 개 더 붙으면 그 작업 16시간은 새로 실시해야 합니다.');
      } else {
        notes.push('16시간 가운데 4시간 이상을 최초 작업에 종사하기 전에 실시하고, 나머지 12시간은 작업 시작일부터 3개월 이내에 나누어 실시할 수 있습니다.');
      }
    }

    /* ── 감면 ───────────────────────────────────────────── */
    var total = base;
    var reductions = [];
    if (src.careerReduction) reductions.push('career');
    if (src.smallBizReduction) reductions.push('smallBiz');

    if (reductions.length === 2 && !src.doubleReduction) {
      reductions = ['career'];
      notes.push('경력자 단축과 50인 미만 업종 단축은 기본값에서 겹쳐 적용하지 않고 한 번(50%)만 반영했습니다(보수적). 두 단축을 겹쳐 적용하려면 ‘두 단축 중복 적용’을 체크하세요.');
    }
    for (var i = 0; i < reductions.length; i++) {
      total = total * 0.5;
      if (reductions[i] === 'career') {
        basis.push('시행규칙 제27조 제5항 제2호 — 경력자 50% 단축');
        flags.push('경력자 50% 단축');
        notes.push('경력자 단축은 별표 5 특별교육 대상작업에 6개월 이상 종사한 경험이 있는 근로자가 이직 후 1년 이내에 같은 작업으로 채용되거나, 같은 사업장에서 다른 작업에 배치된 뒤 1년 이내에 같은 작업으로 돌아온 경우에 적용됩니다(제27조 제5항 제2호 가·나목). 경력 증빙을 남겨 두세요.');
      } else {
        basis.push('시행규칙 별표 4 비고 3 — 영 별표 1 제1호 사업·상시 50명 미만 도매·숙박 및 음식점업 50% 단축');
        flags.push('50인 미만 업종 50% 단축');
        notes.push('영 별표 1 제1호 사업과 상시근로자 50명 미만의 도매업·숙박 및 음식점업은 별표 4에서 정한 교육시간의 2분의 1 이상을 교육하면 됩니다(별표 4 비고 3).');
      }
    }
    if (reductions.length === 2) {
      flags.push('두 단축 중복 적용(25%)');
      notes.push('두 단축을 겹쳐 적용해 법정 시간의 25%로 계산했습니다. 겹쳐 적용할 수 있는지는 사업장 상황에 따라 관할 고용노동관서 해석을 확인하세요.');
    }

    /* ── 제33호 방사선 : 원자력안전법 신규 직장교육 시간 차감 ── */
    var radHours = Math.max(0, num(src.radHours, 0));
    if (kind === 'radiation' && radHours > 0) {
      var beforeRad = total;
      total = Math.max(0, total - radHours);
      basis.push('시행규칙 제27조 제3항 제3호 — 원자력안전법 시행규칙 제138조 제1항 제2호 방사선작업종사자 신규교육 중 직장교육');
      flags.push('방사선 직장교육 ' + hours(radHours) + '시간 차감');
      notes.push('원자력안전법에 따른 방사선작업종사자 신규교육 중 직장교육 ' + hours(radHours) + '시간을 빼고 ' + hours(total) + '시간으로 계산했습니다.' + (radHours > beforeRad ? ' 입력한 시간이 법정 시간보다 많아 0시간이 되었으니, 남은 교육내용(별표 5 제33호)은 별도로 확인하세요.' : ''));
    }

    /* ── 면제 ───────────────────────────────────────────── */
    var exemption = '';
    if (src.sameContractor) exemption = 'contractor';
    else if (src.dailyReentry && employment === 'daily') exemption = 'reentry';

    if (src.dailyReentry && employment !== 'daily') {
      notes.push('일용근로자 1주일 면제(별표 4 제1호 비고 2)는 일용근로자·1주 이하 기간제에만 적용됩니다. 지금 조건에는 반영하지 않았습니다.');
    }

    if (exemption === 'contractor') {
      total = 0;
      basis.push('시행규칙 제27조 제5항 제3호 — 같은 도급인 사업장 내 동일 업무');
      flags.push('면제(도급인 사업장)');
      notes.push('채용 시 교육이나 특별교육을 이수한 근로자가 같은 도급인의 사업장 안에서 이전에 하던 업무와 같은 업무에 종사하면 특별교육이 면제됩니다. 소속 사업장이 바뀌어도 마찬가지이며, 이전 이수 기록(교육일시·장소·내용·강사·이수자 명단)을 갖춰 두어야 면제를 입증할 수 있습니다.');
    } else if (exemption === 'reentry') {
      total = 0;
      basis.push('시행규칙 별표 4 제1호 비고 2 — 일용근로자 1주일 이내 재종사');
      flags.push('면제(일용 1주 이내 재종사)');
      notes.push('일용근로자가 특별교육을 받은 날 이후 1주일 동안 같은 사업장에서 같은 업무에 다시 종사하면 이미 받은 교육으로 갈음합니다(별표 4 제1호 비고 2).');
    }

    /* ── 투입 전 / 3개월 잔여 ───────────────────────────── */
    var pre = 0, remain = 0, proportional = 0;
    if (total > 0) {
      if (splitAllowed) {
        proportional = total / 4;
        pre = Math.ceil(Math.min(total, Math.max(4, proportional)));
        remain = Math.round((total - pre) * 100) / 100;
      } else {
        pre = total;
        remain = 0;
      }
    }

    if (total > 0 && splitAllowed && Math.abs(pre - proportional) > 0.001) {
      notes.push('투입 전 최소 시간은 법정 1/4인 ' + hours(proportional) + '시간이지만, 시간을 줄인 뒤에도 최소 4시간은 확보하도록 잡아 ' + hours(pre) + '시간으로 계산했습니다(보수적 기준). 1/4 비례해석으로는 투입 전 ' + hours(proportional) + '시간 + 3개월 내 ' + hours(total - proportional) + '시간입니다.');
    }

    var deadline = '', recommended = '';
    if (total > 0 && splitAllowed && remain > 0 && start) {
      deadline = addMonths(start, 3);
      recommended = addDays(deadline, -7);
      notes.push('나머지 ' + hours(remain) + '시간은 작업 시작일(' + start + ')부터 3개월인 ' + deadline + '까지 나누어 실시할 수 있습니다(민법 제157조 초일 불산입·제160조 역에 의한 계산). 마감 1주 전인 ' + recommended + '까지 마치는 일정을 권장합니다.');
    }

    /* ── 교육형태 (3분의 2) ─────────────────────────────── */
    var inPersonMin = total > 0 ? Math.ceil(total * 2 / 3) : 0;
    var remoteMax = total > 0 ? Math.round((total - inPersonMin) * 100) / 100 : 0;
    if (total > 0) {
      basis.push('안전보건교육규정 제3조의2 제2항 제3호 — 집체·현장·비대면 실시간 3분의 2 이상');
      notes.push('총 ' + hours(total) + '시간 가운데 ' + hours(inPersonMin) + '시간 이상(3분의 2)은 집체교육·현장교육·비대면 실시간교육으로 해야 하고, 인터넷 원격교육은 ' + hours(remoteMax) + '시간(3분의 1)까지만 쓸 수 있습니다(안전보건교육규정 제3조의2 제2항 제3호).');
      notes.push('특별교육을 실시하면 그 근로자에 대한 채용 시 교육(8시간)과 작업내용 변경 시 교육(2시간)은 실시한 것으로 봅니다(시행규칙 제26조 제1항). 정기교육은 따로 해야 하고, 교육내용은 별표 5 제1호 라목의 개별 교육내용을 모두 담아야 합니다.');
      basis.push('시행규칙 제26조 제1항 — 채용 시 교육·작업내용 변경 시 교육 간주');
    }

    return {
      labels: {
        subject: LABELS.subject[subject],
        employment: LABELS.employment[employment],
        nature: LABELS.nature[nature],
        kind: LABELS.kind[kind]
      },
      inputs: {
        subject: subject, employment: employment, nature: nature,
        workKind: kind, workCount: count, contractDays: contractDays,
        radHours: kind === 'radiation' ? radHours : 0, startDate: start
      },
      baseHours: base,
      totalHours: total,
      preHours: pre,
      remainHours: remain,
      proportionalPre: proportional,
      splitAllowed: splitAllowed,
      deadline: deadline,
      recommendedBy: recommended,
      inPersonMin: inPersonMin,
      remoteMax: remoteMax,
      exemption: exemption,
      exempted: !!exemption,
      flags: flags,
      basis: basis,
      notes: notes
    };
  }

  return {
    compute: compute,
    addMonths: addMonths,
    addDays: addDays,
    parseDate: parseDate,
    hours: hours,
    LABELS: LABELS
  };
});
