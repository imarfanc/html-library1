// The users bin: { users: { <user id>: { name, email, picture, ... } } }
const Users = {
  create: record => Bins.create('shoo-test-users', record),

  // Adds a person at their first sign-in and updates them at later ones.
  recordSignIn(binId, person) {
    return Bins.change(binId, 'users', users => {
      const now = new Date().toISOString();
      const old = Object.hasOwn(users, person.userId) ? users[person.userId] : {};
      return users[person.userId] = {
        name: person.name || old.name || '',
        email: person.email || old.email || '',
        picture: person.picture || old.picture || '',
        firstSignInAt: old.firstSignInAt || now,
        lastSignInAt: now,
        signInCount: (old.signInCount || 0) + 1
      };
    });
  }
};
