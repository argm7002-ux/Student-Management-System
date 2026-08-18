(function () {
  const SIMS = window.SIMS;
  SIMS.searchStudents = (rows, query) => {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => [row.name, row.registerNumber, row.rollNumber, row.department, row.batch, row.mobile, row.parentMobile]
      .some((value) => String(value || "").toLowerCase().includes(q)));
  };
  SIMS.highlight = (text, query) => {
    const value = SIMS.escape(text || "");
    const q = String(query || "").trim();
    if (!q) return value;
    return value.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"), '<mark class="highlight">$1</mark>');
  };
})();
