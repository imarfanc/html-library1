// Copy this file to config.js and fill it in. config.js is gitignored.
// Keys: https://jsonbin.io/app/app/api-keys
window.JSONBIN_CONFIG = {
  // Set one key. accessKey wins if both are set.
  // An access key is safer in a web page: give it Bins create, read and update.
  // The master key can do anything in your account.
  // Keep the single quotes: keys contain "$".
  accessKey: '',
  masterKey: '',

  // Leave empty, press "Create bin" in the app, then paste the id here.
  binId: '',

  // These three apply only when the app creates a bin.
  binName: 'jsonbin-todo-test',
  collectionId: '',
  isPrivate: true,

  // true keeps an old version on the server for every save.
  versioning: false,

  baseUrl: 'https://api.jsonbin.io/v3'
};
