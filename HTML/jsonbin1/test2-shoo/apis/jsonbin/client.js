// Sends one request to JSONBin.
const JsonBinClient = (() => {
  const config = window.APP_CONFIG?.jsonbin || {};
  const base = config.baseUrl || 'https://api.jsonbin.io/v3';
  const hasKey = Boolean(config.accessKey || config.masterKey);

  async function request(method, path, body, extraHeaders = {}) {
    const headers = { ...extraHeaders };
    if (config.accessKey) headers['X-Access-Key'] = config.accessKey;
    else headers['X-Master-Key'] = config.masterKey;
    if (body) headers['Content-Type'] = 'application/json';

    const response = await fetch(base + path, {
      method, headers, body: body && JSON.stringify(body), cache: 'no-store'
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(`JSONBin: ${data?.message || response.status}`);
    if (!data) throw new Error('JSONBin: the reply was not JSON');
    return data;
  }

  return { request, hasKey };
})();
