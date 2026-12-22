// Everything that uses Shoo. window.Shoo comes from https://shoo.dev/shoo.js.
const Auth = {
  available: Boolean(window.Shoo) && location.protocol !== 'file:',

  // Leaves this page. Shoo brings the browser back here afterwards.
  signIn: () => window.Shoo.startSignIn({
    requestPii: window.APP_CONFIG?.shoo?.requestProfile !== false
  }),

  // The person in Shoo's token, or null when there is no current token.
  // This reads the token without checking its signature. A server would check.
  person() {
    const { userId, token } = window.Shoo?.getIdentity() || {};
    if (!userId) return null;
    const claims = window.Shoo.decodeIdentityClaims(token) || {};
    const text = value => typeof value === 'string' ? value : '';
    return {
      userId,
      signInId: claims.jti,   // new for every sign-in
      name: text(claims.name),
      email: text(claims.email),
      picture: text(claims.picture)
    };
  },

  signOut: () => window.Shoo?.clearIdentity()
};
