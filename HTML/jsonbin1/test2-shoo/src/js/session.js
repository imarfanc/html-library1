// Remembers who is signed in, because Shoo's token lasts only minutes.
// The bin ids are kept here too, until they are pasted into config.js.
const Session = (() => {
  const STORE = 'html-library1.test2-shoo';

  function readAll() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE));
      return saved && typeof saved === 'object' ? saved : {};
    } catch { return {}; }
  }
  function write(changes) {
    try { localStorage.setItem(STORE, JSON.stringify({ ...readAll(), ...changes })); } catch {}
  }

  return {
    get() {
      const { session } = readAll();
      return typeof session?.userId === 'string' && session.until > Date.now() ? session : null;
    },
    start(userId, signInId, user) {
      const hours = Number(window.APP_CONFIG?.sessionHours) || 8;
      const session = { userId, signInId, user, until: Date.now() + hours * 3600000 };
      write({ session });
      return session;
    },
    end: () => write({ session: null }),
    binIds: () => readAll().bins || {},
    saveBinId: (name, id) => write({ bins: { ...readAll().bins, [name]: id } })
  };
})();
