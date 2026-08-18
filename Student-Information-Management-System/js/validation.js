(function () {
  const SIMS = window.SIMS;
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const mobilePattern = /^\d{10}$/;

  SIMS.validation = {
    async validate(student, currentId) {
      const errors = {};
      const s = SIMS.normalizeStudent(student);
      if (!s.name || s.name.length < 3 || s.name.length > 100) errors.name = "Enter 3 to 100 characters.";
      if (!mobilePattern.test(s.mobile)) errors.mobile = "Enter exactly 10 digits.";
      if (!emailPattern.test(s.email)) errors.email = "Enter a valid email address.";
      if (!s.parentName) errors.parentName = "Parent name is required.";
      if (!mobilePattern.test(s.parentMobile)) errors.parentMobile = "Enter exactly 10 digits.";
      if (s.parentEmail && !emailPattern.test(s.parentEmail)) errors.parentEmail = "Enter a valid email address.";
      if (!s.batch) errors.batch = "Batch year is required.";
      if (!s.department) errors.department = "Department is required.";
      if (!s.registerNumber) errors.registerNumber = "Register number is required.";
      if (!s.rollNumber) errors.rollNumber = "Roll number is required.";
      const all = await SIMS.db.all();
      const duplicateRegister = all.find((row) => row.registerNumber.toLowerCase() === s.registerNumber.toLowerCase() && row.id !== Number(currentId));
      const duplicateRoll = all.find((row) => row.rollNumber.toLowerCase() === s.rollNumber.toLowerCase() && row.id !== Number(currentId));
      const duplicateIdentity = all.find((row) => row.name.toLowerCase() === s.name.toLowerCase() && row.mobile === s.mobile && row.id !== Number(currentId));
      if (duplicateRegister) errors.registerNumber = "Register number already exists.";
      if (duplicateRoll) errors.rollNumber = "Roll number already exists.";
      if (duplicateIdentity) errors.name = "A similar student record already exists.";
      return { valid: Object.keys(errors).length === 0, errors };
    }
  };
})();
