(function (App) {
  let checkTimer = null;
  const notifiedSet = new Set();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  function playChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const now = ctx.currentTime;
      [587.33, 880].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.14);
        gain.gain.setValueAtTime(0.12, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.36);
      });
    } catch (e) {}
  }

  App.sendLocalNotification = function (title, body) {
    playChime();
    App.showToast(`🔔 ${title}：${body}`);
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(reg => {
          reg.showNotification(title, { body, tag: 'couplesync-' + Date.now() });
        }).catch(() => new Notification(title, { body }));
      } else {
        new Notification(title, { body });
      }
    } catch (e) {}
  };

  App.requestNotifyPermission = async function () {
    playChime();
    if (!('Notification' in window)) {
      App.showToast('呢個瀏覽器唔支援系統通知，請用「加入 iPhone 行事曆 (🔔)」功能');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        App.state.notifyEnabled = true;
        App.saveState();
        App.updateNotifyBtn();
        App.sendLocalNotification('提醒已開啟', '到點或提早會提示你（iPhone 需先「加入主畫面」先會收到系統通知）');
      } else {
        App.showToast('未允許通知權限，請喺手機設定開啟或改用 🔔 加入 iPhone 日曆');
      }
    } catch (e) {
      App.showToast('請先喺 Safari 點「分享 → 加入主畫面」再開通知');
    }
  };

  App.updateNotifyBtn = function () {
    const btn = document.getElementById('notifyToggleBtn');
    if (!btn) return;
    const on = App.state.notifyEnabled && ('Notification' in window) && Notification.permission === 'granted';
    btn.style.color = on ? '#34d399' : '';
    btn.style.borderColor = on ? 'rgba(16, 185, 129, 0.4)' : '';
    btn.title = on ? '手機提示已開啟（撳一下再測試）' : '開啟手機日程提示';
  };

  // Export single event as .ics with VALARM so iPhone locks-screen alarm rings 100% reliably
  App.exportEventIcs = function (ev) {
    if (!ev || !ev.date) return;
    const lead = Number(App.state.notifyLeadMin || 15);
    const dClean = ev.date.replace(/-/g, '');
    const tParts = (ev.time || '09:00').split(':');
    const hh = String(tParts[0] || '09').padStart(2, '0');
    const mm = String(tParts[1] || '00').padStart(2, '0');
    const startStr = `${dClean}T${hh}${mm}00`;

    let endStr = startStr;
    if (ev.endTime) {
      const ep = ev.endTime.split(':');
      endStr = `${dClean}T${String(ep[0] || hh).padStart(2, '0')}${String(ep[1] || mm).padStart(2, '0')}00`;
    } else {
      const endH = String((parseInt(hh, 10) + 1) % 24).padStart(2, '0');
      endStr = `${dClean}T${endH}${mm}00`;
    }

    const meta = App.getOwnerMeta(ev.owner);
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//CoupleSync//Family Schedule//ZH',
      'BEGIN:VEVENT',
      `UID:${ev.id || Date.now()}@couplesync`,
      `DTSTART:${startStr}`,
      `DTEND:${endStr}`,
      `SUMMARY:${meta.emoji} ${ev.title}`,
      ev.location ? `LOCATION:${ev.location}` : '',
      `DESCRIPTION:${meta.name}嘅日程`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:日程提醒',
      `TRIGGER:-PT${lead}M`,
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ].filter(Boolean).join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ev.title || 'event'}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    App.showToast(`已匯出 iPhone 響鈴提醒（提早 ${lead} 分鐘）`);
  };

  function checkDueEvents() {
    if (!App.state.notifyEnabled) return;
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const lead = Number(App.state.notifyLeadMin || 15);

    (App.state.events || []).forEach(ev => {
      if (ev.done || ev.date !== todayStr || !ev.time) return;
      const [eh, em] = ev.time.split(':').map(Number);
      if (isNaN(eh) || isNaN(em)) return;
      const evMins = eh * 60 + em;
      const diff = evMins - nowMins;
      const key = `${ev.id}_${todayStr}_${ev.time}`;
      if (diff >= 0 && diff <= lead && !notifiedSet.has(key)) {
        notifiedSet.add(key);
        const meta = App.getOwnerMeta(ev.owner);
        const whenTxt = diff === 0 ? '依家開始' : `${diff} 分鐘後開始`;
        App.sendLocalNotification(`${meta.label} · ${ev.title}`, `${ev.time}（${whenTxt}）`);
      }
    });
  }

  App.startNotifyWatcher = function () {
    App.updateNotifyBtn();
    if (checkTimer) clearInterval(checkTimer);
    checkDueEvents();
    checkTimer = setInterval(checkDueEvents, 30000);
  };
})(window.CoupleApp);
