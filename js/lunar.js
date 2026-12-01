(function (App) {
  const DAY_NAMES = [
    '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
    '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
    '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'
  ];
  const MONTH_NAMES = ['', '正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '冬月', '臘月'];
  const FESTIVALS = {
    '1-1': '春節',
    '1-15': '元宵',
    '5-5': '端午',
    '7-7': '七夕',
    '7-15': '中元',
    '8-15': '中秋',
    '9-9': '重陽',
    '12-8': '臘八',
    '12-23': '小年'
  };

  let lunarFmt = null;
  try {
    lunarFmt = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' });
  } catch (e) {
    lunarFmt = null;
  }

  function parseDateParts(dateStr) {
    if (!lunarFmt) return null;
    try {
      const p = dateStr.split('-').map(Number);
      const d = new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
      const parts = lunarFmt.formatToParts(d);
      let mStr = '';
      let dNum = 0;
      parts.forEach(pt => {
        if (pt.type === 'month') mStr = pt.value;
        if (pt.type === 'day') dNum = parseInt(pt.value, 10);
      });
      const isLeap = mStr.includes('bis');
      const mNum = parseInt(mStr.replace(/[^\d]/g, ''), 10);
      if (!mNum || !dNum) return null;
      return { month: mNum, day: dNum, isLeap };
    } catch (e) {
      return null;
    }
  }

  App.getLunarShort = function (dateStr) {
    const info = parseDateParts(dateStr);
    if (!info) return '';
    const fest = !info.isLeap ? FESTIVALS[`${info.month}-${info.day}`] : null;
    if (fest) return { text: fest, isHighlight: true };
    if (info.day === 1) {
      const mName = (info.isLeap ? '閏' : '') + (MONTH_NAMES[info.month] || `${info.month}月`);
      return { text: mName, isHighlight: true };
    }
    return { text: DAY_NAMES[info.day] || String(info.day), isHighlight: false };
  };

  App.getLunarFull = function (dateStr) {
    const info = parseDateParts(dateStr);
    if (!info) return '';
    const mName = (info.isLeap ? '閏' : '') + (MONTH_NAMES[info.month] || `${info.month}月`);
    const dName = DAY_NAMES[info.day] || String(info.day);
    const fest = !info.isLeap ? FESTIVALS[`${info.month}-${info.day}`] : null;
    return `農曆${mName}${dName}${fest ? ' · ' + fest : ''}`;
  };
})(window.CoupleApp);
