'use strict';
/* Histórico de colagens, salvo no navegador (localStorage). */
window.SearchHistory = (() => {
  const KEY = 'eveTranslator.history';
  const MAX = 50;
  let items = [];
  try { items = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { items = []; }
  if (!Array.isArray(items)) items = [];

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) { /* storage indisponível */ } };

  /** Adiciona (ou move para o topo, se já existir) e devolve o id. */
  function add(text) {
    text = text.trim();
    if (!text) return null;
    const old = items.find((i) => i.text === text);
    items = items.filter((i) => i.text !== text);
    const item = { id: old ? old.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 6), text, ts: Date.now() };
    items.unshift(item);
    items = items.slice(0, MAX);
    save();
    return item.id;
  }
  function remove(id) { items = items.filter((i) => i.id !== id); save(); }
  function clear() { items = []; save(); }
  const list = () => items.slice();
  const get = (id) => items.find((i) => i.id === id);

  return { add, remove, clear, list, get };
})();
