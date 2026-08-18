(function () {
  const SIMS = window.SIMS = window.SIMS || {};
  SIMS.departments = [
    "Computer Science and Engineering", "Information Technology", "Artificial Intelligence",
    "Artificial Intelligence and Data Science", "Artificial Intelligence and Machine Learning",
    "Electronics and Communication Engineering", "Electrical and Electronics Engineering",
    "Mechanical Engineering", "Civil Engineering", "Biomedical Engineering", "Biotechnology",
    "MBA", "MCA", "BCA", "B.Sc Computer Science", "Other"
  ];
  SIMS.fields = [
    ["name", "Student Name"], ["mobile", "Mobile Number"], ["email", "Email Address"],
    ["parentName", "Parent Name"], ["parentMobile", "Parent Mobile Number"], ["parentEmail", "Parent Email"],
    ["batch", "Batch Year"], ["department", "Department"], ["registerNumber", "Register Number"],
    ["rollNumber", "Roll Number"], ["gender", "Gender"], ["dob", "Date of Birth"], ["bloodGroup", "Blood Group"],
    ["address", "Address"], ["city", "City"], ["state", "State"], ["pincode", "Pincode"],
    ["remarks", "Remarks"], ["createdAt", "Created Date"], ["updatedAt", "Updated Date"]
  ];
  SIMS.required = ["name", "mobile", "email", "parentName", "parentMobile", "batch", "department", "registerNumber", "rollNumber"];
  SIMS.$ = (selector, root = document) => root.querySelector(selector);
  SIMS.$$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  SIMS.escape = (value) => String(value ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[m]));
  SIMS.formatDate = (value) => value ? new Date(value).toLocaleString() : "";
  SIMS.todayKey = () => new Date().toISOString().slice(0, 10);
  SIMS.slug = (value) => String(value || "students").trim().replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
  SIMS.qs = () => new URLSearchParams(location.search);
  SIMS.toast = (message, type) => {
    const host = SIMS.$("#toast");
    if (!host) return alert(message);
    const item = document.createElement("div");
    item.textContent = message;
    if (type === "danger") item.style.background = "var(--danger)";
    if (type === "ok") item.style.background = "var(--ok)";
    host.appendChild(item);
    setTimeout(() => item.remove(), 3200);
  };
  SIMS.download = (content, filename, type) => {
    const blob = content instanceof Blob ? content : new Blob([content], { type: type || "text/plain;charset=utf-8" });
    if (window.saveAs) window.saveAs(blob, filename);
    else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  };
  SIMS.toCsv = (rows) => {
    const headers = SIMS.fields.map(([, label]) => label);
    const keys = SIMS.fields.map(([key]) => key);
    const escapeCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    return [headers.map(escapeCell).join(",")].concat(rows.map((row) => keys.map((key) => escapeCell(row[key])).join(","))).join("\r\n");
  };
  SIMS.parseCsv = (text) => {
    const rows = [];
    let row = [], cell = "", inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], next = text[i + 1];
      if (ch === '"' && inQuotes && next === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = !inQuotes;
      else if (ch === "," && !inQuotes) { row.push(cell); cell = ""; }
      else if ((ch === "\n" || ch === "\r") && !inQuotes) {
        if (cell || row.length) { row.push(cell); rows.push(row); row = []; cell = ""; }
        if (ch === "\r" && next === "\n") i++;
      } else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  };
  SIMS.normalizeStudent = (input) => {
    const out = {};
    SIMS.fields.forEach(([key]) => out[key] = String(input[key] ?? "").trim());
    out.photo = input.photo || "";
    out.id = input.id;
    return out;
  };
  SIMS.fileToDataUrl = (file) => new Promise((resolve, reject) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
})();
