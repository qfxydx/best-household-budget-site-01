// HearthLedger UI — the five views, modal system, toasts, filters and every
// action. Views are pure functions of the live store state; after each
// render, bind() wires events with addEventListener (no inline handlers).
window.HL = window.HL || {};

HL.ui = {
  filters: { search: "", type: "all", category: "all", member: "all", week: "all", sort: "date-desc" },
  lastDeleted: null,
  lastDeletedTimer: null,
  editingBudget: null,

  currencySymbol: function () {
    var map = { USD: "$", EUR: "\u20AC", GBP: "\u00A3" };
    var code = (HL.store.state.household.currency || "USD");
    return map[code] || "$";
  },

  // ---- shell ----
  updateShell: function () {
    var h = HL.store.state.household;
    document.querySelectorAll("[data-shell-name]").forEach(function (el) { el.textContent = h.name; });
    document.querySelectorAll("[data-shell-month]").forEach(function (el) { el.textContent = h.monthLabel; });
  },

  // ---- toast ----
  toast: function (message, opts) {
    opts = opts || {};
    var root = document.getElementById("toast-root");
    if (!root) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    var span = document.createElement("span");
    span.textContent = message;
    el.appendChild(span);
    if (opts.undo) {
      var btn = document.createElement("button");
      btn.className = "toast-undo";
      btn.type = "button";
      btn.textContent = "Undo";
      btn.addEventListener("click", function () { opts.undo(); HL.ui.dismissToast(el); });
      el.appendChild(btn);
    }
    var x = document.createElement("button");
    x.className = "toast-x";
    x.type = "button";
    x.setAttribute("aria-label", "Dismiss");
    x.textContent = "\u00D7";
    x.addEventListener("click", function () { HL.ui.dismissToast(el); });
    el.appendChild(x);
    root.appendChild(el);
    setTimeout(function () { HL.ui.dismissToast(el); }, opts.ms || 3000);
  },

  dismissToast: function (el) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
  },

  // ---- modal ----
  openModal: function (opts) {
    this.closeModal();
    var overlay = document.createElement("div");
    overlay.className = "modal-overlay" + (opts.drawer ? " drawer-overlay" : "");
    overlay.id = "modal-overlay";
    var dialog = document.createElement("div");
    dialog.className = "modal" + (opts.drawer ? " drawer" : "");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", opts.title);
    var head = document.createElement("div");
    head.className = "modal-head";
    var h = document.createElement("h2");
    h.textContent = opts.title;
    var x = document.createElement("button");
    x.className = "modal-x";
    x.type = "button";
    x.setAttribute("aria-label", "Close");
    x.textContent = "\u00D7";
    x.addEventListener("click", function () { HL.ui.closeModal(); });
    head.appendChild(h);
    head.appendChild(x);
    dialog.appendChild(head);
    var body = document.createElement("div");
    body.className = "modal-body";
    body.innerHTML = opts.bodyHTML || "";
    dialog.appendChild(body);
    if (opts.actions) {
      var foot = document.createElement("div");
      foot.className = "modal-foot";
      opts.actions.forEach(function (a) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "btn " + (a.kind || "secondary");
        b.textContent = a.label;
        b.addEventListener("click", function () { a.onClick(body, dialog); });
        foot.appendChild(b);
      });
      dialog.appendChild(foot);
    }
    overlay.appendChild(dialog);
    overlay.addEventListener("mousedown", function (e) { if (e.target === overlay) HL.ui.closeModal(); });
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");
    // A drawer docks beside the shell on desktop (see styles.css) so the
    // ledger's Amount column stays visible; centred modals don't shift it.
    if (opts.drawer) document.body.classList.add("drawer-open");
    var first = body.querySelector("input, select, textarea, button");
    if (first) first.focus();
    this._escHandler = function (e) { if (e.key === "Escape") HL.ui.closeModal(); };
    document.addEventListener("keydown", this._escHandler);
    return { overlay: overlay, dialog: dialog, body: body };
  },

  closeModal: function () {
    var overlay = document.getElementById("modal-overlay");
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    document.body.classList.remove("modal-open");
    document.body.classList.remove("drawer-open");
    document.querySelectorAll("tr.row-editing").forEach(function (r) { r.classList.remove("row-editing"); });
    if (this._escHandler) { document.removeEventListener("keydown", this._escHandler); this._escHandler = null; }
  },

  confirmModal: function (opts) {
    // opts: title, bodyHTML, confirmLabel, danger (bool), onConfirm
    this.openModal({
      title: opts.title,
      bodyHTML: opts.bodyHTML,
      actions: [
        { label: "Cancel", kind: "secondary", onClick: function () { HL.ui.closeModal(); } },
        { label: opts.confirmLabel, kind: opts.danger ? "danger" : "primary", onClick: function () { HL.ui.closeModal(); opts.onConfirm(); } }
      ]
    });
  },

  // ---- transaction modal ----
  openTxModal: function (existing) {
    var isEdit = !!existing;
    var t = existing || { type: "expense", date: "2026-11-28", description: "", categoryId: HL.store.state.categories[0] ? HL.store.state.categories[0].id : null, member: "Shared", account: "Joint Checking", amount: "", note: "" };
    var cats = HL.store.state.categories;
    var catOptions = cats.map(function (c) {
      return '<option value="' + c.id + '"' + (t.categoryId === c.id ? " selected" : "") + '>' + HL.escapeHtml(c.name) + '</option>';
    }).join("");
    var memberOptions = HL.MEMBERS.map(function (m) {
      return '<option' + (t.member === m ? " selected" : "") + '>' + m + '</option>';
    }).join("");
    var accountOptions = HL.ACCOUNTS.map(function (a) {
      return '<option' + (t.account === a ? " selected" : "") + '>' + a + '</option>';
    }).join("");
    var bodyHTML =
      '<label class="field"><span>Description</span><input id="f-desc" type="text" maxlength="80" value="' + HL.escapeHtml(t.description) + '" placeholder="e.g. Harvest Market Co-op"><small class="hint">Required, up to 80 characters.</small></label>' +
      '<div class="field-row"><label class="field"><span>Type</span><select id="f-type"><option value="expense"' + (t.type === "expense" ? " selected" : "") + '>Expense</option><option value="income"' + (t.type === "income" ? " selected" : "") + '>Income</option></select></label>' +
      '<label class="field"><span>Amount (USD)</span><input id="f-amount" type="number" min="0.01" step="0.01" inputmode="decimal" value="' + (t.amount === "" ? "" : HL.round2(t.amount).toFixed(2)) + '" placeholder="0.00"><small class="hint">Must be more than $0.00.</small></label></div>' +
      '<div class="field-row"><label class="field"><span>Category</span><select id="f-cat">' + catOptions + '</select><small class="hint" id="f-cat-hint">Income has no category.</small></label>' +
      '<label class="field"><span>Date</span><input id="f-date" type="date" value="' + HL.escapeHtml(t.date) + '"></label></div>' +
      '<div class="field-row"><label class="field"><span>Member</span><select id="f-member">' + memberOptions + '</select></label>' +
      '<label class="field"><span>Account</span><select id="f-account">' + accountOptions + '</select></label></div>' +
      '<label class="field"><span>Note <em>(optional)</em></span><input id="f-note" type="text" maxlength="120" value="' + HL.escapeHtml(t.note || "") + '" placeholder="e.g. Thanksgiving turkey + sides"></label>' +
      '<p class="modal-error" id="f-error" role="alert" hidden></p>' +
      '<p class="modal-preview" id="f-preview"></p>';
    var m = this.openModal({
      title: isEdit ? "Edit Transaction" : "Add Transaction",
      drawer: true,
      bodyHTML: bodyHTML,
      actions: [
        { label: "Cancel", kind: "secondary", onClick: function () { HL.ui.closeModal(); } },
        { label: isEdit ? "Save Changes" : "Save Transaction", kind: "primary", onClick: function (body) { HL.ui.saveTxModal(body, existing); } }
      ]
    });
    var updatePreview = function () { HL.ui.updateTxPreview(m.body, existing); };
    // Highlight the ledger row being edited so the drawer and the row are
    // visibly linked; closeModal() removes the class again.
    if (isEdit) {
      var editedRow = document.querySelector('tr[data-tx-id="' + existing.id + '"]');
      if (editedRow) editedRow.classList.add('row-editing');
    }
    ["f-type", "f-amount", "f-cat"].forEach(function (id) {
      var el = m.body.querySelector("#" + id);
      if (el) el.addEventListener("input", updatePreview);
      if (el) el.addEventListener("change", updatePreview);
    });
    var typeSel = m.body.querySelector("#f-type");
    var catSel = m.body.querySelector("#f-cat");    var syncCat = function () {
      var isIncome = typeSel.value === "income";
      catSel.disabled = isIncome;
      var hint = m.body.querySelector("#f-cat-hint");
      if (hint) hint.textContent = isIncome ? "Income has no category." : "Pick the budget envelope this belongs to.";
    };
    typeSel.addEventListener("change", syncCat);
    syncCat();
    updatePreview();
  },

  updateTxPreview: function (body, existing) {
    var preview = body.querySelector("#f-preview");
    if (!preview) return;
    var type = body.querySelector("#f-type").value;
    var amount = parseFloat(body.querySelector("#f-amount").value);
    var totals = HL.store.totals();
    if (type === "income") {
      if (isFinite(amount) && amount > 0) {
        preview.textContent = "After saving: income becomes " + HL.money(totals.income + amount - (existing && existing.type === "income" ? existing.amount : 0)) + ", savings " + HL.money(totals.savings + amount - (existing && existing.type === "income" ? existing.amount : 0)) + ".";
      } else {
        preview.textContent = "Income this month so far: " + HL.money(totals.income) + ".";
      }
      return;
    }
    var oldExpense = (existing && existing.type === "expense") ? existing.amount : 0;
    var remaining = HL.round2(totals.budgetTotal - (totals.spending - oldExpense + (isFinite(amount) ? amount : 0)));
    if (isFinite(amount) && amount > 0) {
      preview.textContent = "After saving: " + HL.money(remaining) + " remaining of the " + HL.money(totals.budgetTotal) + " monthly budget" + (remaining < 0 ? " \u2014 over budget!" : ".");
    } else {
      preview.textContent = "Budget remaining right now: " + HL.money(totals.budgetRemaining) + " of " + HL.money(totals.budgetTotal) + ".";
    }
  },

  saveTxModal: function (body, existing) {
    var err = body.querySelector("#f-error");
    var showErr = function (msg) { err.textContent = msg; err.hidden = false; };
    var desc = body.querySelector("#f-desc").value.trim();
    var type = body.querySelector("#f-type").value;
    var amount = parseFloat(body.querySelector("#f-amount").value);
    var date = body.querySelector("#f-date").value;
    var catId = body.querySelector("#f-cat").value;
    if (!desc) { showErr("Please enter a description."); return; }
    if (desc.length > 80) { showErr("Description must be 80 characters or fewer."); return; }
    if (!isFinite(amount) || amount <= 0) { showErr("Please enter an amount greater than $0.00."); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { showErr("Please pick a valid date."); return; }
    if (type === "expense" && !HL.store.categoryById(catId)) { showErr("Please pick a category."); return; }
    var tx = {
      id: existing ? existing.id : "tx_" + Date.now().toString(36),
      date: date, description: desc, type: type,
      categoryId: type === "income" ? null : catId,
      member: body.querySelector("#f-member").value,
      account: body.querySelector("#f-account").value,
      amount: HL.round2(amount),
      note: body.querySelector("#f-note").value.trim()
    };
    if (existing) {
      var idx = HL.store.state.transactions.findIndex(function (x) { return x.id === existing.id; });
      if (idx !== -1) HL.store.state.transactions[idx] = tx;
    } else {
      HL.store.state.transactions.push(tx);
    }
    HL.store.save();
    HL.ui.closeModal();
    HL.ui.toast("Transaction saved");
    HL.router.render();
  },

  // ---- category modal (new / edit) ----
  openCategoryModal: function (existing) {
    var isEdit = !!existing;
    var c = existing || { name: "", budget: 0, color: HL.CATEGORY_COLORS[0], icon: "tag" };
    var swatches = HL.CATEGORY_COLORS.map(function (col) {
      return '<button type="button" class="swatch' + (c.color === col ? " selected" : "") + '" data-color="' + col + '" style="background:' + col + '" aria-label="Color ' + col + '"></button>';
    }).join("");
    var icons = HL.CATEGORY_ICONS.map(function (ic) {
      return '<button type="button" class="icon-pick' + (c.icon === ic ? " selected" : "") + '" data-icon="' + ic + '" aria-label="Icon ' + ic + '">' + HL.icon(ic, 20) + '</button>';
    }).join("");
    var bodyHTML =
      '<label class="field"><span>Category name</span><input id="c-name" type="text" maxlength="40" value="' + HL.escapeHtml(c.name) + '" placeholder="e.g. Pet Care"><small class="hint">Must be unique and non-empty.</small></label>' +
      '<label class="field"><span>Monthly budget (USD)</span><input id="c-budget" type="number" min="0" step="0.01" inputmode="decimal" value="' + HL.round2(c.budget).toFixed(2) + '"><small class="hint">$0 is allowed; spending over $0 then shows as Unbudgeted.</small></label>' +
      '<div class="field"><span>Color</span><div class="swatch-row">' + swatches + '</div></div>' +
      '<div class="field"><span>Icon</span><div class="icon-row">' + icons + '</div></div>' +
      '<p class="modal-error" id="c-error" role="alert" hidden></p>';
    var m = this.openModal({
      title: isEdit ? "Edit Category" : "New Category",
      bodyHTML: bodyHTML,
      actions: [
        { label: "Cancel", kind: "secondary", onClick: function () { HL.ui.closeModal(); } },
        { label: isEdit ? "Save Changes" : "Create Category", kind: "primary", onClick: function (body) { HL.ui.saveCategoryModal(body, existing); } }
      ]
    });
    var chosen = { color: c.color, icon: c.icon };
    m.body.querySelectorAll(".swatch").forEach(function (b) {
      b.addEventListener("click", function () {
        chosen.color = b.getAttribute("data-color");
        m.body.querySelectorAll(".swatch").forEach(function (x) { x.classList.toggle("selected", x === b); });
      });
    });
    m.body.querySelectorAll(".icon-pick").forEach(function (b) {
      b.addEventListener("click", function () {
        chosen.icon = b.getAttribute("data-icon");
        m.body.querySelectorAll(".icon-pick").forEach(function (x) { x.classList.toggle("selected", x === b); });
      });
    });
    m.body._chosen = chosen;
  },

  saveCategoryModal: function (body, existing) {
    var err = body.querySelector("#c-error");
    var name = body.querySelector("#c-name").value.trim();
    var budget = parseFloat(body.querySelector("#c-budget").value);
    var chosen = body._chosen || { color: HL.CATEGORY_COLORS[0], icon: "tag" };
    if (!name) { err.textContent = "Please enter a category name."; err.hidden = false; return; }
    var clash = HL.store.state.categories.some(function (c) {
      return c.name.toLowerCase() === name.toLowerCase() && (!existing || c.id !== existing.id);
    });
    if (clash) { err.textContent = "A category with that name already exists."; err.hidden = false; return; }
    if (!isFinite(budget) || budget < 0) { err.textContent = "Budget must be $0 or more."; err.hidden = false; return; }
    if (existing) {
      existing.name = name;
      existing.budget = HL.round2(budget);
      existing.color = chosen.color;
      existing.icon = chosen.icon;
    } else {
      HL.store.state.categories.push({
        id: "cat_" + Date.now().toString(36),
        name: name, budget: HL.round2(budget), color: chosen.color, icon: chosen.icon
      });
    }
    HL.store.save();
    HL.ui.closeModal();
    HL.ui.toast(existing ? "Category updated" : "Category created");
    HL.router.render();
  },

  // ---- delete flows ----
  deleteTransaction: function (id) {
    var tx = HL.store.state.transactions.find(function (t) { return t.id === id; });
    if (!tx) return;
    HL.ui.confirmModal({
      title: "Delete transaction?",
      bodyHTML: "<p>Delete \u201C" + HL.escapeHtml(tx.description) + "\u201D (" + HL.money(tx.amount) + ")? This can be undone for 5 seconds.</p>",
      confirmLabel: "Delete",
      danger: true,
      onConfirm: function () {
        var idx = HL.store.state.transactions.findIndex(function (t) { return t.id === id; });
        if (idx === -1) return;
        var removed = HL.store.state.transactions.splice(idx, 1)[0];
        HL.store.save();
        HL.router.render();
        if (HL.ui.lastDeletedTimer) clearTimeout(HL.ui.lastDeletedTimer);
        HL.ui.lastDeleted = { tx: removed, index: idx };
        HL.ui.lastDeletedTimer = setTimeout(function () { HL.ui.lastDeleted = null; }, 5000);
        HL.ui.toast("Transaction deleted", {
          ms: 5000,
          undo: function () {
            if (!HL.ui.lastDeleted) return;
            HL.store.state.transactions.splice(Math.min(HL.ui.lastDeleted.index, HL.store.state.transactions.length), 0, HL.ui.lastDeleted.tx);
            HL.ui.lastDeleted = null;
            HL.store.save();
            HL.router.render();
            HL.ui.toast("Transaction restored");
          }
        });
      }
    });
  },

  deleteCategory: function (id) {
    var cat = HL.store.categoryById(id);
    if (!cat) return;
    if (HL.store.state.categories.length <= 1) {
      HL.ui.toast("At least one expense category is required");
      return;
    }
    var txs = HL.store.state.transactions.filter(function (t) { return t.categoryId === id; });
    var total = HL.round2(txs.reduce(function (s, t) { return s + t.amount; }, 0));
    var others = HL.store.state.categories.filter(function (c) { return c.id !== id; });
    var options = others.map(function (c) {
      return '<option value="' + c.id + '">' + HL.escapeHtml(c.name) + '</option>';
    }).join("");
    var bodyHTML;
    if (txs.length > 0) {
      bodyHTML = "<p><strong>" + HL.escapeHtml(cat.name) + "</strong> has " + txs.length + " transaction" + (txs.length === 1 ? "" : "s") + " totaling " + HL.money(total) + ".</p>" +
        '<label class="field"><span>Move them to</span><select id="d-reassign">' + options + '</select></label>' +
        '<label class="field check"><input type="checkbox" id="d-delete-tx"> <span>Also delete those ' + txs.length + ' transactions (danger)</span></label>';
    } else {
      bodyHTML = "<p>Delete the <strong>" + HL.escapeHtml(cat.name) + "</strong> category? It has no transactions.</p>";
    }
    HL.ui.openModal({
      title: "Delete category?",
      bodyHTML: bodyHTML,
      actions: [
        { label: "Cancel", kind: "secondary", onClick: function () { HL.ui.closeModal(); } },
        { label: "Delete Category", kind: "danger", onClick: function (body) {
          var reassign = body.querySelector("#d-reassign");
          var deleteTx = body.querySelector("#d-delete-tx");
          if (txs.length > 0 && deleteTx && deleteTx.checked) {
            HL.store.state.transactions = HL.store.state.transactions.filter(function (t) { return t.categoryId !== id; });
          } else if (txs.length > 0 && reassign) {
            HL.store.state.transactions.forEach(function (t) { if (t.categoryId === id) t.categoryId = reassign.value; });
          }
          HL.store.state.categories = HL.store.state.categories.filter(function (c) { return c.id !== id; });
          HL.store.save();
          HL.ui.closeModal();
          HL.ui.toast("Category deleted");
          HL.router.render();
        } }
      ]
    });
  },

  // ---- export / import ----
  download: function (filename, text, mime) {
    var blob = new Blob([text], { type: mime || "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  },

  exportJSON: function () {
    this.download("hearthledger-2026-11-backup.json", JSON.stringify(HL.store.state, null, 2));
    this.toast("Backup downloaded");
  },

  exportCSV: function () {
    var esc = function (v) {
      var s = String(v === undefined || v === null ? "" : v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    var lines = ["Date,Type,Description,Category,Member,Account,Amount,Note"];
    HL.store.state.transactions.forEach(function (t) {
      var cat = t.categoryId ? (HL.store.categoryById(t.categoryId) || {}).name || "" : "";
      lines.push([t.date, t.type, t.description, cat, t.member, t.account, t.amount.toFixed(2), t.note || ""].map(esc).join(","));
    });
    this.download("hearthledger-2026-11-transactions.csv", lines.join("\n"), "text/csv");
    this.toast("Transactions CSV downloaded");
  },

  importJSON: function (file) {
    var reader = new FileReader();
    reader.onload = function () {
      var errBox = document.getElementById("import-error");
      var fail = function (msg) {
        if (errBox) { errBox.textContent = msg; errBox.hidden = false; }
        else HL.ui.toast(msg);
      };
      try {
        var data = JSON.parse(String(reader.result));
        if (!data || data.version !== 1 || !Array.isArray(data.categories) || !Array.isArray(data.transactions) || !data.household) {
          fail("That file is not a HearthLedger backup (expected version 1 with categories and transactions). Nothing was changed.");
          return;
        }
        HL.store.state = data;
        HL.store.save();
        HL.router.render();
        HL.ui.toast("Imported " + data.transactions.length + " transactions across " + data.categories.length + " categories");
      } catch (e) {
        fail("Could not read that file as JSON. Nothing was changed.");
      }
    };
    reader.readAsText(file);
  },

  // ---- filters ----
  filtersActive: function () {
    var f = this.filters;
    return !!(f.search || f.type !== "all" || f.category !== "all" || f.member !== "all" || f.week !== "all" || f.sort !== "date-desc");
  },

  clearFilters: function () {
    this.filters = { search: "", type: "all", category: "all", member: "all", week: "all", sort: "date-desc" };
    HL.router.render();
  }
};

// ======================= views =======================
HL.views = {};

HL.views.overview = function () {
  var t = HL.store.totals();
  var stats = HL.store.categoryStats();
  var h = HL.store.state.household;
  var header =
    '<div class="page-head"><div><h1>' + HL.escapeHtml(h.monthLabel) + ' Overview</h1>' +
    '<p class="page-sub">' + HL.escapeHtml(h.name) + ' \u00b7 ' + HL.money(t.budgetRemaining) + ' under budget</p></div>' +
    '<div class="page-actions"><span class="pacing-pill">Day 27 of 30 \u00b7 90% of month</span></div></div>';
  // Export lives in Settings now (Data & Backups); the overview header
  // stays clean so the mobile first screen holds the three budget bars.
  if (t.txCount === 0) {
    return header +
      '<div class="kpi-grid">' + HL.views._kpiCards(t) + '</div>' +
      '<div class="empty-card"><h2>No transactions yet</h2><p>Your ledger is empty. Add your first transaction or load the November 2026 demo household to explore.</p>' +
      '<div class="empty-actions"><button class="btn primary" type="button" data-action="add-tx">+ Add Your First Transaction</button>' +
      '<button class="btn secondary" type="button" data-action="load-demo">Load Demo Data</button></div></div>';
  }
  var over = stats.filter(function (c) { return c.status === "over"; });
  var saved = stats.filter(function (c) { return c.status === "under" && c.variance >= 100; });
  var attention = "";
  if (over.length || saved.length) {
    var items = over.map(function (c) {
      return '<li class="attn over"><strong>' + HL.escapeHtml(c.name) + '</strong> is ' + HL.money(-c.variance) + ' over budget (' + HL.pct(c.pct) + ')</li>';
    }).join("") + saved.map(function (c) {
      return '<li class="attn saved"><strong>' + HL.escapeHtml(c.name) + '</strong> saved ' + HL.money(c.variance) + ' this month</li>';
    }).join("");
    attention = '<section class="card attention"><h2>Attention needed</h2><ul>' + items + '</ul></section>';
  }
  var recent = HL.store.queryTransactions({ sort: "date-desc" }).slice(0, 5).map(function (tx) {
    return HL.views._recentRow(tx);
  }).join("");
  return header +
    '<div class="kpi-grid">' + HL.views._kpiCards(t) + '</div>' +
    '<div class="cols-60-40"><section class="card"><div class="card-head"><h2>Budget vs Actual</h2><span class="cf-income-meta-head">of ' + HL.money(t.income) + ' income</span></div>' + HL.charts.cashflowBar(t.income, t.spending, t.savings) + HL.charts.budgetBars(stats) + '</section>' +
    '<section class="card"><h2>Spending Mix</h2>' + HL.charts.donut(stats, t.spending) +
    '<div class="recent-panel"><div class="card-head"><h3>Recent Transactions</h3><a class="link" href="#transactions">View all \u2192</a></div>' +
    '<ul class="recent-list">' + recent + '</ul></div></section></div>' +
    attention;
};

HL.views._kpiCards = function (t) {
  var goal = HL.store.state.household.savingsGoal || 0;
  var card1 = '<div class="kpi hero"><div class="hero-main"><span class="kpi-label">Net Savings</span><span class="kpi-value">' + HL.money(t.savings) + '</span>' +
    '<span class="kpi-hero-pill">' + HL.pct(t.savingsRate, 2) + ' savings rate</span></div>' +
    HL.views._savingsGoalBar(t, goal) + '</div>';
  var card2 = '<div class="kpi"><span class="kpi-label">Total Income</span><span class="kpi-value">' + HL.money(t.income) + '</span><span class="kpi-meta">' + t.incomeCount + ' deposits</span><span class="kpi-sub">Salaries + $400 freelance</span></div>';
  var card3 = '<div class="kpi"><span class="kpi-label">Total Spent</span><span class="kpi-value">' + HL.money(t.spending) + '</span><span class="kpi-meta">' + HL.pct(t.budgetUsedPct) + ' of budget</span><span class="kpi-sub">' + t.expenseCount + ' expenses</span></div>';
  var card4 = '<div class="kpi"><span class="kpi-label">Remaining</span><span class="kpi-value ' + (t.budgetRemaining < 0 ? "neg" : "pos") + '">' + HL.money(t.budgetRemaining) + '</span><span class="kpi-meta">' + (t.budgetRemaining < 0 ? "Over budget" : "Under budget") + '</span><span class="kpi-sub">of ' + HL.money(t.budgetTotal) + ' planned</span></div>';
  return card1 + card2 + card3 + card4;
};

// Savings-goal bar for the hero card's right half: live figures only
// ($3,000 goal, +$198 ahead, 106.6%). Inline SVG, no invented monthly
// data — a sparkline would need figures we don't have. The desktop SVG
// carries the goal once; on narrow phones (<=640px) it is hidden entirely
// and .hero-goal-mobile takes its place, because the 180-unit SVG shrinks
// to unreadable ~8px type and its label collides with the delta there.
HL.views._savingsGoalBar = function (t, goal) {
  if (!goal || goal <= 0) return "";
  var W = 180, H = 62;
  var scale = Math.ceil(Math.max(goal, t.savings) * 1.1 / 100) * 100;
  var fillW = Math.min(t.savings / scale * W, W);
  var tickX = goal / scale * W;
  var pctGoal = HL.pct(t.savings / goal * 100, 1);
  var mobileFill = Math.min(t.savings / goal * 100, 100);
  return '<div class="hero-graphic"><svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Savings goal: ' + HL.money(t.savings) + ' saved of ' + HL.money(goal) + ' goal">' +
    '<text x="0" y="12" class="hero-svg-label">Savings goal</text>' +
    '<text x="' + W + '" y="12" text-anchor="end" class="hero-svg-delta">' + pctGoal + '</text>' +
    '<rect x="0" y="24" width="' + W + '" height="10" rx="5" fill="rgba(246,244,239,.18)"/>' +
    '<rect x="0" y="24" width="' + fillW.toFixed(1) + '" height="10" rx="5" fill="#D9EDE3"/>' +
    '<line x1="' + tickX.toFixed(1) + '" y1="20" x2="' + tickX.toFixed(1) + '" y2="38" stroke="#F6F4EF" stroke-width="2"/>' +
    '<text x="0" y="58" class="hero-svg-goal">' + HL.money(goal) + ' target</text>' +
    '<text x="' + W + '" y="58" text-anchor="end" class="hero-svg-saved">' + HL.moneySigned(t.savings - goal) + ' ahead</text>' +
    '</svg></div>' +
    '<div class="hero-goal-mobile"><div class="hero-goal-track"><div class="hero-goal-fill" style="width:' + mobileFill.toFixed(1) + '%"></div></div>' +
    '<div class="hero-goal-line">Goal ' + HL.money(goal) + ' \u00b7 ' + pctGoal + '</div></div>';
};

// One compact row for the Recent Transactions panel on Overview.
// Each merchant carries its 6px category-colour dot (income: forest green).
HL.views._recentRow = function (tx) {
  var cat = tx.categoryId ? HL.store.categoryById(tx.categoryId) : null;
  var color = cat ? cat.color : "#1E6F4C";
  return '<li><span class="r-date">' + HL.shortDate(tx.date) + '</span><span class="dot" style="background:' + color + '"></span><span class="r-desc">' + HL.escapeHtml(tx.description) + '</span><span class="r-amt ' + tx.type + '">' + (tx.type === "income" ? "+" : "\u2212") + HL.money(tx.amount) + '</span></li>';
};

HL.views.transactions = function () {
  var f = HL.ui.filters;
  var list = HL.store.queryTransactions(f);
  var inflow = HL.round2(list.filter(function (t) { return t.type === "income"; }).reduce(function (s, t) { return s + t.amount; }, 0));
  var outflow = HL.round2(list.filter(function (t) { return t.type === "expense"; }).reduce(function (s, t) { return s + t.amount; }, 0));
  var catOptions = '<option value="all">All categories</option><option value="income-only">Income only</option>' +
    HL.store.state.categories.map(function (c) {
      return '<option value="' + c.id + '"' + (f.category === c.id ? " selected" : "") + '>' + HL.escapeHtml(c.name) + '</option>';
    }).join("");
  var memberOptions = ["all"].concat(HL.MEMBERS).map(function (m) {
    return '<option value="' + m + '"' + (f.member === m ? " selected" : "") + '>' + (m === "all" ? "All members" : m) + '</option>';
  }).join("");
  var weekOptions = ["all", "1", "2", "3", "4"].map(function (w) {
    var label = w === "all" ? "All November" : HL.WEEK_LABELS[Number(w) - 1];
    return '<option value="' + w + '"' + (String(f.week) === w ? " selected" : "") + '>' + label + '</option>';
  }).join("");
  var sortOptions = [["date-desc", "Date: newest first"], ["date-asc", "Date: oldest first"], ["amount-desc", "Amount: high to low"], ["amount-asc", "Amount: low to high"]].map(function (o) {
    return '<option value="' + o[0] + '"' + (f.sort === o[0] ? " selected" : "") + '>' + o[1] + '</option>';
  }).join("");
  var head = '<div class="page-head"><div><h1>Transactions</h1><p class="page-sub">' + HL.store.state.transactions.length + ' transactions \u00b7 ' + HL.escapeHtml(HL.store.state.household.monthLabel) + '</p></div></div>';
  var summary = '<div class="summary-strip"><span><strong>' + list.length + '</strong> shown</span><span>Inflow <strong class="pos">' + HL.money(inflow) + '</strong></span><span>Outflow <strong>' + HL.money(outflow) + '</strong></span><span>Net <strong class="' + (inflow - outflow < 0 ? "neg" : "pos") + '">' + HL.money(inflow - outflow) + '</strong></span></div>';
  var filtersHtml = '<div class="filters card"><div class="filter-row filter-row-top"><div class="filter-search"><input id="flt-search" type="search" placeholder="Search description, note, account, category\u2026" value="' + HL.escapeHtml(f.search) + '" aria-label="Search transactions"></div>' +
    '<button class="btn secondary" type="button" data-action="clear-filters"' + (HL.ui.filtersActive() ? "" : " hidden") + '>Clear Filters</button></div>' +
    '<div class="filter-row filter-selects">' +
    '<select id="flt-type" aria-label="Type"><option value="all">All types</option><option value="expense"' + (f.type === "expense" ? " selected" : "") + '>Expenses</option><option value="income"' + (f.type === "income" ? " selected" : "") + '>Income</option></select>' +
    '<select id="flt-cat" aria-label="Category">' + catOptions + '</select>' +
    '<select id="flt-member" aria-label="Member">' + memberOptions + '</select>' +
    '<select id="flt-week" aria-label="Date range">' + weekOptions + '</select>' +
    '<select id="flt-sort" aria-label="Sort">' + sortOptions + '</select>' +
    '</div></div>';
  var body;
  if (list.length === 0) {
    body = '<div class="empty-card"><h2>No transactions match your current filters</h2><p>Try a different search or clear the filters to see the whole ledger.</p><button class="btn primary" type="button" data-action="clear-filters">Clear Filters</button></div>';
  } else {
    body = '<div class="table-card"><table class="ledger full"><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Member</th><th>Account</th><th class="num">Amount</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>' +
      list.map(function (tx) {
        var cat = tx.categoryId ? HL.store.categoryById(tx.categoryId) : null;
        var catCell = tx.type === "income"
          ? '<span class="cat-badge income">Income</span>'
          : '<span class="cat-badge" style="--cat:' + (cat ? cat.color : "#56635B") + '"><span class="dot" style="background:' + (cat ? cat.color : "#56635B") + '"></span>' + HL.escapeHtml(cat ? cat.name : "Uncategorized") + '</span>';
        return '<tr data-tx-id="' + tx.id + '"><td class="date">' + HL.shortDate(tx.date) + '</td><td class="desc">' + HL.escapeHtml(tx.description) + (tx.note ? '<span class="note">' + HL.escapeHtml(tx.note) + '</span>' : '') + '</td><td>' + catCell + '</td><td>' + HL.escapeHtml(tx.member) + '</td><td class="acct">' + HL.escapeHtml(tx.account) + '</td><td class="num ' + tx.type + '">' + (tx.type === "income" ? "+" : "\u2212") + HL.money(tx.amount) + '</td><td class="row-actions"><button class="btn mini" type="button" data-action="edit-tx" data-id="' + tx.id + '">Edit</button> <button class="btn mini danger-text" type="button" data-action="delete-tx" data-id="' + tx.id + '">Delete</button></td></tr>';
      }).join("") + '</tbody></table></div>';
  }
  return head + summary + filtersHtml + body;
};

HL.views.budgets = function () {
  var t = HL.store.totals();
  var stats = HL.store.categoryStats();
  var head = '<div class="page-head"><div><h1>Budgets</h1><p class="page-sub">Monthly envelopes \u00b7 ' + HL.escapeHtml(HL.store.state.household.monthLabel) + '</p></div>' +
    '<div class="page-actions"><button class="btn primary" type="button" data-action="new-category">+ New Category</button></div></div>';
  var master = '<section class="card master-bar"><div class="master-head"><h2>November envelopes</h2><span class="master-vals">' + HL.money(t.spending) + ' of ' + HL.money(t.budgetTotal) + ' used \u00b7 ' + HL.pct(t.budgetUsedPct) + '</span></div>' +
    '<div class="bbar-track big"><div class="bar-fill' + (t.budgetUsedPct > 100 ? " over" : (t.budgetUsedPct >= 85 ? " warn" : "")) + '" style="width:' + Math.min(t.budgetUsedPct, 100).toFixed(1) + '%"></div><div class="pace-tick" style="left:90%" title="Nov 27 pacing"></div></div>' +
    '<p class="master-sub">' + HL.money(t.budgetRemaining) + ' remaining \u00b7 pacing tick marks Nov 27 (day 27 of 30)</p></section>';
  var cards = stats.map(function (c) {
    var pct = Math.min(c.pct, 100);
    // Amber is only a near-limit warning (variable categories at 85–99%);
    // on-target fixed bills get the soft sage, terracotta stays for over.
    var fillClass = c.status === "over" ? "bar-fill over" : (c.status === "target" ? "bar-fill target" : (c.pct >= 85 ? "bar-fill warn" : "bar-fill"));
    var pill = c.status === "over" ? '<span class="pill over">Over Budget</span>' : (c.status === "target" ? '<span class="pill target">On Target</span>' : '<span class="pill under">Under Budget</span>');
    var variance = c.status === "over" ? HL.money(c.variance) + " over" : (c.status === "target" ? "Exactly on target" : HL.money(c.variance) + " left");
    var budgetCell = HL.ui.editingBudget === c.id
      ? '<span class="budget-edit"><input id="budget-input" type="number" min="0" step="0.01" value="' + c.budget.toFixed(2) + '" aria-label="Monthly budget for ' + HL.escapeHtml(c.name) + '"> <button class="btn mini primary" type="button" data-action="save-budget" data-id="' + c.id + '">Save</button> <button class="btn mini" type="button" data-action="cancel-budget">Cancel</button></span>'
      : '<button class="env-vals env-budget-btn" type="button" data-action="edit-budget" data-id="' + c.id + '" title="Click to edit budget">' + HL.money(c.actual) + ' <em>of ' + HL.money(c.budget) + '</em></button>';
    return '<article class="card env-card"><div class="env-head"><span class="env-icon" style="color:' + c.color + ';background:' + c.color + '1A">' + HL.icon(c.icon, 20) + '</span>' +
      '<div><h3>' + HL.escapeHtml(c.name) + '</h3><button class="linklike" type="button" data-action="filter-category" data-id="' + c.id + '">' + c.count + ' transaction' + (c.count === 1 ? "" : "s") + '</button></div>' + pill + '</div>' +
      '<div class="env-amounts">' + budgetCell + '<span class="env-pct">' + HL.pct(c.pct) + '</span></div>' +
      '<div class="bbar-track"><div class="' + fillClass + '" style="width:' + pct.toFixed(1) + '%"></div>' + (c.status === "over" ? '<div class="bar-overflow" style="left:' + (100 - Math.min((c.pct - 100) / 1.4, 28)).toFixed(1) + '%;width:' + Math.min((c.pct - 100) / 1.4, 28).toFixed(1) + '%"></div>' : '') + '<div class="pace-tick" style="left:90%"></div></div>' +
      '<div class="env-foot"><span class="env-variance ' + (c.variance < 0 ? "neg" : "pos") + '">' + variance + '</span><span class="env-share">' + HL.pct(c.share) + ' of spending</span></div>' +
      '<div class="env-actions"><button class="btn mini" type="button" data-action="edit-category" data-id="' + c.id + '">Edit</button> <button class="btn mini danger-text" type="button" data-action="delete-category" data-id="' + c.id + '">Delete</button></div></article>';
  }).join("");
  return head + master + '<div class="env-grid">' + cards + '</div>';
};

HL.views.reports = function () {
  var t = HL.store.totals();
  var stats = HL.store.categoryStats();
  var weeks = HL.store.weeklyTotals();
  var head = '<div class="page-head"><div><h1>Reports</h1><p class="page-sub">Reconciliation &amp; trends \u00b7 ' + HL.escapeHtml(HL.store.state.household.monthLabel) + '</p></div>' +
    '<div class="page-actions"><button class="btn secondary" type="button" data-action="print">Print / Save PDF</button></div></div>';
  var rows = [
    ["Total Income", HL.money(t.income), "5 deposits: two biweekly paychecks each, plus $400 freelance"],
    ["Total Budget", HL.money(t.budgetTotal), "8 envelopes"],
    ["Total Spending", HL.money(t.spending), "28 expenses"],
    ["Budget Remaining", HL.money(t.budgetRemaining), "2.78% under budget"],
    ["Planned Savings", HL.money(t.plannedSavings), HL.pct(t.plannedRate, 2) + " of income"],
    ["Actual Net Savings", HL.money(t.savings), HL.pct(t.savingsRate, 2) + " savings rate"],
    ["Savings vs " + HL.money(HL.store.state.household.savingsGoal || 0) + " Goal", HL.moneySigned(t.goalDelta), t.goalDelta >= 0 ? "Ahead of goal" : "Behind goal"]
  ].map(function (r) {
    return '<tr><td>' + r[0] + '</td><td class="num">' + r[1] + '</td><td class="muted">' + r[2] + '</td></tr>';
  }).join("");
  return head +
    '<section class="card"><h2>Monthly Reconciliation Statement</h2><table class="ledger recon"><thead><tr><th>Line</th><th class="num">Amount</th><th>Note</th></tr></thead><tbody>' + rows + '</tbody></table></section>' +
    '<section class="card"><h2>Weekly Cash Flow &amp; Cumulative Spend</h2>' + HL.charts.weeklyChart(weeks, t.budgetTotal) +
    '<p class="chart-note">Week 1 is front-loaded by the mortgage and after-school billing; weeks 2\u20134 run steady at about $730 each.</p></section>' +
    '<section class="card"><h2>Budget vs Actual by Category</h2>' + HL.charts.varianceBars(stats) + '</section>';
};

HL.views.settings = function () {
  var h = HL.store.state.household;
  var members = h.members.join(", ");
  var head = '<div class="page-head"><div><h1>Settings</h1><p class="page-sub">Household, data &amp; backups</p></div></div>';
  var profile =
    '<section class="card"><h2>Household Profile</h2>' +
    '<label class="field"><span>Household name</span><input id="s-name" type="text" maxlength="60" value="' + HL.escapeHtml(h.name) + '"></label>' +
    '<label class="field"><span>Members (comma separated)</span><input id="s-members" type="text" value="' + HL.escapeHtml(members) + '"></label>' +
    '<div class="field-row"><label class="field"><span>Currency</span><select id="s-currency"><option value="USD"' + (h.currency === "USD" ? " selected" : "") + '>USD ($)</option><option value="EUR"' + (h.currency === "EUR" ? " selected" : "") + '>EUR (\u20AC)</option><option value="GBP"' + (h.currency === "GBP" ? " selected" : "") + '>GBP (\u00A3)</option></select></label>' +
    '<label class="field"><span>Active month label</span><input id="s-month" type="text" value="' + HL.escapeHtml(h.monthLabel) + '"></label></div>' +
    '<label class="field"><span>Monthly savings goal (USD)</span><input id="s-goal" type="number" min="0" step="10" value="' + HL.round2(h.savingsGoal || 0).toFixed(2) + '"></label>' +
    '<button class="btn primary" type="button" data-action="save-settings">Save Household Settings</button></section>';
  var data =
    '<section class="card"><h2>Data &amp; Backups</h2><p class="muted">Everything is stored in this browser only (localStorage key <code>hearthledger_v1_state</code>). Backups are plain JSON files you can keep or restore.</p>' +
    '<div class="btn-row"><button class="btn secondary" type="button" data-action="export-json">Export JSON Backup</button>' +
    '<button class="btn secondary" type="button" data-action="export-csv">Export Transactions CSV</button>' +
    '<label class="btn secondary file-btn">Import JSON Backup<input id="import-file" type="file" accept=".json,application/json" hidden></label></div>' +
    '<p class="modal-error" id="import-error" role="alert" hidden></p>' +
    '<div class="btn-row"><button class="btn secondary" type="button" data-action="reset-demo">Reset to Demo Data</button>' +
    '<button class="btn danger" type="button" data-action="clear-all">Clear All Data</button></div></section>';
  return head + profile + data;
};

// ======================= event binding =======================
HL.ui.bind = function (route) {
  var view = document.getElementById("view");
  if (!view) return;
  HL.ui.updateShell();
  // Delegated clicks for every [data-action].
  view.addEventListener("click", function (e) {
    var el = e.target.closest("[data-action]");
    if (!el) return;
    var action = el.getAttribute("data-action");
    var id = el.getAttribute("data-id");
    if (action === "add-tx") HL.ui.openTxModal(null);
    else if (action === "edit-tx") {
      var tx = HL.store.state.transactions.find(function (t) { return t.id === id; });
      if (tx) HL.ui.openTxModal(tx);
    }
    else if (action === "delete-tx") HL.ui.deleteTransaction(id);
    else if (action === "clear-filters") HL.ui.clearFilters();
    else if (action === "new-category") HL.ui.openCategoryModal(null);
    else if (action === "edit-category") {
      var cat = HL.store.categoryById(id);
      if (cat) HL.ui.openCategoryModal(cat);
    }
    else if (action === "delete-category") HL.ui.deleteCategory(id);
    else if (action === "edit-budget") { HL.ui.editingBudget = id; HL.router.render(); }
    else if (action === "cancel-budget") { HL.ui.editingBudget = null; HL.router.render(); }
    else if (action === "save-budget") HL.ui.saveBudget(id);
    else if (action === "filter-category") {
      HL.ui.filters.category = id;
      HL.ui.filters.type = "all";
      HL.router.go("transactions");
    }
    else if (action === "export-json") HL.ui.exportJSON();
    else if (action === "export-csv") HL.ui.exportCSV();
    else if (action === "print") window.print();
    else if (action === "save-settings") HL.ui.saveSettings();
    else if (action === "reset-demo") HL.ui.confirmReset();
    else if (action === "clear-all") HL.ui.confirmClear();
    else if (action === "load-demo") {
      HL.store.resetToSeed();
      HL.ui.toast("Demo data loaded");
      HL.router.render();
    }
  });
  // Variance chart rows: click or Enter opens the filtered ledger.
  view.querySelectorAll(".var-row").forEach(function (row) {
    var open = function () {
      HL.ui.filters.category = row.getAttribute("data-category");
      HL.ui.filters.type = "all";
      HL.router.go("transactions");
    };
    row.addEventListener("click", open);
    row.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  // Transactions filters.
  if (route === "transactions") {
    var search = document.getElementById("flt-search");
    if (search) search.addEventListener("input", function () {
      HL.ui.filters.search = search.value;
      HL.ui.refreshLedgerBody();
    });
    [["flt-type", "type"], ["flt-cat", "category"], ["flt-member", "member"], ["flt-week", "week"], ["flt-sort", "sort"]].forEach(function (pair) {
      var sel = document.getElementById(pair[0]);
      if (sel) sel.addEventListener("change", function () {
        HL.ui.filters[pair[1]] = sel.value;
        HL.router.render();
        var focusBack = document.getElementById(pair[0]);
        if (focusBack) focusBack.focus();
      });
    });
  }
  // Budgets inline edit: Enter saves, Escape cancels.
  var budgetInput = document.getElementById("budget-input");
  if (budgetInput) {
    budgetInput.focus();
    budgetInput.select();
    budgetInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter") HL.ui.saveBudget(HL.ui.editingBudget);
      if (e.key === "Escape") { HL.ui.editingBudget = null; HL.router.render(); }
    });
  }
  // Settings import file.
  var importFile = document.getElementById("import-file");
  if (importFile) {
    importFile.addEventListener("change", function () {
      if (importFile.files && importFile.files[0]) HL.ui.importJSON(importFile.files[0]);
      importFile.value = "";
    });
  }
  // Sidebar / topbar Add buttons live outside #view; bind once in app.js.
};

// Live-refresh only the ledger table + summary while typing a search, so
// the input never loses focus.
HL.ui.refreshLedgerBody = function () {
  var f = HL.ui.filters;
  var list = HL.store.queryTransactions(f);
  var inflow = HL.round2(list.filter(function (t) { return t.type === "income"; }).reduce(function (s, t) { return s + t.amount; }, 0));
  var outflow = HL.round2(list.filter(function (t) { return t.type === "expense"; }).reduce(function (s, t) { return s + t.amount; }, 0));
  var strip = document.querySelector(".summary-strip");
  if (strip) {
    strip.innerHTML = '<span><strong>' + list.length + '</strong> shown</span><span>Inflow <strong class="pos">' + HL.money(inflow) + '</strong></span><span>Outflow <strong>' + HL.money(outflow) + '</strong></span><span>Net <strong class="' + (inflow - outflow < 0 ? "neg" : "pos") + '">' + HL.money(inflow - outflow) + '</strong></span>';
  }
  var card = document.querySelector(".table-card");
  if (!card) return;
  if (list.length === 0) {
    card.outerHTML = '<div class="empty-card table-card"><h2>No transactions match your current filters</h2><p>Try a different search or clear the filters to see the whole ledger.</p><button class="btn primary" type="button" data-action="clear-filters">Clear Filters</button></div>';
    return;
  }
  var rows = list.map(function (tx) {
    var cat = tx.categoryId ? HL.store.categoryById(tx.categoryId) : null;
    var catCell = tx.type === "income"
      ? '<span class="cat-badge income">Income</span>'
      : '<span class="cat-badge" style="--cat:' + (cat ? cat.color : "#56635B") + '"><span class="dot" style="background:' + (cat ? cat.color : "#56635B") + '"></span>' + HL.escapeHtml(cat ? cat.name : "Uncategorized") + '</span>';
    return '<tr data-tx-id="' + tx.id + '"><td class="date">' + HL.shortDate(tx.date) + '</td><td class="desc">' + HL.escapeHtml(tx.description) + (tx.note ? '<span class="note">' + HL.escapeHtml(tx.note) + '</span>' : '') + '</td><td>' + catCell + '</td><td>' + HL.escapeHtml(tx.member) + '</td><td class="acct">' + HL.escapeHtml(tx.account) + '</td><td class="num ' + tx.type + '">' + (tx.type === "income" ? "+" : "\u2212") + HL.money(tx.amount) + '</td><td class="row-actions"><button class="btn mini" type="button" data-action="edit-tx" data-id="' + tx.id + '">Edit</button> <button class="btn mini danger-text" type="button" data-action="delete-tx" data-id="' + tx.id + '">Delete</button></td></tr>';
  }).join("");
  var tbody = card.querySelector("tbody");
  if (tbody) tbody.innerHTML = rows;
  // Keep the Clear Filters button in sync while typing: it hides when no
  // filter is active (the .btn display rule used to override [hidden]).
  var clearBtn = document.querySelector('.filters [data-action="clear-filters"]');
  if (clearBtn) clearBtn.hidden = !HL.ui.filtersActive();
};

HL.ui.saveBudget = function (id) {
  var input = document.getElementById("budget-input");
  if (!input) return;
  var value = parseFloat(input.value);
  if (!isFinite(value) || value < 0) {
    HL.ui.toast("Budget must be $0 or more");
    return;
  }
  var cat = HL.store.categoryById(id);
  if (!cat) return;
  cat.budget = HL.round2(value);
  HL.store.save();
  HL.ui.editingBudget = null;
  HL.ui.toast("Budget updated");
  HL.router.render();
};

HL.ui.saveSettings = function () {
  var h = HL.store.state.household;
  var name = document.getElementById("s-name").value.trim();
  var membersRaw = document.getElementById("s-members").value;
  var currency = document.getElementById("s-currency").value;
  var month = document.getElementById("s-month").value.trim();
  var goal = parseFloat(document.getElementById("s-goal").value);
  if (!name) { HL.ui.toast("Household name cannot be empty"); return; }
  var members = membersRaw.split(",").map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 0; });
  if (members.length === 0) { HL.ui.toast("Add at least one member"); return; }
  if (!isFinite(goal) || goal < 0) { HL.ui.toast("Savings goal must be $0 or more"); return; }
  h.name = name;
  h.members = members;
  h.currency = currency;
  h.monthLabel = month || h.monthLabel;
  h.savingsGoal = HL.round2(goal);
  HL.store.save();
  HL.ui.toast("Household settings saved");
  HL.router.render();
};

HL.ui.confirmReset = function () {
  HL.ui.confirmModal({
    title: "Reset to demo data?",
    bodyHTML: "<p>This replaces everything with the original November 2026 Morales-Chen dataset (33 transactions, 8 categories). Your edits will be lost.</p>",
    confirmLabel: "Reset to Demo Data",
    danger: false,
    onConfirm: function () {
      HL.store.resetToSeed();
      HL.ui.toast("Demo data restored");
      HL.router.render();
    }
  });
};

HL.ui.confirmClear = function () {
  HL.ui.confirmModal({
    title: "Clear all data?",
    bodyHTML: "<p>This deletes every transaction. Categories stay with their budgets and $0 spent. This cannot be undone.</p>",
    confirmLabel: "Yes, Clear Everything",
    danger: true,
    onConfirm: function () {
      HL.store.clearAll();
      HL.ui.toast("All transactions cleared");
      HL.router.render();
    }
  });
};
