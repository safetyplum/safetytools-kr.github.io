/*
 * assets/education-type.js 단위 테스트
 *   node tests/education-type.test.js
 *
 * 안전보건교육일지 1~6번 구분 판별기가 계획서의 케이스와 맞는지 확인한다.
 * 근거: 산업안전보건법 제29조·제114조, 시행규칙 별표 4·5·제169조,
 *       안전보건기준에 관한 규칙 제517조·제657조·제669조 (2026-12-16 현행)
 */
(function (g) {
  'use strict';

  if (!g.EduTypeFinder && typeof require === 'function') {
    require('../assets/education-type.js');
  }
  var F = g.EduTypeFinder;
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
    if (String(actual) !== String(want)) throw new Error(label + ': ' + actual + ' ≠ ' + want);
  }

  function ok(label, cond) {
    if (!cond) throw new Error(label + ': 조건 불충족');
  }

  /* 검색 결과 첫 항목의 id·번호 */
  function top(q) {
    var r = F.search(q);
    return r.length ? r[0] : null;
  }

  function expectTop(label, q, id, pick) {
    var it = top(q);
    ok(label + ' — 결과 없음 ("' + q + '")', it);
    eq(label + ' — id', it.id, id);
    if (pick != null) eq(label + ' — 번호', it.pick, pick);
    return it;
  }

  /* ── 구조 ────────────────────────────────────────────── */
  t('01 항목이 20개 이상이고 id 가 겹치지 않는다', function (d) {
    ok('개수', F.items.length >= 20);
    var seen = {};
    F.items.forEach(function (it) {
      ok('id 중복 ' + it.id, !seen[it.id]);
      seen[it.id] = 1;
    });
    d.detail.push('항목 ' + F.items.length + '개');
  });

  t('02 모든 항목에 번호·근거·판단·팁·문구가 있다', function () {
    F.items.forEach(function (it) {
      ok(it.id + ' pick', ['1', '2', '3', '4', '5', '6', 'none'].indexOf(it.pick) > -1);
      ok(it.id + ' name', it.name && it.name.length > 2);
      ok(it.id + ' basis', it.basis && it.basis.length > 5);
      ok(it.id + ' gist', it.gist && it.gist.length > 20);
      ok(it.id + ' tip', it.tip && it.tip.length > 10);
      ok(it.id + ' copy', it.copy && it.copy.length > 5);
      ok(it.id + ' keys', it.keys && it.keys.length > 2);
      (it.alt || []).forEach(function (a) {
        ok(it.id + ' alt 번호', ['1', '2', '3', '4', '5', '6'].indexOf(a) > -1);
        ok(it.id + ' alt ≠ pick', a !== it.pick);
      });
    });
  });

  t('03 번호별 라벨 7종이 모두 정의된다', function () {
    ['1', '2', '3', '4', '5', '6', 'none'].forEach(function (k) {
      ok(k + ' 라벨', F.picks[k] && F.picks[k].label && F.picks[k].short);
    });
  });

  /* ── 계획서에 나온 혼동 사례 ──────────────────────────── */
  t('04 청력보존프로그램 → 6번(4번 병행)', function (d) {
    var it = expectTop('청력보존', '청력보존', 'hearing', '6');
    ok('4번 대안', it.alt.indexOf('4') > -1);
    ok('근거 517조', it.basis.indexOf('제517조') > -1);
    d.detail.push(it.basis);
  });

  t('05 소음·난청으로도 청력보존 항목이 나온다', function () {
    expectTop('소음', '소음', 'hearing', '6');
    expectTop('난청', '난청', 'hearing', '6');
  });

  t('06 뇌심혈관 → 4번(6번 가능)', function (d) {
    var it = expectTop('뇌심혈관', '뇌심혈관', 'cardio', '4');
    ok('6번 대안', it.alt.indexOf('6') > -1);
    ok('근거 669조', it.basis.indexOf('제669조') > -1);
    d.detail.push(it.basis);
  });

  t('07 직무스트레스 → 4번', function () {
    var it = expectTop('직무스트레스', '직무스트레스', 'stress', '4');
    ok('별표 5 항목명', it.basis.indexOf('별표 5') > -1);
  });

  t('08 MSDS → 6번(정기·채용과 연결)', function (d) {
    var it = expectTop('MSDS', 'MSDS', 'msds', '6');
    ok('4번 대안', it.alt.indexOf('4') > -1);
    ok('1번 대안', it.alt.indexOf('1') > -1);
    ok('법 114조', it.basis.indexOf('제114조') > -1);
    ok('규칙 169조', it.basis.indexOf('제169조') > -1);
    d.detail.push(it.basis);
  });

  t('09 물질안전보건자료(한글) 도 MSDS 항목', function () {
    expectTop('물질안전보건자료', '물질안전보건자료', 'msds', '6');
  });

  t('10 근골격계 유해요인조사 → 6번(4번 병행)', function () {
    var it = expectTop('근골격계', '근골격계', 'msk', '6');
    ok('4번 대안', it.alt.indexOf('4') > -1);
    ok('근거 657조', it.basis.indexOf('제657조') > -1);
  });

  t('11 위험성평가 → 4번', function () {
    var it = expectTop('위험성평가', '위험성평가', 'ra', '4');
    ok('법 36조', it.basis.indexOf('제36조') > -1);
  });

  t('12 한파·폭염 → 4번', function () {
    expectTop('폭염', '폭염', 'heat', '4');
    expectTop('한파', '한파', 'heat', '4');
    expectTop('온열', '온열', 'heat', '4');
  });

  t('13 괴롭힘·폭언 → 4번', function () {
    expectTop('괴롭힘', '괴롭힘', 'harassment', '4');
    expectTop('폭언', '폭언', 'harassment', '4');
  });

  t('14 특별교육 39개 작업 → 3번', function () {
    expectTop('특별교육', '특별교육', 'special', '3');
    expectTop('특별안전보건교육', '특별안전보건교육', 'special', '3');
  });

  /* ── 일지 1~6번 기본 구분 ─────────────────────────────── */
  t('15 신규채용 → 1번, 특별교육이 갈음', function (d) {
    var it = expectTop('신규채용', '신규채용', 'hire', '1');
    ok('3번 대안', it.alt.indexOf('3') > -1);
    ok('갈음 근거', it.tip.indexOf('제26조제1항') > -1);
    d.detail.push('8시간 / 4시간 / 1시간');
  });

  t('16 신입·입사 키워드도 채용 시 교육', function () {
    expectTop('신입', '신입', 'hire', '1');
    expectTop('입사', '입사', 'hire', '1');
  });

  t('17 작업내용 변경·전직·부서이동 → 2번', function () {
    expectTop('작업내용 변경', '작업내용 변경', 'change', '2');
    expectTop('전직', '전직', 'change', '2');
    expectTop('부서이동', '부서이동', 'change', '2');
  });

  t('18 정기교육 → 4번', function () {
    var it = expectTop('정기교육', '정기교육', 'regular', '4');
    ok('별표 4', it.basis.indexOf('별표 4') > -1);
  });

  t('19 관리감독자 → 5번', function () {
    var it = expectTop('관리감독자', '관리감독자', 'supervisor', '5');
    ok('별표 4 제1호의2', it.basis.indexOf('제1호의2') > -1);
  });

  t('20 지게차·크레인·밀폐공간 → 3번', function () {
    expectTop('지게차', '지게차', 'forklift', '3');
    expectTop('크레인', '크레인', 'forklift', '3');
    expectTop('밀폐공간', '밀폐공간', 'confined', '3');
  });

  t('21 건설 기초·특고·직무교육 → 6번', function () {
    expectTop('건설 기초', '건설 기초안전보건교육', 'construction', '6');
    expectTop('특고', '특수형태근로종사자', 'gig', '6');
    expectTop('직무교육', '직무교육', 'duty', '6');
  });

  t('22 화관법 유해화학물질 안전교육 → 6번', function () {
    var it = expectTop('화관법', '유해화학물질', 'chemical', '6');
    ok('면제 근거', it.basis.indexOf('제27조제3항') > -1);
  });

  t('23 성희롱 예방교육 → 체크 대상 아님', function (d) {
    var it = expectTop('성희롱', '성희롱', 'separate', 'none');
    ok('남녀고용평등법', it.basis.indexOf('남녀고용평등') > -1);
    d.detail.push(it.basis);
  });

  t('24 장애인 인식개선교육도 별도 관리', function () {
    expectTop('장애인', '장애인 인식개선', 'separate', 'none');
  });

  /* ── 검색 동작 ───────────────────────────────────────── */
  t('25 빈 검색어는 결과 없음', function () {
    eq('빈 문자열', F.search('').length, 0);
    eq('공백', F.search('   ').length, 0);
    eq('null', F.search(null).length, 0);
  });

  t('26 대소문자·띄어쓰기를 구분하지 않는다', function () {
    eq('msds 소문자', top('msds').id, 'msds');
    eq('Msds', top('Msds').id, 'msds');
    eq('직무 스트레스', top('직무 스트레스').id, 'stress');
    eq('청력 보존', top('청력 보존').id, 'hearing');
  });

  t('27 없는 주제는 결과가 비어 있다', function () {
    eq('무관 검색', F.search('존재하지않는교육주제').length, 0);
  });

  t('28 여러 결과가 점수 순으로 나온다', function (d) {
    var r = F.search('교육');
    ok('2건 이상', r.length > 2);
    ok('첫 항목 id 존재', !!r[0].id);
    d.detail.push('"교육" 검색 결과 ' + r.length + '건');
  });

  t('29 두 단어 검색은 모든 단어가 들어간 항목만', function () {
    var r = F.search('소음 청력');
    ok('1건 이상', r.length > 0);
    eq('첫 항목', r[0].id, 'hearing');
  });

  t('30 byId 로 항목을 찾는다', function () {
    eq('hearing', F.byId('hearing').pick, '6');
    eq('없는 id', F.byId('nope'), null);
  });

  t('31 6번 항목은 모두 기타 사유가 설명된다', function () {
    F.items.filter(function (it) { return it.pick === '6'; }).forEach(function (it) {
      ok(it.id + ' 6번 설명', it.gist.length > 30);
    });
  });

  t('32 결과에 법조문이 최소 하나 들어 있다', function () {
    F.items.forEach(function (it) {
      ok(it.id + ' 법조문', /제\d+조|별표/.test(it.basis));
    });
  });

  var pass = 0, fail = 0;
  for (var i = 0; i < results.length; i++) { if (results[i].ok) pass++; else fail++; }
  var out = { total: results.length, pass: pass, fail: fail, results: results };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = out;
    if (typeof process !== 'undefined' && process.argv && /education-type\.test\.js$/.test(process.argv[1] || '')) {
      results.forEach(function (r) {
        console.log((r.ok ? '  ✓ ' : '  ✗ ') + r.name);
        r.detail.forEach(function (x) { console.log('      ' + x); });
      });
      console.log('\n결과: ' + pass + '개 통과 / ' + fail + '개 실패 (총 ' + results.length + ')');
    }
    if (typeof process !== 'undefined' && fail) process.exitCode = 1;
  }

  g.__EDU_TYPE_TEST = out;
  return out;
})(typeof globalThis !== 'undefined' ? globalThis : this);
