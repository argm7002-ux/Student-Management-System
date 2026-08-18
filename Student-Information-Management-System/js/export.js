(function () {
  const SIMS = window.SIMS;
  const exportRows = (rows) => rows.map((row) => {
    const out = {};
    SIMS.fields.forEach(([key, label]) => out[label] = row[key] || "");
    return out;
  });

  SIMS.exporter = {
    filename(ext, scope) {
      const settings = SIMS.settings.get();
      return `${SIMS.slug(settings.exportFilename || "sims-students")}-${scope || "records"}.${ext}`;
    },
    csv(rows, scope) {
      SIMS.download(SIMS.toCsv(rows), this.filename("csv", scope), "text/csv;charset=utf-8");
    },
    json(rows, scope) {
      SIMS.download(JSON.stringify(rows, null, 2), this.filename("json", scope), "application/json;charset=utf-8");
    },
    txt(rows, scope) {
      const text = rows.map((row) => SIMS.fields.map(([key, label]) => `${label}: ${row[key] || ""}`).join("\n")).join("\n\n---\n\n");
      SIMS.download(text, this.filename("txt", scope), "text/plain;charset=utf-8");
    },
    xlsx(rows, scope) {
      if (!window.XLSX) return SIMS.toast("SheetJS CDN is unavailable. Export CSV instead.", "danger");
      const ws = XLSX.utils.json_to_sheet(exportRows(rows));
      ws["!autofilter"] = { ref: XLSX.utils.encode_range(XLSX.utils.decode_range(ws["!ref"] || "A1:A1")) };
      ws["!freeze"] = { xSplit: 0, ySplit: 1 };
      ws["!cols"] = SIMS.fields.map(([, label]) => ({ wch: Math.max(14, label.length + 4) }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Students");
      XLSX.writeFile(wb, this.filename("xlsx", scope));
    },
    pdf(rows, scope) {
      const jsPDF = window.jspdf && window.jspdf.jsPDF;
      if (!jsPDF) return SIMS.toast("jsPDF CDN is unavailable. Use print or CSV export.", "danger");
      const doc = new jsPDF({ orientation: "landscape" });
      doc.setFontSize(16);
      doc.text("College Student Report", 14, 16);
      doc.setFontSize(10);
      doc.text(`Student Information Management System | Generated ${new Date().toLocaleString()}`, 14, 24);
      doc.autoTable({
        startY: 30,
        head: [["Name", "Register", "Roll", "Department", "Batch", "Mobile", "Email"]],
        body: rows.map((s) => [s.name, s.registerNumber, s.rollNumber, s.department, s.batch, s.mobile, s.email]),
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [31, 122, 236] },
        didDrawPage(data) {
          const page = doc.internal.getNumberOfPages();
          doc.setFontSize(8);
          doc.text(`Page ${page}`, data.settings.margin.left, doc.internal.pageSize.height - 8);
          doc.text("SIMS offline report", doc.internal.pageSize.width - 52, doc.internal.pageSize.height - 8);
        }
      });
      doc.save(this.filename("pdf", scope));
    },
    dispatch(format, rows, scope) {
      if (!rows.length) return SIMS.toast("No records available for export.", "danger");
      this[format](rows, scope);
    }
  };
})();
