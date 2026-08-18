(function () {
  const SIMS = window.SIMS;
  SIMS.filterStudents = (rows, filters) => {
    let out = rows.slice();
    if (filters.department) out = out.filter((row) => row.department === filters.department);
    if (filters.batch) out = out.filter((row) => row.batch === filters.batch);
    if (filters.date) out = out.filter((row) => String(row.createdAt || "").slice(0, 10) === filters.date);
    out = SIMS.searchStudents(out, filters.query);
    const sort = filters.sort || "newest";
    out.sort((a, b) => {
      if (sort === "oldest") return String(a.createdAt).localeCompare(String(b.createdAt));
      if (sort === "alphabetical") return String(a.name).localeCompare(String(b.name));
      return String(b.createdAt).localeCompare(String(a.createdAt));
    });
    return out;
  };
})();
