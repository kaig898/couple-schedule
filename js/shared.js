(function (App) {
  App.renderCountdowns = function () {
    const el = document.getElementById('countdownList');
    const todayParts = App.TODAY_STR.split('-').map(Number);
    const todayMs = new Date(todayParts[0], todayParts[1] - 1, todayParts[2]).getTime();

    if (App.state.countdowns.length === 0) {
      el.innerHTML = '<div class="empty-box">暫時未有倒數日</div>';
      return;
    }

    el.innerHTML = App.state.countdowns.map(cd => {
      const p = cd.date.split('-').map(Number);
      const targetMs = new Date(p[0], p[1] - 1, p[2]).getTime();
      const diffDays = Math.round((targetMs - todayMs) / (1000 * 60 * 60 * 24));
      const badge = diffDays > 0 ? `仲有 ${diffDays} 日` : diffDays === 0 ? '就係今日！' : `已過 ${Math.abs(diffDays)} 日`;
      return `
        <div class="glass-elevated" style="padding:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;border-color:rgba(244,63,94,0.25);">
          <div>
            <p style="margin:0;font-size:14px;font-weight:700;">${App.escapeHtml(cd.title)}</p>
            <p style="margin:2px 0 0;font-size:12px;color:var(--text-secondary);">${App.escapeHtml(cd.date)}</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="badge pill-wife">${badge}</span>
            <button type="button" data-del-cd="${cd.id}" class="action-icon-btn" aria-label="刪除倒數日">✕</button>
          </div>
        </div>
      `;
    }).join('');
  };

  App.renderTodos = function () {
    const el = document.getElementById('todoList');
    const total = App.state.todos.length;
    const doneCount = App.state.todos.filter(t => t.done).length;
    const pct = total === 0 ? 0 : Math.round((doneCount / total) * 100);

    document.getElementById('todoProgressText').textContent = `已完成 ${doneCount} / ${total} 項 (${pct}%)`;
    document.getElementById('todoProgressBar').style.width = `${pct}%`;

    if (total === 0) {
      el.innerHTML = '<div class="empty-box">暫時未有待辦事項</div>';
      return;
    }

    el.innerHTML = App.state.todos.map(td => {
      const meta = App.getOwnerMeta(td.assignee);
      return `
        <div class="glass-elevated" style="padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;">
            <button type="button" data-toggle-todo="${td.id}" class="check-box ${td.done ? 'checked' : ''}">${td.done ? '✓' : ''}</button>
            <div style="min-width:0;flex:1;">
              <p style="margin:0;font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${td.done ? 'text-decoration:line-through;opacity:0.5;' : ''}">${App.escapeHtml(td.text)}</p>
              ${td.date ? `<p style="margin:2px 0 0;font-size:11px;color:var(--text-secondary);">📅 ${App.escapeHtml(td.date)}</p>` : ''}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
            <span class="badge ${meta.pillCls}">${meta.label}</span>
            <button type="button" data-del-todo="${td.id}" class="action-icon-btn" aria-label="刪除待辦">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  };

  App.renderExpenses = function () {
    const el = document.getElementById('expenseList');
    const sumEl = document.getElementById('expenseSummaryText');
    if (!el || !sumEl) return;
    const list = App.state.expenses || [];
    const total = list.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
    sumEl.textContent = `累計支出 $${total.toLocaleString('en-US', { maximumFractionDigits: 1 })}`;

    if (list.length === 0) {
      el.innerHTML = '<div class="empty-box" style="padding:16px;">暫時未有記帳紀錄</div>';
      return;
    }

    el.innerHTML = list.map(ex => {
      const meta = App.getOwnerMeta(ex.payer);
      return `
        <div class="glass-elevated" style="padding:10px 12px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="min-width:0;flex:1;">
            <p style="margin:0;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${App.escapeHtml(ex.title)}</p>
            <p style="margin:2px 0 0;font-size:11px;color:var(--text-secondary);">${App.escapeHtml(ex.date || '')} · ${meta.label}</p>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
            <span style="font-size:13px;font-weight:800;color:#fbbf24;">$${Number(ex.amount).toFixed(0)}</span>
            <button type="button" data-del-exp="${ex.id}" class="action-icon-btn" aria-label="刪除記帳">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  };

})(window.CoupleApp);
