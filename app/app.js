// HearthLedger bootstrap — loads the stored state (or the canonical seed),
// starts the hash router, and wires the shell buttons that live outside
// the routed view (sidebar / top-bar Add buttons).
window.HL = window.HL || {};

HL.init = function () {
  HL.store.load();
  if (HL.store.corrupted) {
    setTimeout(function () {
      HL.ui.toast("Saved data was corrupted, so the November 2026 demo data was restored");
    }, 100);
  }
  HL.ui.updateShell();
  // Shell Add buttons (sidebar + phone top bar) live outside #view.
  document.querySelectorAll("[data-action='add-tx']").forEach(function (btn) {
    btn.addEventListener("click", function () { HL.ui.openTxModal(null); });
  });
  HL.router.init();
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", HL.init);
} else {
  HL.init();
}
