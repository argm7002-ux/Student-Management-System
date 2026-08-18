(function () {
  const SIMS = window.SIMS;
  const defaults = { theme: "light", exportFilename: "sims-students", autoBackup: false, fontSize: 100 };
  SIMS.settings = {
    get() {
      return { ...defaults, ...JSON.parse(localStorage.getItem("sims:settings") || "{}") };
    },
    save(next) {
      localStorage.setItem("sims:settings", JSON.stringify({ ...this.get(), ...next }));
      this.apply();
    },
    apply() {
      const settings = this.get();
      document.documentElement.dataset.theme = settings.theme;
      document.documentElement.style.setProperty("--font-scale", String(Number(settings.fontSize || 100) / 100));
    }
  };
})();
