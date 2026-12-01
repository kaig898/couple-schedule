window.CoupleApp = window.CoupleApp || {};

(function (App) {
  const STORAGE_KEY = 'couple_schedule_v1_data';
  App.TODAY_STR = '2026-12-01';

  App.defaultState = {
    theme: 'dark',
    currentRole: 'me',
    activeTab: 'calendar',
    viewYear: 2026,
    viewMonth: 11,
    selectedDate: App.TODAY_STR,
    batchMode: false,
    batchDates: [],
    calendarFilter: 'all',
    filterOwner: 'all',
    weekAnchorDate: App.TODAY_STR,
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
      { id: 'td_1', text: '買鮮奶同雞蛋', assignee: 'me', done: false },
      { id: 'td_2', text: '交今個月水電費', assignee: 'wife', done: true },
      { id: 'td_3', text: '夾聖誕節去邊度食飯', assignee: 'both', done: false }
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

  App.loadState = function () {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(App.defaultState));
      const parsed = JSON.parse(raw);
      return {
        ...JSON.parse(JSON.stringify(App.defaultState)),
        ...parsed,
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        events: Array.isArray(parsed.events) ? parsed.events : App.defaultState.events,
        todos: Array.isArray(parsed.todos) ? parsed.todos : App.defaultState.todos,
        countdowns: Array.isArray(parsed.countdowns) ? parsed.countdowns : App.defaultState.countdowns,
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : App.defaultState.expenses
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(App.defaultState));
    }
  };

  App.saveState = function () {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(App.state));
    } catch (e) {}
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
    if (owner === 'me') return { label: '👨🏻 我', pillCls: 'pill-me', borderCls: 'border-me' };
    if (owner === 'wife') return { label: '👩🏻 老婆', pillCls: 'pill-wife', borderCls: 'border-wife' };
    if (owner === 'son') return { label: '👦🏻 仔仔', pillCls: 'pill-son', borderCls: 'border-son' };
    return { label: '👨‍👩‍👦 一家', pillCls: 'pill-both', borderCls: 'border-both' };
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
