// Copy this file to config.js and fill it in. Git ignores config.js.
// Keys: https://jsonbin.io/app/app/api-keys
window.APP_CONFIG = {
  jsonbin: {
    // Set one key. accessKey wins if both are set.
    // Give an access key Bins create, read and update.
    // Keep the single quotes: keys contain "$".
    accessKey: '',
    masterKey: '',

    // Leave empty, press "Create the two bins", then paste the ids here.
    usersBinId: '',
    todosBinId: '',

    baseUrl: 'https://api.jsonbin.io/v3'
  },
  shoo: {
    // true asks for name, email and picture. false gives only a user id.
    requestProfile: true
  },
  // How long this browser keeps someone signed in.
  sessionHours: 8
};
