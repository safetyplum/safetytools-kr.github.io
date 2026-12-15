/*!
 * 세이프티툴즈 — 소방시설 배치도 (assets/fire-map.js)
 * 도면(이미지·PDF·PPTX·XLSX) 위에 소방시설 위치를 표시하고,
 * 제목·작성일·시설별 수량 범례를 한 장으로 합쳐 PNG·인쇄·공유한다.
 * 모든 처리는 브라우저 안에서만 한다(업로드 없음).
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- 기본 정의 ---------------- */
  var TYPES = {
    ext:     { emo: '\uD83E\uDDEF', name: '소화기',        short: '소화기',   unit: '기', color: '#dc2626', josa: '가' },
    hydrant: { emo: '\uD83D\uDE92', name: '옥내소화전',    short: '소화전',   unit: '개', color: '#ea580c', josa: '이' },
    alarm:   { emo: '\uD83D\uDEA8', name: '발신기',        short: '발신기',   unit: '개', color: '#d97706', josa: '가' },
    exit:    { emo: '\uD83D\uDEAA', name: '비상구·유도등', short: '비상구',   unit: '개', color: '#059669', josa: '이' },
    shutter: { emo: '\uD83D\uDEE1\uFE0F', name: '방화셔터·문', short: '셔터',  unit: '개', color: '#2563eb', josa: '이' },
    aed:     { emo: '\u2764\uFE0F', name: 'AED·구급함',    short: 'AED',      unit: '개', color: '#db2777', josa: '이' },
    memo:    { emo: '\uD83D\uDCDD', name: '메모',          short: '메모',     unit: '개', color: '#475569', josa: '가' }
  };
  var ORDER = ['ext', 'hydrant', 'alarm', 'exit', 'shutter', 'aed', 'memo'];
  var SITE_TYPES = ['ext', 'hydrant', 'alarm', 'exit', 'shutter', 'aed'];

  var S = {
    img: null, natW: 0, natH: 0,
    markers: [], tool: null, ext: '분말', selected: null,
    size: 26, showLabels: true, showNums: true,
    seq: 0
  };
  var undoStack = [];
  var pdfDoc = null, pdfPageNum = 1, pdfFileName = '';
  var dragState = null, labelUndoPushed = false;

  /* ---------------- 작은 도구들 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function clamp(n, lo, hi) { return n < lo ? lo : (n > hi ? hi : n); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function dateLabel(v) {
    if (!v) return '';
    var p = String(v).split('-');
    return p.length === 3 ? (p[0] + '.' + p[1] + '.' + p[2]) : v;
  }
  function safeName(s) {
    return String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || '도면';
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  function download(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function dataUrlToBlob(url) {
    var parts = String(url).split(',');
    var mime = (parts[0].match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
    var bin = atob(parts[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('image load failed')); };
      img.src = src;
    });
  }

  /* ---------------- 상태 → 화면 ---------------- */
  function markerLabel(m) {
    if (m.label) return m.label;
    if (m.type === 'ext') return m.ext || '분말';
    var t = TYPES[m.type] || TYPES.memo;
    return t.short;
  }

  function renumber() {
    var counters = {};
    S.markers.forEach(function (m) {
      counters[m.type] = (counters[m.type] || 0) + 1;
      m.num = counters[m.type];
    });
  }

  function render() {
    renumber();
    var layer = $('layer');
    if (!layer) return;
    layer.className = 'mark-layer' + (S.showLabels ? '' : ' no-lb') + (S.showNums ? '' : ' no-num');
    layer.style.setProperty('--ms', S.size + 'px');

    var html = '';
    S.markers.forEach(function (m) {
      var t = TYPES[m.type] || TYPES.memo;
      html += '<div class="mk' + (S.selected === m.id ? ' sel' : '') + '" data-id="' + m.id + '"' +
        ' style="left:' + m.x.toFixed(3) + '%;top:' + m.y.toFixed(3) + '%;"' +
        ' title="' + esc(t.name + ' ' + m.num + (m.label ? ' · ' + m.label : '')) + '">' +
        '<div class="badge" style="border-color:' + t.color + '">' +
        '<span aria-hidden="true">' + t.emo + '</span>' +
        '<span class="num">' + m.num + '</span>' +
        '</div>' +
        '<span class="lb">' + esc(markerLabel(m)) + '</span>' +
        '</div>';
    });
    layer.innerHTML = html;

    renderLegend();
    syncSelectionPanel();
    syncButtons();
  }

  function counts() {
    var c = {}, extSub = {};
    S.markers.forEach(function (m) {
      c[m.type] = (c[m.type] || 0) + 1;
      if (m.type === 'ext') extSub[m.ext || '분말'] = (extSub[m.ext || '분말'] || 0) + 1;
    });
    return { all: c, ext: extSub };
  }

  function renderLegend() {
    var body = $('legendBody');
    if (!body) return;
    var c = counts(), html = '', total = 0;
    ORDER.forEach(function (key) {
      var n = c.all[key] || 0;
      if (!n) return;
      var t = TYPES[key];
      html += '<tr><td><i class="e" aria-hidden="true">' + t.emo + '</i>' + t.name + '</td><td class="c">' + n + ' ' + t.unit + '</td></tr>';
      if (key === 'ext') {
        var parts = Object.keys(c.ext).map(function (k) { return k + ' ' + c.ext[k]; });
        if (parts.length > 1) html += '<tr><td class="sub" colspan="2">· ' + esc(parts.join(' · ')) + '</td></tr>';
      }
      if (SITE_TYPES.indexOf(key) >= 0) total += n;
    });
    body.innerHTML = html || '<tr><td class="empty" colspan="2">아직 표시한 시설이 없습니다.<br>도구를 고르고 도면을 눌러 보세요.</td></tr>';
    $('totalCount').textContent = String(total);
  }

  function syncButtons() {
    var has = S.markers.length > 0, hasImg = !!S.img;
    if ($('btnUndo')) $('btnUndo').disabled = undoStack.length === 0;
    if ($('btnClear')) $('btnClear').disabled = !has;
    ['btnPng', 'btnShare', 'btnCopyImg', 'btnPrint', 'btnJsonSave'].forEach(function (id) {
      if ($(id)) $(id).disabled = !hasImg;
    });
  }

  function syncSelectionPanel() {
    var panel = $('selPanel');
    if (!panel) return;
    var m = S.markers.filter(function (x) { return x.id === S.selected; })[0];
    if (!m) {
      panel.hidden = true;
      S.selected = null;
      return;
    }
    var t = TYPES[m.type] || TYPES.memo;
    panel.hidden = false;
    $('selTitle').textContent = t.emo + ' ' + t.name + ' ' + m.num + '번';
    var inp = $('selLabel');
    if (document.activeElement !== inp) inp.value = m.label || '';
    inp.placeholder = m.type === 'ext' ? '라벨 (예: 분말 3kg / 복도 끝)' : '라벨 (예: ' + t.name + ' 앞)';
  }

  /* ---------------- 되돌리기 ---------------- */
  function snapshot() {
    return JSON.stringify(S.markers.map(function (m) {
      return { id: m.id, type: m.type, x: m.x, y: m.y, label: m.label, ext: m.ext, seq: m.seq };
    }));
  }
  function pushUndo() {
    undoStack.push(snapshot());
    if (undoStack.length > 60) undoStack.shift();
    if ($('btnUndo')) $('btnUndo').disabled = false;
  }
  function undo() {
    if (!undoStack.length) return;
    var s = undoStack.pop();
    try { S.markers = JSON.parse(s); } catch (e) { return; }
    S.selected = null;
    render();
    toast('되돌렸습니다.');
  }

  /* ---------------- 도면 위 동작 ---------------- */
  function stageRect() {
    return $('layer').getBoundingClientRect();
  }

  function selectMarker(id) {
    S.selected = id;
    labelUndoPushed = false;
    render();
  }

  function placeMarker(ev) {
    if (!S.img) { toast('도면을 먼저 불러오세요.'); return; }
    if (!S.tool) { toast('먼저 위에서 표시할 시설을 고르세요.'); return; }
    var r = stageRect();
    if (!r.width || !r.height) return;
    var x = clamp((ev.clientX - r.left) / r.width * 100, 0, 100);
    var y = clamp((ev.clientY - r.top) / r.height * 100, 0, 100);
    pushUndo();
    S.seq += 1;
    S.markers.push({
      id: 'm' + S.seq, type: S.tool, x: x, y: y,
      label: '', ext: S.tool === 'ext' ? S.ext : '', seq: S.seq
    });
    S.selected = null;
    render();
  }

  function bindStage() {
    var stage = $('stage'), layer = $('layer');

    stage.addEventListener('click', function (ev) {
      var mk = ev.target.closest ? ev.target.closest('.mk') : null;
      if (mk) { selectMarker(mk.getAttribute('data-id')); return; }
      placeMarker(ev);
    });

    layer.addEventListener('dblclick', function (ev) {
      var mk = ev.target.closest ? ev.target.closest('.mk') : null;
      if (!mk) return;
      selectMarker(mk.getAttribute('data-id'));
      var inp = $('selLabel');
      if (inp) { inp.focus(); inp.select(); }
    });

    layer.addEventListener('pointerdown', function (ev) {
      var mk = ev.target.closest ? ev.target.closest('.mk') : null;
      if (!mk) return;
      ev.preventDefault();
      var id = mk.getAttribute('data-id');
      if (S.selected !== id) {
        /* 드래그 중에는 DOM을 다시 그리면 안 되므로 선택 표시만 바꾼다 */
        S.selected = id;
        labelUndoPushed = false;
        Array.prototype.forEach.call(layer.querySelectorAll('.mk'), function (el) {
          el.classList.toggle('sel', el.getAttribute('data-id') === id);
        });
        syncSelectionPanel();
      }
      dragState = {
        id: id, el: mk, moved: false,
        startX: ev.clientX, startY: ev.clientY, rect: stageRect()
      };
    });

    window.addEventListener('pointermove', function (ev) {
      var d = dragState;
      if (!d) return;
      if (!d.moved) {
        if (Math.abs(ev.clientX - d.startX) + Math.abs(ev.clientY - d.startY) < 4) return;
        d.moved = true;
        pushUndo();
        d.el.classList.add('drag');
      }
      var m = S.markers.filter(function (x) { return x.id === d.id; })[0];
      if (!m) return;
      m.x = clamp((ev.clientX - d.rect.left) / d.rect.width * 100, 0, 100);
      m.y = clamp((ev.clientY - d.rect.top) / d.rect.height * 100, 0, 100);
      d.el.style.left = m.x.toFixed(3) + '%';
      d.el.style.top = m.y.toFixed(3) + '%';
    }, { passive: true });

    window.addEventListener('pointerup', function () {
      var d = dragState;
      if (!d) return;
      dragState = null;
      if (d.el) d.el.classList.remove('drag');
      if (d.moved) render();
    });

    document.addEventListener('keydown', function (ev) {
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toLowerCase() : '';
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (ev.target && ev.target.isContentEditable);
      if (ev.key === 'Escape') {
        if (S.selected) { S.selected = null; render(); }
        return;
      }
      if (typing) return;
      if ((ev.key === 'Delete' || ev.key === 'Backspace') && S.selected) {
        ev.preventDefault();
        removeSelected();
      }
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'z' || ev.key === 'Z')) {
        ev.preventDefault();
        undo();
      }
    });
  }

  function removeSelected() {
    if (!S.selected) return;
    pushUndo();
    S.markers = S.markers.filter(function (m) { return m.id !== S.selected; });
    S.selected = null;
    render();
    toast('삭제했습니다.');
  }

  /* ---------------- 도구·보기 설정 ---------------- */
  function bindTools() {
    Array.prototype.forEach.call(document.querySelectorAll('.tool'), function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-tool');
        var on = S.tool === key;
        Array.prototype.forEach.call(document.querySelectorAll('.tool'), function (b) { b.classList.remove('on'); });
        if (on) {
          S.tool = null;
        } else {
          S.tool = key;
          btn.classList.add('on');
        }
        $('extBar').hidden = S.tool !== 'ext';
        $('stage').classList.toggle('placing', !!S.tool);
        $('stageHint').textContent = S.tool
          ? '도면을 누르면 ' + TYPES[S.tool].name + TYPES[S.tool].josa + ' 찍힙니다. 마커를 끌어 옮기고, 한 번 더 누르면 라벨을 고칠 수 있습니다.'
          : '도구를 고르지 않고 도면을 누르면 표시할 수 없습니다. 위에서 🧯 소화기 같은 도구를 먼저 고르세요.';
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('#extBar button'), function (b) {
      b.addEventListener('click', function () {
        S.ext = b.getAttribute('data-ext');
        Array.prototype.forEach.call(document.querySelectorAll('#extBar button'), function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      });
    });

    $('msize').addEventListener('input', function () {
      S.size = Number(this.value) || 26;
      $('layer').style.setProperty('--ms', S.size + 'px');
    });
    $('showLabels').addEventListener('change', function () {
      S.showLabels = this.checked;
      $('layer').classList.toggle('no-lb', !S.showLabels);
    });
    $('showNums').addEventListener('change', function () {
      S.showNums = this.checked;
      $('layer').classList.toggle('no-num', !S.showNums);
    });

    $('btnUndo').addEventListener('click', undo);
    $('btnClear').addEventListener('click', function () {
      if (!S.markers.length) return;
      if (!window.confirm('도면에 표시한 시설 ' + S.markers.length + '개를 모두 지울까요? (실행 취소로 되돌릴 수 있습니다)')) return;
      pushUndo();
      S.markers = [];
      S.selected = null;
      render();
      toast('전부 지웠습니다. 실행 취소로 되돌릴 수 있습니다.');
    });

    var selLabel = $('selLabel');
    selLabel.addEventListener('input', function () {
      var m = S.markers.filter(function (x) { return x.id === S.selected; })[0];
      if (!m) return;
      if (!labelUndoPushed) { pushUndo(); labelUndoPushed = true; }
      m.label = this.value.slice(0, 40);
      render();
    });
    $('selDel').addEventListener('click', removeSelected);
    $('selDone').addEventListener('click', function () { S.selected = null; render(); });
  }

  /* ---------------- 도면 넣기 ---------------- */
  function setImage(url, note) {
    var img = $('plan');
    img.onload = function () {
      S.img = url;
      S.natW = img.naturalWidth || 0;
      S.natH = img.naturalHeight || 0;
      img.hidden = false;
      $('stageEmpty').hidden = true;
      $('stage').style.minHeight = '0';
      if (note) toast(note);
      syncButtons();
      render();
    };
    img.onerror = function () { toast('이미지를 화면에 그리지 못했습니다. 다른 형식으로 저장해 올려 주세요.'); };
    img.src = url;
  }

  function loadFile(file) {
    if (!file) return;
    var name = (file.name || '').toLowerCase();
    if (/\.(png|jpe?g|webp|gif|bmp)$/.test(name) || /^image\//.test(file.type)) { loadImageFile(file); return; }
    if (/\.pdf$/.test(name) || file.type === 'application/pdf') { loadPdf(file); return; }
    if (/\.pptx$/.test(name) || /\.xlsx$/.test(name)) { loadZipOffice(file); return; }
    if (/\.(ppt|xls)$/.test(name)) {
      setLoadMsg('구형 .ppt·.xls 파일은 이미지를 직접 꺼낼 수 없습니다. 파워포인트·엑셀에서 <b>PDF로 저장</b>하거나 슬라이드를 <b>그림으로 저장</b>한 뒤 올려 주세요.');
      return;
    }
    setLoadMsg('지원하지 않는 형식입니다. 이미지(PNG·JPG·WEBP), PDF, PPTX, XLSX 파일을 올려 주세요.');
  }

  function setLoadMsg(html, isError) {
    var el = $('loadMsg');
    if (!el) return;
    el.innerHTML = html;
    el.style.color = isError ? '#b91c1c' : '';
  }

  function loadImageFile(file) {
    var fr = new FileReader();
    fr.onload = function () { setImage(String(fr.result), '도면을 불러왔습니다.'); };
    fr.onerror = function () { setLoadMsg('파일을 읽지 못했습니다.', true); };
    fr.readAsDataURL(file);
  }

  function loadPdf(file) {
    if (!window.pdfjsLib) { setLoadMsg('PDF를 읽는 스크립트를 불러오지 못했습니다. 잠시 뒤 다시 시도하거나 PDF를 이미지로 저장해 올려 주세요.', true); return; }
    setLoadMsg('PDF를 읽는 중…');
    $('stage').classList.add('busy');
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    file.arrayBuffer().then(function (buf) {
      return window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
    }).then(function (pdf) {
      pdfDoc = pdf;
      pdfPageNum = 1;
      pdfFileName = file.name || '';
      $('pdfBar').hidden = false;
      $('pdfName').textContent = pdfFileName;
      return renderPdfPage();
    }).catch(function () {
      $('stage').classList.remove('busy');
      setLoadMsg('PDF를 읽지 못했습니다. 암호가 걸렸거나 손상된 파일인지 확인해 주세요.', true);
    });
  }

  function renderPdfPage() {
    if (!pdfDoc) return Promise.resolve();
    $('pdfPage').textContent = pdfPageNum + ' / ' + pdfDoc.numPages;
    $('pdfPrev').disabled = pdfPageNum <= 1;
    $('pdfNext').disabled = pdfPageNum >= pdfDoc.numPages;
    $('stage').classList.add('busy');
    return pdfDoc.getPage(pdfPageNum).then(function (page) {
      var base = page.getViewport({ scale: 1 });
      var scale = Math.min(3, Math.max(1.8, 2200 / base.width)); /* 긴 변 2200px 근처로 */
      var vp = page.getViewport({ scale: scale });
      var cv = document.createElement('canvas');
      cv.width = Math.round(vp.width);
      cv.height = Math.round(vp.height);
      return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise.then(function () {
        $('stage').classList.remove('busy');
        setImage(cv.toDataURL('image/png'), 'PDF ' + pdfPageNum + '쪽 도면을 불러왔습니다.');
        setLoadMsg('PDF ' + pdfDoc.numPages + '쪽 중 ' + pdfPageNum + '쪽을 도면으로 쓰고 있습니다.');
      });
    }).catch(function () {
      $('stage').classList.remove('busy');
      setLoadMsg('이 페이지를 그리지 못했습니다. 다른 페이지를 골라 보세요.', true);
    });
  }

  function loadZipOffice(file) {
    if (!window.JSZip) { setLoadMsg('압축 파일을 읽는 스크립트를 불러오지 못했습니다. 잠시 뒤 다시 시도해 주세요.', true); return; }
    var isPpt = /\.pptx$/i.test(file.name);
    setLoadMsg('파일 안의 이미지를 찾는 중…');
    file.arrayBuffer().then(function (buf) {
      return window.JSZip.loadAsync(buf);
    }).then(function (zip) {
      var re = isPpt ? /^ppt\/media\//i : /^xl\/media\//i;
      var names = Object.keys(zip.files).filter(function (n) {
        return re.test(n) && /\.(png|jpe?g|gif|bmp|webp)$/i.test(n) && !zip.files[n].dir;
      }).sort();
      if (!names.length) {
        setLoadMsg('이 파일에는 넣어 둔 이미지가 없습니다. 도형으로 직접 그린 도면은 ' +
          (isPpt ? '파워포인트에서 PDF로 저장' : '엑셀에서 PDF로 저장') +
          '하거나 그림으로 저장한 뒤 올려 주세요.', true);
        $('mediaPick').hidden = true;
        return;
      }
      setLoadMsg('이미지 ' + names.length + '개를 찾았습니다. 도면으로 쓸 이미지를 고르세요.');
      $('mpCount').textContent = '(' + names.length + '개)';
      $('mpGrid').innerHTML = '';
      var shown = names.slice(0, 60);
      var jobs = shown.map(function (n, i) {
        return zip.files[n].async('base64').then(function (b64) {
          var ext = (n.split('.').pop() || 'png').toLowerCase();
          var mime = ext === 'jpg' ? 'jpeg' : ext;
          var url = 'data:image/' + mime + ';base64,' + b64;
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mp-item';
          btn.title = n;
          btn.innerHTML = '<img src="' + url + '" alt="' + esc(n) + '" loading="lazy"><span class="nm">' + esc(n.replace(/^.*\//, '')) + '</span>';
          btn.addEventListener('click', function () {
            setImage(url, '파일 안 이미지를 도면으로 넣었습니다.');
            $('mediaPick').hidden = true;
          });
          return btn;
        });
      });
      return Promise.all(jobs).then(function (btns) {
        btns.forEach(function (b) { $('mpGrid').appendChild(b); });
        $('mediaPick').hidden = false;
        if (names.length > shown.length) {
          setLoadMsg('이미지가 많아 앞 ' + shown.length + '개만 보여 줍니다. 다른 이미지가 필요하면 파일을 나눠 올려 주세요.');
        }
      });
    }).catch(function () {
      setLoadMsg('PPTX·XLSX 파일을 열지 못했습니다. 암호가 걸렸는지 확인하거나 PDF로 저장해 올려 주세요.', true);
    });
  }

  function bindUpload() {
    var input = $('file'), drop = $('drop');
    $('btnPick').addEventListener('click', function () { input.click(); });
    drop.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () {
      var f = input.files && input.files[0];
      input.value = '';
      loadFile(f);
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('hot'); });
      $('stage').addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('hot'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function () { drop.classList.remove('hot'); });
      $('stage').addEventListener(ev, function () { drop.classList.remove('hot'); });
    });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      loadFile(f);
    });
    $('stage').addEventListener('drop', function (e) {
      e.preventDefault();
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      loadFile(f);
    });

    $('pdfPrev').addEventListener('click', function () {
      if (!pdfDoc || pdfPageNum <= 1) return;
      pdfPageNum -= 1;
      renderPdfPage();
    });
    $('pdfNext').addEventListener('click', function () {
      if (!pdfDoc || pdfPageNum >= pdfDoc.numPages) return;
      pdfPageNum += 1;
      renderPdfPage();
    });

    $('btnSample').addEventListener('click', function () {
      $('stage').classList.add('busy');
      setTimeout(function () {
        var url = drawSamplePlan();
        setImage(url, '샘플 공장 1층 도면을 넣었습니다. 바로 표시해 보세요.');
        if (!$('docTitle').value) $('docTitle').value = '샘플 공장 1층 소방시설 배치도';
        if (!$('docFloor').value) $('docFloor').value = '1층 / 조립동·도장동';
        $('stage').classList.remove('busy');
      }, 30);
    });

    var jsonInput = $('jsonFile');
    $('btnJsonLoad').addEventListener('click', function () { jsonInput.click(); });
    jsonInput.addEventListener('change', function () {
      var f = jsonInput.files && jsonInput.files[0];
      jsonInput.value = '';
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var d = JSON.parse(String(fr.result));
          if (!d || d.app !== 'safetytools-fire-map' || !Array.isArray(d.markers)) throw new Error('bad');
          S.markers = d.markers.filter(function (m) {
            return m && TYPES[m.type] && isFinite(m.x) && isFinite(m.y);
          }).map(function (m, i) {
            return {
              id: 'm' + (i + 1), type: m.type, x: clamp(Number(m.x), 0, 100), y: clamp(Number(m.y), 0, 100),
              label: m.label ? String(m.label).slice(0, 40) : '', ext: m.ext || '', seq: i,
              num: m.num || 0
            };
          });
          S.seq = S.markers.length;
          undoStack = [];
          S.selected = null;
          if (d.doc) {
            $('docTitle').value = d.doc.title || '';
            $('docFloor').value = d.doc.floor || '';
            $('docDate').value = d.doc.date || todayStr();
          }
          if (d.view) {
            S.size = clamp(Number(d.view.size) || 26, 16, 46);
            $('msize').value = S.size;
            S.showLabels = d.view.showLabels !== false;
            S.showNums = d.view.showNums !== false;
            $('showLabels').checked = S.showLabels;
            $('showNums').checked = S.showNums;
          }
          if (d.image) {
            setImage(d.image, '작업본을 불러왔습니다. 이어서 수정하세요.');
          } else {
            render();
            toast('작업본을 불러왔습니다.');
          }
        } catch (e) {
          toast('작업본 파일을 읽지 못했습니다. 이 도구에서 저장한 JSON인지 확인해 주세요.');
        }
      };
      fr.onerror = function () { toast('파일을 읽지 못했습니다.'); };
      fr.readAsText(f);
    });
  }

  /* ---------------- 결과물 합성 ---------------- */
  var EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","EmojiOne Color",sans-serif';
  var KR_FONT = 'Pretendard,"Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif';

  function legendRows() {
    var c = counts(), rows = [];
    ORDER.forEach(function (key) {
      var n = c.all[key] || 0;
      if (!n) return;
      var t = TYPES[key];
      var row = { emo: t.emo, name: t.name, unit: t.unit, count: n, sub: '' };
      if (key === 'ext') {
        var parts = Object.keys(c.ext).map(function (k) { return k + ' ' + c.ext[k]; });
        if (parts.length > 1) row.sub = parts.join(' · ');
      }
      rows.push(row);
    });
    return rows;
  }

  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.arcTo(x + w, y, x + w, y + rr, rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
    ctx.lineTo(x + rr, y + h);
    ctx.arcTo(x, y + h, x, y + h - rr, rr);
    ctx.lineTo(x, y + rr);
    ctx.arcTo(x, y, x + rr, y, rr);
    ctx.closePath();
  }

  function buildComposite() {
    if (!S.img) return Promise.reject(new Error('no image'));
    return loadImage(S.img).then(function (img) {
      var W = 2000, PAD = 56;
      var drawW = W - PAD * 2;
      var ratio = (img.naturalHeight || 1) / (img.naturalWidth || 1);
      var drawH = Math.round(drawW * ratio);

      var title = ($('docTitle').value || '').trim() || '소방시설 배치도';
      var floor = ($('docFloor').value || '').trim();
      var dateV = $('docDate').value || todayStr();
      var cnt = counts();
      var siteTotal = SITE_TYPES.reduce(function (n, k) { return n + (cnt.all[k] || 0); }, 0);

      var rows = legendRows();
      var rowH = 40, legendPad = 18;
      var legendH = legendPad * 2 + 52 + rows.length * rowH;

      var headBlock = 62 + (floor ? 40 : 0) + 30 + 28;
      var imgTop = PAD + headBlock;
      var legendTop = imgTop + drawH + 36;
      var footTop = legendTop + legendH + 26;
      var H = Math.round(footTop + 34 + PAD);

      var cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      var ctx = cv.getContext('2d');

      /* 바탕 */
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);

      /* 머리말 */
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 46px ' + KR_FONT;
      ctx.fillText(title, PAD, PAD);

      var y = PAD + 62;
      if (floor) {
        ctx.font = '600 26px ' + KR_FONT;
        ctx.fillStyle = '#334155';
        ctx.fillText(floor, PAD, y);
        y += 40;
      }
      ctx.font = '600 24px ' + KR_FONT;
      ctx.fillStyle = '#64748b';
      ctx.fillText('작성일 ' + dateLabel(dateV) + '   ·   표시 시설 ' + siteTotal + '개' +
        (cnt.all.memo ? '   ·   메모 ' + cnt.all.memo + '개' : ''), PAD, y);
      y += 30;

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD, y + 6);
      ctx.lineTo(W - PAD, y + 6);
      ctx.stroke();

      /* 도면 */
      ctx.drawImage(img, PAD, imgTop, drawW, drawH);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(PAD, imgTop, drawW, drawH);

      /* 마커 */
      var rr = Math.max(18, Math.round(drawW * 0.0135));
      S.markers.forEach(function (m) {
        var cx = PAD + (m.x / 100) * drawW;
        var cy = imgTop + (m.y / 100) * drawH;
        drawMarker(ctx, m, cx, cy, rr, imgTop, imgTop + drawH);
      });

      /* 범례 */
      var lx = PAD, lw = drawW;
      ctx.fillStyle = '#f8fafc';
      roundRect(ctx, lx, legendTop, lw, legendH, 14);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      roundRect(ctx, lx, legendTop, lw, legendH, 14);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = '800 26px ' + KR_FONT;
      ctx.fillStyle = '#0f172a';
      ctx.fillText('시설별 수량', lx + 22, legendTop + legendPad);
      ctx.textAlign = 'right';
      ctx.font = '700 21px ' + KR_FONT;
      ctx.fillStyle = '#64748b';
      ctx.fillText('도면에 표시한 위치 기준 자동 집계', lx + lw - 22, legendTop + legendPad + 4);

      var lineY = legendTop + legendPad + 44;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx + 22, lineY);
      ctx.lineTo(lx + lw - 22, lineY);
      ctx.stroke();

      var rowsTop = lineY + 10;
      if (!rows.length) {
        ctx.textAlign = 'left';
        ctx.font = '600 24px ' + KR_FONT;
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('표시한 시설이 없습니다.', lx + 22, rowsTop + 6);
      } else {
        var cols = rows.length > 4 ? 2 : 1;
        var perCol = Math.ceil(rows.length / cols);
        var colW = (lw - 44) / cols;
        rows.forEach(function (row, i) {
          var col = Math.floor(i / perCol);
          var lineNo = i % perCol;
          var bx = lx + 22 + col * colW;
          var by = rowsTop + lineNo * rowH;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = '28px ' + EMOJI_FONT;
          ctx.fillStyle = '#0f172a';
          ctx.fillText(row.emo, bx, by + rowH / 2 - 4);
          ctx.font = '700 25px ' + KR_FONT;
          ctx.fillStyle = '#334155';
          ctx.fillText(row.name + (row.sub ? ' (' + row.sub + ')' : ''), bx + 42, by + rowH / 2 - 4);
          ctx.textAlign = 'right';
          ctx.font = '800 25px ' + KR_FONT;
          ctx.fillStyle = '#0f172a';
          ctx.fillText(row.count + ' ' + row.unit, bx + colW - 30, by + rowH / 2 - 4);
        });
      }

      /* 꼬리말 */
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD, footTop);
      ctx.lineTo(W - PAD, footTop);
      ctx.stroke();
      ctx.font = '600 21px ' + KR_FONT;
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('세이프티툴즈 SafetyTools · 소방시설 배치도(참고용)', PAD, footTop + 14);
      ctx.textAlign = 'right';
      ctx.fillText('safetytools.app/fire-map', W - PAD, footTop + 14);

      return cv;
    });
  }

  function drawMarker(ctx, m, cx, cy, rr, top, bottom) {
    var t = TYPES[m.type] || TYPES.memo;
    /* 흰 원 + 색 테두리 */
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.lineWidth = Math.max(3, rr * 0.16);
    ctx.strokeStyle = t.color;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    /* 이모지 */
    ctx.font = Math.round(rr * 1.12) + 'px ' + EMOJI_FONT;
    ctx.fillStyle = '#0f172a';
    ctx.fillText(t.emo, cx, cy + rr * 0.04);

    /* 순번 */
    if (S.showNums) {
      var nr = Math.max(11, Math.round(rr * 0.5));
      var nx = cx + rr * 0.78, ny = cy - rr * 0.78;
      ctx.beginPath();
      ctx.arc(nx, ny, nr, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 ' + Math.round(nr * 1.15) + 'px ' + KR_FONT;
      ctx.fillText(String(m.num), nx, ny + 1);
    }

    /* 라벨 */
    if (S.showLabels) {
      var txt = markerLabel(m);
      if (txt) {
        var fs = Math.max(17, Math.round(rr * 0.7));
        ctx.font = '700 ' + fs + 'px ' + KR_FONT;
        var tw = ctx.measureText(txt).width;
        var bw = tw + 20, bh = fs + 14;
        var bx = clamp(cx - bw / 2, 4, 1996 - bw);
        var by = cy + rr + 6;
        if (by + bh > bottom) by = cy - rr - bh - 6;
        by = clamp(by, top + 2, bottom - bh - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        roundRect(ctx, bx, by, bw, bh, 7);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        roundRect(ctx, bx, by, bw, bh, 7);
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 ' + fs + 'px ' + KR_FONT;
        ctx.fillText(txt, bx + bw / 2, by + bh / 2 + 1);
      }
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
  }

  function canvasBlob(cv) {
    return new Promise(function (resolve, reject) {
      if (!cv || !cv.toBlob) { reject(new Error('no canvas')); return; }
      cv.toBlob(function (b) { b ? resolve(b) : reject(new Error('toBlob failed')); }, 'image/png');
    });
  }

  function composeBlob() {
    return buildComposite().then(canvasBlob);
  }

  function fileBase() {
    var t = ($('docTitle').value || '').trim() || '소방시설배치도';
    var d = $('docDate').value || todayStr();
    return '소방배치도_' + safeName(t) + '_' + d;
  }

  function bindExport() {
    $('btnPng').addEventListener('click', function () {
      var btn = this;
      btn.disabled = true;
      composeBlob().then(function (blob) {
        download(blob, fileBase() + '.png');
        toast('PNG로 저장했습니다.');
      }).catch(function () {
        toast('이미지를 만들지 못했습니다. 도면을 다시 불러와 주세요.');
      }).then(function () { btn.disabled = false; });
    });

    $('btnShare').addEventListener('click', function () {
      var btn = this;
      btn.disabled = true;
      composeBlob().then(function (blob) {
        var file = null;
        try {
          file = new File([blob], fileBase() + '.png', { type: 'image/png' });
        } catch (e) { file = null; }
        var canFile = file && navigator.canShare && navigator.canShare({ files: [file] });
        if (canFile && navigator.share) {
          return navigator.share({
            files: [file],
            title: ($('docTitle').value || '소방시설 배치도'),
            text: '소방시설 배치도입니다. (' + dateLabel($('docDate').value || todayStr()) + ')'
          }).catch(function (err) {
            if (err && err.name === 'AbortError') return; /* 사용자가 취소 */
            download(blob, fileBase() + '.png');
            toast('공유 창을 열지 못해 PNG로 저장했습니다.');
          });
        }
        download(blob, fileBase() + '.png');
        toast('이 브라우저는 앱 공유를 지원하지 않아 PNG로 저장했습니다. 카톡·메일에 붙여넣으세요.');
      }).catch(function () {
        toast('이미지를 만들지 못했습니다. 도면을 다시 불러와 주세요.');
      }).then(function () { btn.disabled = false; });
    });

    $('btnCopyImg').addEventListener('click', function () {
      var btn = this;
      btn.disabled = true;
      if (!navigator.clipboard || !window.ClipboardItem) {
        composeBlob().then(function (blob) {
          download(blob, fileBase() + '.png');
          toast('이 브라우저는 이미지 복사를 지원하지 않아 PNG로 저장했습니다.');
        }).catch(function () { toast('이미지를 만들지 못했습니다.'); })
          .then(function () { btn.disabled = false; });
        return;
      }
      var blobPromise = composeBlob();
      var item;
      try {
        /* Chrome은 Promise<Blob> 을 그대로 넘기는 방식을 지원한다(사용자 동작 안에서 호출되어야 함) */
        item = new window.ClipboardItem({ 'image/png': blobPromise });
      } catch (e) {
        item = null;
      }
      var writePromise = item
        ? navigator.clipboard.write([item])
        : blobPromise.then(function (blob) {
            return navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
          });
      writePromise.then(function () {
        toast('배치도 이미지를 복사했습니다. 카톡·메일에서 Ctrl+V로 붙여넣으세요.');
      }).catch(function () {
        return blobPromise.then(function (blob) {
          download(blob, fileBase() + '.png');
          toast('이미지 복사가 막혀 PNG로 저장했습니다. 파일을 카톡에 끌어다 놓으세요.');
        }).catch(function () { toast('이미지를 만들지 못했습니다.'); });
      }).then(function () { btn.disabled = false; });
    });

    $('btnLink').addEventListener('click', function () {
      var url = location.origin + '/fire-map';
      function done() {
        toast('링크를 복사했습니다. 도면 자체를 링크로 보내는 기능은 서버 저장소 연동 후 지원 예정입니다.');
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () { fallbackCopy(url); done(); });
      } else {
        fallbackCopy(url);
        done();
      }
    });

    $('btnPrint').addEventListener('click', function () {
      var btn = this;
      btn.disabled = true;
      buildComposite().then(function (cv) {
        var area = $('printArea');
        area.innerHTML = '<img src="' + cv.toDataURL('image/png') + '" alt="소방시설 배치도">';
        /* A4 한 장에 들어가도록 결과물 비율에 맞춰 가로·세로를 고른다 */
        var rule = document.getElementById('printPageRule');
        if (!rule) {
          rule = document.createElement('style');
          rule.id = 'printPageRule';
          document.head.appendChild(rule);
        }
        rule.textContent = '@page { size: A4 ' + ((cv.height / cv.width) > 0.69 ? 'portrait' : 'landscape') + '; margin: 8mm; }';
        document.body.classList.add('fm-printing');
        setTimeout(function () {
          window.print();
          btn.disabled = false;
        }, 80);
      }).catch(function () {
        toast('인쇄용 이미지를 만들지 못했습니다.');
        btn.disabled = false;
      });
    });

    window.addEventListener('afterprint', function () {
      document.body.classList.remove('fm-printing');
    });

    $('btnJsonSave').addEventListener('click', function () {
      var data = {
        app: 'safetytools-fire-map',
        v: 1,
        savedAt: new Date().toISOString(),
        doc: { title: $('docTitle').value, floor: $('docFloor').value, date: $('docDate').value },
        view: { size: S.size, showLabels: S.showLabels, showNums: S.showNums },
        image: S.img,
        markers: S.markers.map(function (m) {
          return { type: m.type, x: m.x, y: m.y, label: m.label, ext: m.ext, num: m.num };
        })
      };
      try {
        download(new Blob([JSON.stringify(data)], { type: 'application/json' }), fileBase() + '.json');
        toast('작업본을 저장했습니다. 다음에 「작업본 불러오기」로 열 수 있습니다.');
      } catch (e) {
        toast('작업본을 저장하지 못했습니다. 도면 이미지가 너무 클 수 있습니다.');
      }
    });
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    } catch (e) { /* 복사 실패는 토스트로만 알린다 */ }
  }

  /* ---------------- 샘플 공장 도면 ---------------- */
  function drawSamplePlan() {
    var W = 1600, H = 1000, k = 2; /* 3200 × 2000 으로 그린다 */
    var cv = document.createElement('canvas');
    cv.width = W * k;
    cv.height = H * k;
    var ctx = cv.getContext('2d');
    ctx.scale(k, k);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    function rect(x, y, w, h, fill, stroke, lw) {
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.strokeRect(x, y, w, h); }
    }
    function wall(x1, y1, x2, y2, w) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = w || 7;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    function wallGap(x1, y1, x2, y2, gapFrom, gapTo, w) {
      /* gapFrom~gapTo 구간을 비운 벽 (문 자리) */
      var horiz = (y1 === y2);
      if (horiz) {
        wall(x1, y1, gapFrom, y2, w);
        wall(gapTo, y1, x2, y2, w);
      } else {
        wall(x1, y1, x2, gapFrom, w);
        wall(x1, gapTo, x2, y2, w);
      }
    }
    function label(txt, x, y, size, color, weight) {
      ctx.font = (weight || 700) + ' ' + (size || 20) + 'px ' + KR_FONT;
      ctx.fillStyle = color || '#334155';
      ctx.fillText(txt, x, y);
    }
    function sub(txt, x, y) { label(txt, x, y, 14, '#94a3b8', 600); }

    /* 바탕 */
    rect(0, 0, W, H, '#ffffff');

    /* 바닥 */
    rect(70, 70, 1460, 860, '#fcfdfe', null);

    /* 외벽 */
    wall(70, 70, 1530, 70);
    wall(70, 930, 270, 930); wall(330, 930, 1400, 930); wall(1460, 930, 1530, 930);
    wall(70, 70, 70, 930); wall(1530, 70, 1530, 930);

    /* 내부 벽 */
    wallGap(880, 70, 880, 600, 300, 400);        /* 조립동 ↔ 도장동·창고 */
    wallGap(70, 600, 880, 600, 420, 530);        /* 조립동 ↔ 사무동 */
    wall(880, 380, 1530, 380);                   /* 도장동 ↔ 자재창고 */
    wallGap(1180, 600, 1180, 930, 700, 800);     /* 복도 ↔ 화장실 */
    wallGap(880, 600, 1180, 600, 960, 1060);      /* 복도 위쪽 */

    /* 문 표시 */
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    [[880, 300, 880, 400], [420, 600, 530, 600], [1180, 700, 1180, 800], [960, 600, 1060, 600]].forEach(function (d) {
      ctx.beginPath();
      ctx.moveTo(d[0], d[1]);
      ctx.lineTo(d[2], d[3]);
      ctx.stroke();
    });

    /* 기둥 */
    for (var gx = 200; gx <= 800; gx += 200) {
      for (var gy = 200; gy <= 520; gy += 160) rect(gx, gy, 26, 26, '#cbd5e1', '#94a3b8', 1.5);
    }

    /* 방 이름 */
    label('조립동 A', 110, 110, 30, '#0f172a', 800);
    sub('120 m × 96 m · 상시 24명', 112, 142);
    label('도장동', 910, 110, 30, '#0f172a', 800);
    sub('도장부스 2기', 912, 142);
    label('자재창고', 910, 410, 30, '#0f172a', 800);
    sub('랙 5열', 912, 442);
    label('사무동·회의실', 110, 640, 30, '#0f172a', 800);
    label('복도·계단', 910, 640, 24, '#0f172a', 800);
    label('화장실·탈의', 1210, 640, 24, '#0f172a', 800);

    /* 조립동: 프레스 3대 + 컨베이어 */
    rect(130, 210, 170, 110, '#eef2f7', '#cbd5e1', 2);
    label('프레스 1', 150, 265, 18, '#475569');
    rect(130, 350, 170, 110, '#eef2f7', '#cbd5e1', 2);
    label('프레스 2', 150, 405, 18, '#475569');
    rect(360, 210, 170, 110, '#eef2f7', '#cbd5e1', 2);
    label('프레스 3', 380, 265, 18, '#475569');
    rect(360, 350, 440, 46, '#e8eef6', '#cbd5e1', 2);
    label('컨베이어', 520, 373, 16, '#475569');

    /* 도장동: 부스 */
    rect(920, 180, 210, 140, '#f3f7fb', '#cbd5e1', 2);
    label('도장부스 1', 940, 250, 18, '#475569');
    rect(1180, 180, 210, 140, '#f3f7fb', '#cbd5e1', 2);
    label('도장부스 2', 1200, 250, 18, '#475569');

    /* 자재창고: 랙 */
    for (var r = 0; r < 5; r++) {
      rect(910, 470 + r * 22, 590, 14, '#eef2f7', '#dbe3ec', 1);
    }

    /* 사무동: 책상 */
    for (var d = 0; d < 4; d++) {
      rect(130 + d * 130, 720, 90, 60, '#eef2f7', '#cbd5e1', 1.5);
      rect(130 + d * 130, 810, 90, 60, '#eef2f7', '#cbd5e1', 1.5);
    }
    rect(690, 700, 150, 190, '#f3f7fb', '#cbd5e1', 2);
    label('회의실', 710, 760, 18, '#475569');

    /* 복도 계단 */
    rect(950, 700, 170, 190, '#f3f7fb', '#cbd5e1', 2);
    for (var s = 0; s < 7; s++) {
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(950, 710 + s * 25);
      ctx.lineTo(1120, 710 + s * 25);
      ctx.stroke();
    }
    label('계단', 990, 800, 16, '#475569');

    /* 화장실 구분 */
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(1210, 760);
    ctx.lineTo(1500, 760);
    ctx.stroke();
    label('탈의', 1380, 700, 16, '#475569');
    label('화장실', 1380, 820, 16, '#475569');

    /* 출입구 */
    label('▲ 정문', 300, 955, 20, '#0f172a', 800);
    label('▲ 비상구', 1430, 955, 20, '#0f172a', 800);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(300, 930); ctx.lineTo(300, 900);
    ctx.moveTo(290, 912); ctx.lineTo(300, 900); ctx.lineTo(310, 912);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1430, 930); ctx.lineTo(1430, 900);
    ctx.moveTo(1420, 912); ctx.lineTo(1430, 900); ctx.lineTo(1440, 912);
    ctx.stroke();

    /* 도면 정보 (제목·작성일은 결과물 머리말에 들어가므로 도면 안에는 넣지 않는다) */
    sub('샘플 도면 · 축척 없음', 690, 962);

    return cv.toDataURL('image/png');
  }

  /* ---------------- 시작 ---------------- */
  function init() {
    if (!$('stage')) return;
    $('docDate').value = todayStr();
    bindStage();
    bindTools();
    bindUpload();
    bindExport();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 테스트·디버깅용 (window.onerror 점검 스크립트가 상태를 읽는다) */
  window.SafetyFireMap = {
    state: S,
    drawSamplePlan: drawSamplePlan,
    buildComposite: buildComposite
  };
})();
