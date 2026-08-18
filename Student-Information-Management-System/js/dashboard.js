(function () {
  const SIMS = window.SIMS;
  SIMS.dashboard = {
    stats(rows) {
      const today = SIMS.todayKey();
      const departments = new Set(rows.map((s) => s.department).filter(Boolean));
      const batches = new Set(rows.map((s) => s.batch).filter(Boolean));
      const bytes = new Blob([JSON.stringify(rows)]).size;
      return { total: rows.length, departments: departments.size, batches: batches.size, today: rows.filter((s) => String(s.createdAt || "").slice(0, 10) === today).length, bytes };
    },
    group(rows, key) {
      return rows.reduce((acc, row) => {
        const label = row[key] || "Unknown";
        acc[label] = (acc[label] || 0) + 1;
        return acc;
      }, {});
    },
    monthly(rows) {
      return rows.reduce((acc, row) => {
        const label = String(row.createdAt || "").slice(0, 7) || "Unknown";
        acc[label] = (acc[label] || 0) + 1;
        return acc;
      }, {});
    },
    chart(id, type, grouped) {
      const canvas = SIMS.$(`#${id}`);
      if (!canvas || !window.Chart) return;
      const labels = Object.keys(grouped).slice(0, 12);
      const data = labels.map((key) => grouped[key]);
      new Chart(canvas, {
        type,
        data: { labels, datasets: [{ data, label: "Students", backgroundColor: ["#1f7aec", "#0f9f8f", "#f59e0b", "#d946ef", "#ef4444", "#14b8a6", "#64748b"] }] },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: type !== "bar" } } }
      });
    }
  };
})();
