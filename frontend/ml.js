// ================================================================
// ML.JS - Frontend connector for the Python prediction API
// ================================================================

const MLEngine = (() => {
  const API_BASE = window.location.protocol === 'file:'
    ? 'http://localhost:8000'
    : window.location.origin;

  let status = {
    done: false,
    model: 'Python ensemble',
    records: DATASET.length,
    dateFrom: DATASET[0].dt,
    dateTo: DATASET[DATASET.length - 1].dt
  };
  let readyCallbacks = [];

  async function getJson(path) {
    const res = await fetch(`${API_BASE}${path}`);
    if (!res.ok) throw new Error(`Python ML API error: ${res.status}`);
    return res.json();
  }

  async function connect() {
    try {
      const apiStatus = await getJson('/api/status');
      status = { ...status, ...apiStatus, done: true };
      readyCallbacks.forEach(fn => fn(status));
      readyCallbacks = [];
    } catch (err) {
      console.error('[ML] Python server is not reachable.', err);
      status = { ...status, done: false, error: err.message };
    }
  }

  function onReady(fn) {
    if (status.done) fn(status);
    else readyCallbacks.push(fn);
  }

  function getStatus() {
    return status;
  }

  function getDatasetStats() {
    return {
      total: DATASET.length,
      avg: DS_AVG,
      low_t: DS_LOW,
      high_t: DS_HIGH,
      dateFrom: DATASET[0].dt,
      dateTo: DATASET[DATASET.length - 1].dt
    };
  }

  function getLevel(v) {
    return v < DS_LOW ? 'Low' : v > DS_HIGH ? 'High' : 'Medium';
  }

  function getRecordsBetween(from, to) {
    return DATASET.filter(r => r.dt >= from && r.dt <= to);
  }

  async function predictRange(from, to) {
    const data = await getJson(`/api/predict-range?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
    return data.predictions || [];
  }

  async function predict7Days() {
    const data = await getJson('/api/predict-7');
    return data.predictions || [];
  }

  async function predictForDate(date) {
    return getJson(`/api/predict-date?date=${encodeURIComponent(date)}`);
  }

  connect();

  return {
    onReady,
    getStatus,
    getDatasetStats,
    getLevel,
    getRecordsBetween,
    predictRange,
    predict7Days,
    predictForDate
  };
})();
