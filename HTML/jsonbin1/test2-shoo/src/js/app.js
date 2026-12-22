// Draws the page and connects sign-in, the session and JSONBin.
(() => {
  const $ = id => document.getElementById(id);
  const config = window.APP_CONFIG?.jsonbin || {};
  const bins = {
    users: config.usersBinId || Session.binIds().users || '',
    todos: config.todosBinId || Session.binIds().todos || ''
  };
  let session = null;
  let todos = null;      // null until the list has loaded
  let busy = false;

  const say = text => { $('status').textContent = text; };

  function render() {
    const haveBins = Boolean(bins.users && bins.todos);
    $('setup').hidden = !JsonBinClient.hasKey || haveBins;
    $('signed-out').hidden = !haveBins || !JsonBinClient.hasKey || Boolean(session);
    $('signed-in').hidden = !session;
    $('bin-ids').hidden = !bins.users && !bins.todos;
    $('users-bin').textContent = bins.users || 'none';
    $('todos-bin').textContent = bins.todos || 'none';
    $('sign-in').disabled = busy || !Auth.available;
    $('create-bins').disabled = $('sign-out').disabled = $('reload').disabled = busy;
    $('text').disabled = $('add-button').disabled = busy || !todos;

    if (session) {
      const { user } = session;
      $('name').textContent = user.name || 'No name shared';
      $('email').textContent = user.email || session.userId;
      $('visits').textContent = `Sign-ins: ${user.signInCount}. First: ${new Date(user.firstSignInAt).toLocaleString()}.`;
      const picture = user.picture.startsWith('https://') ? user.picture : 'svgs/person.svg';
      if ($('picture').getAttribute('src') !== picture) $('picture').src = picture;
    }
    $('list').replaceChildren(...(todos || []).map(row));
  }

  function row(todo) {
    const item = document.createElement('li');
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = todo.done;
    box.disabled = busy;
    box.addEventListener('change', () => {
      const done = box.checked;
      changeTodos(list => list.map(t => t.id === todo.id ? { ...t, done } : t));
    });
    const words = document.createElement('span');
    words.textContent = todo.text;
    label.append(box, words);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Delete';
    remove.setAttribute('aria-label', `Delete ${todo.text}`);
    remove.disabled = busy;
    remove.addEventListener('click', () => changeTodos(list => list.filter(t => t.id !== todo.id)));
    item.append(label, remove);
    return item;
  }

  // Runs one job at a time. Returns true if it worked.
  async function run(working, done, job) {
    if (busy) return false;
    busy = true;
    say(working);
    render();
    let worked = false;
    try {
      await job();
      say(done);
      worked = true;
    } catch (error) {
      say(`Failed: ${error.message}`);
    }
    busy = false;
    render();
    return worked;
  }

  const changeTodos = edit => run('Saving…', 'Saved.', async () => {
    todos = await Todos.change(bins.todos, session.userId, edit);
  });

  const loadTodos = () => run('Loading your todos…', 'Loaded.', async () => {
    todos = null;
    todos = await Todos.load(bins.todos, session.userId, window.STARTER_TODOS || []);
  });

  async function start() {
    session = Session.get();
    const person = Auth.person();
    // A token this session hasn't seen means someone just signed in.
    if (person && person.signInId !== session?.signInId) {
      session = null;
      const saved = await run('Saving your sign-in…', 'Signed in.', async () => {
        const user = await Users.recordSignIn(bins.users, person);
        session = Session.start(person.userId, person.signInId, user);
      });
      if (!saved) return;
    }
    if (session) await loadTodos();
    else say('Sign in to see your todos.');
  }

  function signOut(message) {
    Auth.signOut();
    Session.end();
    session = todos = null;
    say(message);
    render();
  }

  $('create-bins').addEventListener('click', async () => {
    const seed = $('use-seed').checked;
    const made = await run('Creating bins…', 'Bins created. Paste their ids into configs/config.js.', async () => {
      // Each id is kept at once, so a retry never makes the same bin twice.
      if (!bins.users) Session.saveBinId('users', bins.users =
        await Users.create(seed ? window.SEED_USERS : { users: {} }));
      if (!bins.todos) Session.saveBinId('todos', bins.todos =
        await Todos.create(seed ? window.SEED_TODOS : { todos: {} }));
    });
    if (made && Auth.person()) start();
  });
  $('sign-in').addEventListener('click', () => {
    // A failed save leaves a good token behind. Use it before asking again.
    if (Auth.person()) start();
    else run('Going to Shoo…', 'Going to Shoo…', Auth.signIn);
  });
  $('sign-out').addEventListener('click', () => signOut('Signed out.'));
  $('reload').addEventListener('click', loadTodos);
  $('add').addEventListener('submit', async event => {
    event.preventDefault();
    const text = $('text').value.trim();
    if (!text) return;
    const todo = { id: crypto.randomUUID(), text, done: false };
    if (await changeTodos(list => [...list, todo])) $('text').value = '';
    $('text').focus();
  });
  // Also fires when a token simply expires. Only a disconnect ends the session.
  window.addEventListener('shoo:login_required', event => {
    if (event.detail?.reason === 'revoked') signOut('You disconnected this app in Shoo.');
  });

  render();
  if (location.protocol === 'file:') say('Sign-in needs the server. Run python3 serve.py, then open http://127.0.0.1:8123/HTML/jsonbin1/test2-shoo/');
  else if (!window.APP_CONFIG) say('No config.js. Copy configs/config.example.js to configs/config.js.');
  else if (!JsonBinClient.hasKey) say('Add a JSONBin key to configs/config.js.');
  else if (!bins.users || !bins.todos) say('Create the bins to begin.');
  else if (!Auth.available) say('Shoo did not load. Check your connection, then reload.');
  else start();
})();
