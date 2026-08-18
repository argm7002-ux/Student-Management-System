(function () {
  const SIMS = window.SIMS;
  const mapIncoming = (row) => {
    const lookup = {};
    Object.keys(row).forEach((key) => lookup[key.toLowerCase().replace(/[^a-z0-9]/g, "")] = row[key]);
    const aliases = {
      name: ["studentname", "name"], mobile: ["mobilenumber", "mobile", "phone"],
      email: ["emailaddress", "email"], parentName: ["parentname"], parentMobile: ["parentmobilenumber", "parentmobile"],
      parentEmail: ["parentemail"], batch: ["batchyear", "batch"], department: ["department"],
      registerNumber: ["registernumber", "register", "registrationnumber"],
      rollNumber: ["rollnumber", "roll"], gender: ["gender"], dob: ["dateofbirth", "dob"],
      bloodGroup: ["bloodgroup"], address: ["address"], city: ["city"], state: ["state"],
      pincode: ["pincode", "pin"], remarks: ["remarks"]
    };
    const out = {};
    Object.entries(aliases).forEach(([field, keys]) => {
      const hit = keys.find((key) => lookup[key] !== undefined);
      out[field] = hit ? lookup[hit] : "";
    });
    return SIMS.normalizeStudent(out);
  };

  SIMS.importer = {
    async parse(file) {
      const ext = file.name.split(".").pop().toLowerCase();
      if (ext === "json") return JSON.parse(await file.text()).map(mapIncoming);
      if ((ext === "xlsx" || ext === "xls") && window.XLSX) {
        const data = await file.arrayBuffer();
        const wb = XLSX.read(data);
        const ws = wb.Sheets[wb.SheetNames[0]];
        return XLSX.utils.sheet_to_json(ws, { defval: "" }).map(mapIncoming);
      }
      const rows = SIMS.parseCsv(await file.text());
      const headers = rows.shift() || [];
      return rows.map((cells) => {
        const obj = {};
        headers.forEach((header, i) => obj[header] = cells[i] || "");
        return mapIncoming(obj);
      });
    },
    async importRows(rows) {
      const report = { total: rows.length, added: 0, skipped: 0, errors: [] };
      for (const row of rows) {
        const result = await SIMS.validation.validate(row);
        if (!result.valid) {
          report.skipped++;
          report.errors.push(`${row.name || row.registerNumber || "Record"}: ${Object.values(result.errors).join(", ")}`);
          continue;
        }
        await SIMS.db.save(row);
        report.added++;
      }
      return report;
    }
  };
})();
