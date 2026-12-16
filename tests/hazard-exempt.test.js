/*
 * assets/hazard-exempt.js + assets/hazard-data.js 단위 테스트
 *   node tests/hazard-exempt.test.js        (Node)
 *   python3 work/hazard-exempt/run-tests.py (Chromium 하네스)
 *
 * 214종 전부에 제외 기준 메타데이터(mg·sp·spn·pm·mx·mxu)가 빠짐없이 들어 있는지,
 * 특별관리물질·허가대상 분류가 법령(별표 12·시행령 제88조·별표 21 마목)과 맞는지 확인한다.
 */
(function (g) {
  'use strict';

  if (!g.HazardExempt && typeof require === 'function') require('../assets/hazard-exempt.js');
  if (!g.HAZARD_DATA && typeof require === 'function') require('../assets/hazard-data.js');

  var H = g.HazardExempt, D = g.HAZARD_DATA, LIST = (D && D.list) || [];
  var results = [];

  function t(name, fn) {
    var d = { name: name, ok: true, detail: [] };
    try { fn(d); } catch (e) { d.ok = false; d.detail.push('EXCEPTION ' + (e && e.message ? e.message : e)); }
    results.push(d);
  }
  function eq(label, actual, want) {
    if (String(actual) !== String(want)) throw new Error(label + ': ' + actual + ' ≠ ' + want);
  }
  function ok(label, cond) { if (!cond) throw new Error(label + ': 조건 불충족'); }
  function byName(k) {
    for (var i = 0; i < LIST.length; i++) if (LIST[i].k === k) return LIST[i];
    throw new Error('없는 물질: ' + k);
  }
  function count(fn) { var n = 0; for (var i = 0; i < LIST.length; i++) if (fn(LIST[i])) n++; return n; }

  var FIELDS = ['k', 'e', 'c', 'g', 'm', 's', 'r', 'n', 'mg', 'sp', 'spn', 'pm', 'mx', 'mxu', 'i'];

  /* ── 데이터 전수 검사 ─────────────────────────────── */
  t('01 214종 전부에 제외 기준 필드가 있다', function () {
    eq('물질 수', LIST.length, 214);
    for (var i = 0; i < LIST.length; i++) {
      var it = LIST[i];
      for (var j = 0; j < FIELDS.length; j++) {
        if (!(FIELDS[j] in it)) throw new Error(it.k + ': ' + FIELDS[j] + ' 누락');
        if (it[FIELDS[j]] === undefined || it[FIELDS[j]] === null) throw new Error(it.k + ': ' + FIELDS[j] + ' undefined/null');
      }
      if ([0, 1].indexOf(it.mg) < 0) throw new Error(it.k + ': mg=' + it.mg);
      if ([0, 1].indexOf(it.sp) < 0) throw new Error(it.k + ': sp=' + it.sp);
      if ([0, 1].indexOf(it.pm) < 0) throw new Error(it.k + ': pm=' + it.pm);
      if (typeof it.spn !== 'string') throw new Error(it.k + ': spn 이 문자열이 아님');
    }
  });

  t('02 함유량 기준은 화학적 인자에만 있고 단위가 구분별로 맞다', function () {
    for (var i = 0; i < LIST.length; i++) {
      var it = LIST[i];
      if (it.g === 'dust' || it.g === 'phys' || it.g === 'night') {
        eq(it.k + ' mx', it.mx, 0); eq(it.k + ' mxu', it.mxu, '');
      } else {
        ok(it.k + ' mx', it.mx > 0);
        eq(it.k + ' mxu', it.mxu, (it.g === 'org' || it.g === 'gas') ? 'v' : 'w');
      }
    }
    eq('함유량 기준 없음', count(function (x) { return x.mx === 0; }), 16);
  });

  t('03 벤조트리클로라이드만 0.5퍼센트 기준이다', function () {
    eq('벤조트리클로라이드', byName('벤조트리클로라이드').mx, 0.5);
    eq('그 밖의 0.5퍼센트', count(function (x) { return x.mx === 0.5; }), 1);
  });

  t('04 특별관리물질 38종·허가대상 13종·제외 불가 49종', function () {
    eq('특별관리물질', count(function (x) { return x.sp === 1; }), 38);
    eq('허가대상', count(function (x) { return x.pm === 1; }), 13);
    eq('측정 제외 불가', count(function (x) { return x.m === 1 && (x.sp || x.pm); }), 49);
  });

  t('05 특별관리물질은 모두 관리대상 유해물질(별표 12)이다', function () {
    for (var i = 0; i < LIST.length; i++) {
      if (LIST[i].sp === 1 && LIST[i].mg !== 1) throw new Error(LIST[i].k + ': sp=1 인데 mg=0');
    }
  });

  t('06 허가대상은 별표 21 제1호 마목 12종과 같다', function () {
    var WANT = ['α-나프틸아민 및 그 염', '디아니시딘 및 그 염', '디클로로벤지딘 및 그 염', '베릴륨 및 그 화합물',
      '벤조트리클로라이드', '비소 및 그 무기화합물', '염화비닐', '콜타르피치 휘발물', '크롬광 가공',
      '크롬산 아연', 'o-톨리딘 및 그 염', '황화니켈류'];
    var perm = LIST.filter(function (x) { return x.g === 'perm'; }).map(function (x) { return x.k; }).sort();
    eq('허가대상 목록', perm.join('|'), WANT.slice().sort().join('|'));
    for (var i = 0; i < WANT.length; i++) eq(WANT[i] + ' pm', byName(WANT[i]).pm, 1);
    eq('마목 외 허가대상(삼산화비소)', byName('삼산화비소').pm, 1);
  });

  t('07 산화에틸렌은 특별관리물질로 잡힌다', function () {
    eq('산화에틸렌 sp', byName('산화에틸렌').sp, 1);
  });

  t('08 단서가 있는 특별관리물질은 단서를 남긴다', function () {
    eq('황산', byName('황산').spn, 'pH 2.0 이하인 강산만 특별관리물질');
    ok('6가크롬', byName('크롬 및 그 무기화합물').spn.indexOf('6가크롬') > -1);
    ok('수은', byName('수은 및 그 화합물').spn.indexOf('아릴화합물') > -1);
  });

  /* ── 판정 ─────────────────────────────────────── */
  t('10 톨루엔: 임시·단시간, 허용소비량 모두 제외 가능', function () {
    var c = H.classify(byName('톨루엔'));
    eq('측정', c.meas, true);
    eq('제외 불가', c.noExempt, false);
    eq('함유량 tone', c.content.tone, 'rule');
    eq('함유량 tag', c.content.tag, '1%↑');
    eq('함유량 단위', c.unit, '용량비율');
    eq('임시·단시간', c.temp.tone, 'ok');
    eq('허용소비량', c.usage.tone, 'ok');
    ok('함유량 근거', c.content.src.indexOf('별표 21 제1호 가목') > -1);
  });

  t('11 벤젠: 특별관리물질이라 제외 불가', function () {
    var c = H.classify(byName('벤젠'));
    eq('noExempt', c.noExempt, true);
    eq('임시·단시간', c.temp.tone, 'no');
    eq('허용소비량', c.usage.tone, 'no');
    ok('고시 근거', c.temp.src.indexOf('고시') > -1);
    ok('단서 근거', c.usage.src.indexOf('421') > -1);
  });

  t('12 염화비닐: 허가대상이라 제외 불가', function () {
    var c = H.classify(byName('염화비닐'));
    eq('noExempt', c.noExempt, true);
    eq('임시·단시간', c.temp.tone, 'no');
    eq('허용소비량', c.usage.tone, 'no');
    eq('중량 단위', c.unit, '중량비율');
    eq('마목 근거', c.content.src, '별표 21 제1호 마목');
  });

  t('12b 삼산화비소는 별표 22만 있는 물질이라 측정 비대상·특검 대상이다', function () {
    var it = byName('삼산화비소');
    eq('m', it.m, 0); eq('s', it.s, 1);
    var c = H.classify(it);
    eq('측정', c.meas, false);
    eq('noExempt', c.noExempt, false);
    eq('근거', c.content.src, '별표 22 제1호 나목');
    eq('허가대상 표시', it.pm, 1);
  });

  t('13 소음: 함유량·임시·허용소비량 제외가 모두 해당 없음', function () {
    var c = H.classify(byName('소음'));
    eq('측정', c.meas, true);
    eq('noExempt', c.noExempt, false);
    eq('함유량', c.content.tone, 'na');
    eq('임시·단시간', c.temp.tone, 'na');
    eq('허용소비량', c.usage.tone, 'na');
    eq('분진 사유 없음', c.dust, null);
  });

  t('14 석면 분진: 분진작업 적용 제외 사유가 따로 있다', function () {
    var c = H.classify(byName('석면 분진'));
    eq('측정', c.meas, true);
    eq('특검', c.spec, true);
    ok('분진 사유', c.dust && c.dust.tone === 'ok');
    ok('605조 근거', c.dust.src.indexOf('605') > -1);
    eq('임시·단시간', c.temp.tone, 'na');
  });

  t('15 가솔린: 별표 22만 있는 물질은 측정 비대상', function () {
    var it = byName('가솔린');
    eq('m', it.m, 0); eq('s', it.s, 1);
    var c = H.classify(it);
    eq('측정', c.meas, false);
    eq('허용소비량', c.usage.tone, 'na');
    eq('quickCheck', H.quickCheck(it, {}).tone, 'na');
  });

  t('16 특수건강진단은 제외 기준 없음을 명시한다', function () {
    var c = H.classify(byName('톨루엔'));
    eq('특검 tone', c.specRule.tone, 'must');
    eq('특검 tag', c.specRule.tag, '제외 기준 없음');
    ok('법 제130조 근거', c.specRule.src.indexOf('제130조') > -1);
    eq('비대상 물질', H.classify(byName('고열')).specRule.tone, 'na');
  });

  /* ── 빠른 체크 ─────────────────────────────────── */
  t('20 빠른 체크: 아무것도 안 고르면 측정 대상', function () {
    eq('톨루엔', H.quickCheck(byName('톨루엔'), {}).label, '측정 대상');
  });

  t('21 빠른 체크: 함유량 미만이면 대상 아님', function () {
    var r = H.quickCheck(byName('톨루엔'), { content: true });
    eq('tone', r.tone, 'out');
    ok('문구', r.label.indexOf('측정 대상 아님') > -1);
    ok('기준 표시', r.note.indexOf('1%') > -1);
  });

  t('22 빠른 체크: 함유량 미만은 제외 불가 물질에도 먼저 적용된다', function () {
    var r = H.quickCheck(byName('벤젠'), { content: true, temp: true });
    eq('tone', r.tone, 'out');
  });

  t('23 빠른 체크: 임시·단시간 또는 허용소비량이면 제외 가능', function () {
    eq('임시', H.quickCheck(byName('톨루엔'), { temp: true }).tone, 'can');
    eq('허용', H.quickCheck(byName('톨루엔'), { usage: true }).tone, 'can');
    var r = H.quickCheck(byName('톨루엔'), { temp: true, usage: true });
    eq('둘 다', r.tone, 'can');
    ok('요건 표시', r.note.indexOf('임시·단시간') > -1 && r.note.indexOf('허용소비량') > -1);
  });

  t('24 빠른 체크: 제외 불가 물질은 조건을 골라도 측정 대상', function () {
    var r = H.quickCheck(byName('벤젠'), { temp: true, usage: true });
    eq('tone', r.tone, 'must');
    ok('이유', r.note.indexOf('특별관리물질') > -1);
    eq('허가대상', H.quickCheck(byName('염화비닐'), { temp: true }).label, '측정 대상 · 제외 불가');
  });

  t('25 빠른 체크: 분진·물리적 인자는 함유량 조건이 없다', function () {
    var r = H.quickCheck(byName('소음'), { content: true, temp: true, usage: true });
    eq('tone', r.tone, 'must');
    eq('label', r.label, '측정 대상');
  });

  t('26 제외 불가로 표시되는 물질은 49종이고 모두 허가대상·특별관리물질이다', function () {
    var n = 0;
    for (var i = 0; i < LIST.length; i++) {
      var c = H.classify(LIST[i]);
      if (c === null) throw new Error(LIST[i].k + ': classify null');
      if (c.noExempt) {
        n++;
        if (!(LIST[i].sp === 1 || LIST[i].pm === 1)) throw new Error(LIST[i].k + ': 근거 없이 제외 불가');
      }
    }
    eq('제외 불가', n, 49);
  });

  t('27 모든 물질의 판정 결과에 빈 값이 없다', function () {
    for (var i = 0; i < LIST.length; i++) {
      var c = H.classify(LIST[i]);
      ['content', 'temp', 'usage', 'specRule'].forEach(function (key) {
        var r = c[key];
        if (!r) throw new Error(LIST[i].k + ': ' + key + ' 없음');
        if (!r.tone || !r.tag || !r.text || typeof r.src !== 'string') throw new Error(LIST[i].k + ': ' + key + ' 필드 누락');
      });
    }
  });

  var pass = 0, fail = 0;
  for (var i = 0; i < results.length; i++) { if (results[i].ok) pass++; else fail++; }
  var out = { total: results.length, pass: pass, fail: fail, results: results };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = out;
    if (typeof process !== 'undefined' && process.argv && /hazard-exempt\.test\.js$/.test(process.argv[1] || '')) {
      results.forEach(function (r) {
        console.log((r.ok ? '  ✓ ' : '  ✗ ') + r.name);
        r.detail.forEach(function (x) { console.log('      ' + x); });
      });
      console.log('\n결과: ' + pass + '개 통과 / ' + fail + '개 실패 (총 ' + results.length + ')');
    }
    if (typeof process !== 'undefined' && fail) process.exitCode = 1;
  }
  g.__HAZARD_EXEMPT_TEST = out;
  g.__HAZARD_EXEMPT_TEST_RESULT = out;
  return out;
})(typeof globalThis !== 'undefined' ? globalThis : this);
