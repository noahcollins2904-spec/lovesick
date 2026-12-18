/** AuthProvider de teste. Não representa autenticação nem autorização de produção. */
export class MockAuthProvider {
  constructor(initialRole = 'producer') { this.role = initialRole; this.listeners = new Set(); }
  getSession() { return { mode: 'mock', role: this.role, user: { id: `mock-${this.role}`, name: 'Gustavo', email: 'gustavo@local.test' } }; }
  switchRole(role) { this.role = role; const session = this.getSession(); this.listeners.forEach(fn => fn(session)); return session; }
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  signOut() { return this.switchRole('visitor'); }
}
