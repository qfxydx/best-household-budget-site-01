// HearthLedger charts — pure inline SVG, zero libraries. Every chart is a
// string builder fed by computed store selectors, so the figures it draws
// are always the live figures.
window.HL = window.HL || {};

HL.charts = {};

// 8 inline SVG glyphs (24x24, stroke style) for category icons.
HL.icon = function (name, size) {
  var s = size || 18;
  var paths = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M10 20v-5h4v5"/>',
    school: '<path d="M12 5 3 8.5 12 12l9-3.5L12 5z"/><path d="M6.5 10.5V16c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-5.5"/><path d="M21 8.5V15"/>',
    cart: '<path d="M3 4h2.5l2.2 11.5h11.8L21.5 8H6"/><circle cx="10" cy="19.5" r="1.4"/><circle cx="17.5" cy="19.5" r="1.4"/>',
    tag: '<path d="M3.5 12.5v-9h9L21 12l-8.5 8.5-9-8z"/><circle cx="8" cy="8" r="1.6"/>',
    cup: '<path d="M4.5 9.5h12V15a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5V9.5z"/><path d="M16.5 10.5h1.8a2.8 2.8 0 0 1 0 5.6h-1.8"/><path d="M8 3.5c0 1.2 1 1.3 1 2.5M12 3.5c0 1.2 1 1.3 1 2.5"/>',
    bolt: '<path d="M13 2.5 4.5 13.5H11L9.5 21.5 19 10.5h-6.5L13 2.5z"/>',
    car: '<path d="M4 12.5 5.5 6.5A2 2 0 0 1 7.4 5h9.2a2 2 0 0 1 1.9 1.5L20 12.5"/><path d="M3 12.5h18v5h-2.5"/><path d="M5.5 17.5v-2M18.5 17.5v-2"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
    heart: '<path d="M12 20.5S3.5 15.5 3.5 9.8A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 3.1c0 5.7-8.5 10.7-8.5 10.7z"/>'
  };
  var inner = paths[name] || paths.tag;
  return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
};

// Spending Mix donut, 220x220, stroke-dasharray segments, 2px white gaps.
HL.charts.donut = function (stats, total) {
  var size = 220, cx = 110, cy = 110, r = 84, circ = 2 * Math.PI * r;
  if (!total || total <= 0) {
    return '<div class="chart-empty"><div class="empty-ring"></div><p>No spending recorded yet</p></div>';
  }
  var offset = 0, segs = "";
  stats.forEach(function (c) {
    if (c.actual <= 0) return;
    var frac = c.actual / total;
    var len = Math.max(frac * circ - 2, 0.5);
    segs += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + c.color + '" stroke-width="30" stroke-dasharray="' + len.toFixed(1) + ' ' + (circ - len).toFixed(1) + '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
    offset += frac * circ;
  });
  var legend = stats.filter(function (c) { return c.actual > 0; }).map(function (c) {
    return '<li><span class="dot" style="background:' + c.color + '"></span><span class="lg-name">' + HL.escapeHtml(c.name) + '</span><span class="lg-amt">' + HL.money(c.actual) + '</span><span class="lg-share">' + HL.pct(c.share) + '</span></li>';
  }).join("");
  return '<div class="donut-wrap"><svg class="donut" viewBox="0 0 220 220" width="220" height="220" role="img" aria-label="Spending mix donut">' + segs +
    '<text x="110" y="106" text-anchor="middle" class="donut-total">' + HL.money(total) + '</text>' +
    '<text x="110" y="130" text-anchor="middle" class="donut-label">Total Spent</text></svg>' +
    '<ul class="donut-legend">' + legend + '</ul></div>';
};

// Budget vs Actual horizontal bars with a pacing tick (Nov 27 = day 27 of 30)
// and terracotta hatch for the part past 100%.
HL.charts.budgetBars = function (stats) {
  var rows = stats.map(function (c) {
    var pct = Math.min(c.pct, 140);
    var fillPct = Math.min(c.pct, 100);
    var overPct = c.pct > 100 ? Math.min(c.pct - 100, 40) : 0;
    var overW = overPct > 0 ? overPct / 1.4 : 0;
    // Amber is only a near-limit warning (variable categories at 85–99%);
    // on-target fixed bills get the soft sage, terracotta stays for over.
    var fillClass = c.status === "over" ? "bar-fill over" : (c.status === "target" ? "bar-fill target" : (c.pct >= 85 ? "bar-fill warn" : "bar-fill"));
    var statusText = c.status === "over" ? "Over by " + HL.money(-c.variance) : (c.status === "target" ? "On target" : HL.money(c.variance) + " left");
    return '<div class="bbar-row">' +
      '<div class="bbar-head"><span class="bbar-name"><span class="dot" style="background:' + c.color + '"></span>' + HL.escapeHtml(c.name) + '</span>' +
      '<span class="bbar-vals">' + HL.money(c.actual) + ' <em>of ' + HL.money(c.budget) + '</em></span></div>' +
      '<div class="bbar-track"><div class="' + fillClass + '" style="width:' + fillPct.toFixed(1) + '%"></div>' +
      (overPct > 0 ? '<div class="bar-overflow" style="left:' + (100 - overW).toFixed(1) + '%;width:' + overW.toFixed(1) + '%"></div>' : '') +
      '<div class="pace-tick" style="left:90%" title="Nov 27 pacing"></div></div>' +
      '<div class="bbar-foot"><span class="bbar-pct">' + HL.pct(c.pct) + ' of budget</span><span class="bbar-status ' + c.status + '">' + statusText + '</span></div>' +
      '</div>';
  }).join("");
  return '<div class="bbar-list">' + rows + '</div>';
};

// Cash-flow split bar: income $9,420 split into $6,222 spending + $3,198 savings.
HL.charts.cashflowBar = function (income, spending, savings) {
  if (income <= 0) return '<div class="chart-empty"><p>No income recorded yet</p></div>';
  var spendPct = spending / income * 100;
  var savePct = savings / income * 100;
  return '<div class="cashflow"><div class="cf-track"><div class="cf-spend" style="width:' + spendPct.toFixed(1) + '%"></div><div class="cf-save" style="width:' + savePct.toFixed(1) + '%"></div></div>' +
    '<div class="cf-legend"><span><i class="sw spend"></i>Spent ' + HL.money(spending) + ' (' + HL.pct(spendPct) + ')</span>' +
    '<span><i class="sw save"></i>Saved ' + HL.money(savings) + ' (' + HL.pct(savePct) + ')</span>' +
    '<span class="cf-income-meta">of ' + HL.money(income) + ' income</span></div></div>';
};

// Hero surplus gauge: bullet gauge of spent vs budget cap. The label is a
// single percentage line on purpose — the dollar figures already live on
// the Total Spent / Budget Remaining cards next to it.
HL.charts.savingsGauge = function (spent, budget, remaining) {
  var pct = budget > 0 ? Math.min(spent / budget * 100, 100) : 0;
  return '<div class="gauge"><div class="gauge-track"><div class="gauge-fill" style="width:' + pct.toFixed(1) + '%"></div><div class="gauge-cap" style="left:' + pct.toFixed(1) + '%"></div></div>' +
    '<div class="gauge-labels"><span>' + HL.pct(pct) + ' of monthly budget</span></div></div>';
};

// Weekly cash flow + cumulative spend, viewBox 0 0 640 220.
HL.charts.weeklyChart = function (weeks, budgetTotal) {
  var W = 640, H = 220, padL = 46, padR = 14, padT = 18, padB = 30;
  var maxV = Math.max.apply(null, weeks.map(function (w) { return w.cumulative; }).concat([budgetTotal])) * 1.08;
  function x(i) { return padL + (W - padL - padR) * (i / 3); }
  function y(v) { return padT + (H - padT - padB) * (1 - v / maxV); }
  var yCeil = y(budgetTotal);
  var points = weeks.map(function (w, i) { return x(i) + "," + y(w.cumulative).toFixed(1); }).join(" ");
  var area = padL + "," + y(0).toFixed(1) + " " + points + " " + x(3) + "," + y(0).toFixed(1);
  var grid = [0.25, 0.5, 0.75, 1].map(function (f) {
    var gy = padT + (H - padT - padB) * (1 - f);
    var label = HL.money(maxV * f);
    return '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '" class="grid-line"/><text x="' + (padL - 6) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end" class="axis-label">' + label + '</text>';
  }).join("");
  var nodes = weeks.map(function (w, i) {
    return '<circle cx="' + x(i) + '" cy="' + y(w.cumulative).toFixed(1) + '" r="4.5" class="chart-node"/>' +
      '<text x="' + x(i) + '" y="' + (y(w.cumulative) - 10).toFixed(1) + '" text-anchor="middle" class="node-label">' + HL.money(w.cumulative) + '</text>' +
      '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle" class="axis-label">Week ' + w.week + ' \u00b7 ' + HL.money(w.amount) + '</text>';
  }).join("");
  return '<svg class="weekly-chart" viewBox="0 0 640 220" width="100%" role="img" aria-label="Weekly cumulative spending">' +
    grid +
    '<line x1="' + padL + '" y1="' + yCeil.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yCeil.toFixed(1) + '" class="ceiling-line" stroke-dasharray="5 4"/>' +
    '<text x="' + (W - padR) + '" y="' + (yCeil - 6).toFixed(1) + '" text-anchor="end" class="ceiling-label">' + HL.money(budgetTotal) + ' Budget Ceiling</text>' +
    '<polygon points="' + area + '" class="area-fill"/>' +
    '<polyline points="' + points + '" class="cum-line"/>' + nodes + '</svg>';
};

// Variance chart: budget vs actual paired bars per category; click a bar to
// open the ledger filtered to that category.
HL.charts.varianceBars = function (stats) {
  var maxV = Math.max.apply(null, stats.map(function (c) { return Math.max(c.budget, c.actual); }));
  var rows = stats.map(function (c) {
    var bPct = maxV > 0 ? c.budget / maxV * 100 : 0;
    var aPct = maxV > 0 ? c.actual / maxV * 100 : 0;
    return '<div class="var-row" data-category="' + c.id + '" tabindex="0" role="button" aria-label="Show ' + HL.escapeHtml(c.name) + ' transactions">' +
      '<span class="var-name">' + HL.escapeHtml(c.name) + '</span>' +
      '<div class="var-bars"><div class="var-track"><div class="var-budget" style="width:' + bPct.toFixed(1) + '%"></div></div>' +
      '<div class="var-track"><div class="var-actual ' + (c.status === "over" ? "over" : "") + '" style="width:' + aPct.toFixed(1) + '%"></div></div></div>' +
      '<span class="var-vals"><b>' + HL.money(c.actual) + '</b> / ' + HL.money(c.budget) + '</span>' +
      '<span class="var-diff ' + (c.variance < 0 ? "neg" : "pos") + '">' + (c.variance < 0 ? HL.money(c.variance) + " over" : HL.money(c.variance) + " left") + '</span></div>';
  }).join("");
  return '<div class="var-chart"><div class="var-legend"><span><i class="sw budget"></i>Budget</span><span><i class="sw actual"></i>Actual</span><span class="var-hint">Click a row to see its transactions</span></div>' + rows + '</div>';
};
