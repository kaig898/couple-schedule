(function (App) {
  App.renderWeekView = function () {
    const st = App.state;
    const parts = st.weekAnchorDate.split('-').map(Number);
    const anchor = new Date(parts[0], parts[1] - 1, parts[2]);
    const startOfWeek = new Date(anchor);
    startOfWeek.setDate(anchor.getDate() - anchor.getDay());
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);

    document.getElementById('weekRangeLabel').textContent =
      `${startOfWeek.getFullYear()}年${startOfWeek.getMonth() + 1}月${startOfWeek.getDate()}日 – ${endOfWeek.getMonth() + 1}月${endOfWeek.getDate()}日`;

    const container = document.getElementById('weekAgendaContainer');
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    let html = '';

    for (let i = 0; i < 7; i++) {
      const cur = new Date(startOfWeek);
      cur.setDate(startOfWeek.getDate() + i);
      const dateStr = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
      const evs = st.events.filter(e => e.date === dateStr).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
      const isToday = dateStr === App.TODAY_STR;

      html += `
        <div class="glass-card week-card ${isToday ? 'today-ring' : ''}">
          <div>
            <div class="section-head" style="padding-bottom:8px;border-bottom:1px solid var(--border-subtle);">
              <div>
                <span style="font-size:14px;font-weight:800;">${cur.getMonth() + 1}月${cur.getDate()}日</span>
                <span style="font-size:12px;color:var(--text-secondary);margin-left:4px;">${weekdays[i]}</span>
              </div>
              ${isToday ? '<span class="badge pill-me">今日</span>' : ''}
            </div>
            ${evs.length === 0
              ? '<p style="font-size:12px;color:var(--text-muted);margin:8px 0;">全日空檔，可以約會 💑</p>'
              : `<div style="display:flex;flex-direction:column;gap:6px;">${evs.map(ev => {
                  const meta = App.getOwnerMeta(ev.owner);
                  return `
                    <div class="glass-elevated ${meta.borderCls}" style="padding:8px 10px;border-left-width:4px;">
                      <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:600;color:var(--text-secondary);">
                        <span>${App.escapeHtml(ev.time)}</span>
                        <span>${meta.label}</span>
                      </div>
                      <p style="margin:3px 0 0;font-size:12px;font-weight:700;">${ev.type === 'shift' ? '💼 ' : ev.type === 'school' ? '🎒 ' : ''}${App.escapeHtml(ev.title)}</p>
                    </div>
                  `;
                }).join('')}</div>`
            }
          </div>
          <button type="button" data-week-add="${dateStr}" class="mini-btn" style="width:100%;padding:8px;">+ 新增呢日日程</button>
        </div>
      `;
    }
    container.innerHTML = html;
  };
})(window.CoupleApp);
