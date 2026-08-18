(function () {
  const SIMS = window.SIMS;
  const pages = {
    "dashboard": { title: "Dashboard", kicker: "Overview" },
    "students": { title: "Student List", kicker: "Manage records" },
    "add-student": { title: "Add Student", kicker: "New admission" },
    "edit-student": { title: "Edit Student", kicker: "Update record" },
    "student-details": { title: "Student Details", kicker: "Profile" },
    "import": { title: "Import", kicker: "CSV, Excel or JSON" },
    "export": { title: "Export", kicker: "Reports and files" },
    "backup": { title: "Backup", kicker: "Database safety" },
    "settings": { title: "Settings", kicker: "Preferences" },
    "about": { title: "About", kicker: "Application" }
  };
  const nav = [
    ["dashboard.html", "dashboard", "D", "Dashboard"], ["add-student.html", "add-student", "+", "Add Student"],
    ["students.html", "students", "L", "Student List"], ["import.html", "import", "I", "Import"],
    ["export.html", "export", "O", "Export"], ["backup.html", "backup", "B", "Backup"],
    ["settings.html", "settings", "S", "Settings"], ["about.html", "about", "?", "About"]
  ];

  function pageName() {
    return document.body.dataset.page || "dashboard";
  }

  function shell(content) {
    const current = pageName();
    const meta = pages[current] || pages.dashboard;
    return `<div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><div class="brand-mark">SI</div><div><h1>Student Information</h1><p>Management System</p></div></div>
        <nav class="nav">${nav.map(([href, key, icon, label]) => `<a class="${key === current ? "active" : ""}" href="${href}"><strong>${icon}</strong><span>${label}</span></a>`).join("")}</nav>
      </aside>
      <main class="main">
        <header class="topbar">
          <div><button class="icon-btn mobile-toggle" id="navToggle" title="Menu">=</button><p class="page-kicker">${meta.kicker}</p><h1 class="page-title">${meta.title}</h1></div>
          <div class="toolbar"><a class="btn primary" href="add-student.html">Add Student</a><button class="btn" id="printPage">Print</button><button class="icon-btn" id="themeToggle" title="Toggle theme">T</button></div>
        </header>
        ${content}
      </main>
    </div>`;
  }

  async function renderDashboard() {
    const rows = await SIMS.db.all();
    const stats = SIMS.dashboard.stats(rows);
    const recent = rows.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 6);
    return shell(`<section class="grid stats-grid">
      ${stat("Total Students", stats.total, "All locally stored records")}
      ${stat("Departments", stats.departments, "Active departments")}
      ${stat("Batches", stats.batches, "Batch years represented")}
      ${stat("Today's Entries", stats.today, `${(stats.bytes / 1024).toFixed(1)} KB database size`)}
    </section>
    <section class="grid chart-grid" style="margin-top:16px">
      <div class="card panel chart-box"><div class="section-title"><h2>Department Wise Students</h2></div><canvas id="deptChart"></canvas></div>
      <div class="card panel chart-box"><div class="section-title"><h2>Batch Wise Students</h2></div><canvas id="batchChart"></canvas></div>
      <div class="card panel chart-box"><div class="section-title"><h2>Monthly Registrations</h2></div><canvas id="monthChart"></canvas></div>
    </section>
    <section class="grid content-grid" style="margin-top:16px">
      <div class="card panel"><div class="section-title"><h2>Recent Students</h2><a class="btn" href="students.html">View All</a></div><div class="mini-list">${recent.length ? recent.map((s) => `<div class="mini-item"><span>${SIMS.student.photoHtml(s)} ${SIMS.escape(s.name)}</span><span class="badge">${SIMS.escape(s.department)}</span></div>`).join("") : "<div class='empty'>No records yet.</div>"}</div></div>
      <div class="card panel"><div class="section-title"><h2>Offline Status</h2><span class="badge">Ready</span></div><p>All student records are saved in browser IndexedDB under <strong>StudentDB</strong>. Import, export, backup, print, and restore actions run locally.</p></div>
    </section>`);
  }

  function stat(label, value, detail) {
    return `<div class="card stat"><small>${label}</small><strong>${value}</strong><span>${detail}</span></div>`;
  }

  async function afterDashboard() {
    const rows = await SIMS.db.all();
    SIMS.dashboard.chart("deptChart", "doughnut", SIMS.dashboard.group(rows, "department"));
    SIMS.dashboard.chart("batchChart", "bar", SIMS.dashboard.group(rows, "batch"));
    SIMS.dashboard.chart("monthChart", "line", SIMS.dashboard.monthly(rows));
  }

  async function renderStudents() {
    const rows = await SIMS.db.all();
    return shell(`<div class="card panel">
      <div class="section-title"><h2>Student Records</h2><div class="toolbar"><button class="btn danger" id="deleteSelected">Delete Selected</button><button class="btn danger" id="deleteAll">Delete All</button><button class="btn" id="exportSelected">Export Selected</button><button class="btn" id="exportFiltered">Export Filtered</button></div></div>
      ${SIMS.student.filtersHtml(rows)}
      <div id="studentsTable"></div>
    </div>`);
  }

  async function renderAdd() {
    return shell(SIMS.student.form());
  }

  async function renderEdit() {
    const id = SIMS.qs().get("id");
    const student = id ? await SIMS.db.get(id) : null;
    if (!student) return shell(`<div class="card panel empty">Student record was not found.</div>`);
    return shell(SIMS.student.form(student));
  }

  async function renderDetails() {
    const id = SIMS.qs().get("id");
    const s = id ? await SIMS.db.get(id) : null;
    if (!s) return shell(`<div class="card panel empty">Student record was not found.</div>`);
    const details = SIMS.fields.filter(([key]) => !["remarks"].includes(key)).map(([key, label]) => `<div class="detail"><small>${label}</small><strong>${SIMS.escape(s[key]) || "-"}</strong></div>`).join("");
    return shell(`<div class="card panel profile">
      <div>${SIMS.student.photoHtml(s, true)}<div class="toolbar" style="margin-top:12px"><a class="btn" href="edit-student.html?id=${s.id}">Edit</a><button class="btn" onclick="window.print()">Print Student</button></div></div>
      <div><div class="section-title"><h2>${SIMS.escape(s.name)}</h2><span class="badge">${SIMS.escape(s.department)}</span></div><div class="detail-grid">${details}</div><div class="detail" style="margin-top:12px"><small>Remarks</small><strong>${SIMS.escape(s.remarks) || "-"}</strong></div></div>
    </div>`);
  }

  function exportControls() {
    const fmt = `<select id="exportFormat"><option value="xlsx">Excel (.xlsx)</option><option value="csv">CSV (.csv)</option><option value="pdf">PDF (.pdf)</option><option value="json">JSON (.json)</option><option value="txt">TXT (.txt)</option></select>`;
    return shell(`<div class="grid content-grid">
      <div class="card panel"><div class="section-title"><h2>Export Records</h2></div><div class="form-grid">
        <div class="field"><label>Format</label>${fmt}</div>
        <div class="field"><label>Department Wise</label><select id="exportDepartment"><option value="">All departments</option>${SIMS.departments.map((d) => `<option>${d}</option>`).join("")}</select></div>
        <div class="field"><label>Batch Wise</label><input id="exportBatch" placeholder="Example 2026"></div>
      </div><div class="toolbar" style="margin-top:16px"><button class="btn primary" id="exportAll">Export All</button><button class="btn" id="exportScoped">Export Filtered Scope</button></div></div>
      <div class="card panel"><div class="section-title"><h2>Print Reports</h2></div><p>Use browser print for full reports or filtered student lists.</p><div class="toolbar"><a class="btn" href="students.html">Open Student List</a><button class="btn" onclick="window.print()">Print Full Report</button></div></div>
    </div>`);
  }

  function importPage() {
    return shell(`<div class="card panel">
      <div class="drop"><h2>Import Student Records</h2><p>Choose CSV, Excel, or JSON. Duplicate register and roll numbers are skipped with a report.</p><input id="importFile" type="file" accept=".csv,.json,.xlsx,.xls"></div>
      <div class="toolbar" style="margin-top:16px"><button class="btn primary" id="runImport">Import File</button><a class="btn" href="students.html">View Students</a></div>
      <div id="importReport" class="card panel report" style="margin-top:16px; display:none"></div>
    </div>`);
  }

  function backupPage() {
    return shell(`<div class="grid content-grid">
      <div class="card panel"><div class="section-title"><h2>Download Complete Database</h2></div><p>Creates a JSON backup containing every student record and photo data.</p><button class="btn primary" id="downloadBackup">Download Backup</button></div>
      <div class="card panel"><div class="section-title"><h2>Restore Backup</h2></div><input id="restoreFile" type="file" accept=".json"><div class="toolbar" style="margin-top:16px"><button class="btn danger" id="restoreBackup">Restore Backup</button></div></div>
    </div>`);
  }

  function settingsPage() {
    const s = SIMS.settings.get();
    return shell(`<form id="settingsForm" class="card panel">
      <div class="form-grid">
        <div class="field"><label>Theme</label><select name="theme"><option value="light"${s.theme === "light" ? " selected" : ""}>Light Mode</option><option value="dark"${s.theme === "dark" ? " selected" : ""}>Dark Mode</option></select></div>
        <div class="field"><label>Export filename</label><input name="exportFilename" value="${SIMS.escape(s.exportFilename)}"></div>
        <div class="field"><label>Font size</label><input name="fontSize" type="range" min="90" max="115" value="${s.fontSize}"></div>
        <div class="field"><label>Backup preferences</label><label><input name="autoBackup" type="checkbox"${s.autoBackup ? " checked" : ""}> Automatic daily backup reminder</label></div>
      </div><div class="toolbar" style="margin-top:16px"><button class="btn primary">Save Settings</button></div>
    </form>`);
  }

  function aboutPage() {
    return shell(`<div class="card panel"><div class="section-title"><h2>Student Information Management System</h2><span class="badge">Offline-first</span></div>
      <p>A vanilla HTML5, CSS3, and JavaScript college administration app with IndexedDB storage, validation, CRUD, search, filtering, import, export, backup, settings, photos, and print support.</p>
      <div class="detail-grid"><div class="detail"><small>Database</small><strong>StudentDB</strong></div><div class="detail"><small>Store</small><strong>Students</strong></div><div class="detail"><small>Primary Key</small><strong>Auto increment id</strong></div></div>
    </div>`);
  }

  async function bindCommon() {
    SIMS.$("#navToggle")?.addEventListener("click", () => document.body.classList.toggle("nav-open"));
    SIMS.$("#themeToggle")?.addEventListener("click", () => {
      const theme = SIMS.settings.get().theme === "dark" ? "light" : "dark";
      SIMS.settings.save({ theme });
    });
    SIMS.$("#printPage")?.addEventListener("click", () => window.print());
  }

  async function bindPage() {
    const current = pageName();
    if (current === "dashboard") await afterDashboard();
    if (current === "students") await SIMS.student.bindList();
    if (current === "add-student") await SIMS.student.bindForm();
    if (current === "edit-student") await SIMS.student.bindForm(await SIMS.db.get(SIMS.qs().get("id")));
    if (current === "export") {
      SIMS.$("#exportAll").addEventListener("click", async () => SIMS.exporter.dispatch(SIMS.$("#exportFormat").value, await SIMS.db.all(), "all"));
      SIMS.$("#exportScoped").addEventListener("click", async () => {
        let rows = await SIMS.db.all();
        const dep = SIMS.$("#exportDepartment").value, batch = SIMS.$("#exportBatch").value.trim();
        if (dep) rows = rows.filter((s) => s.department === dep);
        if (batch) rows = rows.filter((s) => s.batch === batch);
        SIMS.exporter.dispatch(SIMS.$("#exportFormat").value, rows, dep || batch || "filtered");
      });
    }
    if (current === "import") {
      SIMS.$("#runImport").addEventListener("click", async () => {
        const file = SIMS.$("#importFile").files[0];
        if (!file) return SIMS.toast("Choose an import file first.", "danger");
        try {
          const rows = await SIMS.importer.parse(file);
          const report = await SIMS.importer.importRows(rows);
          SIMS.$("#importReport").style.display = "block";
          SIMS.$("#importReport").textContent = `Import report\nTotal: ${report.total}\nAdded: ${report.added}\nSkipped: ${report.skipped}\n\n${report.errors.slice(0, 40).join("\n")}`;
          SIMS.toast("Import finished.", "ok");
        } catch (err) { SIMS.toast(err.message || "Import failed.", "danger"); }
      });
    }
    if (current === "backup") {
      SIMS.$("#downloadBackup").addEventListener("click", () => SIMS.backup.download());
      SIMS.$("#restoreBackup").addEventListener("click", async () => {
        const file = SIMS.$("#restoreFile").files[0];
        if (!file) return SIMS.toast("Choose a backup file first.", "danger");
        if (!confirm("Restore will replace all current student records. Continue?")) return;
        try { const count = await SIMS.backup.restore(file); SIMS.toast(`Restored ${count} records.`, "ok"); }
        catch (err) { SIMS.toast(err.message || "Restore failed.", "danger"); }
      });
    }
    if (current === "settings") {
      SIMS.$("#settingsForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        SIMS.settings.save({ theme: fd.get("theme"), exportFilename: fd.get("exportFilename"), fontSize: fd.get("fontSize"), autoBackup: Boolean(fd.get("autoBackup")) });
        SIMS.toast("Settings saved.", "ok");
      });
    }
  }

  async function main() {
    SIMS.settings.apply();
    await SIMS.db.open();
    await SIMS.backup.maybeAuto();
    const current = pageName();
    const renderers = { dashboard: renderDashboard, students: renderStudents, "add-student": renderAdd, "edit-student": renderEdit, "student-details": renderDetails, import: importPage, export: exportControls, backup: backupPage, settings: settingsPage, about: aboutPage };
    SIMS.$("#app").innerHTML = await (renderers[current] || renderDashboard)();
    await bindCommon();
    await bindPage();
  }

  document.addEventListener("DOMContentLoaded", () => main().catch((err) => {
    console.error(err);
    SIMS.toast("Application failed to start: " + err.message, "danger");
  }));
})();
