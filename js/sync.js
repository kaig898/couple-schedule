(function (App) {
  const SYNC_CFG_KEY = 'couplesync_cloud_cfg_v1';
  let lastRemoteUpdatedAt = null;
  let syncTimer = null;
  let isSyncing = false;
  let cachedClient = null;
  let cachedClientSig = '';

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
      cachedClient = null;
      cachedClientSig = '';
    } catch (e) {}
  };

  function getClient(cfg) {
    if (!window.supabase || !window.supabase.createClient) return null;
    const sig = `${cfg.url}|${cfg.key}`;
    if (!cachedClient || cachedClientSig !== sig) {
      cachedClient = window.supabase.createClient(cfg.url, cfg.key);
      cachedClientSig = sig;
    }
    return cachedClient;
  }

  function updateSyncBadge(statusText, ok, detail) {
    const diag = document.getElementById('admSyncDiag');
    if (diag) diag.textContent = detail ? `${statusText}：${detail}` : statusText;
    const badge = document.querySelector('.live-badge');
    if (badge && detail) badge.title = detail;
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
    const client = getClient(cfg);
    if (!client) {
      updateSyncBadge('SDK未載入', false);
      return false;
    }
    try {
      const { data, error } = await client
        .from('family_store')
        .select('payload, updated_at')
        .eq('room_id', cfg.roomId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        if (data.updated_at !== lastRemoteUpdatedAt) {
          lastRemoteUpdatedAt = data.updated_at;
          applyRemotePayload(data.payload);
          if (App.renderAll) App.renderAll();
          if (!silent) App.showToast('已從雲端同步最新日程');
        }
        updateSyncBadge('雲端同步', true);
      } else {
        await App.pushToCloud(true);
      }
      return true;
    } catch (e) {
      const msg = (e && (e.message || e.error_description || JSON.stringify(e))) || '連線失敗';
      updateSyncBadge('離線', false, msg);
      if (!silent) App.showToast('雲端同步失敗：' + msg);
      return false;
    }
  };

  App.pushToCloud = async function (silent) {
    const cfg = App.getSyncConfig();
    if (!cfg.url || !cfg.key || isSyncing) return false;
    const client = getClient(cfg);
    if (!client) return false;
    isSyncing = true;
    try {
      const nowIso = new Date().toISOString();
      const { data, error } = await client
        .from('family_store')
        .upsert({
          room_id: cfg.roomId,
          payload: extractSyncPayload(),
          updated_at: nowIso
        }, { onConflict: 'room_id' })
        .select('updated_at')
        .single();

      if (error) throw error;
      lastRemoteUpdatedAt = (data && data.updated_at) || nowIso;
      updateSyncBadge('已同步', true);
      if (!silent) App.showToast('已同步到雲端');
      return true;
    } catch (e) {
      const msg = (e && (e.message || e.error_description || JSON.stringify(e))) || '上傳失敗';
      updateSyncBadge('待同步', false, msg);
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
