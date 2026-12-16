/*
 * assets/education-type.js 단위 테스트
 *   node tests/education-type.test.js   (또는 python3 work/edu-type-v2/run-tests.py)
 *
 * 교육일지 판별기가 교육 이름을 「법적 교육 구분」으로 답하는지 확인한다.
 *   채용 시 교육 / 작업내용 변경 시 교육 / 특별안전보건교육 / 정기안전보건교육 /
 *   관리감독자 교육 / 기타 교육 / 별도 법정교육(산안법 외)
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

  var CATS = ['hire', 'change', 'special', 'regular', 'supervisor', 'etc', 'separate'];
  var ON_LOG = ['hire', 'change', 'special', 'regular', 'supervisor', 'etc'];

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

  /* 검색 결과 첫 항목의 id·구분 */
  function top(q) {
    var r = F.search(q);
    return r.length ? r[0] : null;
  }

  function expectTop(label, q, id, pick) {
    var it = top(q);
    ok(label + ' — 결과 없음 ("' + q + '")', it);
    eq(label + ' — id', it.id, id);
    if (pick != null) eq(label + ' — 구분', it.pick, pick);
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

  t('02 모든 항목에 구분·근거·한 줄 판정·판단·팁·문구가 있다', function () {
    F.items.forEach(function (it) {
      ok(it.id + ' pick', CATS.indexOf(it.pick) > -1);
      ok(it.id + ' name', it.name && it.name.length > 2);
      ok(it.id + ' why', it.why && it.why.length > 5 && it.why.length <= 40);
      ok(it.id + ' basis', it.basis && it.basis.length > 5);
      ok(it.id + ' gist', it.gist && it.gist.length > 20);
      ok(it.id + ' tip', it.tip && it.tip.length > 10);
      ok(it.id + ' copy', it.copy && it.copy.length > 5);
      ok(it.id + ' keys', it.keys && it.keys.length > 2);
      (it.alt || []).forEach(function (a) {
        ok(it.id + ' alt 구분', ON_LOG.indexOf(a) > -1);
        ok(it.id + ' alt ≠ pick', a !== it.pick);
      });
    });
  });

  t('03 교육 구분 7종이 모두 정의된다', function () {
    eq('구분 개수', Object.keys(F.picks).length, CATS.length);
    CATS.forEach(function (k) {
      ok(k + ' 라벨', F.picks[k] && F.picks[k].label && F.picks[k].short);
      ok(k + ' 설명', F.picks[k].sub);
    });
    eq('기타 교육 라벨', F.picks.etc.label, '기타 교육');
    eq('별도 법정교육 라벨', F.picks.separate.short, '별도 법정교육(산안법 외)');
  });

  t('04 화면 문구에 1~6번 번호 프레임이 남아 있지 않다', function (d) {
    var re = /[1-6]번/;
    F.items.forEach(function (it) {
      ok(it.id + ' name', !re.test(it.name));
      ok(it.id + ' why', !re.test(it.why));
      ok(it.id + ' gist', !re.test(it.gist));
      ok(it.id + ' tip', !re.test(it.tip));
      ok(it.id + ' copy', !re.test(it.copy));
    });
    Object.keys(F.picks).forEach(function (k) {
      ok(k + ' 라벨', !re.test(F.picks[k].label) && !re.test(F.picks[k].short));
    });
    d.detail.push('번호 프레임 없음');
  });

  /* ── 자주 헷갈리는 교육 ───────────────────────────────── */
  t('05 청력보존프로그램 → 기타 교육(정기 병행)', function (d) {
    var it = expectTop('청력보존', '청력보존', 'hearing', 'etc');
    ok('정기교육 대안', it.alt.indexOf('regular') > -1);
    ok('근거 517조', it.basis.indexOf('제517조') > -1);
    d.detail.push(it.basis);
  });

  t('06 소음·난청으로도 청력보존 항목이 나온다', function () {
    expectTop('소음', '소음', 'hearing', 'etc');
    expectTop('난청', '난청', 'hearing', 'etc');
  });

  t('07 뇌심혈관 → 정기안전보건교육(기타 가능)', function (d) {
    var it = expectTop('뇌심혈관', '뇌심혈관', 'cardio', 'regular');
    ok('기타 대안', it.alt.indexOf('etc') > -1);
    ok('근거 669조', it.basis.indexOf('제669조') > -1);
    d.detail.push(it.basis);
  });

  t('08 직무스트레스 → 정기안전보건교육', function () {
    var it = expectTop('직무스트레스', '직무스트레스', 'stress', 'regular');
    ok('별표 5 항목명', it.basis.indexOf('별표 5') > -1);
  });

  t('09 MSDS → 기타 교육(정기·채용과 연결)', function (d) {
    var it = expectTop('MSDS', 'MSDS', 'msds', 'etc');
    ok('정기 대안', it.alt.indexOf('regular') > -1);
    ok('채용 대안', it.alt.indexOf('hire') > -1);
    ok('법 114조', it.basis.indexOf('제114조') > -1);
    ok('규칙 169조', it.basis.indexOf('제169조') > -1);
    d.detail.push(it.basis);
  });

  t('10 물질안전보건자료(한글) 도 MSDS 항목', function () {
    expectTop('물질안전보건자료', '물질안전보건자료', 'msds', 'etc');
  });

  t('11 근골격계 유해요인조사 → 기타 교육(정기 병행)', function () {
    var it = expectTop('근골격계', '근골격계', 'msk', 'etc');
    ok('정기 대안', it.alt.indexOf('regular') > -1);
    ok('근거 657조', it.basis.indexOf('제657조') > -1);
  });

  t('12 위험성평가 → 정기안전보건교육', function () {
    var it = expectTop('위험성평가', '위험성평가', 'ra', 'regular');
    ok('법 36조', it.basis.indexOf('제36조') > -1);
  });

  t('13 한파·폭염 → 정기안전보건교육', function () {
    expectTop('폭염', '폭염', 'heat', 'regular');
    expectTop('한파', '한파', 'heat', 'regular');
    expectTop('온열', '온열', 'heat', 'regular');
  });

  t('14 괴롭힘·폭언 → 정기안전보건교육', function () {
    expectTop('괴롭힘', '괴롭힘', 'harassment', 'regular');
    expectTop('폭언', '폭언', 'harassment', 'regular');
  });

  t('15 특별교육 39개 작업 → 특별안전보건교육', function () {
    expectTop('특별교육', '특별교육', 'special', 'special');
    expectTop('특별안전보건교육', '특별안전보건교육', 'special', 'special');
  });

  /* ── 구분별 기본 판정 ─────────────────────────────────── */
  t('16 신규 채용 → 채용 시 교육, 특별교육이 갈음', function (d) {
    var it = expectTop('신규채용', '신규채용', 'hire', 'hire');
    ok('특별교육 대안', it.alt.indexOf('special') > -1);
    ok('갈음 근거', it.tip.indexOf('제26조제1항') > -1);
    d.detail.push('8시간 / 4시간 / 1시간');
  });

  t('17 신입·입사 키워드도 채용 시 교육', function () {
    expectTop('신입', '신입', 'hire', 'hire');
    expectTop('입사', '입사', 'hire', 'hire');
  });

  t('18 작업내용 변경·전직·부서이동 → 작업내용 변경 시 교육', function () {
    expectTop('작업내용 변경', '작업내용 변경', 'change', 'change');
    expectTop('전직', '전직', 'change', 'change');
    expectTop('부서이동', '부서이동', 'change', 'change');
  });

  t('19 정기교육 → 정기안전보건교육', function () {
    var it = expectTop('정기교육', '정기교육', 'regular', 'regular');
    ok('별표 4', it.basis.indexOf('별표 4') > -1);
  });

  t('20 관리감독자 → 관리감독자 교육', function () {
    var it = expectTop('관리감독자', '관리감독자', 'supervisor', 'supervisor');
    ok('별표 4 제1호의2', it.basis.indexOf('제1호의2') > -1);
  });

  t('21 지게차·크레인·밀폐공간 → 특별안전보건교육', function () {
    expectTop('지게차', '지게차', 'forklift', 'special');
    expectTop('크레인', '크레인', 'forklift', 'special');
    expectTop('밀폐공간', '밀폐공간', 'confined', 'special');
  });

  t('22 건설 기초·특고·직무교육 → 기타 교육', function () {
    expectTop('건설 기초', '건설 기초안전보건교육', 'construction', 'etc');
    expectTop('특고', '특수형태근로종사자', 'gig', 'etc');
    expectTop('직무교육', '직무교육', 'duty', 'etc');
  });

  t('23 화관법 유해화학물질 안전교육 → 기타 교육', function () {
    var it = expectTop('화관법', '유해화학물질', 'chemical', 'etc');
    ok('면제 근거', it.basis.indexOf('제27조제3항') > -1);
  });

  t('24 성희롱 예방교육 → 일지에 적지 않음(별도 법정교육)', function (d) {
    var it = expectTop('성희롱', '성희롱', 'separate', 'separate');
    ok('남녀고용평등법', it.basis.indexOf('남녀고용평등') > -1);
    d.detail.push(it.basis);
  });

  t('25 장애인 인식개선교육도 별도 관리', function () {
    expectTop('장애인', '장애인 인식개선', 'separate', 'separate');
  });

  /* ── 검색 동작 ───────────────────────────────────────── */
  t('26 빈 검색어는 결과 없음', function () {
    eq('빈 문자열', F.search('').length, 0);
    eq('공백', F.search('   ').length, 0);
    eq('null', F.search(null).length, 0);
  });

  t('27 대소문자·띄어쓰기를 구분하지 않는다', function () {
    eq('msds 소문자', top('msds').id, 'msds');
    eq('Msds', top('Msds').id, 'msds');
    eq('직무 스트레스', top('직무 스트레스').id, 'stress');
    eq('청력 보존', top('청력 보존').id, 'hearing');
  });

  t('28 없는 주제는 결과가 비어 있다', function () {
    eq('무관 검색', F.search('존재하지않는교육주제').length, 0);
  });

  t('29 여러 결과가 점수 순으로 나온다', function (d) {
    var r = F.search('교육');
    ok('2건 이상', r.length > 2);
    ok('첫 항목 id 존재', !!r[0].id);
    d.detail.push('"교육" 검색 결과 ' + r.length + '건');
  });

  t('30 두 단어 검색은 모든 단어가 들어간 항목만', function () {
    var r = F.search('소음 청력');
    ok('1건 이상', r.length > 0);
    eq('첫 항목', r[0].id, 'hearing');
  });

  t('31 byId 로 항목을 찾는다', function () {
    eq('hearing', F.byId('hearing').pick, 'etc');
    eq('없는 id', F.byId('nope'), null);
  });

  t('32 기타 교육 항목은 이유가 설명된다', function () {
    F.items.filter(function (it) { return it.pick === 'etc'; }).forEach(function (it) {
      ok(it.id + ' 기타 사유', it.gist.length > 30);
    });
  });

  t('33 결과에 법조문이 최소 하나 들어 있다', function () {
    F.items.forEach(function (it) {
      ok(it.id + ' 법조문', /제\d+조|별표/.test(it.basis));
    });
  });

  t('34 일지에 적는 구분은 6종, 별도 법정교육은 분리된다', function (d) {
    var counts = {};
    F.items.forEach(function (it) { counts[it.pick] = (counts[it.pick] || 0) + 1; });
    ON_LOG.forEach(function (k) { ok(k + ' 항목 있음', counts[k] > 0); });
    eq('별도 법정교육 항목 수', counts.separate, 1);
    d.detail.push(JSON.stringify(counts));
  });

  /* ── 화면(HTML) 동작 ────────────────────────────────── */
  t('35 검색 전에는 기본 결과 카드 3개를 그리지 않는다', function (d) {
    var html = g.__EDU_HTML || null;
    if (!html && typeof require === 'function') {
      html = require('fs').readFileSync(require('path').join(__dirname, '..', 'education-type.html'), 'utf8');
    }
    if (!html) { d.detail.push('HTML 미제공 — 검사 생략'); return; }

    ok('renderDefault 제거', html.indexOf('renderDefault') === -1);
    ok('자주 찾는 교육 안내 제거', html.indexOf('자주 찾는 교육</b>입니다') === -1);
    ok('POPULAR 목록 제거', html.indexOf('POPULAR') === -1);
    ok('renderEmpty 정의', /function renderEmpty\(\)/.test(html));
    ok('초기 호출이 renderEmpty', /renderEmpty\(\);\s*\n/.test(html));

    var shell = html.match(/<div id="edu-result"[^>]*>([\s\S]*?)<\/div>/);
    ok('edu-result 컨테이너', shell);
    ok('초기 결과 비어 있음', shell[1].trim() === '');
    d.detail.push('기본 노출 카드 없음 — 칩·검색어 입력 시에만 렌더');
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
