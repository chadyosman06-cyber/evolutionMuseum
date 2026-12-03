/* MUSEUM 2046 — persisted progress.
 * localStorage when available (every access in try/catch), in-memory otherwise. */
(function () {
  'use strict';
  var M = window.M46;
  var KEY = M.config.STORAGE_KEY;
  var listeners = [];
  var memoryCopy = null;
  var storageOk = true;

  function defaults() {
    return {
      visitedYears: [],
      investigationUnlocked: false,
      examined: [],
      evidence: [],          // [{exhibitId, factId}]
      found: [],             // [anomalyId]
      falseReports: 0,
      portraitViews: 0,
      echoSeen: false,
      loopCount: 0,
      archiveUnlocked: false,
      archiveSeen: false     // the reveal sequence has already played once this loop
    };
  }

  function arr(v, test) { return Array.isArray(v) ? v.filter(test) : []; }
  function num(v) { return typeof v === 'number' && isFinite(v) && v >= 0 ? Math.floor(v) : 0; }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  /* Accept only well-formed data so a corrupted or outdated save never breaks the page. */
  function sanitize(raw) {
    var d = defaults();
    if (!raw || typeof raw !== 'object') return d;
    var isStr = function (x) { return typeof x === 'string'; };
    d.visitedYears = uniq(arr(raw.visitedYears, function (y) { return typeof y === 'number' && y >= 2006 && y <= 2046; }));
    d.investigationUnlocked = raw.investigationUnlocked === true;
    d.examined = uniq(arr(raw.examined, function (id) { return isStr(id) && !!M.data.exhibit(id); }));
    d.evidence = arr(raw.evidence, function (e) {
      return e && isStr(e.exhibitId) && isStr(e.factId) && !!M.data.exhibit(e.exhibitId);
    }).map(function (e) { return { exhibitId: e.exhibitId, factId: e.factId }; });
    d.found = uniq(arr(raw.found, function (id) { return isStr(id) && !!M.data.anomaly(id); }));
    d.falseReports = num(raw.falseReports);
    d.portraitViews = num(raw.portraitViews);
    d.echoSeen = raw.echoSeen === true;
    d.loopCount = num(raw.loopCount);
    d.archiveUnlocked = raw.archiveUnlocked === true;
    d.archiveSeen = raw.archiveSeen === true;
    return d;
  }

  function read() {
    try {
      var s = window.localStorage.getItem(KEY);
      if (s) return sanitize(JSON.parse(s));
      if (memoryCopy) return sanitize(memoryCopy);
      return defaults();
    } catch (e) {
      storageOk = false;
      return memoryCopy ? sanitize(memoryCopy) : defaults();
    }
  }

  var state = read();

  function persist() {
    memoryCopy = JSON.parse(JSON.stringify(state));
    try { window.localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { storageOk = false; }
  }

  function emit(change) {
    listeners.slice().forEach(function (fn) {
      try { fn(state, change || {}); } catch (e) { /* a listener must never break the rest */ }
    });
  }

  M.state = {
    get: function () { return state; },
    storageAvailable: function () { return storageOk; },
    /* fn mutates the draft; change describes what happened for listeners. */
    update: function (fn, change) {
      fn(state);
      persist();
      emit(change);
    },
    on: function (fn) { listeners.push(fn); },
    reset: function (opts) {
      var loop = opts && typeof opts.loopCount === 'number' ? opts.loopCount : 0;
      state = defaults();
      state.loopCount = loop;
      persist();
      emit({ type: 'reset' });
    },
    /* helpers */
    hasEvidence: function (exhibitId, factId) {
      return state.evidence.some(function (e) { return e.exhibitId === exhibitId && (factId == null || e.factId === factId); });
    },
    isFound: function (anomalyId) { return state.found.indexOf(anomalyId) !== -1; },
    exhibitFound: function (exhibitId) {
      var a = M.data.anomalyFor(exhibitId);
      return !!a && state.found.indexOf(a.id) !== -1;
    }
  };
})();
