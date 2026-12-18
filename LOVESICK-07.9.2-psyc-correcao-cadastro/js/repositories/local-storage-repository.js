/** Repositório local para desenvolvimento. Substituir por adaptador Supabase no futuro. */
export class LocalStorageRepository {
  constructor(key, seedFactory) { this.key = key; this.seedFactory = seedFactory; }
  load() {
    try { const raw = localStorage.getItem(this.key); return raw ? JSON.parse(raw) : this.seedFactory(); }
    catch { return this.seedFactory(); }
  }
  save(value) { localStorage.setItem(this.key, JSON.stringify(value)); return value; }
  reset() { const value = this.seedFactory(); this.save(value); return value; }
  clear() { localStorage.removeItem(this.key); }
}
