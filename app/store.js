// HearthLedger store — localStorage persistence plus every computed
// selector the views read. All figures are computed from the live state;
// nothing is hardcoded in the DOM, so edits, imports and resets stay
// reconciled by construction.
window.HL = window.HL || {};

HL.STORAGE_KEY = "hearthledger_v1_state";
HL.MEMBERS = ["Elena", "David", "Maya", "Shared"];
HL.ACCOUNTS = ["Joint Checking", "Rewards Card", "HSA Debit"];
HL.CATEGORY_ICONS = ["home", "school", "cart", "tag", "cup", "bolt", "car", "heart"];
HL.CATEGORY_COLORS = ["#1E4D3B", "#3A6B9F", "#2E7D5B", "#8C6D51", "#C85A32", "#6C7A89", "#D49A2A", "#7B5EA7", "#B83B28", "#56635B"];

// ---- money helpers (amounts are dollars, rounded to cents) ----
HL.round2 = function (n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
};

HL.money = function (n) {
  var v = HL.round2(Number(n) || 0);
  var sign = v < 0 ? "-" : "";
  var parts = Math.abs(v).toFixed(2).split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return sign + "$" + parts[0] + "." + parts[1];
};

HL.moneySigned = function (n) {
  var v = HL.round2(Number(n) || 0);
  return (v >= 0 ? "+" : "-") + HL.money(Math.abs(v));
};

HL.pct = function (n, digits) {
  var d = digits === undefined ? 1 : digits;
  return (HL.round2(Number(n) || 0)).toFixed(d) + "%";
};

HL.escapeHtml = function (s) {
  return String(s === undefined || s === null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
};

HL.shortDate = function (iso) {
  var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var parts = String(iso).split("-");
  if (parts.length !== 3) return String(iso);
  return months[Number(parts[1]) - 1] + " " + Number(parts[2]);
};

HL.dayOfMonth = function (iso) {
  return Number(String(iso).split("-")[2]) || 0;
};

// Week buckets for November 2026: W1 Nov 1-7, W2 Nov 8-14, W3 Nov 15-21, W4 Nov 22-30.
HL.weekOf = function (iso) {
  var d = HL.dayOfMonth(iso);
  if (d <= 7) return 1;
  if (d <= 14) return 2;
  if (d <= 21) return 3;
  return 4;
};

HL.WEEK_LABELS = ["Week 1 (Nov 1\u20137)", "Week 2 (Nov 8\u201314)", "Week 3 (Nov 15\u201321)", "Week 4 (Nov 22\u201330)"];

// ---- store ----
HL.store = {
  key: HL.STORAGE_KEY,
  state: null,
  corrupted: false,

  load: function () {
    this.corrupted = false;
    try {
      var raw = window.localStorage.getItem(this.key);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.version === 1 && Array.isArray(parsed.categories) && Array.isArray(parsed.transactions) && parsed.household) {
          this.state = parsed;
          return this.state;
        }
        throw new Error("bad shape");
      }
    } catch (e) {
      this.corrupted = true;
    }
    this.state = HL.cloneSeed();
    this.save();
    return this.state;
  },

  save: function () {
    try {
      window.localStorage.setItem(this.key, JSON.stringify(this.state));
    } catch (e) {
      // Storage full or unavailable (private mode): the in-memory state
      // keeps working for this session; nothing crashes.
    }
  },

  resetToSeed: function () {
    this.state = HL.cloneSeed();
    this.save();
  },

  clearAll: function () {
    this.state.transactions = [];
    this.save();
  },

  categoryById: function (id) {
    var found = null;
    this.state.categories.forEach(function (c) { if (c.id === id) found = c; });
    return found;
  },

  // ---- computed selectors ----
  totals: function () {
    var income = 0, spending = 0, incomeCount = 0, expenseCount = 0;
    this.state.transactions.forEach(function (t) {
      if (t.type === "income") { income += t.amount; incomeCount++; }
      else { spending += t.amount; expenseCount++; }
    });
    income = HL.round2(income);
    spending = HL.round2(spending);
    var budgetTotal = HL.round2(this.state.categories.reduce(function (s, c) { return s + c.budget; }, 0));
    var savings = HL.round2(income - spending);
    var savingsRate = income > 0 ? HL.round2(savings / income * 100) : 0;
    var plannedSavings = HL.round2(income - budgetTotal);
    var plannedRate = income > 0 ? HL.round2(plannedSavings / income * 100) : 0;
    return {
      income: income, spending: spending, savings: savings,
      savingsRate: savingsRate, budgetTotal: budgetTotal,
      budgetRemaining: HL.round2(budgetTotal - spending),
      budgetUsedPct: budgetTotal > 0 ? HL.round2(spending / budgetTotal * 100) : 0,
      incomeCount: incomeCount, expenseCount: expenseCount,
      txCount: this.state.transactions.length,
      plannedSavings: plannedSavings, plannedRate: plannedRate,
      goalDelta: HL.round2(savings - (this.state.household.savingsGoal || 0))
    };
  },

  categoryStats: function () {
    var self = this;
    return this.state.categories.map(function (c) {
      var actual = 0, count = 0;
      self.state.transactions.forEach(function (t) {
        if (t.type === "expense" && t.categoryId === c.id) { actual += t.amount; count++; }
      });
      actual = HL.round2(actual);
      var variance = HL.round2(c.budget - actual);
      var pct = c.budget > 0 ? HL.round2(actual / c.budget * 100) : (actual > 0 ? 100 : 0);
      var totals = self.totals();
      var share = totals.spending > 0 ? HL.round2(actual / totals.spending * 100) : 0;
      var status = actual > c.budget ? "over" : (actual === c.budget ? "target" : "under");
      return {
        id: c.id, name: c.name, color: c.color, icon: c.icon,
        budget: HL.round2(c.budget), actual: actual, variance: variance,
        pct: pct, share: share, count: count, status: status
      };
    });
  },

  weeklyTotals: function () {
    var weeks = [0, 0, 0, 0];
    this.state.transactions.forEach(function (t) {
      if (t.type === "expense") weeks[HL.weekOf(t.date) - 1] += t.amount;
    });
    var cumulative = [];
    var running = 0;
    weeks.forEach(function (w, i) {
      running = HL.round2(running + w);
      cumulative.push({ week: i + 1, amount: HL.round2(w), cumulative: running });
    });
    return cumulative;
  },

  // Transactions filtered + sorted for the ledger view.
  queryTransactions: function (filters) {
    var self = this;
    var list = this.state.transactions.slice();
    if (filters.type && filters.type !== "all") {
      list = list.filter(function (t) { return t.type === filters.type; });
    }
    if (filters.category && filters.category !== "all") {
      if (filters.category === "income-only") list = list.filter(function (t) { return t.type === "income"; });
      else list = list.filter(function (t) { return t.categoryId === filters.category; });
    }
    if (filters.member && filters.member !== "all") {
      list = list.filter(function (t) { return t.member === filters.member; });
    }
    if (filters.week && filters.week !== "all") {
      var w = Number(filters.week);
      list = list.filter(function (t) { return t.type === "expense" ? HL.weekOf(t.date) === w : true; });
    }
    if (filters.search) {
      var q = filters.search.toLowerCase();
      list = list.filter(function (t) {
        var cat = t.categoryId ? (self.categoryById(t.categoryId) || {}).name || "" : "";
        return (t.description + " " + (t.note || "") + " " + t.account + " " + cat).toLowerCase().indexOf(q) !== -1;
      });
    }
    var sort = filters.sort || "date-desc";
    list.sort(function (a, b) {
      if (sort === "date-asc") return a.date < b.date ? -1 : (a.date > b.date ? 1 : (a.id < b.id ? -1 : 1));
      if (sort === "amount-desc") return b.amount - a.amount;
      if (sort === "amount-asc") return a.amount - b.amount;
      return a.date > b.date ? -1 : (a.date < b.date ? 1 : (a.id > b.id ? -1 : 1));
    });
    return list;
  }
};
