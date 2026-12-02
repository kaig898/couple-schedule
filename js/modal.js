(function (App) {
  let modalOwner = 'both';
  let modalType = 'event';
  let pickedDates = [];
  let dpYear = 2026;
  let dpMonth = 11;
  let dpMulti = true;
  let isEditing = false;
  let modalColor = '';
  let modalTextColor = '#ffffff';

  function updateColorUI() {
    document.querySelectorAll('.ev-color-dot').forEach(btn => {
      const c = btn.dataset.evColor || '';
      btn.style.outline = (c === modalColor) ? '2px solid #fff' : 'none';
      btn.style.outlineOffset = '2px';
    });
    const customInput = document.getElementById('evCustomColor');
    if (customInput) customInput.value = modalColor || App.getOwnerMeta(modalOwner).color;
    const txtSel = document.getElementById('evTextColor');
    if (txtSel) txtSel.value = modalTextColor || '#ffffff';
  }

  function updateModalOwnerButtons() {
    document.querySelectorAll('.ev-color-dot').forEach(btn => {
      btn.addEventListener('click', () => {
        modalColor = btn.dataset.evColor || '';
        updateColorUI();
      });
    });
    const custCol = document.getElementById('evCustomColor');
    if (custCol) {
      custCol.addEventListener('input', e => {
        modalColor = e.target.value;
        updateColorUI();
      });
    }
    const txtCol = document.getElementById('evTextColor');
    if (txtCol) {
      txtCol.addEventListener('change', e => {
        modalTextColor = e.target.value;
      });
    }

    document.querySelectorAll('.owner-select-btn').forEach(btn => {
      const ow = btn.dataset.owner;
      btn.className = 'owner-select-btn seg-btn';
      if (ow === modalOwner) {
        btn.classList.add(ow === 'me' ? 'active-indigo' : ow === 'wife' ? 'active-rose' : ow === 'son' ? 'active-sky' : 'active-emerald');
      }
    });
  }

  function updateModalTypeButtons() {
    document.querySelectorAll('.type-select-btn').forEach(btn => {
      btn.className = 'type-select-btn seg-btn' + (btn.dataset.evType === modalType ? ' active-indigo' : '');
    });
    document.getElementById('shiftPresetsBox').classList.toggle('hidden', modalType !== 'shift');
    document.getElementById('schoolPresetsBox').classList.toggle('hidden', modalType !== 'school');
  }

  function updatePickedDatesUI() {
    const labelEl = document.getElementById('pickedDatesLabel');
    const badgeEl = document.getElementById('pickedDatesBadge');
    const sorted = [...pickedDates].sort();
    if (!sorted.length) {
      labelEl.textContent = '請選擇日期';
      badgeEl.textContent = '0 日';
      return;
    }
    if (sorted.length === 1) {
      const p = sorted[0].split('-').map(Number);
      labelEl.textContent = `${p[0]}年${p[1]}月${p[2]}日`;
      badgeEl.textContent = '單日';
    } else {
      const preview = sorted.slice(0, 3).map(d => d.slice(5).replace('-', '/')).join('、');
      labelEl.textContent = sorted.length > 3 ? `${preview} 等...` : preview;
      badgeEl.textContent = `${sorted.length} 日`;
    }
  }

  function renderDatePicker() {
    document.getElementById('dpMonthTitle').textContent = `${dpYear}年 ${dpMonth + 1}月`;
    const toggleBtn = document.getElementById('dpMultiToggleBtn');
    if (toggleBtn) {
      if (isEditing) {
        toggleBtn.classList.add('hidden');
      } else {
        toggleBtn.classList.remove('hidden');
        toggleBtn.textContent = dpMulti ? '多天：開' : '多天：關';
        toggleBtn.classList.toggle('active-batch', dpMulti);
      }
    }

    const grid = document.getElementById('dpGrid');
    grid.innerHTML = '';
    const firstDay = new Date(dpYear, dpMonth, 1).getDay();
    const daysInMonth = new Date(dpYear, dpMonth + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
      const blank = document.createElement('div');
      grid.appendChild(blank);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dStr = `${dpYear}-${String(dpMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = day;
      btn.className = 'picker-day' + (pickedDates.includes(dStr) ? ' picked' : dStr === App.TODAY_STR ? ' today' : '');
      btn.addEventListener('click', () => {
        if (isEditing || !dpMulti) {
          pickedDates = [dStr];
        } else {
          const idx = pickedDates.indexOf(dStr);
          if (idx === -1) pickedDates.push(dStr);
          else if (pickedDates.length > 1) pickedDates.splice(idx, 1);
        }
        updatePickedDatesUI();
        renderDatePicker();
      });
      grid.appendChild(btn);
    }
  }

  function openDatePicker() {
    const baseStr = pickedDates[0] || App.state.selectedDate || App.TODAY_STR;
    const p = baseStr.split('-').map(Number);
    dpYear = p[0];
    dpMonth = p[1] - 1;
    renderDatePicker();
    document.getElementById('datePickerModal').classList.remove('hidden');
  }

  function closeDatePicker() {
    document.getElementById('datePickerModal').classList.add('hidden');
  }

  App.openEventModal = function (editId, presetDate) {
    const modal = document.getElementById('eventModal');
    const form = document.getElementById('eventForm');
    form.reset();

    if (editId) {
      isEditing = true;
      dpMulti = false;
      const ev = App.state.events.find(e => e.id === editId);
      if (!ev) return;
      document.getElementById('modalTitle').textContent = '編輯日程';
      document.getElementById('editEventId').value = ev.id;
      document.getElementById('evTitle').value = ev.title;
      pickedDates = [ev.date];
      document.getElementById('evTime').value = ev.time;
      document.getElementById('evEndTime').value = ev.endTime || '';
      document.getElementById('evLocation').value = ev.location || '';
      modalOwner = ev.owner;
      modalType = ev.type || 'event';
      modalColor = ev.color || '';
      modalTextColor = ev.textColor || '#ffffff';
    } else {
      isEditing = false;
      dpMulti = true;
      const startStr = presetDate || App.state.selectedDate || App.TODAY_STR;
      document.getElementById('modalTitle').textContent = `新增日程（以${App.getOwnerMeta(App.state.currentRole).name}身份）`;
      document.getElementById('editEventId').value = '';
      pickedDates = [startStr];
      document.getElementById('evTime').value = '19:00';
      document.getElementById('evEndTime').value = '';
      modalOwner = App.state.currentRole;
      const ct = App.state.calTypes || [];
      modalType = ct.length === 1 ? ct[0] : 'event';
      modalColor = '';
      modalTextColor = '#ffffff';
    }
    updatePickedDatesUI();
    updateModalOwnerButtons();
    updateModalTypeButtons();
    updateColorUI();
    modal.classList.remove('hidden');
  };

  App.closeEventModal = function () {
    closeDatePicker();
    document.getElementById('eventModal').classList.add('hidden');
  };

  App.initModalEvents = function () {
    document.getElementById('openAddModalBtn').addEventListener('click', () => App.openEventModal(null, App.state.selectedDate));
    document.getElementById('addForSelectedDayBtn').addEventListener('click', () => App.openEventModal(null, App.state.selectedDate));
    document.getElementById('closeModalBtn').addEventListener('click', App.closeEventModal);
    document.getElementById('cancelModalBtn').addEventListener('click', App.closeEventModal);

    document.getElementById('openDatePickerBtn').addEventListener('click', openDatePicker);
    document.getElementById('dpDoneBtn').addEventListener('click', closeDatePicker);
    document.getElementById('dpResetBtn').addEventListener('click', () => {
      pickedDates = [App.state.selectedDate || App.TODAY_STR];
      updatePickedDatesUI();
      renderDatePicker();
    });
    document.getElementById('dpMultiToggleBtn').addEventListener('click', () => {
      dpMulti = !dpMulti;
      if (!dpMulti && pickedDates.length > 1) pickedDates = [pickedDates[0]];
      updatePickedDatesUI();
      renderDatePicker();
    });
    document.getElementById('dpPrevMonthBtn').addEventListener('click', () => {
      dpMonth -= 1;
      if (dpMonth < 0) { dpMonth = 11; dpYear -= 1; }
      renderDatePicker();
    });
    document.getElementById('dpNextMonthBtn').addEventListener('click', () => {
      dpMonth += 1;
      if (dpMonth > 11) { dpMonth = 0; dpYear += 1; }
      renderDatePicker();
    });

    document.querySelectorAll('.owner-select-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        modalOwner = btn.dataset.owner;
        updateModalOwnerButtons();
      });
    });

    document.querySelectorAll('.type-select-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        modalType = btn.dataset.evType;
        updateModalTypeButtons();
      });
    });

    ['shiftPresetsBox', 'schoolPresetsBox'].forEach(boxId => {
      const box = document.getElementById(boxId);
      if (box) {
        box.addEventListener('click', e => {
          const btn = e.target.closest('.shift-preset-btn');
          if (!btn) return;
          document.getElementById('evTitle').value = btn.dataset.shiftPreset;
          document.getElementById('evTime').value = btn.dataset.shiftTime;
        });
      }
    });

    document.getElementById('eventForm').addEventListener('submit', e => {
      e.preventDefault();
      const editId = document.getElementById('editEventId').value;
      const title = document.getElementById('evTitle').value.trim();
      const time = document.getElementById('evTime').value;
      const endTime = document.getElementById('evEndTime').value;
      const location = document.getElementById('evLocation').value.trim();
      const dates = [...pickedDates].sort();
      if (!title || !dates.length) return;

      if (editId) {
        const idx = App.state.events.findIndex(x => x.id === editId);
        if (idx !== -1) {
          App.state.events[idx] = { ...App.state.events[idx], title, date: dates[0], time, endTime, location, owner: modalOwner, type: modalType, color: modalColor, textColor: modalColor ? modalTextColor : '' };
        }
        App.state.selectedDate = dates[0];
        App.showToast('已更新日程');
      } else {
        dates.forEach((d, idx) => {
          App.state.events.push({
            id: 'ev_' + Date.now() + '_' + idx,
            title, date: d, time, endTime, location,
            owner: modalOwner, type: modalType, color: modalColor, textColor: modalColor ? modalTextColor : '', addedBy: App.state.currentRole, done: false
          });
        });
        App.state.selectedDate = dates[0];
        const p = dates[0].split('-').map(Number);
        App.state.viewYear = p[0];
        App.state.viewMonth = p[1] - 1;
        App.showToast(dates.length > 1 ? `已一次過加入 ${dates.length} 日日程` : '已新增日程');
      }

      App.saveState();
      App.closeEventModal();
      App.renderAll();
    });
  };
})(window.CoupleApp);
