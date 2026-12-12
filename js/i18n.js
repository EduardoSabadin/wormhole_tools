'use strict';
/* Internacionalização: inglês (padrão) e português. */
window.I18N = (() => {
  const KEY = 'eveTranslator.lang';
  const LANGS = ['en', 'pt'];
  let lang = 'en';
  try {
    const saved = localStorage.getItem(KEY);
    if (LANGS.includes(saved)) lang = saved;
  } catch (e) { /* storage indisponível: fica no padrão */ }

  const UI = {
    en: {
      subtitle: 'Paste anything from the game — Probe Scanner, D-Scan, wormhole Show Info — and I\'ll explain it.',
      auto: 'Auto', detail: 'Detailed', compact: 'Compact',
      examples: 'Examples…', exProbe: 'Probe Scanner', exDscan: 'D-Scan', exWh: 'Wormhole Show Info',
      clear: 'Clear', translate: 'Translate',
      waiting: 'Awaiting data',
      modeLabel: 'Detail mode', langLabel: 'Language',
      myShip: 'Your ship', myShipPh: 'e.g. Gila',
      paste: 'Paste',
      heroTitle: 'Copy something in EVE and press Ctrl+V',
      heroSub: 'Anywhere on this page — no field to click. Probe Scanner, D-Scan, wormhole Show Info…',
      recent: 'Recent', viewAll: 'View all', historyTitle: 'History', filter: 'Filter…',
      clearAll: 'Clear all', close: 'Close', historyEmpty: 'Nothing here yet.', remove: 'Remove',
      clipboardDenied: 'Your browser blocked clipboard access — just press Ctrl+V.',
      noText: 'The clipboard has no text.', confirmClear: 'Clear the whole history?',
      sections: 'Sections', tabTranslate: 'Translator', tabWormhole: 'Wormhole', tabRoller: 'Roller',
      fsideToggle: 'Show FSIDE bookmark names for what you paste',
      whTitle: 'Wormhole info',
      whSub: 'Press Ctrl+V with the wormhole Show Info copied — all of it, or in parts (title, description). Each paste fills in what it brings. You can also just type the code (e.g. H296).',
      whType: 'Type', whDescPh: 'Wormhole H296\nDestination: Class 4-5 wormhole systems\nMaximum Ship Size: Extra large\nLifetime: Less than 1 day remaining\nMass Stability: Less than 50% remaining',
      whParse: 'Parse', whExample: 'Example', whTip: 'A different type starts a new wormhole; Clear resets.',
      whCredit: 'Wormhole attributes from the <a href="https://wiki.eveuniversity.org/Wormhole_attributes" target="_blank" rel="noopener">EVE University Wiki</a> (CC BY-SA).',
      whHint: 'This looks like a wormhole Show Info.', whOpen: 'Open in Wormhole ›',
      copied: 'Copied!',
    },
    pt: {
      subtitle: 'Cole qualquer coisa do jogo — Probe Scanner, D-Scan, Show Info de wormhole — e eu explico.',
      auto: 'Auto', detail: 'Detalhado', compact: 'Compacto',
      examples: 'Exemplos…', exProbe: 'Probe Scanner', exDscan: 'D-Scan', exWh: 'Show Info de wormhole',
      clear: 'Limpar', translate: 'Traduzir',
      waiting: 'Aguardando dados',
      modeLabel: 'Modo de detalhe', langLabel: 'Idioma',
      myShip: 'Sua nave', myShipPh: 'ex.: Gila',
      paste: 'Colar',
      heroTitle: 'Copie algo no EVE e aperte Ctrl+V',
      heroSub: 'Em qualquer lugar da página — sem campo pra clicar. Probe Scanner, D-Scan, Show Info de wormhole…',
      recent: 'Recentes', viewAll: 'Ver tudo', historyTitle: 'Histórico', filter: 'Filtrar…',
      clearAll: 'Limpar tudo', close: 'Fechar', historyEmpty: 'Nada aqui ainda.', remove: 'Remover',
      clipboardDenied: 'O navegador bloqueou o acesso à área de transferência — é só apertar Ctrl+V.',
      noText: 'A área de transferência não tem texto.', confirmClear: 'Apagar todo o histórico?',
      sections: 'Seções', tabTranslate: 'Tradutor', tabWormhole: 'Wormhole', tabRoller: 'Roller',
      fsideToggle: 'Mostrar nomes de bookmark FSIDE para o que você colar',
      whTitle: 'Info de wormhole',
      whSub: 'Aperte Ctrl+V com o Show Info do wormhole copiado — inteiro ou em partes (título, descrição). Cada colagem completa o que trouxer. Também dá pra só digitar o código (ex.: H296).',
      whType: 'Tipo', whDescPh: 'Wormhole H296\nDestination: Class 4-5 wormhole systems\nMaximum Ship Size: Extra large\nLifetime: Less than 1 day remaining\nMass Stability: Less than 50% remaining',
      whParse: 'Ler', whExample: 'Exemplo', whTip: 'Um tipo diferente começa um wormhole novo; Limpar zera.',
      whCredit: 'Atributos de wormhole da <a href="https://wiki.eveuniversity.org/Wormhole_attributes" target="_blank" rel="noopener">EVE University Wiki</a> (CC BY-SA).',
      whHint: 'Isso parece um Show Info de wormhole.', whOpen: 'Abrir em Wormhole ›',
      copied: 'Copiado!',
    },
  };

  /** Resolve um texto: {en, pt} → idioma atual; função → chama; string → como está. */
  function t(v, ...args) {
    if (v == null) return '';
    if (typeof v === 'function') return t(v(...args));
    if (typeof v === 'object' && 'en' in v) return v[lang] != null ? v[lang] : v.en;
    return v;
  }
  /** Escolhe entre duas strings conforme o idioma. */
  const tr = (en, pt) => (lang === 'pt' ? pt : en);
  const ui = (key) => UI[lang][key] != null ? UI[lang][key] : UI.en[key];

  function applyUI() {
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((e) => (e.textContent = ui(e.dataset.i18n)));
    document.querySelectorAll('[data-i18n-ph]').forEach((e) => e.setAttribute('placeholder', ui(e.dataset.i18nPh)));
    document.querySelectorAll('[data-i18n-html]').forEach((e) => (e.innerHTML = ui(e.dataset.i18nHtml)));
    document.querySelectorAll('[data-i18n-title]').forEach((e) => e.setAttribute('title', ui(e.dataset.i18nTitle)));
    document.querySelectorAll('[data-i18n-aria]').forEach((e) => e.setAttribute('aria-label', ui(e.dataset.i18nAria)));
    document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
  }

  function setLang(l) {
    if (!LANGS.includes(l)) return;
    lang = l;
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignora */ }
    applyUI();
  }

  return { t, tr, ui, setLang, applyUI, get lang() { return lang; } };
})();

/** Texto bilíngue para tabelas estáticas. */
window.L = (en, pt) => ({ en, pt });
