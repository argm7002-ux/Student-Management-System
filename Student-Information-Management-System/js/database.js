(function () {
  const SIMS = window.SIMS;
  const DB_NAME = "StudentDB";
  const STORE = "Students";
  const VERSION = 1;
  let dbPromise;

  function requestToPromise(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  SIMS.db = {
    open() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          const store = db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
          store.createIndex("registerNumber", "registerNumber", { unique: true });
          store.createIndex("rollNumber", "rollNumber", { unique: true });
          store.createIndex("department", "department", { unique: false });
          store.createIndex("batch", "batch", { unique: false });
          store.createIndex("createdAt", "createdAt", { unique: false });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return dbPromise;
    },
    async store(mode) {
      const db = await this.open();
      return db.transaction(STORE, mode).objectStore(STORE);
    },
    async all() {
      const store = await this.store("readonly");
      return requestToPromise(store.getAll());
    },
    async get(id) {
      const store = await this.store("readonly");
      return requestToPromise(store.get(Number(id)));
    },
    async save(student) {
      const store = await this.store("readwrite");
      const now = new Date().toISOString();
      const record = { ...student, updatedAt: now, createdAt: student.createdAt || now };
      if (!record.id) delete record.id;
      const id = await requestToPromise(store.put(record));
      return { ...record, id };
    },
    async delete(id) {
      const store = await this.store("readwrite");
      return requestToPromise(store.delete(Number(id)));
    },
    async clear() {
      const store = await this.store("readwrite");
      return requestToPromise(store.clear());
    },
    async bulkPut(rows) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);
        rows.forEach((row) => store.put(row));
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
    }
  };
})();
