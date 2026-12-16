/*!
 * 세이프티툴즈 — 작업환경측정 제외 기준 · 특수건강진단 원칙 판정
 *
 * 근거(2026-12-08 시행)
 *   시행규칙 제186조제1항 — 측정 대상 작업장과 4가지 제외 사유(허용소비량·임시/단시간·분진작업·노출수준 현저히 낮음)
 *   「작업환경측정 및 정도관리 등에 관한 고시」(고용노동부고시 제2020-44호) 제5조
 *      → 임시·단시간 제외와 주기 완화(연 1회)를 적용하지 않는 물질 = 허가대상 유해물질 + 별표 12 특별관리물질
 *   안전보건규칙 제420조제8호·제9호(임시작업·단시간작업 정의), 제421조(허용소비량 적용 제외와 그 단서)
 *   시행규칙 제201조·별표 22, 법 제130조제1항 — 특수건강진단은 업무 종사 여부로 판단(허용소비량·임시·단시간 예외 없음)
 *
 * 데이터 필드(hazard-data.js): m·s=별표 21·22 수록, mg=관리대상 유해물질(별표 12), sp=특별관리물질,
 *   pm=허가대상 유해물질(시행령 제88조), mx·mxu=혼합물 함유량 기준(퍼센트/용량·중량)
 */
(function (g) {
  'use strict';

  var MOAK = { org: '가목', met: '나목', acid: '다목', gas: '라목', perm: '마목', mwo: '바목' };

  var LAW = {
    measure: '시행규칙 제186조제1항',
    gosi: '고용노동부고시 제2020-44호 제5조',
    r420: '안전보건규칙 제420조제8호·제9호',
    r421: '안전보건규칙 제421조',
    r605: '안전보건규칙 제605조제2호',
    spec: '법 제130조제1항·시행규칙 제201조'
  };

  function unitOf(it) { return it.mxu === 'v' ? '용량비율' : '중량비율'; }
  function pct(n) { return String(n).replace(/\.0+$/, '') + '%'; }

  /* 제외 가능 여부와 그 근거를 물질 단위로 정리한다. */
  function classify(it) {
    if (!it) return null;
    var meas = it.m === 1, spec = it.s === 1;
    var sp = it.sp === 1, pm = it.pm === 1, mg = it.mg === 1;
    var chem = it.mx > 0;
    var unit = unitOf(it);
    var moak = MOAK[it.g] || '';

    /* 1. 함유량 기준 — 별표 21·22 각 목의 혼합물 기준 */
    var content;
    if (chem) {
      var b21 = '별표 21 제1호 ' + moak, b22 = '별표 22 제1호 ' + moak;
      content = {
        tone: 'rule',
        tag: pct(it.mx) + '↑',
        text: '제품에 ' + unit + ' ' + pct(it.mx) + ' 이상 들어 있으면 대상입니다. 그 미만이면 이 항목으로는 측정·특검 대상이 아닙니다(다른 성분·다른 인자는 따로 판정).',
        src: meas ? b21 : b22
      };
    } else {
      content = {
        tone: 'na',
        tag: '기준 없음',
        text: '분진·물리적 인자·야간작업은 함유량 기준이 없어 노출되는 근로자가 있으면 그대로 대상입니다.',
        src: '별표 21 제2호·제3호, 별표 22 제2호·제3호'
      };
    }

    /* 2. 임시작업·단시간작업 */
    var temp;
    if (!chem) {
      temp = {
        tone: 'na',
        tag: '해당 없음',
        text: '임시·단시간 제외는 관리대상 유해물질 취급 작업을 전제로 한 규정이라 이 인자에는 적용되지 않습니다. 측정 대상입니다.',
        src: LAW.r420
      };
    } else if (sp || pm) {
      temp = {
        tone: 'no',
        tag: '제외 불가',
        text: (pm ? '허가대상 유해물질' : '') + (pm && sp ? '·' : '') + (sp ? '특별관리물질' : '') +
          '은 임시작업(월 24시간 미만)·단시간작업(1일 1시간 미만)이라도 측정해야 합니다.',
        src: LAW.gosi
      };
    } else {
      temp = {
        tone: 'ok',
        tag: '제외 가능',
        text: '임시작업(월 24시간 미만)·단시간작업(1일 1시간 미만)이면 측정을 하지 않을 수 있습니다. 다만 월 10~24시간 작업이 매월 반복되거나 1일 1시간 미만이 매일 반복되면 대상입니다.',
        src: LAW.measure + ' 제2호, ' + LAW.r420
      };
    }

    /* 3. 허용소비량 */
    var usage;
    if (!meas) {
      usage = { tone: 'na', tag: '비대상', text: '작업환경측정 대상이 아니어서 허용소비량을 따질 필요가 없습니다.', src: '' };
    } else if (sp) {
      usage = {
        tone: 'no',
        tag: '제외 불가',
        text: '특별관리물질 취급 장소는 허용소비량 이하라도 규제가 그대로 적용되어 측정 대상입니다.',
        src: LAW.r421 + ' 단서'
      };
    } else if (pm) {
      usage = {
        tone: 'no',
        tag: '제외 불가',
        text: '허가대상 유해물질은 허용소비량에 따른 측정 제외 대상으로 보지 않습니다.',
        src: LAW.measure + ' 제1호(관리대상 유해물질), 시행령 제88조'
      };
    } else if (mg) {
      usage = {
        tone: 'ok',
        tag: '제외 가능',
        text: '작업시간 1시간당 소비량이 허용소비량(작업장 공기부피 ÷ 15 g) 이하이면 그 물질 측정을 하지 않을 수 있습니다. 유기화합물 취급 특별장소·지하실·환기가 불충분한 실내작업장은 제외됩니다.',
        src: LAW.measure + ' 제1호, ' + LAW.r421 + ' 단서'
      };
    } else {
      usage = {
        tone: 'na',
        tag: '해당 없음',
        text: '별표 12 관리대상 유해물질이 아니어서 허용소비량 규정이 적용되지 않습니다. 측정 대상입니다.',
        src: LAW.measure + ' 제1호'
      };
    }

    /* 4. 분진작업 적용 제외 — 분진에만 있는 사유 */
    var dust = null;
    if (it.g === 'dust') {
      dust = {
        tone: 'ok',
        tag: '제외 가능',
        text: '습기가 있는 상태로 취급하거나 살수·주유설비를 갖추고 분진이 흩날리지 않게 작업하는 등 안전보건규칙 제605조제2호의 적용 제외 작업장이면 분진 측정을 하지 않을 수 있습니다.',
        src: LAW.measure + ' 제3호, ' + LAW.r605
      };
    }

    /* 5. 특수건강진단 — 제외 기준 자체가 없다 */
    var specRule = spec ? {
      tone: 'must',
      tag: '제외 기준 없음',
      text: '별표 22 유해인자에 노출되는 업무에 종사하면 취급·노출 시 원칙적으로 대상입니다. 허용소비량·임시·단시간·노출수준 현저히 낮음 같은 예외가 없습니다.' +
        (chem ? ' 함유량 기준(' + unit + ' ' + pct(it.mx) + '↑)은 제품 함유량을 가릴 때만 씁니다.' : ''),
      src: LAW.spec + ', 별표 23'
    } : {
      tone: 'na',
      tag: '비대상',
      text: '별표 22의 특수건강진단 대상 유해인자에 들지 않습니다.',
      src: LAW.spec
    };

    return {
      meas: meas, spec: spec, sp: sp, pm: pm, mg: mg, chem: chem,
      unit: unit, moak: moak,
      noExempt: meas && (sp || pm),
      content: content, temp: temp, usage: usage, dust: dust, specRule: specRule
    };
  }

  /* 빠른 체크 — 사용자가 고른 조건으로 결론을 낸다. */
  function quickCheck(it, sel) {
    var c = classify(it);
    sel = sel || {};
    /* 제외 사유가 실제로 적용되는 조건만 인정한다(분진·물리적 인자의 임시·단시간 등은 해당 없음) */
    var useTemp = !!sel.temp && c.temp.tone === 'ok';
    var useUsage = !!sel.usage && c.usage.tone === 'ok';
    var useContent = !!sel.content && c.chem;
    if (!c.meas) {
      return { tone: 'na', label: '작업환경측정 비대상', note: '별표 21의 측정 대상 유해인자가 아닙니다.' };
    }
    if (useContent) {
      return {
        tone: 'out',
        label: '측정 대상 아님 (함유량 기준 미만)',
        note: c.unit + ' ' + pct(it.mx) + ' 미만이면 이 항목으로는 대상이 아닙니다. 다른 성분·다른 인자는 따로 판정하세요.'
      };
    }
    if (c.noExempt) {
      var who = (c.pm ? '허가대상 유해물질' : '') + (c.pm && c.sp ? '·' : '') + (c.sp ? '특별관리물질' : '');
      return {
        tone: 'must',
        label: '측정 대상 · 제외 불가',
        note: who + '은 임시·단시간·허용소비량 제외가 적용되지 않습니다.'
      };
    }
    if (useTemp || useUsage) {
      var parts = [];
      if (useTemp) parts.push('임시·단시간');
      if (useUsage) parts.push('허용소비량 이하');
      return {
        tone: 'can',
        label: '측정 제외 가능 (요건 충족 시)',
        note: parts.join(' + ') + ' 요건에 해당하면 그 물질 측정을 하지 않을 수 있습니다.'
      };
    }
    return {
      tone: 'must',
      label: '측정 대상',
      note: '임시·단시간이거나 허용소비량 이하일 때만 제외를 검토할 수 있습니다.'
    };
  }

  var API = { LAW: LAW, classify: classify, quickCheck: quickCheck };
  g.HazardExempt = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
