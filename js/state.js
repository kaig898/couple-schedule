window.CoupleApp = window.CoupleApp || {};

(function (App) {
  const STORAGE_KEY = 'couple_schedule_v1_data';
  const PERSONAL_UI_KEY = 'couplesync_personal_ui_v1';
  App.TODAY_STR = '2026-12-01';

  App.defaultConfig = {
    appTitle: 'CoupleSync',
    appSubtitle: '一家三口日程',
    addBtnText: '新增',
    tabLabels: {
      calendar: '📅 月曆',
      week: '🗓️ 本週',
      shared: '✅ 清單記帳',
      sync: '⚙️ Admin'
    },
    features: {
      weekTab: true,
      sharedTab: true,
      searchBar: true,
      lunar: true,
      countdowns: true,
      expenses: true,
      todos: true
    },
    roles: {
      me: { name: '老公', emoji: '👨🏻', color: '#4f46e5', textColor: '#ffffff' },
      wife: { name: '老婆', emoji: '👩🏻', color: '#e11d48', textColor: '#ffffff' },
      son: { name: '仔仔', emoji: '👦🏻', color: '#0284c7', textColor: '#ffffff' },
      both: { name: '一家', emoji: '👨‍👩‍👦', color: '#059669', textColor: '#ffffff' }
    },
    shiftPresets: [
      { label: '早班 09-18', time: '09:00', icon: '☀️' },
      { label: '中班 14-22', time: '14:00', icon: '🌤️' },
      { label: '夜班 22-06', time: '22:00', icon: '🌙' },
      { label: '休息 OFF', time: '00:00', icon: '🛌' }
    ],
    schoolPresets: [
      { label: '番學', time: '08:30', icon: '🏫' },
      { label: '放學接送', time: '15:30', icon: '🚌' },
      { label: '游水 / 運動班', time: '16:30', icon: '🏊' },
      { label: '補習 / 興趣班', time: '17:00', icon: '🎨' }
    ]
  };

  App.defaultState = {
    theme: 'dark',
    notifyEnabled: false,
    notifyLeadMin: 15,
    currentRole: 'me',
    activeTab: 'calendar',
    viewYear: 2026,
    viewMonth: 11,
    selectedDate: App.TODAY_STR,
    calOwners: [],
    calTypes: [],
    filterOwner: 'all',
    calWide: false,
    weekAnchorDate: App.TODAY_STR,
    config: JSON.parse(JSON.stringify(App.defaultConfig)),
    events: [
      { id: 'sh_1', title: '早班 09-18', date: '2026-12-01', time: '09:00', owner: 'me', type: 'shift', addedBy: 'me', location: '公司', done: false },
      { id: 'sh_2', title: '中班 14-22', date: '2026-12-01', time: '14:00', owner: 'wife', type: 'shift', addedBy: 'wife', location: '門市', done: false },
      { id: 'sc_1', title: '番學', date: '2026-12-01', time: '08:30', owner: 'son', type: 'school', addedBy: 'wife', location: '學校', done: true },
      { id: 'sc_2', title: '游水班', date: '2026-12-01', time: '16:30', owner: 'son', type: 'school', addedBy: 'me', location: '泳池', done: false },
      { id: 'sc_3', title: '番學 + 畫畫班', date: '2026-12-02', time: '08:30', owner: 'son', type: 'school', addedBy: 'wife', location: '學校', done: false },
      { id: 'sh_3', title: '早班 09-18', date: '2026-12-02', time: '09:00', owner: 'me', type: 'shift', addedBy: 'me', location: '公司', done: false },
      { id: 'sh_4', title: '休息 OFF', date: '2026-12-02', time: '00:00', owner: 'wife', type: 'shift', addedBy: 'wife', location: '', done: false },
      { id: 'sh_5', title: '夜班 22-06', date: '2026-12-03', time: '22:00', owner: 'me', type: 'shift', addedBy: 'me', location: '公司', done: false },
      { id: 'ev_1', title: '公司週會', date: '2026-12-01', time: '10:30', owner: 'me', type: 'event', addedBy: 'me', location: '辦公室', done: true },
      { id: 'ev_2', title: '做運動 / 瑜伽班', date: '2026-12-01', time: '18:30', owner: 'wife', type: 'event', addedBy: 'wife', location: '會所二樓', done: false },
      { id: 'ev_3', title: '一齊食晚飯慶祝', date: '2026-12-01', time: '20:00', owner: 'both', type: 'event', addedBy: 'me', location: '葡國餐廳', done: false },
      { id: 'ev_4', title: '陪老婆去睇牙醫', date: '2026-12-03', time: '15:00', owner: 'both', type: 'event', addedBy: 'wife', location: '皇朝區診所', done: false },
      { id: 'ev_5', title: '收工買生日蛋糕', date: '2026-12-04', time: '18:15', owner: 'me', type: 'event', addedBy: 'wife', location: '路氹餅店', done: false },
      { id: 'ev_6', title: '週末行山 + 飲早茶', date: '2026-12-05', time: '09:30', owner: 'both', type: 'event', addedBy: 'me', location: '大潭山郊野公園', done: false }
    ],
    todos: [
      { id: 'td_1', text: '買鮮奶同雞蛋', assignee: 'wife', date: '2026-12-03', done: false },
      { id: 'td_2', text: '交今個月水電費', assignee: 'me', date: '2026-12-01', done: true },
      { id: 'td_3', text: '夾聖誕節去邊度食飯', assignee: 'both', date: '2026-12-05', done: false }
    ],
    countdowns: [
      { id: 'cd_1', title: '結婚週年紀念日', date: '2026-12-20' },
      { id: 'cd_2', title: '聖誕節假期', date: '2026-12-25' }
    ],
    expenses: [
      { id: 'ex_1', title: '買餸及水果', amount: 185, payer: 'wife', date: '2026-12-01' },
      { id: 'ex_2', title: '仔仔游水班月費', amount: 680, payer: 'me', date: '2026-12-01' }
    ]
  };

  App.loadPersonalUI = function () {
    try {
      return JSON.parse(localStorage.getItem(PERSONAL_UI_KEY) || '{}');
    } catch (e) {
      return {};
    }
  };

  App.savePersonalUI = function () {
    try {
      localStorage.setItem(PERSONAL_UI_KEY, JSON.stringify({
        theme: App.state.theme,
        currentRole: App.state.currentRole,
        activeTab: App.state.activeTab,
        calOwners: App.state.calOwners,
        calTypes: App.state.calTypes,
        filterOwner: App.state.filterOwner,
        calWide: !!App.state.calWide,
        notifyEnabled: !!App.state.notifyEnabled,
        notifyLeadMin: App.state.notifyLeadMin || 15
      }));
    } catch (e) {}
  };

  App.loadState = function () {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const ui = App.loadPersonalUI();
      if (!raw) {
        return { ...JSON.parse(JSON.stringify(App.defaultState)), ...ui };
      }
      const parsed = JSON.parse(raw);
      const defCfg = JSON.parse(JSON.stringify(App.defaultConfig));
      const mergedCfg = {
        ...defCfg,
        ...(parsed.config || {}),
        tabLabels: { ...defCfg.tabLabels, ...((parsed.config && parsed.config.tabLabels) || {}) },
        features: { ...defCfg.features, ...((parsed.config && parsed.config.features) || {}) },
        roles: {
          me: { ...defCfg.roles.me, ...((parsed.config && parsed.config.roles && parsed.config.roles.me) || {}) },
          wife: { ...defCfg.roles.wife, ...((parsed.config && parsed.config.roles && parsed.config.roles.wife) || {}) },
          son: { ...defCfg.roles.son, ...((parsed.config && parsed.config.roles && parsed.config.roles.son) || {}) },
          both: { ...defCfg.roles.both, ...((parsed.config && parsed.config.roles && parsed.config.roles.both) || {}) }
        },
        shiftPresets: Array.isArray(parsed.config && parsed.config.shiftPresets) ? parsed.config.shiftPresets : defCfg.shiftPresets,
        schoolPresets: Array.isArray(parsed.config && parsed.config.schoolPresets) ? parsed.config.schoolPresets : defCfg.schoolPresets
      };
      return {
        ...JSON.parse(JSON.stringify(App.defaultState)),
        ...parsed,
        ...ui,
        config: mergedCfg,
        calOwners: Array.isArray(ui.calOwners) ? ui.calOwners : (Array.isArray(parsed.calOwners) ? parsed.calOwners : []),
        calTypes: Array.isArray(ui.calTypes) ? ui.calTypes : (Array.isArray(parsed.calTypes) ? parsed.calTypes : []),
        theme: (ui.theme || parsed.theme) === 'light' ? 'light' : 'dark',
        events: Array.isArray(parsed.events) ? parsed.events : App.defaultState.events,
        todos: Array.isArray(parsed.todos) ? parsed.todos : App.defaultState.todos,
        countdowns: Array.isArray(parsed.countdowns) ? parsed.countdowns : App.defaultState.countdowns,
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : App.defaultState.expenses
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(App.defaultState));
    }
  };

  // saveState(localOnly=true) saves personal UI only without pushing to cloud!
  App.saveState = function (localOnly) {
    App.savePersonalUI();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(App.state));
    } catch (e) {}
    if (!localOnly && App.pushToCloud) App.pushToCloud(true);
  };

  App.escapeHtml = function (str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  };

  App.formatDisplayDate = function (dateStr) {
    const p = dateStr.split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    const w = ['日', '一', '二', '三', '四', '五', '六'];
    return `${p[1]}月${p[2]}日（星期${w[d.getDay()]}）`;
  };

  App.getOwnerMeta = function (owner) {
    const r = (App.state && App.state.config && App.state.config.roles) || App.defaultConfig.roles;
    if (owner === 'me') return { label: `${r.me.emoji} ${r.me.name}`, name: r.me.name, emoji: r.me.emoji, color: r.me.color || '#4f46e5', textColor: r.me.textColor || '#ffffff', pillCls: 'pill-me', borderCls: 'border-me' };
    if (owner === 'wife') return { label: `${r.wife.emoji} ${r.wife.name}`, name: r.wife.name, emoji: r.wife.emoji, color: r.wife.color || '#e11d48', textColor: r.wife.textColor || '#ffffff', pillCls: 'pill-wife', borderCls: 'border-wife' };
    if (owner === 'son') return { label: `${r.son.emoji} ${r.son.name}`, name: r.son.name, emoji: r.son.emoji, color: r.son.color || '#0284c7', textColor: r.son.textColor || '#ffffff', pillCls: 'pill-son', borderCls: 'border-son' };
    return { label: `${r.both.emoji} ${r.both.name}`, name: r.both.name, emoji: r.both.emoji, color: r.both.color || '#059669', textColor: r.both.textColor || '#ffffff', pillCls: 'pill-both', borderCls: 'border-both' };
  };

  let toastTimer = null;
  App.showToast = function (msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2500);
  };

  App.state = App.loadState();
})(window.CoupleApp);
