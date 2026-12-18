/** Alternância explícita entre dados locais e Supabase. MOCK continua sendo o padrão seguro. */
const KEY='ls_creator_data_mode_v1';
export const DataMode={get(){return localStorage.getItem(KEY)||'mock'},set(mode){if(!['mock','supabase'].includes(mode))throw new Error('Modo inválido');localStorage.setItem(KEY,mode);return mode}};
