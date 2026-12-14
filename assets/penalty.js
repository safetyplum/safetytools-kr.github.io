/* SafetyTools 과태료·벌금 계산기
   근거: 산업안전보건법(법률 제21534호, 시행 2026. 12. 8.) 제167조~제175조,
         같은 법 시행령 [별표 35] 과태료의 부과기준 <개정 2026. 12. 7.>
   금액 단위: 만원 */
(function () {
  'use strict';

  /* ---------------- 과태료 개별기준 (시행령 별표 35 제4호) ---------------- */
  var ITEMS = [
    /* 교육 */
    {
      id: 'edu_regular_worker', cat: '교육', name: '정기안전보건교육 미실시 — 근로자',
      per: 'person', unitLabel: '명', a: [10, 20, 50], cap: 500,
      src: '법 제29조제1항 · 시행령 별표 35 파목 1)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '매 반기 12시간 이상, 사무·판매직 6시간 이상'
    },
    {
      id: 'edu_regular_supervisor', cat: '교육', name: '정기안전보건교육 미실시 — 관리감독자',
      per: 'person', unitLabel: '명', a: [50, 250, 500], cap: 500,
      src: '법 제29조제1항 · 시행령 별표 35 파목 2)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '연간 16시간 이상'
    },
    {
      id: 'edu_hire', cat: '교육', name: '채용 시·작업내용 변경 시 교육 미실시',
      per: 'person', unitLabel: '명', a: [10, 20, 50], cap: 500,
      src: '법 제29조제2항 · 시행령 별표 35 하목',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '채용 시 8시간 이상, 작업내용 변경 시 2시간 이상(일용·단시간은 1시간)'
    },
    {
      id: 'edu_special', cat: '교육', name: '특별안전보건교육 미실시 (39개 작업)',
      per: 'person', unitLabel: '명', a: [50, 100, 150], cap: 3000,
      src: '법 제29조제3항 · 시행령 별표 35 거목',
      basis: '법 제175조제2항제1호 (3,000만원 이하)',
      memo: '유해·위험작업 배치 전 16시간 이상(단기·간헐·일용 2시간, 타워크레인 신호 일용 8시간)'
    },
    {
      id: 'edu_construction_daily', cat: '교육', name: '건설 일용근로자 기초안전보건교육 미이수',
      per: 'person', unitLabel: '명', a: [10, 20, 50], cap: 500,
      src: '법 제31조제1항 · 시행령 별표 35 너목',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '건설업 일용근로자 채용 시 1시간 이상'
    },
    {
      id: 'edu_temp_worker', cat: '교육', name: '특수형태근로종사자 유해·위험작업 교육 미실시',
      per: 'person', unitLabel: '명', a: [50, 100, 150], cap: 500,
      src: '법 제77조제2항 · 시행령 별표 35 그목 2)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '특수형태근로종사자에게 유해·위험작업을 하는 경우 추가 안전보건교육을 하지 않은 경우(1인당). 최초 노무 제공 시 교육은 10·20·50만원'
    },
    {
      id: 'edu_manager', cat: '교육', name: '안전보건관리책임자 등 직무교육 미이수',
      per: 'person', unitLabel: '명', a: [500, 500, 500], cap: 500,
      src: '법 제32조제1항 · 시행령 별표 35 더목 1)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '제1호~제3호 대상자 신규교육·보수교육 미이수. 제4호는 100·200·500만원, 제5호는 300만원'
    },

    /* 선임 */
    {
      id: 'appoint_chief', cat: '선임', name: '안전보건관리책임자 미선임',
      per: 'site', unitLabel: '사업장', a: [500, 500, 500], cap: 500,
      src: '법 제15조제1항 · 시행령 별표 35 다목 1)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '업무를 총괄 관리하도록 하지 않은 경우는 300·400·500만원'
    },
    {
      id: 'appoint_safety', cat: '선임', name: '안전관리자 미선임',
      per: 'site', unitLabel: '사업장', a: [500, 500, 500], cap: 500,
      src: '법 제17조제1항 · 시행령 별표 35 마목 1)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '선임했으나 업무를 수행하도록 하지 않은 경우는 300·400·500만원'
    },
    {
      id: 'appoint_health', cat: '선임', name: '보건관리자 미선임',
      per: 'site', unitLabel: '사업장', a: [500, 500, 500], cap: 500,
      src: '법 제18조제1항 · 시행령 별표 35 마목 3)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '선임했으나 업무를 수행하도록 하지 않은 경우는 300·400·500만원'
    },
    {
      id: 'appoint_dedicated', cat: '선임', name: '안전보건관리담당자 미선임',
      per: 'site', unitLabel: '사업장', a: [500, 500, 500], cap: 500,
      src: '법 제19조제1항 본문 · 시행령 별표 35 마목 5)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '선임했으나 업무를 수행하도록 하지 않은 경우는 300·400·500만원'
    },
    {
      id: 'appoint_exclusive', cat: '선임', name: '안전·보건관리자 전담 의무 위반(다른 업무 겸직)',
      per: 'site', unitLabel: '사업장', a: [200, 300, 500], cap: 500,
      src: '법 제17조제3항·제18조제3항 · 시행령 별표 35 바목',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '상시 300명 이상(건설 120억원 이상) 사업장 등 전담 대상'
    },

    /* 화학 */
    {
      id: 'chem_msds_post', cat: '화학', name: 'MSDS 게시·갖추어 두기 미이행(직접 작성한 MSDS)',
      per: 'substance', unitLabel: '종', a: [100, 200, 500], cap: 500,
      src: '법 제114조제1항 · 시행령 별표 35 키목 1)',
      basis: '법 제175조제5항제3호 (500만원 이하)',
      memo: '제조·수입 사업주가 작성한 MSDS를 취급 작업장에 게시·비치하지 않은 경우(작업장 1개소당)'
    },
    {
      id: 'chem_msds_received', cat: '화학', name: 'MSDS 게시·갖추어 두기 미이행(제공받은 MSDS)',
      per: 'substance', unitLabel: '종', a: [100, 200, 500], cap: 500,
      src: '법 제114조제1항 · 시행령 별표 35 키목 2)',
      basis: '법 제175조제5항제3호 (500만원 이하)',
      memo: '제공받은 MSDS를 게시·비치하지 않은 경우(물질 1종당). 양도·제공자에게서 받지 못해 게시하지 못한 경우는 10·20·50만원'
    },
    {
      id: 'chem_msds_train', cat: '화학', name: 'MSDS 교육 미실시',
      per: 'person', unitLabel: '명', a: [50, 100, 300], cap: 300,
      src: '법 제114조제3항 · 시행령 별표 35 티목',
      basis: '법 제175조제6항제10호 (300만원 이하)',
      memo: 'MSDS 대상 물질을 취급하는 근로자 교육 등 적절한 조치 미이행(교육대상 근로자 1명당)'
    },
    {
      id: 'chem_label', cat: '화학', name: '경고표지 미부착',
      per: 'substance', unitLabel: '종', a: [50, 100, 300], cap: 300,
      src: '법 제115조제1항·제2항 · 시행령 별표 35 피목',
      basis: '법 제175조제6항제11호 (300만원 이하)',
      memo: '용기·포장에 경고표시를 하지 않은 경우(물질 1종당). 표지가 지워지거나 훼손된 경우는 10·20·50만원'
    },

    /* 측정·건강진단 */
    {
      id: 'health_work_env', cat: '측정·건강', name: '작업환경측정 미실시',
      per: 'person', unitLabel: '명', a: [20, 50, 100], cap: 1000,
      src: '법 제125조제1항·제2항 · 시행령 별표 35 야목',
      basis: '법 제175조제4항제6호 (1,000만원 이하)',
      memo: '측정대상 작업장의 근로자 1명당 금액'
    },
    {
      id: 'health_work_env_method', cat: '측정·건강', name: '작업환경측정 방법 미준수',
      per: 'place', unitLabel: '작업장', a: [100, 300, 500], cap: 500,
      src: '법 제125조제1항·제2항 · 시행령 별표 35 쟈목',
      basis: '법 제175조제5항제13호 (500만원 이하)',
      memo: '고용노동부령으로 정한 측정 방법을 지키지 않은 사업주(측정기관에 위탁한 경우는 제외)'
    },
    {
      id: 'health_special_checkup', cat: '측정·건강', name: '특수건강진단 미실시',
      per: 'person', unitLabel: '명', a: [10, 20, 30], cap: 1000,
      src: '법 제130조제1항 · 시행령 별표 35 녀목',
      basis: '법 제175조제4항제7호 (1,000만원 이하)',
      memo: '건강진단 대상 근로자 1명당 금액'
    },
    {
      id: 'health_checkup', cat: '측정·건강', name: '일반건강진단(배치 후·정기) 미실시',
      per: 'person', unitLabel: '명', a: [10, 20, 30], cap: 1000,
      src: '법 제129조제1항 · 시행령 별표 35 녀목',
      basis: '법 제175조제4항제7호 (1,000만원 이하)',
      memo: '건강진단 대상 근로자 1명당 금액'
    },

    /* 검사·인증 */
    {
      id: 'inspect_safety', cat: '검사·인증', name: '유해위험기계 안전검사 미수검',
      per: 'machine', unitLabel: '대', a: [200, 600, 1000], cap: 1000,
      src: '법 제93조제1항 전단 · 시행령 별표 35 으목',
      basis: '법 제175조제4항제3호 (1,000만원 이하)',
      memo: '안전검사대상기계등 1대당 금액'
    },
    {
      id: 'inspect_use', cat: '검사·인증', name: '안전검사 미수검·불합격 기계 사용',
      per: 'machine', unitLabel: '대', a: [300, 600, 1000], cap: 1000,
      src: '법 제95조 · 시행령 별표 35 츠목 1)',
      basis: '법 제175조제4항제3호 (1,000만원 이하)',
      memo: '안전검사를 받지 않았거나 불합격한 기계를 사용한 경우(1대당)'
    },
    {
      id: 'inspect_cert_mark', cat: '검사·인증', name: '안전인증표시 미표시',
      per: 'machine', unitLabel: '대상품', a: [100, 500, 1000], cap: 1000,
      src: '법 제85조제1항 · 시행령 별표 35 브목',
      basis: '법 제175조제4항제3호 (1,000만원 이하)',
      memo: '안전인증대상별 금액. 자율안전확인표시 미표시는 50·250·500만원'
    },

    /* 보고 */
    {
      id: 'report_accident', cat: '보고', name: '산업재해 미보고',
      per: 'case', unitLabel: '건', a: [700, 1000, 1500], cap: 1500,
      src: '법 제57조제3항 · 시행령 별표 35 초목 1)',
      basis: '법 제175조제3항제2호 (1,500만원 이하)',
      memo: '3일 이상 휴업 등 산업재해 발생을 보고하지 않은 경우. 거짓 보고는 1,500만원 고정'
    },
    {
      id: 'report_accident_false', cat: '보고', name: '산업재해 거짓 보고',
      per: 'case', unitLabel: '건', a: [1500, 1500, 1500], cap: 1500,
      src: '법 제57조제3항 · 시행령 별표 35 초목 2)',
      basis: '법 제175조제3항제2호 (1,500만원 이하)',
      memo: '차수와 관계없이 1,500만원'
    },
    {
      id: 'report_serious', cat: '보고', name: '중대재해 미보고·거짓 보고',
      per: 'case', unitLabel: '건', a: [3000, 3000, 3000], cap: 3000,
      src: '법 제54조제2항 · 시행령 별표 35 조목',
      basis: '법 제175조제2항제2호 (3,000만원 이하)',
      memo: '차수와 관계없이 3,000만원'
    },

    /* 기타 */
    {
      id: 'appoint_duty', cat: '선임', name: '선임된 안전·보건관리자 등의 업무 미수행',
      per: 'site', unitLabel: '사업장', a: [300, 400, 500], cap: 500,
      src: '법 제15조제1항·제17조제1항·제18조제1항·제19조제1항 · 시행령 별표 35 다목 2)·마목 2)4)6)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '선임은 했지만 그 업무를 수행하도록 하지 않은 경우(안전보건관리책임자·안전관리자·보건관리자·안전보건관리담당자)'
    },
    {
      id: 'etc_committee_meeting', cat: '기타', name: '산업안전보건위원회 정기회의 미개최',
      per: 'case', unitLabel: '회', a: [50, 250, 500], cap: 500,
      src: '법 제24조제1항·시행령 제37조 · 시행령 별표 35 자목 2)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '정기회의를 열지 않은 경우 1회당 금액'
    },
    {
      id: 'etc_rest_area', cat: '기타', name: '휴게시설 미설치',
      per: 'case', unitLabel: '건', a: [1500, 1500, 1500], cap: 1500,
      src: '법 제128조의2제1항 · 시행령 별표 35 햐목',
      basis: '법 제175조제3항제2호의3 (1,500만원 이하)',
      memo: '시행령 제96조의2에 따른 사업장의 사업주로 한정. 차수와 관계없이 1,500만원'
    },
    {
      id: 'etc_rest_area_std', cat: '기타', name: '휴게시설 설치·관리기준 미준수',
      per: 'case', unitLabel: '건', a: [50, 250, 500], cap: 500,
      src: '법 제128조의2제2항 · 시행령 별표 35 겨목',
      basis: '법 제175조제4항제6호의2 (1,000만원 이하)',
      memo: '설치·관리기준 내용을 위반한 1건당 금액'
    },
    {
      id: 'etc_plan_keep', cat: '기타', name: '유해위험방지계획서·심사결과서 미비치',
      per: 'case', unitLabel: '건', a: [300, 600, 1000], cap: 1000,
      src: '법 제42조제5항 · 시행령 별표 35 저목 2)',
      basis: '법 제175조제4항제3호 (1,000만원 이하)',
      memo: '작성·제출이 아니라 사업장에 갖추어 두지 않은 경우'
    },
    {
      id: 'etc_delivery', cat: '기타', name: '배달종사자 안전·보건조치 미이행',
      per: 'case', unitLabel: '건', a: [500, 700, 1000], cap: 1000,
      src: '법 제78조 · 시행령 별표 35 느목',
      basis: '법 제175조제4항제3호 (1,000만원 이하)',
      memo: '택배·배달 등 배달종사자에 대한 안전조치·보건조치를 하지 않은 경우'
    },
    {
      id: 'etc_cost_misuse', cat: '기타', name: '산업안전보건관리비 목적 외 사용(1천만원 이상)',
      per: 'case', unitLabel: '건', a: [1000, 1000, 1000], cap: 1000,
      src: '법 제72조제5항 · 시행령 별표 35 추목 1)',
      basis: '법 제175조제4항제3호 (1,000만원 이하)',
      memo: '건설공사도급인만 해당. 다른 목적으로 사용한 금액이 1천만원 이상이면 차수와 관계없이 1,000만원'
    },
    {
      id: 'etc_health_doctor', cat: '선임', name: '산업보건의 미선임',
      per: 'site', unitLabel: '사업장', a: [300, 400, 500], cap: 500,
      src: '법 제22조제1항 본문 · 시행령 별표 35 아목',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '산업보건의를 두지 않은 경우'
    },
    {
      id: 'etc_risk_assess', cat: '기타', name: '위험성평가 미실시', pending: '2027. 1. 1. / 2028. 1. 1. 시행',
      per: 'site', unitLabel: '사업장', a: [500, 700, 1000], cap: 1000,
      src: '법 제36조제1항 · 시행령 별표 35 머목의2',
      basis: '법 제175조제4항제2호의2 (1,000만원 이하)',
      memo: '상시 50명 이상(건설 50억원 이상) 사업장은 2027. 1. 1.부터, 그 밖의 사업장은 2028. 1. 1.부터 적용'
    },
    {
      id: 'etc_committee', cat: '기타', name: '산업안전보건위원회 미구성',
      per: 'site', unitLabel: '사업장', a: [500, 500, 500], cap: 500,
      src: '법 제24조제1항 · 시행령 별표 35 자목 1)',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '노사협의체로 갈음하는 경우는 제외. 정기회의를 열지 않은 경우는 별도 항목(1회당 50·250·500만원)'
    },
    {
      id: 'etc_rule', cat: '기타', name: '안전보건관리규정 미작성',
      per: 'site', unitLabel: '사업장', a: [150, 300, 500], cap: 500,
      src: '법 제25조제1항 · 시행령 별표 35 카목',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '상시 100명 이상 사업장 등 작성 대상'
    },
    {
      id: 'etc_sign', cat: '기타', name: '안전보건표지 미설치',
      per: 'place', unitLabel: '개소', a: [10, 30, 50], cap: 500,
      src: '법 제37조제1항 · 시행령 별표 35 버목',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '1개소당 금액'
    },
    {
      id: 'etc_contractor', cat: '기타', name: '특수형태근로종사자 안전·보건조치 미이행',
      per: 'case', unitLabel: '건', a: [500, 700, 1000], cap: 1000,
      src: '법 제77조제1항 · 시행령 별표 35 후목',
      basis: '법 제175조제4항제3호 (1,000만원 이하)',
      memo: '특수형태근로종사자(노무제공자)에 대한 안전조치·보건조치를 하지 않은 경우. 도급인의 안전·보건조치(법 제63조) 위반은 과태료가 아니라 형사처벌 대상입니다'
    },
    {
      id: 'etc_plan', cat: '기타', name: '유해위험방지계획서 미작성·미제출',
      per: 'case', unitLabel: '건', a: [300, 600, 1000], cap: 1000,
      src: '법 제42조제1항 · 시행령 별표 35 저목 1)가)',
      basis: '법 제175조제4항제3호 (1,000만원 이하)',
      memo: '제1호·제2호 대상 사업주(제3호 대상은 1,000만원 고정)'
    },
    {
      id: 'etc_coordinator', cat: '기타', name: '안전보건총괄책임자 미지정',
      per: 'site', unitLabel: '사업장', a: [500, 500, 500], cap: 500,
      src: '법 제62조제1항 · 시행령 별표 35 코목',
      basis: '법 제175조제5항제1호 (500만원 이하)',
      memo: '도급인이 관계수급인 사업을 포함해 총괄 관리하는 책임자를 지정하지 않은 경우'
    },
    {
      id: 'etc_doc_keep', cat: '기타', name: '안전보건 서류 보존 위반',
      per: 'case', unitLabel: '서류', a: [30, 150, 300], cap: 300,
      src: '법 제164조 · 시행령 별표 35 뮤목',
      basis: '법 제175조제6항제18호 (300만원 이하)',
      memo: '보존기간 동안 서류를 보존하지 않은 경우(서류 1건당)'
    }
  ];

  /* ---------------- 벌금·형사처벌 (법 제167조~제173조) ---------------- */
  var CRIMES = [
    {
      id: 'death', cat: '사망', name: '안전·보건조치 위반으로 근로자 사망',
      law: '법 제167조제1항', prison: '7년 이하', fine: '1억원 이하',
      corp: '10억원 이하 (제173조제1호)',
      what: '제38조제1항부터 제3항까지(안전조치), 제39조제1항(보건조치) 또는 제63조(도급인의 안전·보건조치)를 위반해 근로자를 사망에 이르게 한 경우',
      note: '같은 죄로 형이 확정된 후 5년 이내에 다시 같은 죄를 저지르면 그 형의 2분의 1까지 가중합니다(제167조제2항). 과태료가 아니라 형사처벌이며, 별도로 중대재해처벌법이 적용될 수 있습니다.'
    },
    {
      id: 'injury', cat: '사망 외', name: '안전·보건조치 위반(사망에 이르지 않은 경우)',
      law: '법 제168조', prison: '5년 이하', fine: '5천만원 이하',
      corp: '5천만원 이하 (제173조제2호)',
      what: '제38조·제39조 위반(사망 외), 제51조(작업중지·대피 등), 제54조제1항(중대재해 발생 시 조치), 제117조·제118조(석면), 제122조제1항, 제157조제3항 위반 및 같은 조항에 따른 명령 위반',
      note: '근로자가 다치거나 질병에 걸린 경우뿐 아니라 위반 사실만으로도 성립합니다.'
    },
    {
      id: 'conceal', cat: '은폐·방해', name: '산업재해 은폐·현장 훼손·원인조사 방해·불리한 처우',
      law: '법 제170조', prison: '1년 이하', fine: '1천만원 이하',
      corp: '1천만원 이하 (제173조제2호)',
      what: '산업재해 발생 사실 은폐·은폐 교사·공모(제57조제1항), 중대재해 발생 현장 훼손이나 원인조사 방해(제56조제5항), 안전·보건조치 지적 등에 따른 해고·불리한 처우(제41조제3항) 등',
      note: '2026. 2. 19. 개정으로 제170조의 대상이 늘었습니다. 현장 훼손·조사 방해는 과태료가 아니라 형사처벌입니다.'
    },
    {
      id: 'contractor', cat: '도급', name: '도급인·도급사업주 의무 위반',
      law: '법 제63조 / 제64조', prison: '사망 시 7년 이하, 사망 외 3년 이하', fine: '사망 시 1억원 이하, 사망 외 3천만원 이하',
      corp: '사망 10억원 이하 / 그 밖의 경우 해당 조문 벌금형 (제173조)',
      what: '도급인의 안전·보건조치(제63조) 위반은 사망 시 제167조제1항(7년 이하 또는 1억원 이하), 사망에 이르지 않으면 제169조제1호(3년 이하 또는 3천만원 이하)입니다. 도급인의 위생시설 등 조치(제64조제1항제1호~제5호·제7호·제8호, 제2항) 위반은 제172조의 500만원 이하 벌금입니다.',
      note: '현장에서 실제 작업을 지휘한 수급인뿐 아니라 도급인도 처벌 대상이 될 수 있습니다.'
    },
    {
      id: 'cert', cat: '인증·검사', name: '안전인증·안전검사 관련 위반',
      law: '법 제169조', prison: '3년 이하', fine: '3천만원 이하',
      corp: '3천만원 이하 (제173조제2호)',
      what: '안전인증을 받지 않고 기계·기구 등을 제조·수입·사용한 경우(제84조제1항), 안전검사·자율검사프로그램 관련 거짓 수행 등',
      note: '안전검사를 단순히 받지 않은 경우(과태료)와 인증 없이 제조·유통한 경우(형사처벌)를 구분해야 합니다.'
    },
    {
      id: 'minor', cat: '기타', name: '그 밖의 벌칙 (제171조·제172조)',
      law: '법 제171조 / 제172조', prison: '없음(벌금형)', fine: '1천만원 이하 / 500만원 이하',
      corp: '각 조문의 벌금형 (제173조제2호)',
      what: '제171조: 유해위험방지계획서 관련 명령 위반, 안전보건관리규정 비치 등 / 제172조: 도급인의 위생시설 등 조치 위반',
      note: '전문가·기관 자격 관련 위반, 지도사 명칭 사용 등도 별도로 처벌됩니다.'
    }
  ];

  var SIZE_RATE = { over100: 1, s50: 0.9, s10: 0.8, under10: 0.7 };
  var SIZE_LABEL = {
    over100: '상시 100명(건설 40억원) 이상 — 감경 없음',
    s50: '상시 50명(10억원)~100명 미만 — 90%',
    s10: '상시 10명(3억원)~50명 미만 — 80%',
    under10: '상시 10명(3억원) 미만 — 70%'
  };

  function itemById(id) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i];
    return null;
  }

  function unitAmount(item, round, special) {
    var idx = special ? 2 : Math.min(Math.max(round, 1), 3) - 1;
    return item.a[idx];
  }

  /* 별표 35 일반기준 1.마
     — 개별기준 금액이 100만원 미만이면 감경하지 않는다.
     — 감경한 뒤 100만원 미만이 되면 100만원으로 부과한다(단서). */
  function applyDiscount(base, rate) {
    if (base < 100) return { value: base, applied: false, floored: false };
    if (rate >= 1) return { value: base, applied: false, floored: false };
    var raw = Math.round(base * rate * 10) / 10;
    if (raw < 100) return { value: 100, applied: true, floored: true };
    return { value: raw, applied: true, floored: false };
  }

  /* rows: [{id, round, qty}], opts: {size, special} */
  function compute(rows, opts) {
    opts = opts || {};
    var rate = SIZE_RATE[opts.size] || 1;
    var special = !!opts.special;
    var lines = [];
    var total = 0;

    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var item = itemById(row.id);
      if (!item) continue;
      var round = special ? 3 : Math.min(Math.max(parseInt(row.round, 10) || 1, 1), 3);
      var qty = item.per === 'site' ? 1 : Math.max(parseInt(row.qty, 10) || 1, 1);
      var base = unitAmount(item, round, special);
      var d = applyDiscount(base, rate);
      var sub = Math.round(d.value * qty * 10) / 10;
      total += sub;
      lines.push({
        id: item.id, name: item.name, unitLabel: item.unitLabel, src: item.src, basis: item.basis,
        memo: item.memo, pending: item.pending || '', cap: item.cap,
        round: round, qty: qty, base: base, rate: d.applied ? rate : 1, floored: d.floored,
        unit: d.value, sub: sub, over: sub > item.cap
      });
    }

    return {
      total: Math.round(total * 10) / 10,
      lines: lines,
      rate: rate,
      sizeLabel: SIZE_LABEL[opts.size] || SIZE_LABEL.over100,
      special: special
    };
  }

  window.SafetyPenalty = {
    ITEMS: ITEMS,
    CRIMES: CRIMES,
    compute: compute,
    itemById: itemById,
    SIZE_RATE: SIZE_RATE
  };

  /* ---------------- 화면 렌더링 ---------------- */
  function wonText(manwon) {
    var won = Math.round(manwon * 10000);
    return won.toLocaleString('ko-KR');
  }

  function manwonText(manwon) {
    var v = Math.round(manwon * 10) / 10;
    return v.toLocaleString('ko-KR');
  }

  function optionList() {
    var cats = [];
    var byCat = {};
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      if (!byCat[it.cat]) { byCat[it.cat] = []; cats.push(it.cat); }
      byCat[it.cat].push(it);
    }
    var html = '';
    for (var c = 0; c < cats.length; c++) {
      html += '<optgroup label="' + cats[c] + '">';
      var list = byCat[cats[c]];
      for (var j = 0; j < list.length; j++) {
        html += '<option value="' + list[j].id + '">' + list[j].name + ' · 1차 ' + list[j].a[0] + '만원</option>';
      }
      html += '</optgroup>';
    }
    return html;
  }

  function rowHtml() {
    return '<div class="pc-row">' +
      '<select class="pc-item" aria-label="위반 항목">' + optionList() + '</select>' +
      '<select class="pc-round" aria-label="위반 차수">' +
        '<option value="1">1차</option><option value="2">2차</option><option value="3">3차 이상</option>' +
      '</select>' +
      '<div class="input-addon pc-qty-wrap"><input type="number" class="pc-qty" value="1" min="1" max="9999" aria-label="대상 수량"><span class="addon-text">명</span></div>' +
      '<button type="button" class="pc-del" aria-label="이 항목 삭제">✕</button>' +
    '</div>';
  }

  function init() {
    var rowsBox = document.getElementById('pc-rows');
    if (!rowsBox) return;
    var sizeSel = document.getElementById('pc-size');
    var specialSel = document.getElementById('pc-special');
    var addBtn = document.getElementById('pc-add');
    var resetBtn = document.getElementById('pc-reset');
    var out = document.getElementById('pc-result');

    /* 정적으로 그려 둔 첫 행에도 항목 목록을 채운다 */
    rowsBox.querySelectorAll('.pc-item').forEach(function (s) {
      if (!s.options.length) s.innerHTML = optionList();
    });
    var firstSel = rowsBox.querySelector('.pc-item');
    if (firstSel) firstSel.value = 'edu_special';

    function syncQtyLabels() {
      var rows = rowsBox.querySelectorAll('.pc-row');
      for (var i = 0; i < rows.length; i++) {
        var sel = rows[i].querySelector('.pc-item');
        var item = itemById(sel.value);
        var wrap = rows[i].querySelector('.pc-qty-wrap');
        var input = rows[i].querySelector('.pc-qty');
        var label = rows[i].querySelector('.addon-text');
        if (!item || !label) continue;
        var fixed = item.per === 'site';
        label.textContent = fixed ? '곳' : item.unitLabel;
        input.disabled = fixed;
        wrap.style.opacity = fixed ? '0.55' : '1';
        if (fixed) input.value = 1;
      }
    }

    function collect() {
      var rows = [];
      var nodes = rowsBox.querySelectorAll('.pc-row');
      for (var i = 0; i < nodes.length; i++) {
        rows.push({
          id: nodes[i].querySelector('.pc-item').value,
          round: nodes[i].querySelector('.pc-round').value,
          qty: nodes[i].querySelector('.pc-qty').value
        });
      }
      return rows;
    }

    function render() {
      syncQtyLabels();
      var res = compute(collect(), { size: sizeSel.value, special: specialSel.value === '1' });

      var html = '';
      html += '<div class="result-header"><h4>예상 과태료 합계</h4><span class="pc-total-badge">' + res.lines.length + '개 항목</span></div>';
      html += '<div class="pc-total"><span class="pc-total-num">' + manwonText(res.total) + '</span><span class="pc-total-unit">만원</span></div>';
      html += '<div class="pc-total-sub">원 환산 ' + wonText(res.total) + '원 · ' + res.sizeLabel + (res.special ? ' · 중대재해 발생 사업장(원인조사·감독 적발분 3차 금액)' : '') + '</div>';

      if (res.lines.length) {
        html += '<div class="table-responsive pc-table-wrap"><table class="pc-table"><thead><tr>' +
          '<th>위반 항목</th><th>차수</th><th>수량</th><th>1건 단가</th><th>감경</th><th>소계</th>' +
          '</tr></thead><tbody>';
        for (var i = 0; i < res.lines.length; i++) {
          var L = res.lines[i];
          html += '<tr>' +
            '<td><b>' + L.name + '</b><div class="pc-src">' + L.src + '<br>' + L.basis + '</div>' +
            (L.pending ? '<div class="pc-pending">⏳ ' + L.pending + '</div>' : '') +
            (L.over ? '<div class="pc-over">⚠ 법정 상한(' + L.cap.toLocaleString('ko-KR') + '만원)을 넘는 금액입니다. 상한을 어떤 단위로 적용할지는 관할 고용노동관서 판단에 따르므로 자동으로 자르지 않았습니다.</div>' : '') +
            '</td>' +
            '<td>' + L.round + '차</td>' +
            '<td>' + L.qty + ({ '사업장': '곳', '대상품': '대', '개소': '개소', '종': '종', '건': '건', '회': '회', '명': '명', '대': '대' }[L.unitLabel] || L.unitLabel) + '</td>' +
            '<td>' + L.base.toLocaleString('ko-KR') + '만원</td>' +
            '<td>' + (L.rate < 1 ? Math.round(L.rate * 100) + '%' + (L.floored ? '<div class="pc-src">100만원 하한</div>' : '') : '—') + '</td>' +
            '<td><b>' + manwonText(L.sub) + '만원</b></td>' +
            '</tr>';
        }
        html += '</tbody></table></div>';
      }

      var notes = res.lines.filter(function (L) { return L.memo; }).map(function (L) { return L.memo; });
      if (notes.length) {
        var uniq = notes.filter(function (v, i) { return notes.indexOf(v) === i; });
        html += '<div class="callout callout-info" style="margin-top:14px;"><b>적용 기준</b><br>• ' + uniq.join('<br>• ') + '</div>';
      }

      html += '<div class="callout callout-warn" style="margin-top:10px;">이 금액은 <b>시행령 [별표 35] 개별기준 단가 × 인원(대수) × 사업장 규모 감경</b>으로 계산한 참고값입니다. 감경 여부는 <b>단가 기준</b>으로 해석해 적용했고(단가 100만원 미만은 감경 없음, 감경 후 100만원 하한), 실제 부과액은 위반행위의 동기·결과와 관할 고용노동관서의 판단에 따라 달라집니다.</div>';

      out.innerHTML = html;
    }

    rowsBox.addEventListener('change', render);
    rowsBox.addEventListener('input', function (ev) {
      if (ev.target && ev.target.classList.contains('pc-qty')) render();
    });
    rowsBox.addEventListener('click', function (ev) {
      var del = ev.target.closest ? ev.target.closest('.pc-del') : null;
      if (!del) return;
      var rows = rowsBox.querySelectorAll('.pc-row');
      if (rows.length === 1) { rows[0].querySelector('.pc-item').selectedIndex = 0; }
      else del.closest('.pc-row').remove();
      render();
    });
    sizeSel.addEventListener('change', render);
    specialSel.addEventListener('change', function () {
      var disabled = specialSel.value === '1';
      rowsBox.querySelectorAll('.pc-round').forEach(function (s) { s.disabled = disabled; });
      render();
    });
    addBtn.addEventListener('click', function () {
      rowsBox.insertAdjacentHTML('beforeend', rowHtml());
      if (specialSel.value === '1') {
        rowsBox.querySelectorAll('.pc-round').forEach(function (s) { s.disabled = true; });
      }
      render();
    });
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        rowsBox.innerHTML = rowHtml();
        rowsBox.querySelector('.pc-item').value = 'edu_special';
        sizeSel.value = 'over100';
        specialSel.value = '0';
        render();
      });
    }

    /* ---- 벌금·형사처벌 조회 ---- */
    var caseSel = document.getElementById('cc-case');
    var caseOut = document.getElementById('cc-result');
    if (caseSel && caseOut) {
      function renderCase() {
        var found = null;
        for (var i = 0; i < CRIMES.length; i++) if (CRIMES[i].id === caseSel.value) found = CRIMES[i];
        if (!found) { caseOut.innerHTML = ''; return; }
        caseOut.innerHTML =
          '<div class="cc-head"><span class="cc-law">' + found.law + '</span><b>' + found.name + '</b></div>' +
          '<div class="cc-grid">' +
            '<div class="cc-cell"><span>법정 징역</span><b>' + found.prison + '</b></div>' +
            '<div class="cc-cell"><span>법정 벌금</span><b>' + found.fine + '</b></div>' +
            '<div class="cc-cell"><span>법인 벌금(양벌규정)</span><b>' + found.corp + '</b></div>' +
          '</div>' +
          '<div class="cc-what"><b>해당 위반행위</b><br>' + found.what + '</div>' +
          '<div class="callout callout-warn">' + found.note + '</div>';
      }
      caseSel.addEventListener('change', renderCase);
      renderCase();
    }

    /* ---- 결과 링크 공유 ---- */
    var shareBtn = document.getElementById('pc-share');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        var rows = collect();
        var q = rows.map(function (r) { return r.id + ':' + r.round + ':' + r.qty; }).join(',');
        var url = location.origin + location.pathname + '?r=' + encodeURIComponent(q) +
          '&s=' + encodeURIComponent(sizeSel.value) + '&c=' + (specialSel.value === '1' ? '1' : '0') + '#calculator';
        function done() {
          if (window.showToast) window.showToast('결과 링크를 복사했습니다.');
          else shareBtn.textContent = '복사됨';
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, function () { window.prompt('아래 주소를 복사하세요', url); });
        } else {
          window.prompt('아래 주소를 복사하세요', url);
        }
      });
    }

    applyParams();
    render();

    function applyParams() {
      var qs = new URLSearchParams(location.search);
      var r = qs.get('r');
      if (!r) return;
      var parts = r.split(',').filter(Boolean);
      if (!parts.length) return;
      rowsBox.innerHTML = '';
      parts.forEach(function (part) {
        var f = part.split(':');
        if (!itemById(f[0])) return;
        rowsBox.insertAdjacentHTML('beforeend', rowHtml());
        var row = rowsBox.lastElementChild;
        row.querySelector('.pc-item').value = f[0];
        row.querySelector('.pc-round').value = f[1] || '1';
        row.querySelector('.pc-qty').value = f[2] || '1';
      });
      if (!rowsBox.querySelector('.pc-row')) rowsBox.innerHTML = rowHtml();
      var size = qs.get('s');
      if (size) sizeSel.value = size;
      if (qs.get('c') === '1') {
        specialSel.value = '1';
        rowsBox.querySelectorAll('.pc-round').forEach(function (x) { x.disabled = true; });
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
