// Create, read and update any bin.
const Bins = (() => {
  const path = id => `/b/${encodeURIComponent(id)}`;

  async function create(name, record) {
    const reply = await JsonBinClient.request('POST', '/b', record, {
      'X-Bin-Name': name, 'X-Bin-Private': 'true'
    });
    return reply.metadata.id;
  }

  async function read(id) {
    return (await JsonBinClient.request('GET', `${path(id)}/latest`)).record;
  }

  // Reads the latest copy, lets edit() change it, then saves all of it.
  // key is the object the bin must hold, so the wrong bin is never overwritten.
  async function change(id, key, edit) {
    const record = await read(id);
    const group = record?.[key];
    if (!group || typeof group !== 'object' || Array.isArray(group)) {
      throw new Error(`This bin has no "${key}" object, so it was left alone`);
    }
    const result = edit(group);
    await JsonBinClient.request('PUT', path(id), record);
    return result;
  }

  return { create, read, change };
})();
