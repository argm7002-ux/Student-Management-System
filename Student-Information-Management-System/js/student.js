(function () {
  const SIMS = window.SIMS;
  SIMS.state = { students: [], filtered: [], selected: new Set(), page: 1, perPage: 20, sortKey: "createdAt", sortDir: "desc" };

  SIMS.student = {
    emptyPhoto(name) {
      return `<span class="avatar">${SIMS.escape(String(name || "S").charAt(0).toUpperCase())}</span>`;
    },
    photoHtml(student, large) {
      if (student.photo) return `<img class="${large ? "profile-photo" : "avatar"}" src="${student.photo}" alt="">`;
      return large ? `<div class="profile-photo avatar">${SIMS.escape(String(student.name || "S").charAt(0).toUpperCase())}</div>` : this.emptyPhoto(student.name);
    },
    form(student) {
      const s = student || {};
      const option = (value, label) => `<option value="${SIMS.escape(value)}"${s.department === value ? " selected" : ""}>${SIMS.escape(label || value)}</option>`;
      return `<form id="studentForm" class="card panel" novalidate>
        <div class="section-title"><h2>${s.id ? "Edit Student" : "Add Student"}</h2><span class="badge">IndexedDB local record</span></div>
        <div class="form-grid">
          ${this.input("name", "Student Name", s.name, true)}
          ${this.input("mobile", "Mobile Number", s.mobile, true, "tel")}
          ${this.input("email", "Email Address", s.email, true, "email")}
          ${this.input("parentName", "Parent Name", s.parentName, true)}
          ${this.input("parentMobile", "Parent Mobile Number", s.parentMobile, true, "tel")}
          ${this.input("parentEmail", "Parent Email", s.parentEmail, false, "email")}
          ${this.input("batch", "Batch Year", s.batch, true, "number")}
          <div class="field"><label for="department">Department *</label><select id="department" name="department" required><option value="">Select department</option>${SIMS.departments.map((d) => option(d)).join("")}</select><div class="error" data-error="department"></div></div>
          ${this.input("registerNumber", "Register Number", s.registerNumber, true)}
          ${this.input("rollNumber", "Roll Number", s.rollNumber, true)}
          <div class="field"><label for="gender">Gender</label><select id="gender" name="gender"><option value="">Select gender</option>${["Female", "Male", "Non-binary", "Prefer not to say"].map((g) => `<option${s.gender === g ? " selected" : ""}>${g}</option>`).join("")}</select><div class="error" data-error="gender"></div></div>
          ${this.input("dob", "Date of Birth", s.dob, false, "date")}
          ${this.input("bloodGroup", "Blood Group", s.bloodGroup)}
          ${this.input("city", "City", s.city)}
          ${this.input("state", "State", s.state)}
          ${this.input("pincode", "Pincode", s.pincode)}
          <div class="field full"><label for="address">Address</label><textarea id="address" name="address">${SIMS.escape(s.address)}</textarea><div class="error" data-error="address"></div></div>
          <div class="field"><label for="photo">Photo Upload</label><input id="photo" name="photo" type="file" accept="image/*"><input type="hidden" id="photoData" name="photoData" value="${SIMS.escape(s.photo)}"><div id="photoPreview">${this.photoHtml(s, false)}</div><div class="error" data-error="photo"></div></div>
          <div class="field"><label for="remarks">Remarks</label><textarea id="remarks" name="remarks">${SIMS.escape(s.remarks)}</textarea><div class="error" data-error="remarks"></div></div>
        </div>
        <div class="toolbar" style="margin-top:16px"><button class="btn primary" type="submit">Save Student</button><a class="btn" href="students.html">Cancel</a></div>
      </form>`;
    },
    input(name, label, value, required, type) {
      return `<div class="field"><label for="${name}">${label}${required ? " *" : ""}</label><input id="${name}" name="${name}" type="${type || "text"}" value="${SIMS.escape(value)}"${required ? " required" : ""}><div class="error" data-error="${name}"></div></div>`;
    },
    collect(form, existing) {
      const fd = new FormData(form);
      const student = { ...(existing || {}) };
      SIMS.fields.forEach(([key]) => student[key] = String(fd.get(key) || "").trim());
      student.photo = String(fd.get("photoData") || existing?.photo || "");
      return student;
    },
    async bindForm(existing) {
      const form = SIMS.$("#studentForm");
      if (!form) return;
      const photo = SIMS.$("#photo");
      photo.addEventListener("change", async () => {
        const data = await SIMS.fileToDataUrl(photo.files[0]);
        SIMS.$("#photoData").value = data;
        SIMS.$("#photoPreview").innerHTML = data ? `<img class="avatar" src="${data}" alt="">` : "";
      });
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        SIMS.$$(".error", form).forEach((el) => el.textContent = "");
        const student = this.collect(form, existing);
        const result = await SIMS.validation.validate(student, existing?.id);
        if (!result.valid) {
          Object.entries(result.errors).forEach(([key, message]) => {
            const el = SIMS.$(`[data-error="${key}"]`, form);
            if (el) el.textContent = message;
          });
          return SIMS.toast("Please fix the highlighted fields.", "danger");
        }
        const saved = await SIMS.db.save(student);
        SIMS.toast("Student saved successfully.", "ok");
        location.href = `student-details.html?id=${saved.id}`;
      });
    },
    filtersHtml(rows) {
      const departments = [...new Set(rows.map((s) => s.department).filter(Boolean))].sort();
      const batches = [...new Set(rows.map((s) => s.batch).filter(Boolean))].sort().reverse();
      return `<div class="filters">
        <input id="query" placeholder="Search name, register, roll, department, batch or phone">
        <select id="departmentFilter"><option value="">All departments</option>${departments.map((d) => `<option>${SIMS.escape(d)}</option>`).join("")}</select>
        <select id="batchFilter"><option value="">All batches</option>${batches.map((b) => `<option>${SIMS.escape(b)}</option>`).join("")}</select>
        <input id="dateFilter" type="date">
        <select id="sortFilter"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="alphabetical">Alphabetical</option></select>
      </div>`;
    },
    tableHtml(rows, query) {
      if (!rows.length) return `<div class="empty">No student records found.</div>`;
      const start = (SIMS.state.page - 1) * SIMS.state.perPage;
      const pageRows = rows.slice(start, start + SIMS.state.perPage);
      const totalPages = Math.max(1, Math.ceil(rows.length / SIMS.state.perPage));
      return `<div class="table-wrap"><table><thead><tr>
        <th><input type="checkbox" id="selectAll"></th><th>Photo</th>${["name", "registerNumber", "rollNumber", "department", "batch", "mobile", "email"].map((key) => `<th><button data-sort="${key}">${SIMS.fields.find(([k]) => k === key)[1]}</button></th>`).join("")}<th>Actions</th>
      </tr></thead><tbody>${pageRows.map((s) => `<tr>
        <td><input type="checkbox" class="rowSelect" value="${s.id}" ${SIMS.state.selected.has(s.id) ? "checked" : ""}></td>
        <td>${this.photoHtml(s)}</td>
        <td>${SIMS.highlight(s.name, query)}</td><td>${SIMS.highlight(s.registerNumber, query)}</td><td>${SIMS.highlight(s.rollNumber, query)}</td>
        <td><span class="badge">${SIMS.highlight(s.department, query)}</span></td><td>${SIMS.escape(s.batch)}</td><td>${SIMS.highlight(s.mobile, query)}</td><td>${SIMS.escape(s.email)}</td>
        <td class="actions"><a class="icon-btn" title="View" href="student-details.html?id=${s.id}">i</a><a class="icon-btn" title="Edit" href="edit-student.html?id=${s.id}">E</a><button class="icon-btn" title="Delete" data-delete="${s.id}">X</button></td>
      </tr>`).join("")}</tbody></table></div>
      <div class="pagination"><button class="btn" id="prevPage" ${SIMS.state.page <= 1 ? "disabled" : ""}>Previous</button><span>Page ${SIMS.state.page} of ${totalPages}</span><button class="btn" id="nextPage" ${SIMS.state.page >= totalPages ? "disabled" : ""}>Next</button></div>`;
    },
    async renderTable() {
      const filters = {
        query: SIMS.$("#query")?.value || "",
        department: SIMS.$("#departmentFilter")?.value || "",
        batch: SIMS.$("#batchFilter")?.value || "",
        date: SIMS.$("#dateFilter")?.value || "",
        sort: SIMS.$("#sortFilter")?.value || "newest"
      };
      SIMS.state.filtered = SIMS.filterStudents(SIMS.state.students, filters);
      SIMS.$("#studentsTable").innerHTML = this.tableHtml(SIMS.state.filtered, filters.query);
      this.bindTable();
    },
    bindTable() {
      SIMS.$$("#studentsTable [data-delete]").forEach((btn) => btn.addEventListener("click", async () => {
        if (confirm("Delete this student record?")) {
          await SIMS.db.delete(btn.dataset.delete);
          SIMS.state.students = await SIMS.db.all();
          await this.renderTable();
          SIMS.toast("Student deleted.", "ok");
        }
      }));
      SIMS.$$("#studentsTable .rowSelect").forEach((box) => box.addEventListener("change", () => {
        const id = Number(box.value);
        if (box.checked) SIMS.state.selected.add(id); else SIMS.state.selected.delete(id);
      }));
      SIMS.$("#selectAll")?.addEventListener("change", (e) => {
        SIMS.$$("#studentsTable .rowSelect").forEach((box) => {
          box.checked = e.target.checked;
          const id = Number(box.value);
          if (box.checked) SIMS.state.selected.add(id); else SIMS.state.selected.delete(id);
        });
      });
      SIMS.$("#prevPage")?.addEventListener("click", () => { SIMS.state.page--; this.renderTable(); });
      SIMS.$("#nextPage")?.addEventListener("click", () => { SIMS.state.page++; this.renderTable(); });
      SIMS.$$("#studentsTable [data-sort]").forEach((btn) => btn.addEventListener("click", () => {
        const key = btn.dataset.sort;
        SIMS.state.filtered.sort((a, b) => String(a[key] || "").localeCompare(String(b[key] || "")));
        SIMS.$("#studentsTable").innerHTML = this.tableHtml(SIMS.state.filtered, SIMS.$("#query")?.value || "");
        this.bindTable();
      }));
    },
    async bindList() {
      SIMS.state.students = await SIMS.db.all();
      ["query", "departmentFilter", "batchFilter", "dateFilter", "sortFilter"].forEach((id) => {
        SIMS.$(`#${id}`)?.addEventListener("input", () => { SIMS.state.page = 1; this.renderTable(); });
      });
      await this.renderTable();
      SIMS.$("#deleteSelected")?.addEventListener("click", async () => {
        const ids = [...SIMS.state.selected];
        if (!ids.length) return SIMS.toast("Select records first.", "danger");
        if (!confirm(`Delete ${ids.length} selected record(s)?`)) return;
        for (const id of ids) await SIMS.db.delete(id);
        SIMS.state.selected.clear();
        SIMS.state.students = await SIMS.db.all();
        await this.renderTable();
      });
      SIMS.$("#deleteAll")?.addEventListener("click", async () => {
        if (confirm("Delete all student records? This cannot be undone.")) {
          await SIMS.db.clear();
          SIMS.state.students = [];
          SIMS.state.selected.clear();
          await this.renderTable();
        }
      });
      SIMS.$("#exportSelected")?.addEventListener("click", () => {
        const rows = SIMS.state.students.filter((s) => SIMS.state.selected.has(s.id));
        SIMS.exporter.dispatch("csv", rows, "selected");
      });
      SIMS.$("#exportFiltered")?.addEventListener("click", () => SIMS.exporter.dispatch("csv", SIMS.state.filtered, "filtered"));
    }
  };
})();
