/*!
 * 세이프티툴즈 — MSDS 대장 로컬 저장소 (IndexedDB)
 * 브라우저 안에서만 저장한다(서버 전송 없음). msds.html 「대장에 추가」와 msds-ledger.html이 함께 쓴다.
 */
(function (root) {
  'use strict';
  var DB_NAME = 'safetytools_msds', STORE = 'products', VERSION = 1;
  var dbp = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (resolve, reject) {
      if (!root.indexedDB) { reject(new Error('이 브라우저에서는 IndexedDB를 쓸 수 없습니다.')); return; }
      var req = root.indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          var st = db.createObjectStore(STORE, { keyPath: 'id' });
          st.createIndex('addedAt', 'addedAt');
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbp;
  }

  function tx(mode) {
    return open().then(function (db) {
      return db.transaction(STORE, mode).objectStore(STORE);
    });
  }

  function put(product) {
    return tx('readwrite').then(function (st) {
      return new Promise(function (resolve, reject) {
        var req = st.put(product);
        req.onsuccess = function () { resolve(product); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function all() {
    return tx('readonly').then(function (st) {
      return new Promise(function (resolve, reject) {
        var out = [], req = st.openCursor();
        req.onsuccess = function () {
          var c = req.result;
          if (c) { out.push(c.value); c.continue(); }
          else resolve(out.sort(function (a, b) { return (a.addedAt || 0) - (b.addedAt || 0); }));
        };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function remove(id) {
    return tx('readwrite').then(function (st) {
      return new Promise(function (resolve, reject) {
        var req = st.delete(id);
        req.onsuccess = function () { resolve(true); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  function clear() {
    return tx('readwrite').then(function (st) {
      return new Promise(function (resolve, reject) {
        var req = st.clear();
        req.onsuccess = function () { resolve(true); };
        req.onerror = function () { reject(req.error); };
      });
    });
  }

  root.MsdsStore = { open: open, put: put, all: all, remove: remove, clear: clear, DB_NAME: DB_NAME };
})(typeof globalThis !== 'undefined' ? globalThis : this);
