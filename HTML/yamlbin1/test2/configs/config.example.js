// Copy to config.js. Use a different test key from test1, never the owner key.
window.APP_CONFIG = {
  yamlbin: {
    baseUrl: '', // Worker origin without a trailing slash
    accessKey: '',
    usersBinId: '', // Leave both blank to create the bins in the page.
    todosBinId: ''
  },
  shoo: { requestProfile: true },
  sessionHours: 8
};
