// HearthLedger router — hash routing so Back/Forward, deep linking and
// file:// all work natively. Views are rendered by HL.views (ui.js);
// the router only decides which one and keeps the nav in sync.
window.HL = window.HL || {};

HL.router = {
  routes: ["overview", "transactions", "budgets", "reports", "settings"],
  current: "overview",

  routeFromHash: function () {
    var hash = (window.location.hash || "#overview").replace(/^#/, "");
    return this.routes.indexOf(hash) !== -1 ? hash : "overview";
  },

  init: function () {
    var self = this;
    window.addEventListener("hashchange", function () { self.render(); });
    this.render();
  },

  go: function (route) {
    if (window.location.hash !== "#" + route) {
      window.location.hash = "#" + route;
    } else {
      this.render();
    }
  },

  render: function () {
    this.current = this.routeFromHash();
    var view = document.getElementById("view");
    if (!view) return;
    var html = HL.views[this.current] ? HL.views[this.current]() : HL.views.overview();
    view.innerHTML = html;
    document.querySelectorAll("[data-route]").forEach(function (el) {
      var on = el.getAttribute("data-route") === HL.router.current;
      el.classList.toggle("active", on);
      if (on) el.setAttribute("aria-current", "page");
      else el.removeAttribute("aria-current");
    });
    var titles = {
      overview: "Overview", transactions: "Transactions", budgets: "Budgets",
      reports: "Reports", settings: "Settings"
    };
    document.title = "HearthLedger \u2014 " + titles[this.current] + " \u00b7 November 2026";
    window.scrollTo(0, 0);
    if (HL.ui && HL.ui.bind) HL.ui.bind(this.current);
    window.__shotReady = true;
  }
};
