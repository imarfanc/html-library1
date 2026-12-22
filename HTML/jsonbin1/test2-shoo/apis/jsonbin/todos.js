// The todos bin: { todos: { <user id>: [{ id, text, done }] } }
const Todos = {
  create: record => Bins.create('shoo-test-todos', record),

  // Returns this person's list. A new person gets a copy of the starter list.
  async load(binId, userId, starter) {
    const record = await Bins.read(binId);
    if (record?.todos && Object.hasOwn(record.todos, userId)) return record.todos[userId];
    return Todos.change(binId, userId, list => list.length ? list :
      starter.map(todo => ({ ...todo, id: crypto.randomUUID() })));
  },

  // edit() gets the latest saved list and returns the new one.
  change(binId, userId, edit) {
    return Bins.change(binId, 'todos', todos =>
      todos[userId] = edit(Object.hasOwn(todos, userId) ? todos[userId] : []));
  }
};
