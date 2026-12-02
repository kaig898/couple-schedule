(function (App) {
  const SYNC_CFG_KEY = 'couplesync_cloud_cfg_v1';
  let lastRemoteUpdatedAt = null;
  let syncTimer = null;
  let isSyncing = false;

  App.getSyncConfig = function () {
    const fileCfg = window.COUPLE_SYNC_CONFIG || {};
    let localCfg = {};
    try {
      localCfg = JSON.parse(localStorage.getItem(SYNC_CFG_KEY) || '{}');
    } catch (e) {}
    return {
      url: (localCfg.url || fileCfg.SUPABASE_URL || '').replace(/\/+$/, ''),
      key: localCfg.key || fileCfg.SUPABASE_ANON_KEY || '',
      roomId: localCfg.roomId || fileCfg.ROOM_ID || 'jason-family-2026'
    };
  };

  App.saveSyncConfig = function (url, key, roomId) {
    try {
      localStorage.setItem(SYNC_CFG_KEY, JSON.stringify({
        url: (url || '').trim().replace(/\/+$/, ''),
        key: (key || '').trim(),
        roomId: (roomId || 'jason-family-2026').trim()
      }));
    } catch (e) {}
  };

  function buildHeaders(key, extra) {
    const h = { 'apikey': key };
    if (key && key.startsWith('eyJ')) {
      h['Authorization'] = `Bearer ${key}`;
    }
    return Object.assign(h, extra || {});
  }

  function updateSyncBadge(statusText, ok) {
    const badge = document.querySelector('.live-badge');
    if (!badge) return;
    if (ok) {
      badge.innerHTML = `<span class="live-dot"></span>${App.escapeHtml(statusText)}`;
      badge.style.color = '#34d399';
      badge.style.borderColor = 'rgba(16, 185, 129, 0.3)';
    } else {
      badge.innerHTML = `<span class="live-dot" style="background:#fbbf24;"></span>${App.escapeHtml(statusText)}`;
      badge.style.color = '#fbbf24';
      badge.style.borderColor = 'rgba(245, 158, 11, 0.35)';
    }
  }

  function extractSyncPayload() {
    return {
      events: App.state.events,
      todos: App.state.todos,
      countdowns: App.state.countdowns,
      expenses: App.state.expenses,
      config: App.state.config
    };
  }

  function applyRemotePayload(payload) {
    if (!payload || typeof payload !== 'object') return;
    if (Array.isArray(payload.events)) App.state.events = payload.events;
    if (Array.isArray(payload.todos)) App.state.todos = payload.todos;
    if (Array.isArray(payload.countdowns)) App.state.countdowns = payload.countdowns;
    if (Array.isArray(payload.expenses)) App.state.expenses = payload.expenses;
    if (payload.config && typeof payload.config === 'object') {
      const defCfg = JSON.parse(JSON.stringify(App.defaultConfig));
      App.state.config = {
        ...defCfg,
        ...payload.config,
        tabLabels: { ...defCfg.tabLabels, ...(payload.config.tabLabels || {}) },
        features: { ...defCfg.features, ...(payload.config.features || {}) },
        roles: {
          me: { ...defCfg.roles.me, ...((payload.config.roles && payload.config.roles.me) || {}) },
          wife: { ...defCfg.roles.wife, ...((payload.config.roles && payload.config.roles.wife) || {}) },
          son: { ...defCfg.roles.son, ...((payload.config.roles && payload.config.roles.son) || {}) },
          both: { ...defCfg.roles.both, ...((payload.config.roles && payload.config.roles.both) || {}) }
        }
      };
    }
    try {
      localStorage.setItem('couple_schedule_v1_data', JSON.stringify(App.state));
    } catch (e) {}
  }

  App.pullFromCloud = async function (silent) {
    const cfg = App.getSyncConfig();
    if (!cfg.url || !cfg.key) {
      updateSyncBadge('本機', false);
      return false;
    }
    try {
      const endpoint = `${cfg.url}/rest/v1/family_store?room_id=eq.${encodeURIComponent(cfg.roomId)}&select=payload,updated_at`;
      const res = await fetch(endpoint, {
        headers: buildHeaders(cfg.key)
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const rows = await res.json();
      if (rows && rows.length > 0) {
        const row = rows[0];
        if (row.updated_at !== lastRemoteUpdatedAt) {
          lastRemoteUpdatedAt = row.updated_at;
          applyRemotePayload(row.payload);
          if (App.renderAll) App.renderAll();
          if (!silent) App.showToast('已從雲端同步最新日程');
        }
        updateSyncBadge('雲端同步', true);
      } else {
        // First time: seed cloud with current local data
        await App.pushToCloud(true);
      }
      return true;
    } catch (e) {
      updateSyncBadge('離線', false);
      if (!silent) App.showToast('雲端連線失敗，請檢查 Supabase 設定');
      return false;
    }
  };

  App.pushToCloud = async function (silent) {
    const cfg = App.getSyncConfig();
    if (!cfg.url || !cfg.key || isSyncing) return false;
    isSyncing = true;
    try {
      const nowIso = new Date().toISOString();
      const endpoint = `${cfg.url}/rest/v1/family_store`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: buildHeaders(cfg.key, {
          'Content-Type': 'application/json',
          'Prefer': 'resolution=merge-duplicates,return=representation'
        }),
        body: JSON.stringify({
          room_id: cfg.roomId,
          payload: extractSyncPayload(),
          updated_at: nowIso
        })
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const rows = await res.json();
      if (rows && rows[0] && rows[0].updated_at) {
        lastRemoteUpdatedAt = rows[0].updated_at;
      } else {
        lastRemoteUpdatedAt = nowIso;
      }
      updateSyncBadge('已同步', true);
      if (!silent) App.showToast('已同步到雲端');
      return true;
    } catch (e) {
      updateSyncBadge('待同步', false);
      return false;
    } finally {
      isSyncing = false;
    }
  };

  App.startAutoSync = function () {
    const cfg = App.getSyncConfig();
    if (syncTimer) clearInterval(syncTimer);
    if (!cfg.url || !cfg.key) {
      updateSyncBadge('本機', false);
      return;
    }
    App.pullFromCloud(true);
    syncTimer = setInterval(() => {
      if (!document.hidden) App.pullFromCloud(true);
    }, 5000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) App.pullFromCloud(true);
    });
  };
})(window.CoupleApp);
