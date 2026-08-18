(function () {
  const SIMS = window.SIMS;
  SIMS.backup = {
    async download() {
      const students = await SIMS.db.all();
      const payload = { app: "Student Information Management System", db: "StudentDB", exportedAt: new Date().toISOString(), students };
      SIMS.download(JSON.stringify(payload, null, 2), `sims-backup-${SIMS.todayKey()}.json`, "application/json;charset=utf-8");
    },
    async restore(file) {
      const payload = JSON.parse(await file.text());
      if (!payload.students || !Array.isArray(payload.students)) throw new Error("Invalid backup file.");
      await SIMS.db.clear();
      await SIMS.db.bulkPut(payload.students);
      localStorage.setItem("sims:lastBackup", new Date().toISOString());
      return payload.students.length;
    },
    async maybeAuto() {
      const settings = SIMS.settings.get();
      if (!settings.autoBackup) return;
      const last = localStorage.getItem("sims:lastBackup");
      const stale = !last || Date.now() - new Date(last).getTime() > 24 * 60 * 60 * 1000;
      if (stale) localStorage.setItem("sims:lastBackup", new Date().toISOString());
    }
  };
})();
