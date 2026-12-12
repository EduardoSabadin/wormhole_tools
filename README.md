# Wormhole Tools — EVE Translator

Live: https://eduardosabadin.github.io/wormhole_tools/  (repo formerly `eve-info-parser`)
Static web app for EVE Online players. Open `index.html` in a browser (or serve the folder) — no build step.

## Sections
- **Translator** (`index.html#translate`): press Ctrl+V anywhere with something copied from the game (Probe Scanner, D-Scan, wormhole Show Info, chat) and every line gets annotated cards: site difficulty, NPC intel, D-scan threats, glossary terms. EN/PT.
- **Wormhole** (`index.html#wormhole`): the old wormhole parser. Paste a wormhole Show Info (or type its code, e.g. `H296`) and get the type's limits (from/leads to, total mass, max jump mass, regen, max lifetime), the parsed destination / size / lifetime / mass stability and the probable mass left. Understands the current Show Info format (`Destination:`, `Maximum Ship Size:`, `Lifetime:`/`Reliable Lifetime:`, `Mass Stability:`) and the old prose one.
- **Roller** (`roller.html`): mass rolling tracker; "Roll it" in the Wormhole section opens it with the type's total mass.

## FSIDE bookmarks
With **FSIDE BM** on (header toggle), every paste also produces bookmark names following the [FSIDE convention](https://wiki.fside.space/en/How-To/Bookmarks):
- wormholes: `[Chain#] [SIG] [Class] [S|W|K] [life] [mass] [size]` — e.g. `11 NXC C3 S e / f`
- return hole: `[Chain#] [SIG] HOME`
- sites: `[D|R|G|C] [Chain#] [SIG-ID] [Name]`

Set "You are in" to the chain position of your current system (blank = home); new holes are numbered from it (`1` → `11`, `12`… and `1A`, `1B`… for k-space). Every field and tag is editable, there is a free "extra notes" field, and `+ WH` / `+ HOME` add more bookmarks.

## Project structure
```
index.html          translator + wormhole sections
roller.html         rolling tracker
favicon.svg
css/style.css       shared look
css/roller.css
js/i18n.js          EN/PT strings
js/kb*.js, wiki*.js, types.js, ships.js   translator knowledge base
js/analyzer.js, render.js, history.js, main.js
js/wormholes.js     wormhole type table + Show Info parser
js/whview.js        Wormhole section
js/fside.js         FSIDE bookmark builder
js/roller.js
tools/              importers that regenerate js/kb-wiki.js / js/kb-types.js
```

## Acknowledgments
Wormhole attributes and site data come from the [EVE University Wiki](https://wiki.eveuniversity.org/Wormhole_attributes), available under CC BY-SA. Type data from the official ESI.
