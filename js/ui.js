/*
 * PC Builder 3D – ui.js
 * The whole HTML interface, floating over the full-window 3D view:
 * start menu with the levels, gear menu (top right), budget line, draggable
 * windows (shop with the returns list, check, grade), toasts, objective hint, the left column of
 * docked panels (tasks, controls legend, place of the inspection inset, chips
 * that reopen hidden panels), tooltip, the About and the confirm dialog.
 * Author:  Andrii Kolomiiets
 * Version: 3.5, 2026-12-03
 */
import { addMessages, t, getLang, setLang, onLangChange } from './i18n.js';
import { CATEGORIES, CATALOG, FILTERS, matchesFilter, partSpec, checkBuild } from './parts.js';
import { LEVELS, bestScore } from './levels.js';

// ============================================================
// Texts. "[...]" in a controls line is drawn as a key cap. In a legend line
// (ui.keys.*) it can also name a picture: [lmb], [rmb], [wheel] – the mouse
// with that button lit, "+drag" / "+scroll" adds the movement – and [wasd];
// " · " splits a legend line into groups that stay in one piece.
// ============================================================
addMessages({
  en: {
    'ui.title': 'PC Builder 3D',
    'ui.close': 'Close',
    'ui.menu': 'Settings',
    'ui.menu.lang': 'Language',
    'ui.menu.sound': 'Sound',
    'ui.menu.scene': 'Scene settings',
    'ui.menu.tasks': 'Tasks',
    'ui.menu.restart': 'Restart level',
    'ui.menu.giveup': 'Give up',
    'ui.menu.about': 'About',
    'ui.start.lead': 'Five levels, five budgets. Pick a level, order the parts on the tablet and build the PC. A small budget cannot reach a high grade: the aim is the best grade possible on the level.',
    'ui.start.level': 'Level {n}',
    'ui.start.budget': 'Budget',
    'ui.start.yours': 'Your best',
    'ui.start.none': 'not played',
    'ui.start.possible': 'Best possible',
    'ui.start.how': 'How to play',
    'ui.start.reset': 'Reset progress',
    'ui.budget.of': 'of {budget}',
    'ui.chips': 'Hidden panels',
    'ui.chip.open': 'Open',
    'ui.chip.show': 'Open: {name}',
    'ui.inset.title': 'Inspection camera',
    'ui.legend.title': 'Controls',
    'ui.shop.title': 'Parts shop',
    'ui.shop.owned': 'Owned {n}×',
    'ui.shop.add': 'Add {name} to the cart',
    'ui.shop.less': 'Take one {name} out of the cart',
    'ui.shop.price': 'Price',
    'ui.shop.sort.asc': 'Low to high',
    'ui.shop.sort.desc': 'High to low',
    'ui.shop.min': 'from',
    'ui.shop.max': 'to',
    'ui.shop.clear': 'Clear filters',
    'ui.shop.shown': '{n} of {all}',
    'ui.shop.noMatch': 'No part matches these filters.',
    'ui.shop.cart': 'Cart',
    'ui.shop.empty': 'The cart is empty. Add parts with the + button.',
    'ui.shop.total': 'Total',
    'ui.shop.left': 'Budget left',
    'ui.shop.over': '{sum} over the budget',
    'ui.shop.order': 'Order',
    'ui.shop.ordered': 'Order for {sum} placed. The delivery box arrives on the side table.',
    'ui.returns.tab': 'Returns',
    'ui.returns.lead': 'Everything you bought on this level. A returned part gives its full price back to the budget.',
    'ui.returns.none': 'You own no parts yet. Whatever you buy can be returned here for its full price.',
    'ui.returns.btn': 'Return · {sum}',
    'ui.returns.do': 'Return {name} for {sum}',
    'ui.returns.why.installed': 'installed: take it out of the case first',
    'ui.returns.why.hand': 'in your hand: put it down first',
    'ui.returns.why.box': 'in the delivery box: unpack it first',
    'ui.tasks.title': 'Tasks',
    'ui.tasks.hide': 'Hide the tasks',
    'ui.tasks.progress': '{done} of {all} done',
    'ui.tasks.allDone': 'All tasks done',
    'ui.check.title': 'Build check',
    'ui.check.pass': 'The build can start. Click the power button on the case.',
    'ui.check.fail.one': '{n} problem to fix before the PC can start.',
    'ui.check.fail.other': '{n} problems to fix before the PC can start.',
    'ui.grade.title': 'Build grade',
    'ui.grade.score': 'points out of 100',
    'ui.grade.best': 'Best possible on this level: {score} ({grade})',
    'ui.grade.newBest': 'New best!',
    'ui.grade.again': 'Try again',
    'ui.grade.next': 'Next level',
    'ui.grade.menu': 'Level menu',
    'ui.confirm.restart.title': 'Restart this level?',
    'ui.confirm.restart.text': 'All parts, cables and your progress on this level will be removed, and the whole budget comes back.',
    'ui.confirm.restart.yes': 'Restart level',
    'ui.confirm.giveup.title': 'Give up this level?',
    'ui.confirm.giveup.text': 'The build is thrown away and you go back to the level menu. Your best result so far is kept.',
    'ui.confirm.giveup.yes': 'Give up',
    'ui.confirm.reset.title': 'Reset your progress?',
    'ui.confirm.reset.text': 'Your best results on all levels will be deleted. This cannot be undone.',
    'ui.confirm.reset.yes': 'Reset progress',
    'ui.confirm.no': 'Cancel',
    'ui.about.eyebrow': 'Semester project · Počítačová grafika',
    'ui.about.intro': 'Every level is a budget, and the budget limits how good the grade can get. Order parts on the tablet, unpack the delivery, put the parts into the case, screw them down, plug in the cables and press the power button on the case. Careful: the shop also sells parts that do not fit together; a wrong one can be returned there for its full price. The running PC gets a grade: aim for the best one the budget allows.',
    'ui.about.author': 'Author',
    'ui.about.author.v': 'Andrii Kolomiiets',
    'ui.about.dept': 'Department',
    'ui.about.dept.v': 'Katedra počítačov a informatiky, FEI, Technická univerzita v Košiciach',
    'ui.about.course': 'Course',
    'ui.about.course.v': 'Počítačová grafika',
    'ui.about.year': 'School year',
    'ui.about.year.v': '2026/2027',
    'ui.about.controls': 'Controls',
    'ui.about.c.shop': '[Click] the tablet on the white side table to open the shop; after the order [Click] the delivery box to unpack it',
    'ui.about.c.carry': '[Click] a part to pick it up, then [Click] a highlighted slot to put it in; a part that does not fit is refused',
    'ui.about.c.tools': 'Pick up the screwdriver or the thermal paste first, then [Click] the screws or the processor; the socket lever, the cable plugs and the switch of the power supply are clicked directly',
    'ui.about.c.power': '[Click] the power button on the case to start the PC; if something is wrong, the build check opens',
    'ui.about.c.view': '[Drag] rotates the view, [Right drag] pans, [Wheel] zooms; [W A S D] or holding the [Wheel] moves the view',
    'ui.about.c.esc': '[Esc] puts back what you hold or closes the top window; windows move by their title bar',
    'ui.about.c.panels': 'The gear in the top right corner: language, sound, scene settings (lights, materials, shadows, cameras, fog), tasks, restarting the level and giving up. [H] hides the controls; hidden panels come back from the bottom left corner',
    'ui.keys.hide': 'Hide the controls (H)',
    'ui.keys.idle': '[lmb] Pick up a part, a tool or a cable',
    'ui.keys.running': '[lmb] The power button turns the PC off',
    'ui.keys.carry': '[lmb] Put the part into a green slot',
    'ui.keys.carryEsc': '[Esc] Put it back on the table',
    'ui.keys.screwdriver': '[lmb] Screw in / unscrew',
    'ui.keys.paste': '[lmb] Put the paste on the processor',
    'ui.keys.toolEsc': '[Esc] Put the tool back',
    'ui.keys.cable': '[lmb] Plug the cable into the glowing socket',
    'ui.keys.cableEsc': '[Esc] Drop the cable',
    'ui.keys.move': '[wasd] or [wheel+drag] Move the view',
    'ui.keys.orbit': '[lmb+drag] Rotate · [rmb+drag] Pan · [wheel+scroll] Zoom',
    'ui.pic.lmb': 'Click',
    'ui.pic.lmb+drag': 'Drag',
    'ui.pic.rmb+drag': 'Right drag',
    'ui.pic.wheel+scroll': 'Wheel',
    'ui.pic.wheel+drag': 'Drag with the wheel held',
  },
  sk: {
    'ui.close': 'Zavrieť',
    'ui.menu': 'Nastavenia',
    'ui.menu.lang': 'Jazyk',
    'ui.menu.sound': 'Zvuk',
    'ui.menu.scene': 'Nastavenia scény',
    'ui.menu.tasks': 'Úlohy',
    'ui.menu.restart': 'Reštartovať úroveň',
    'ui.menu.giveup': 'Vzdať sa',
    'ui.menu.about': 'O hre',
    'ui.start.lead': 'Päť úrovní, päť rozpočtov. Vyberte si úroveň, objednajte diely na tablete a poskladajte počítač. S malým rozpočtom sa vysoká známka dosiahnuť nedá: cieľom je najlepšia známka, aká je na úrovni možná.',
    'ui.start.level': 'Úroveň {n}',
    'ui.start.budget': 'Rozpočet',
    'ui.start.yours': 'Váš rekord',
    'ui.start.none': 'nehrané',
    'ui.start.possible': 'Možné maximum',
    'ui.start.how': 'Ako hrať',
    'ui.start.reset': 'Vymazať postup',
    'ui.budget.of': 'z {budget}',
    'ui.chips': 'Skryté panely',
    'ui.chip.open': 'Otvoriť',
    'ui.chip.show': 'Otvoriť: {name}',
    'ui.inset.title': 'Inšpekčná kamera',
    'ui.legend.title': 'Ovládanie',
    'ui.shop.title': 'Obchod s dielmi',
    'ui.shop.owned': 'Kúpené {n}×',
    'ui.shop.add': 'Pridať {name} do košíka',
    'ui.shop.less': 'Odobrať jeden kus {name} z košíka',
    'ui.shop.price': 'Cena',
    'ui.shop.sort.asc': 'Od najnižšej',
    'ui.shop.sort.desc': 'Od najvyššej',
    'ui.shop.min': 'od',
    'ui.shop.max': 'do',
    'ui.shop.clear': 'Zrušiť filtre',
    'ui.shop.shown': '{n} z {all}',
    'ui.shop.noMatch': 'Týmto filtrom nevyhovuje žiadny diel.',
    'ui.shop.cart': 'Košík',
    'ui.shop.empty': 'Košík je prázdny. Diely pridáte tlačidlom +.',
    'ui.shop.total': 'Spolu',
    'ui.shop.left': 'Zostatok rozpočtu',
    'ui.shop.over': '{sum} nad rozpočet',
    'ui.shop.order': 'Objednať',
    'ui.shop.ordered': 'Objednávka za {sum} je odoslaná. Balík príde na bočný stolík.',
    'ui.returns.tab': 'Vrátenie dielov',
    'ui.returns.lead': 'Všetko, čo ste v tejto úrovni kúpili. Za vrátený diel sa do rozpočtu vráti jeho plná cena.',
    'ui.returns.none': 'Zatiaľ nemáte žiadne diely. Všetko, čo kúpite, tu môžete vrátiť za plnú cenu.',
    'ui.returns.btn': 'Vrátiť · {sum}',
    'ui.returns.do': 'Vrátiť diel {name} za {sum}',
    'ui.returns.why.installed': 'vložený v skrinke: najprv ho vyberte',
    'ui.returns.why.hand': 'v ruke: najprv ho položte',
    'ui.returns.why.box': 'v balíku: najprv ho rozbaľte',
    'ui.tasks.title': 'Úlohy',
    'ui.tasks.hide': 'Skryť úlohy',
    'ui.tasks.progress': 'Hotovo {done} z {all}',
    'ui.tasks.allDone': 'Všetky úlohy sú hotové',
    'ui.check.title': 'Kontrola zostavy',
    'ui.check.pass': 'Zostava sa dá spustiť. Kliknite na tlačidlo napájania na skrinke.',
    'ui.check.fail.one': 'Pred spustením počítača treba opraviť {n} problém.',
    'ui.check.fail.few': 'Pred spustením počítača treba opraviť {n} problémy.',
    'ui.check.fail.other': 'Pred spustením počítača treba opraviť {n} problémov.',
    'ui.grade.title': 'Hodnotenie zostavy',
    'ui.grade.score': 'bodov zo 100',
    'ui.grade.best': 'Najlepší možný výsledok v tejto úrovni: {score} ({grade})',
    'ui.grade.newBest': 'Nový rekord!',
    'ui.grade.again': 'Skúsiť znova',
    'ui.grade.next': 'Ďalšia úroveň',
    'ui.grade.menu': 'Ponuka úrovní',
    'ui.confirm.restart.title': 'Reštartovať túto úroveň?',
    'ui.confirm.restart.text': 'Všetky diely, káble aj váš postup v tejto úrovni sa odstránia a rozpočet sa vráti v plnej výške.',
    'ui.confirm.restart.yes': 'Reštartovať úroveň',
    'ui.confirm.giveup.title': 'Vzdať túto úroveň?',
    'ui.confirm.giveup.text': 'Zostava sa zahodí a vrátite sa do ponuky úrovní. Váš doterajší najlepší výsledok zostane uložený.',
    'ui.confirm.giveup.yes': 'Vzdať sa',
    'ui.confirm.reset.title': 'Vymazať váš postup?',
    'ui.confirm.reset.text': 'Vaše najlepšie výsledky vo všetkých úrovniach sa vymažú. Túto akciu nemožno vrátiť späť.',
    'ui.confirm.reset.yes': 'Vymazať postup',
    'ui.confirm.no': 'Zrušiť',
    'ui.about.eyebrow': 'Semestrálny projekt · Počítačová grafika',
    'ui.about.intro': 'Každá úroveň je rozpočet a rozpočet určuje, aká dobrá môže známka byť. Objednajte diely na tablete, rozbaľte zásielku, vložte diely do skrinky, priskrutkujte ich, zapojte káble a stlačte tlačidlo napájania na skrinke. Pozor: v obchode sú aj diely, ktoré k sebe nepasujú; nesprávny diel tam môžete vrátiť za plnú cenu. Bežiaci počítač dostane známku: usilujte sa o najlepšiu, akú rozpočet dovolí.',
    'ui.about.author': 'Autor',
    'ui.about.dept': 'Katedra',
    'ui.about.course': 'Predmet',
    'ui.about.year': 'Školský rok',
    'ui.about.controls': 'Ovládanie',
    'ui.about.c.shop': '[Kliknutie] na tablet na bielom bočnom stolíku otvorí obchod; po objednaní [Kliknutie] na doručený balík ho rozbalí',
    'ui.about.c.carry': '[Kliknutie] na diel ho zdvihne, [Kliknutie] na zvýraznený slot ho vloží; diel, ktorý nepasuje, sa vložiť nedá',
    'ui.about.c.tools': 'Skrutkovač alebo teplovodivú pastu najprv zdvihnite, potom [Kliknutie] na skrutky alebo na procesor; páčka pätice, konektory káblov a vypínač zdroja sa ovládajú priamo kliknutím',
    'ui.about.c.power': '[Kliknutie] na tlačidlo napájania na skrinke spustí počítač; ak niečo nie je v poriadku, otvorí sa kontrola zostavy',
    'ui.about.c.view': '[Ťahanie] otáča pohľad, [Ťahanie pravým tlačidlom] ho posúva, [Koliesko] približuje; [W A S D] alebo držané [Koliesko] pohľad presúva',
    'ui.about.c.esc': '[Esc] vráti to, čo držíte, alebo zavrie vrchné okno; okná sa presúvajú za záhlavie',
    'ui.about.c.panels': 'Ozubené koliesko vpravo hore: jazyk, zvuk, nastavenia scény (svetlá, materiály, tiene, kamery, hmla), úlohy, reštart úrovne a vzdanie sa. [H] skryje ovládanie; skryté panely sa vrátia kliknutím vľavo dole',
    'ui.keys.hide': 'Skryť ovládanie (H)',
    'ui.keys.idle': '[lmb] Zdvihnúť diel, nástroj alebo kábel',
    'ui.keys.running': '[lmb] Tlačidlo napájania počítač vypne',
    'ui.keys.carry': '[lmb] Vložiť diel do zeleného slotu',
    'ui.keys.carryEsc': '[Esc] Vrátiť ho na stôl',
    'ui.keys.screwdriver': '[lmb] Zaskrutkovať / vyskrutkovať',
    'ui.keys.paste': '[lmb] Naniesť pastu na procesor',
    'ui.keys.toolEsc': '[Esc] Vrátiť nástroj späť',
    'ui.keys.cable': '[lmb] Zapojiť kábel do svietiaceho konektora',
    'ui.keys.cableEsc': '[Esc] Pustiť kábel',
    'ui.keys.move': '[wasd] alebo [wheel+drag] Posun pohľadu',
    'ui.keys.orbit': '[lmb+drag] Otáčanie · [rmb+drag] Posun · [wheel+scroll] Priblíženie',
    'ui.pic.lmb': 'Kliknutie',
    'ui.pic.lmb+drag': 'Ťahanie',
    'ui.pic.rmb+drag': 'Ťahanie pravým tlačidlom',
    'ui.pic.wheel+scroll': 'Koliesko',
    'ui.pic.wheel+drag': 'Ťahanie s držaným kolieskom',
  },
});

// ============================================================
// Constants
// ============================================================
// Inline icons: 24 × 24, drawn with the text colour
const ICONS = {
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  lang: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.6 0 17M12 3.5c-2.6 2.4-2.6 14.6 0 17"/>',
  sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/>',
  muted: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  scene: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  tasks: '<path d="M4 6.5 5.5 8 8 5.5M4 12.5 5.5 14 8 11.5M4 18.5 5.5 20 8 17.5M11.5 7H20M11.5 13H20M11.5 19H20"/>',
  restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 4.5V9h4.5"/>',
  giveup: '<path d="M5.5 21V4M5.5 4.5h12l-2.5 4 2.5 4h-12"/>',
  about: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>',
  shop: '<path d="M3 4h2.2l2.3 10.5h9.8L19.5 7H6.4"/><circle cx="9" cy="18.5" r="1.4"/><circle cx="16.5" cy="18.5" r="1.4"/>',
  check: '<path d="M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6l7-3z"/><path d="M8.8 12.2l2.3 2.3 4.2-4.6"/>',
  grade: '<circle cx="12" cy="9.5" r="5.5"/><path d="M8.6 14.2 7 21l5-2.6 5 2.6-1.6-6.8"/>',
  inset: '<rect x="3" y="7" width="12" height="10" rx="2"/><path d="M15 10.5l6-3v9l-6-3"/>',
  legend: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10.2 10h.01M13.8 10h.01M17.5 10h.01M7.5 14h9"/>',
  part: '<path d="M12 3.5l7.5 4.2v8.6L12 20.5l-7.5-4.2V7.7L12 3.5z"/><path d="M4.5 7.7 12 12l7.5-4.3M12 12v8.5"/>',
  ok: '<circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.3l2.5 2.5 4.9-5.3"/>',
  warn: '<path d="M12 4l9 15.5H3L12 4z"/><path d="M12 10v4.5M12 17v.3"/>',
  error: '<circle cx="12" cy="12" r="8.5"/><path d="M9 9l6 6M15 9l-6 6"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  tick: '<path d="M5.5 12.5l4.2 4.2 8.8-9.4"/>',
  plus: '<path d="M12 6v12M6 12h12"/>',
  minus: '<path d="M6 12h12"/>',
  asc: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  desc: '<path d="M12 5v14M6 13l6 6 6-6"/>',
};
ICONS.info = ICONS.about;

// Pictures of the controls legend. Mouse (16 × 22): what is drawn inside the body, the used button or wheel has class "on";
// movement (10 × 22): arrows drawn next to the mouse
const MOUSE = {
  lmb: '<path class="on" d="M8 1.5A6.5 6.5 0 0 0 1.5 8v1H8z"/><path d="M8 1.5V9M1.5 9h13"/>',
  rmb: '<path class="on" d="M8 1.5A6.5 6.5 0 0 1 14.5 8v1H8z"/><path d="M8 1.5V9M1.5 9h13"/>',
  wheel: '<rect class="on" x="6.4" y="4" width="3.2" height="6.5" rx="1.6"/>',
};
const MOTION = {
  drag: '<path d="M1 11h8M1 11l2.5-2.5M1 11l2.5 2.5M9 11 6.5 8.5M9 11l-2.5 2.5"/>',
  scroll: '<path d="M5 6v10M5 6 2.5 8.5M5 6l2.5 2.5M5 16l-2.5-2.5M5 16l2.5-2.5"/>',
};

// Legend lines (text keys ui.keys.*): what a click and Esc do in the current game state, then how the camera moves
const LEGEND_ACTION = {
  idle: ['idle'],
  running: ['running'],
  carry: ['carry', 'carryEsc'],
  cable: ['cable', 'cableEsc'],
  screwdriver: ['screwdriver', 'toolEsc'],
  paste: ['paste', 'toolEsc'],
};
const LEGEND_CAMERA = ['move', 'orbit'];
const LEGEND_MS = 250;          // how often the legend looks at the game state
const LEGEND_KEY = 'pcb-ui-legend'; // localStorage: '0' while the player keeps the legend hidden
const TASKS_KEY = 'pcb-ui-tasks';   // the same for the tasks panel
const RETURNS = 'returns';          // shop: the tab after the categories, it lists the bought parts
const SORTS = ['asc', 'desc'];      // shop: price order of the list, the first is the default
const RANGE_ENDS = ['min', 'max'];  // shop: the two ends of the price range
const HOLDING = ['carry', 'cable', 'tool']; // game modes in which Escape belongs to the thing in the hand
const LANGS = ['en', 'sk'];
const CONTROLS = ['shop', 'carry', 'tools', 'power', 'view', 'esc', 'panels']; // lines of the controls list
const CREDITS = ['author', 'dept', 'course', 'year']; // school data (text keys ui.about.<id> + .v) of the About dialog and the start menu
const TYPE_LIMIT = { ram: 4 };  // pieces of one type per order; other types: 1
const TOAST_MS = { info: 3500, ok: 3500, warn: 5500, error: 7000 }; // time on screen per level
const MAX_TOASTS = 4;
const EDGE = 8;                 // px kept between a window and the screen edge
const POS_KEY = 'pcb-ui-windows';
const RING = 2 * Math.PI * 52;  // circumference of the grade ring
const GRADE_MS = 1300;          // length of the grade animation
const REFRESH_EVENTS = ['ordered', 'installed', 'removed', 'buildChanged', 'power', 'reset', 'level'];
const ROUND_EVENTS = ['reset', 'level']; // a build was thrown away: cart, check and grade go with it
// thumbs.js draws the part pictures with its own renderer: loaded when the shop first needs it (undefined = no such file)
const loadThumbs = import.meta.glob('./thumbs.js')['./thumbs.js'];

// ============================================================
// DOM helpers
// ============================================================
// Creates an element.
// in:  tag, attrs – { class, text, on<event>: fn, any attribute; false / null skips it }, children – nodes or strings
// out: the element
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    if (name === 'text') node.textContent = value;
    else if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.filter(child => child !== false && child != null));
  return node;
}

// out: a span with the inline SVG icon of that name
function icon(name) {
  const span = el('span', { class: 'ico', 'aria-hidden': 'true' });
  span.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`;
  return span;
}

// Redraws a part of the page and puts the keyboard focus back on the element
// with the same data-key (on its enabled neighbour if it got disabled).
// in:  container – element, draw – function
function keepFocus(container, draw) {
  const key = container.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  draw();
  const target = key && container.querySelector(`[data-key="${CSS.escape(key)}"]`);
  (target?.disabled ? target.parentElement.querySelector('button:enabled') : target)?.focus();
}

// Moves a window, keeping it inside the screen. in: node, x / y – wanted left / top in px
function moveInside(node, x, y) {
  node.style.left = `${Math.max(EDGE, Math.min(x, innerWidth - node.offsetWidth - EDGE))}px`;
  node.style.top = `${Math.max(EDGE, Math.min(y, innerHeight - node.offsetHeight - EDGE))}px`;
}

// out: price text in euro, written the way the current language does it
function money(eur) {
  const locale = getLang() === 'sk' ? 'sk-SK' : 'en-IE';
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(eur);
}

// out: 'one' | 'few' | 'other' – which plural text fits the number n
function pluralForm(n) {
  const form = new Intl.PluralRules(getLang()).select(n);
  return form === 'one' || form === 'few' ? form : 'other';
}

// out: "Level 2 · Office PC" – number and name of a level in the current language
function levelName(level) {
  return `${t('ui.start.level', { n: level.id })} · ${t(level.nameKey)}`;
}

// out: "B · 81" – letter and points of a result { score, grade }
function scoreText(result) {
  return `${result.grade} · ${result.score}`;
}

// out: text split at "[...]" marks, the marked pieces as <kbd> elements
function withKeys(text) {
  return text.split(/\[([^\]]+)\]/).map((piece, i) => (i % 2 ? el('kbd', { text: piece }) : piece));
}

// out: picture of the controls legend for a "[...]" mark: the mouse, the W A S D keys or a key cap
function legendPicture(token) {
  if (token === 'wasd') return el('span', { class: 'wasd', role: 'img', 'aria-label': 'W A S D' }, ...[...'WASD'].map(key => el('kbd', { text: key })));
  const [button, motion] = token.split('+');
  if (!MOUSE[button]) return el('kbd', { text: token });
  const node = el('span', { class: 'mouse', role: 'img', title: t(`ui.pic.${token}`), 'aria-label': t(`ui.pic.${token}`) });
  node.innerHTML = `<svg viewBox="0 0 16 22"><rect x="1.5" y="1.5" width="13" height="19" rx="6.5"/>${MOUSE[button]}</svg>`
    + (motion ? `<svg viewBox="0 0 10 22">${MOTION[motion]}</svg>` : '');
  return node;
}

// out: line of the controls legend: one <span> per " · " group, the "[...]" marks as pictures
// in:  text, kind – class of the line: 'now' (what a click does in this game state) | 'cam' (camera)
function legendLine(text, kind) {
  return el('p', { class: kind }, ...text.split(' · ').map(group => el('span', {}, ...group.split(/\[([^\]]+)\]/).map((piece, i) => (i % 2 ? legendPicture(piece) : piece.trim())))));
}

// out: saved window positions { id: { x, y } }
function loadPositions() {
  try {
    return JSON.parse(localStorage.getItem(POS_KEY)) ?? {};
  } catch {
    return {};
  }
}

// ============================================================
// in:  ctx – shared context from main.js (ctx.actions, ctx.game and
//      ctx.views are only read later, at click / refresh time)
// out: ui – { toast, setHint, showCheck, showGrade, setPowered, refresh, showTooltip, openShop, showMenu, insetHost }
// ============================================================
export function initUI(ctx) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const hud = el('div', { id: 'hud' });         // everything of the running game: off while the start menu or a dialog is open
  const startMenu = el('div', { class: 'start', 'data-ui': true, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'start-title', tabindex: -1, hidden: true });
  const overlay = el('div', { class: 'overlay', 'data-ui': true, hidden: true });
  document.documentElement.lang = getLang();
  document.body.append(hud, startMenu, overlay);

  // State shared by the sections below
  let started = false;     // a level was started once
  let powered = false;     // the PC is running
  let muted = false;
  let guiShown = false;    // the lil-gui scene panel is on screen
  let insetShown = true;   // told by views.js with the 'inset' event
  let legendShown = localStorage.getItem(LEGEND_KEY) !== '0';
  let tasksShown = localStorage.getItem(TASKS_KEY) !== '0';
  let lastCheck = null;    // result shown in the check window
  let lastGrade = null;    // report shown in the grade window

  // ============================================================
  // Language switch (used in the start menu, the gear menu and the About dialog)
  // ============================================================
  // out: EN | SK switch element
  function langSwitch() {
    return el('div', { class: 'seg', role: 'group', 'aria-label': t('ui.menu.lang') }, ...LANGS.map(code => el('button', {
      type: 'button', text: code.toUpperCase(), lang: code, 'aria-pressed': String(code === getLang()), 'data-key': `lang:${code}`,
      onclick: () => setLang(code),
    })));
  }

  // ============================================================
  // Toasts, objective hint, tooltip
  // ============================================================
  const toastBox = el('div', { class: 'toasts', 'data-ui': true, 'aria-live': 'polite' });
  const toastTimers = new WeakMap();
  const hintIcon = icon('info');
  const hintStep = el('b');
  const hintText = el('span');
  const hint = el('div', { class: 'hint glass', 'data-ui': true, role: 'status', hidden: true }, hintIcon, hintStep, hintText);
  const tip = el('div', { class: 'tooltip glass', 'data-ui': true, role: 'tooltip', hidden: true });
  const budgetLine = el('div', { class: 'budget', 'data-ui': true, hidden: true });
  hud.append(toastBox, hint, tip, budgetLine);

  // Fades a toast out and removes it. in: node – toast element
  function dismissToast(node) {
    clearTimeout(toastTimers.get(node));
    node.classList.add('out');
    setTimeout(() => node.remove(), 220);
  }

  // Shows a short message at the top of the screen; the same text shown
  // again only restarts its timer. in: text, level – 'info' | 'ok' | 'warn' | 'error'
  function toast(text, level = 'info') {
    const tone = level in TOAST_MS ? level : 'info';
    let node = [...toastBox.children].find(n => n.dataset.text === text && !n.classList.contains('out'));
    if (!node) {
      node = el('div', { class: `toast glass t-${tone}`, role: tone === 'error' ? 'alert' : 'status', 'data-text': text, onclick: () => dismissToast(node) },
        icon(tone), el('span', { text }));
      toastBox.append(node);
      [...toastBox.children].slice(0, -MAX_TOASTS).forEach(old => old.remove());
    }
    clearTimeout(toastTimers.get(node));
    toastTimers.set(node, setTimeout(() => dismissToast(node), TOAST_MS[tone]));
  }

  // Shows the objective line at the bottom of the screen; a leading step counter
  // ("3/18 ...") becomes a badge. in: text – empty or null hides it
  function setHint(text) {
    const [, done, all, rest] = /^\s*(\d+)\s*\/\s*(\d+)[\s:.·–-]*(.*)$/s.exec(text ?? '') ?? [];
    hint.hidden = !text;
    hintIcon.hidden = !!all;
    hintStep.hidden = !all;
    hintStep.textContent = all ? `${done}/${all}` : '';
    hintText.textContent = rest ?? text ?? '';
  }

  // Writes the line in the top left corner: the level and what is left of its budget
  function syncBudget() {
    const { level, left, budget } = ctx.game;
    budgetLine.hidden = !level;
    if (!level) return;
    budgetLine.replaceChildren(
      el('b', { text: levelName(level) }),
      el('span', {}, `${t('ui.shop.left')} `, el('b', { text: money(left) }), ` ${t('ui.budget.of', { budget: money(budget) })}`));
  }

  // Shows a label next to the pointer. in: text – null hides it, x / y – client coordinates
  function showTooltip(text, x = 0, y = 0) {
    tip.hidden = !text;
    if (!text) return;
    tip.textContent = text;
    tip.style.left = `${Math.min(x + 14, innerWidth - tip.offsetWidth - EDGE)}px`;
    tip.style.top = `${Math.min(y + 18, innerHeight - tip.offsetHeight - EDGE)}px`;
  }

  // ============================================================
  // Left column of docked panels, top to bottom: tasks (added by their section
  // below), controls legend, place of the inspection inset (views.js puts it
  // there) and the chips that reopen hidden panels. The column is click-through
  // except for its buttons, the tasks and the inset.
  // ============================================================
  const legendTitle = el('span');
  const legendHide = el('button', { class: 'hide-btn', type: 'button', 'data-key': 'hide:legend', onclick: () => setLegend(false) });
  const legendRows = el('div', { class: 'legend-rows' });
  const legend = el('section', { class: 'legend glass' }, el('header', { class: 'panel-bar' }, legendHide, legendTitle), legendRows);
  const insetHost = el('div', { class: 'inset-host' });
  const chipBar = el('nav', { class: 'reopen', hidden: true });
  const corner = el('div', { class: 'corner', 'data-ui': true }, legend, insetHost, chipBar);
  let legendAction = 'idle'; // key of LEGEND_ACTION the legend shows
  let legendState = '';      // what the legend was last drawn for
  hud.append(corner);

  // Redraws the legend when the game mode, the tool in the hand, the power
  // state or the language changed. While the game is busy with an animation
  // the lines stay as they were.
  function syncLegend() {
    if (ctx.mode === 'tool') legendAction = ctx.tool in LEGEND_ACTION ? ctx.tool : 'idle';
    else if (ctx.mode === 'idle') legendAction = powered ? 'running' : 'idle';
    else if (ctx.mode in LEGEND_ACTION) legendAction = ctx.mode;
    const state = [legendShown, legendAction, getLang()].join();
    if (state === legendState) return;
    legendState = state;
    legend.hidden = !legendShown;
    legendTitle.textContent = t('ui.legend.title');
    legendHide.title = t('ui.keys.hide');
    legendHide.setAttribute('aria-label', t('ui.keys.hide'));
    legendRows.replaceChildren(
      ...LEGEND_ACTION[legendAction].map(key => legendLine(t(`ui.keys.${key}`), 'now')),
      ...LEGEND_CAMERA.map(key => legendLine(t(`ui.keys.${key}`), 'cam')));
  }

  // Hide button, chip or H key: shows or hides the legend and remembers the choice. in: on – true = shown
  function setLegend(on) {
    legendShown = on;
    localStorage.setItem(LEGEND_KEY, on ? '1' : '0');
    syncLegend();
    syncChips();
  }

  // What a chip brings back, by chip id; the check is done again so it never opens with an outdated list
  const REOPEN = {
    inset: () => ctx.views?.setInset(true),
    legend: () => setLegend(true),
    tasks: () => setTasks(true),
    check: () => showCheck(ctx.getBuild ? checkBuild(ctx.getBuild()) : lastCheck),
    grade: () => wins.grade.open(),
  };

  // Draws one chip for every hidden panel and every window the player closed (not the shop: the tablet opens it)
  function syncChips() {
    const closed = {
      inset: !insetShown,
      legend: !legendShown,
      tasks: !tasksShown,
      check: lastCheck && !wins.check.isOpen(),
      grade: lastGrade && !wins.grade.isOpen(),
    };
    const ids = Object.keys(closed).filter(id => closed[id]);
    chipBar.hidden = !ids.length;
    chipBar.setAttribute('aria-label', t('ui.chips'));
    keepFocus(chipBar, () => chipBar.replaceChildren(el('span', { text: t('ui.chip.open') }), ...ids.map(id => {
      const name = t(`ui.${id}.title`);
      return el('button', { class: 'reopen-chip glass', type: 'button', title: t('ui.chip.show', { name }), 'data-key': `chip:${id}`, onclick: REOPEN[id] }, icon(id), el('span', { text: name }));
    })));
  }

  ctx.on('inset', shown => {
    insetShown = shown;
    syncChips();
  });

  // ============================================================
  // Window system: draggable, closable, front on click, kept on screen
  // ============================================================
  const positions = loadPositions();
  const wins = {};
  const fitter = new ResizeObserver(entries => entries.forEach(entry => wins[entry.target.dataset.win].fit()));
  let zTop = 20;

  // Creates a hidden window.
  // in:  id, titleKey, place(w, h) -> first { x, y }, render() – fills win.body
  // out: win – { body, isOpen(), order(), fit(), draw(), open(), close() }
  function makeWindow(id, titleKey, place, render) {
    const title = el('h2', { id: `win-${id}-title` });
    const closeBtn = el('button', { class: 'icon-btn', type: 'button', 'data-key': 'close', onclick: () => win.close() }, icon('close'));
    const bar = el('header', { class: 'win-bar' }, icon(id), title, closeBtn);
    const body = el('div', { class: 'win-body' });
    const node = el('section', { class: `win glass win-${id}`, 'data-ui': true, 'data-win': id, role: 'dialog', 'aria-labelledby': title.id, hidden: true }, bar, body);
    const toFront = () => (node.style.zIndex = ++zTop);
    const win = {
      body,
      isOpen: () => !node.hidden,
      order: () => Number(node.style.zIndex),
      fit: () => win.isOpen() && moveInside(node, node.offsetLeft, node.offsetTop),
      // Redraws the title and the content in the current language
      draw() {
        title.textContent = t(titleKey);
        closeBtn.title = t('ui.close');
        closeBtn.setAttribute('aria-label', t('ui.close'));
        keepFocus(node, render);
      },
      // Shows the window (at its remembered place) and brings it to the front
      open() {
        const wasClosed = node.hidden;
        node.hidden = false;
        win.draw();
        if (wasClosed) {
          const at = positions[id] ?? place(node.offsetWidth, node.offsetHeight);
          moveInside(node, at.x, at.y);
        }
        toFront();
        syncChips();
      },
      close() {
        node.hidden = true;
        syncChips();
      },
    };

    node.addEventListener('pointerdown', toFront, true);
    bar.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const dx = e.clientX - node.offsetLeft;
      const dy = e.clientY - node.offsetTop;
      const move = ev => moveInside(node, ev.clientX - dx, ev.clientY - dy);
      bar.setPointerCapture(e.pointerId);
      bar.addEventListener('pointermove', move);
      bar.addEventListener('lostpointercapture', () => {
        bar.removeEventListener('pointermove', move);
        positions[id] = { x: node.offsetLeft, y: node.offsetTop };
        localStorage.setItem(POS_KEY, JSON.stringify(positions));
      }, { once: true });
    });
    fitter.observe(node);
    hud.append(node);
    return win;
  }

  const centred = (w, h) => ({ x: (innerWidth - w) / 2, y: (innerHeight - h) / 2 });
  const underGear = w => ({ x: innerWidth - w - 16 - (guiShown ? ctx.gui.domElement.offsetWidth + 12 : 0), y: 68 });
  wins.shop = makeWindow('shop', 'ui.shop.title', centred, renderShop);
  wins.check = makeWindow('check', 'ui.check.title', underGear, renderCheck);
  wins.grade = makeWindow('grade', 'ui.grade.title', centred, renderGrade);
  window.addEventListener('resize', () => Object.values(wins).forEach(win => win.fit()));

  // ============================================================
  // Shop window: category tabs and the Returns tab, price bar (order and
  // range), filters, part cards with pictures (under Returns: the bought
  // parts), cart
  // ============================================================
  const cart = new Map(); // part id -> pieces
  // tab = part type of the open category or RETURNS; picked[type][field] = Set of the chosen filter values,
  // range[type] = { min, max } price limits in EUR (null = open)
  const shop = { tab: CATEGORIES[0].type, sort: SORTS[0], picked: {}, range: {} };
  const tabsEl = el('div', { class: 'shop-tabs', role: 'tablist', 'aria-orientation': 'vertical' });
  // The price bar is built once and only rewritten by renderPriceBar(): a redraw must not take the field the player types in
  const priceName = el('span', { class: 'filter-name' });
  const sortBtns = SORTS.map(order => el('button', {
    class: 'chip', type: 'button', 'data-key': `sort:${order}`,
    onclick: () => {
      shop.sort = order;
      relist();
    },
  }, icon(order), el('span')));
  const rangeEnds = RANGE_ENDS.map(end => ({
    end,
    name: el('span'),
    input: el('input', {
      type: 'number', min: 0, inputmode: 'numeric', 'data-key': `price:${end}`,
      oninput: e => {
        rangeOf(shop.tab)[end] = e.target.value === '' ? null : Number(e.target.value);
        relist();
      },
    }),
  }));
  const priceBar = el('div', { class: 'price-bar', role: 'group' }, priceName, ...sortBtns, ...rangeEnds.map(({ name, input }) => el('label', {}, name, input)));
  const filtersEl = el('div', { class: 'filters' });
  const cardsEl = el('div', { class: 'cards' });
  const cartList = el('ul', { class: 'cart-list' });
  const cartEl = el('aside', { class: 'shop-cart' });
  wins.shop.body.append(tabsEl, el('div', { class: 'shop-main' }, priceBar, filtersEl, cardsEl), cartEl);

  const limitOf = type => TYPE_LIMIT[type] ?? 1;
  const cartItems = () => [...cart].map(([id, qty]) => ({ part: CATALOG.find(p => p.id === id), qty }));
  const cartCount = type => cartItems().reduce((n, item) => n + (item.part.type === type ? item.qty : 0), 0);
  const cartTotal = () => cartItems().reduce((sum, item) => sum + item.part.price * item.qty, 0);
  const filtersOf = type => FILTERS[type] ?? [];
  const pickedOf = (type, field) => ((shop.picked[type] ??= {})[field] ??= new Set());
  const rangeOf = type => (shop.range[type] ??= { min: null, max: null });

  // out: true when the price is inside the range of the category and the part has one of the
  // chosen values in every filter of its category (a filter with no choice lets all through)
  function passesFilters(part) {
    const { min, max } = rangeOf(part.type);
    return part.price >= (min ?? 0) && part.price <= (max ?? Infinity) && filtersOf(part.type).every(({ field }) => {
      const picked = pickedOf(part.type, field);
      return !picked.size || [...picked].some(value => matchesFilter(part, field, value));
    });
  }

  // Draws the shop again with its list back at the top: the tab, the order or a filter changed
  function relist() {
    cardsEl.scrollTop = 0;
    wins.shop.draw();
  }

  // Adds one piece to the cart or takes one out. A type that allows a
  // single piece per order swaps the earlier choice. in: part, delta – +1 | −1
  function changeQty(part, delta) {
    const have = cart.get(part.id) ?? 0;
    if (delta < 0) {
      if (have > 1) cart.set(part.id, have - 1);
      else cart.delete(part.id);
    } else if (limitOf(part.type) === 1) {
      cartItems().forEach(item => item.part.type === part.type && cart.delete(item.part.id));
      cart.set(part.id, 1);
    } else if (cartCount(part.type) < limitOf(part.type)) {
      cart.set(part.id, have + 1);
    }
    wins.shop.draw();
  }

  // Sends the cart to the game; core answers false when it refuses the order
  function placeOrder() {
    const sum = cartTotal();
    if (!cart.size || ctx.actions.order(cartItems()) === false) return;
    cart.clear();
    wins.shop.close();
    toast(t('ui.shop.ordered', { sum: money(sum) }), 'ok');
    refresh();
  }

  // ---------- part pictures ----------
  const thumbs = new Map(); // '<place>:<part id>:<copy>' -> { tile, part, done }
  const warmUp = [];        // parts whose pictures are made ahead (thumbs.js keeps them), while no tile on screen waits
  let thumbsModule = null;  // promise of thumbs.js
  let thumbFrame = 0;

  // out: picture tile of a part with a neutral placeholder; the same element
  // is used again on every redraw, so a drawn picture never flickers.
  // in:  part, place – 'card' | 'cart' | 'own', copy – which tile of that part in that place
  //      (the returns list shows one per bought piece)
  function thumbTile(part, place, copy = 0) {
    const key = `${place}:${part.id}:${copy}`;
    if (!thumbs.has(key)) thumbs.set(key, { part, done: false, tile: el('span', { class: `thumb thumb-${place}` }, icon('part')) });
    return thumbs.get(key).tile;
  }

  // Draws the missing pictures, one per frame so nothing freezes: first the tiles
  // on screen, then the warm-up list. A picture that cannot be drawn keeps its placeholder.
  function drawThumbs() {
    cancelAnimationFrame(thumbFrame);
    thumbFrame = requestAnimationFrame(async () => {
      const entry = wins.shop.isOpen() ? [...thumbs.values()].find(item => !item.done && item.tile.isConnected) : null;
      const part = entry ? entry.part : warmUp.shift();
      if (!part) return;
      if (entry) entry.done = true;
      try {
        const { partThumbnail } = await (thumbsModule ??= loadThumbs());
        const src = partThumbnail(part);
        entry?.tile.replaceChildren(el('img', { src, alt: '' }));
      } catch {
        warmUp.length = 0; // thumbs.js is missing or failed for this part
      }
      drawThumbs();
    });
  }

  // ---------- drawing ----------
  // in:  part, owned – pieces already bought; out: card element with the picture and the − qty + buttons
  function partCard(part, owned) {
    const qty = cart.get(part.id) ?? 0;
    const full = limitOf(part.type) === 1 ? qty === 1 : cartCount(part.type) >= limitOf(part.type);
    return el('article', { class: `card${qty ? ' picked' : ''}` },
      thumbTile(part, 'card'),
      el('div', { class: 'card-text' },
        el('div', { class: 'card-top' },
          el('span', { class: 'brand', text: part.brand }),
          owned && el('span', { class: 'owned', text: t('ui.shop.owned', { n: owned }) })),
        el('h3', { text: part.name }),
        el('p', { class: 'spec', text: partSpec(part) })),
      el('div', { class: 'card-foot' },
        el('span', { class: 'price', text: money(part.price) }),
        el('div', { class: 'qty' },
          el('button', { type: 'button', disabled: !qty, 'aria-label': t('ui.shop.less', { name: part.name }), 'data-key': `less:${part.id}`, onclick: () => changeQty(part, -1) }, icon('minus')),
          el('output', { text: qty }),
          el('button', { type: 'button', disabled: full, 'aria-label': t('ui.shop.add', { name: part.name }), 'data-key': `add:${part.id}`, onclick: () => changeQty(part, 1) }, icon('plus')))));
  }

  // in:  piece – { id, part, where } of ctx.game.inventory(), copy – which bought piece of that part it is (0 = the first)
  // out: row of the returns list: picture, name, price and the Return button; a part that
  //      cannot go back from where it is now is greyed and says why instead
  function ownedRow({ id, part, where }, copy) {
    const sum = money(part.price);
    const stuck = where !== 'table';
    return el('article', { class: `card own${stuck ? ' stuck' : ''}` },
      thumbTile(part, 'own', copy),
      el('div', { class: 'card-text' },
        el('div', { class: 'card-top' }, el('span', { class: 'brand', text: part.brand })),
        el('h3', { text: part.name }),
        el('p', { class: 'spec', text: partSpec(part) })),
      el('div', { class: 'own-side' },
        el('span', { class: 'price', text: sum }),
        stuck ? el('span', { class: 'why', text: t(`ui.returns.why.${where}`) }) : el('button', {
          class: 'btn', type: 'button', text: t('ui.returns.btn', { sum }), 'aria-label': t('ui.returns.do', { name: part.name, sum }), 'data-key': `return:${id}`,
          onclick: () => ctx.actions.returnPart(id),
        })));
  }

  // Writes the price bar for the open category: its texts, the chosen order and the range;
  // the empty range fields show the cheapest and the dearest price of the category.
  // in:  parts – every part of the category
  function renderPriceBar(parts) {
    const prices = parts.map(part => part.price);
    const limits = { min: Math.min(...prices), max: Math.max(...prices) };
    const range = rangeOf(shop.tab);
    priceBar.setAttribute('aria-label', t('ui.shop.price'));
    priceName.textContent = t('ui.shop.price');
    SORTS.forEach((order, i) => {
      sortBtns[i].lastChild.textContent = t(`ui.shop.sort.${order}`);
      sortBtns[i].setAttribute('aria-pressed', String(order === shop.sort));
    });
    for (const { end, name, input } of rangeEnds) {
      const value = String(range[end] ?? '');
      name.textContent = t(`ui.shop.${end}`);
      input.placeholder = money(limits[end]);
      if (input !== document.activeElement && input.value !== value) input.value = value; // a field being typed in is left alone
    }
  }

  // Fills the filter row of the open category: per filter its label and one chip
  // per value (several can be on), then the count and "clear" while a filter or
  // the price range is on.
  // in:  shown / all – number of parts that pass / exist in the category
  function renderFilters(shown, all) {
    const filters = filtersOf(shop.tab);
    const range = rangeOf(shop.tab);
    const groups = filters.map(({ field, labelKey, options }) => {
      const picked = pickedOf(shop.tab, field);
      return el('div', { class: 'filter', role: 'group', 'aria-label': t(labelKey) },
        el('span', { class: 'filter-name', text: t(labelKey) }),
        ...options.map(({ value, labelKey: optionKey }) => el('button', {
          class: 'chip', type: 'button', text: optionKey ? t(optionKey) : String(value), 'aria-pressed': String(picked.has(value)), 'data-key': `filter:${field}:${value}`,
          onclick: () => {
            if (!picked.delete(value)) picked.add(value);
            relist();
          },
        })));
    });
    const active = range.min != null || range.max != null || filters.some(({ field }) => pickedOf(shop.tab, field).size);
    if (active) {
      groups.push(el('div', { class: 'filter' },
        el('span', { class: 'filter-name', text: t('ui.shop.shown', { n: shown, all }) }),
        el('button', {
          class: 'chip clear', type: 'button', 'data-key': 'filter:clear',
          onclick: () => {
            delete shop.picked[shop.tab];
            delete shop.range[shop.tab];
            relist();
          },
        }, icon('close'), t('ui.shop.clear'))));
    }
    filtersEl.hidden = !groups.length;
    filtersEl.replaceChildren(...groups);
  }

  // Fills the list with the cards of the open category: its parts that pass the price range and the filters
  // in:  owned – Map part id -> pieces bought
  function renderParts(owned) {
    const parts = CATALOG.filter(p => p.type === shop.tab);
    const shown = parts.filter(passesFilters).sort((a, b) => (shop.sort === 'asc' ? a.price - b.price : b.price - a.price));
    renderPriceBar(parts);
    renderFilters(shown.length, parts.length);
    cardsEl.replaceChildren(...(shown.length ? shown.map(p => partCard(p, owned.get(p.id))) : [el('p', { class: 'muted', text: t('ui.shop.noMatch') })]));
  }

  // Fills the list with the returns view: one row per bought piece, or a note while nothing is owned
  // in:  mine – ctx.game.inventory()
  function renderReturns(mine) {
    const copies = new Map(); // part id -> rows of that part so far
    const rows = mine.map(piece => {
      const copy = copies.get(piece.part.id) ?? 0;
      copies.set(piece.part.id, copy + 1);
      return ownedRow(piece, copy);
    });
    filtersEl.hidden = true;
    cardsEl.replaceChildren(...(rows.length ? [el('p', { class: 'returns-lead', text: t('ui.returns.lead') }), ...rows] : [el('p', { class: 'muted', text: t('ui.returns.none') })]));
  }

  // out: button of the tab column. in: key – part type or RETURNS, label – its text, mark – badge behind it or null
  function shopTab(key, label, mark) {
    return el('button', {
      class: 'shop-tab', type: 'button', role: 'tab', 'aria-selected': String(key === shop.tab), 'data-key': `tab:${key}`,
      onclick: () => {
        shop.tab = key;
        relist();
      },
    }, el('span', { text: label }), mark);
  }

  // Fills the shop window from the catalog, the price bar, the filters, the cart and ctx.game.
  // A cart that costs more than the budget has left cannot be ordered.
  function renderShop() {
    const mine = ctx.game.inventory();
    const owned = new Map(); // part id -> pieces bought
    const ownedTypes = new Set();
    for (const { part } of mine) {
      owned.set(part.id, (owned.get(part.id) ?? 0) + 1);
      ownedTypes.add(part.type);
    }

    tabsEl.replaceChildren(
      ...CATEGORIES.map(({ type }) => shopTab(type, t(`cat.${type}`), cartCount(type) ? el('span', { class: 'count', text: cartCount(type) }) : ownedTypes.has(type) && icon('tick'))),
      el('hr'),
      shopTab(RETURNS, t('ui.returns.tab'), mine.length ? el('span', { class: 'count own', text: mine.length }) : null));

    priceBar.hidden = shop.tab === RETURNS;
    if (shop.tab === RETURNS) renderReturns(mine);
    else renderParts(owned);

    const items = cartItems();
    const pieces = items.reduce((n, item) => n + item.qty, 0);
    const over = cartTotal() - ctx.game.left; // EUR missing in the budget
    cartList.replaceChildren(...items.map(({ part, qty }) => el('li', {},
      thumbTile(part, 'cart'),
      el('div', {}, el('b', { text: part.name }), el('span', { text: `${qty} × ${money(part.price)}` })),
      el('button', { class: 'icon-btn', type: 'button', 'aria-label': t('ui.shop.less', { name: part.name }), 'data-key': `drop:${part.id}`, onclick: () => changeQty(part, -1) }, icon('minus')))));
    cartEl.replaceChildren(
      el('h3', {}, t('ui.shop.cart'), pieces ? el('span', { class: 'count', text: pieces }) : null),
      items.length ? cartList : el('p', { class: 'muted', text: t('ui.shop.empty') }),
      el('div', { class: 'cart-foot' },
        el('div', { class: 'cart-line' }, el('span', { text: t('ui.shop.left') }), el('span', { text: money(ctx.game.left) })),
        el('div', { class: `cart-line total${over > 0 ? ' t-error' : ''}` }, el('span', { text: t('ui.shop.total') }), el('b', { text: money(cartTotal()) })),
        el('button', { class: 'btn primary', type: 'button', disabled: !items.length || over > 0, text: t('ui.shop.order'), 'data-key': 'order', onclick: placeOrder }),
        over > 0 && el('p', { class: 'cart-note t-error', role: 'status' }, icon('warn'), el('span', { text: t('ui.shop.over', { sum: money(over) }) }))));
    drawThumbs();
  }

  // Opens the shop window: core calls it when the tablet on the side table is clicked
  function openShop() {
    setMenu(false);
    wins.shop.open();
  }

  // ============================================================
  // Tasks panel, docked at the top of the left column: checklist of
  // ctx.game.steps() with a progress bar. The list scrolls inside the panel.
  // ============================================================
  const tasksTitle = el('span');
  const tasksHide = el('button', { class: 'hide-btn', type: 'button', 'data-key': 'hide:tasks', onclick: () => setTasks(false) });
  const tasksHead = el('div', { class: 'tasks-head' });
  const stepList = el('ol', { class: 'steps' });
  const tasks = el('section', { class: 'tasks glass', hidden: true }, el('header', { class: 'panel-bar' }, tasksHide, tasksTitle), tasksHead, stepList);
  let shownStep = -1; // index of the step the list was last scrolled to
  corner.prepend(tasks);

  // Shows the panel while a level is played (and the player did not hide it), fills
  // it and scrolls to the first open step when that changes
  function syncTasks() {
    tasks.hidden = !tasksShown || !ctx.game.level;
    if (tasks.hidden) {
      shownStep = -1; // a hidden list forgets how far it was scrolled
      return;
    }
    tasksTitle.textContent = t('ui.tasks.title');
    tasksHide.title = t('ui.tasks.hide');
    tasksHide.setAttribute('aria-label', t('ui.tasks.hide'));
    const steps = ctx.game.steps();
    const done = steps.filter(step => step.done).length;
    const current = steps.findIndex(step => !step.done);
    const percent = steps.length ? Math.round((done / steps.length) * 100) : 0;
    stepList.replaceChildren(...steps.map((step, i) => el('li', { class: step.done ? 'done' : i === current ? 'current' : null, 'aria-current': i === current && 'step' },
      el('span', { class: 'mark' }, step.done ? icon('tick') : String(i + 1)),
      el('span', { text: t(step.key, step.params) }))));
    tasksHead.replaceChildren(
      el('div', { class: 'progress' },
        el('span', { text: t(steps.length && current === -1 ? 'ui.tasks.allDone' : 'ui.tasks.progress', { done, all: steps.length }) }),
        el('b', { text: `${percent} %` })),
      el('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': steps.length, 'aria-valuenow': done }, el('i', { style: `width: ${percent}%` })));
    const row = stepList.children[current];
    if (row && current !== shownStep) stepList.scrollTop = row.offsetTop - (stepList.clientHeight - row.offsetHeight) / 2;
    shownStep = current;
  }

  // Hide button, chip or gear menu: shows or hides the tasks and remembers the choice. in: on – true = shown
  function setTasks(on) {
    tasksShown = on;
    localStorage.setItem(TASKS_KEY, on ? '1' : '0');
    syncTasks();
    syncChips();
  }

  // ============================================================
  // Check window: result of checkBuild(), opened by core when the PC does not start
  // ============================================================
  // Fills the check window from the last result
  function renderCheck() {
    const { items, passed } = lastCheck;
    const errors = items.filter(item => item.level === 'error').length;
    wins.check.body.replaceChildren(
      el('p', { class: `summary t-${passed ? 'ok' : 'error'}` }, icon(passed ? 'ok' : 'error'),
        el('span', { text: passed ? t('ui.check.pass') : t(`ui.check.fail.${pluralForm(errors)}`, { n: errors }) })),
      el('ul', { class: 'check-list' }, ...items.map(item => el('li', { class: `t-${item.level}` }, icon(item.level), el('span', { text: t(item.key, item.params) })))));
  }

  // in:  result – { items: [{ level, key, params }], passed } from checkBuild()
  function showCheck(result) {
    lastCheck = result;
    wins.check.open();
  }

  // ============================================================
  // Grade window: level, letter in a score ring, verdict, the best possible
  // score, points per row and what to do next
  // ============================================================
  let gradeAnimate = false; // the next draw counts up from 0
  let gradeFrame = 0;

  // Fills the grade window from the last report
  function renderGrade() {
    const { score, grade, rows, verdict, best, isBest } = lastGrade;
    const { level } = ctx.game;
    const next = LEVELS.find(other => other.id === level.id + 1);
    const tone = { A: 'ok', B: 'info', C: 'warn', D: 'warn' }[grade[0]] ?? 'error';
    const ring = el('div', { class: 'ring' });
    ring.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle class="arc" cx="60" cy="60" r="52" stroke-dasharray="${RING}"/></svg>`;
    ring.append(el('strong', { text: grade }));
    const arc = ring.querySelector('.arc');
    const number = el('b');
    const bars = [];
    const rowEls = rows.map(row => {
      const share = row.max > 0 ? Math.max(0, Math.min(1, row.points / row.max)) : 0;
      const bar = el('i', { class: `t-${share >= 0.8 ? 'ok' : share >= 0.5 ? 'warn' : 'error'}` });
      if (row.max > 0) bars.push([bar, share]);
      const [topic, ...detail] = t(row.key, row.params).split(': '); // "Topic: what was found"
      return el('li', {},
        el('span', {}, el('b', { text: topic }), detail.length ? el('small', { text: detail.join(': ') }) : null),
        el('output', { text: row.max > 0 ? `${row.points} / ${row.max}` : row.points }),
        row.max > 0 && el('div', { class: 'bar' }, bar));
    });

    // Draws ring, number and bars at k = 0..1 of their final size
    const drawAt = k => {
      arc.style.strokeDashoffset = RING * (1 - (k * score) / 100);
      number.textContent = Math.round(k * score);
      bars.forEach(([bar, share]) => (bar.style.width = `${k * share * 100}%`));
    };
    cancelAnimationFrame(gradeFrame);
    if (gradeAnimate && !reducedMotion.matches) {
      const start = performance.now();
      const tick = now => {
        const k = Math.max(0, Math.min(1, (now - start) / GRADE_MS));
        drawAt(1 - (1 - k) ** 3); // ease-out cubic
        if (k < 1) gradeFrame = requestAnimationFrame(tick);
      };
      tick(start);
    } else {
      drawAt(1);
    }
    gradeAnimate = false;

    wins.grade.body.replaceChildren(
      el('p', { class: 'grade-level' }, el('b', { text: levelName(level) }), isBest && el('span', { class: 'badge', text: t('ui.grade.newBest') })),
      el('div', { class: `grade-head t-${tone}` }, ring,
        el('div', {},
          el('p', { class: 'score' }, number, ` ${t('ui.grade.score')}`),
          el('p', { class: 'verdict', text: t(verdict.key, verdict.params) }),
          best && el('p', { class: 'muted', text: t('ui.grade.best', best) }))),
      el('ul', { class: 'grade-rows' }, ...rowEls),
      el('div', { class: 'row' },
        el('button', { class: `btn${next ? '' : ' primary'}`, type: 'button', text: t('ui.grade.menu'), 'data-key': 'grade:menu', onclick: () => ctx.actions.giveUp() }),
        el('button', { class: 'btn', type: 'button', text: t('ui.grade.again'), 'data-key': 'grade:again', onclick: () => confirmLeave('restart') }),
        next && el('button', { class: 'btn primary', type: 'button', text: t('ui.grade.next'), 'data-key': 'grade:next', onclick: () => ctx.actions.startLevel(next.id) })));
  }

  // in:  report – { score, grade, rows: [{ key, params, points, max }], verdict: { key, params } } from gradeBuild(),
  //      with best – { score, grade } reachable on the level (when known) and isBest – true for a new personal best.
  //      The report on screen shown again (core adds best later) is redrawn without counting up once more.
  function showGrade(report) {
    gradeAnimate = report !== lastGrade || !wins.grade.isOpen();
    lastGrade = report;
    wins.grade.open();
  }

  // ============================================================
  // Dialogs over a dimmed screen: About and confirm
  // ============================================================
  let modal = null; // open dialog: { render() -> element, back – element a keyboard user came from }

  // Switches off what lies under the top layer: the game under the start menu, both under a dialog
  function syncLayers() {
    hud.inert = !!modal || !startMenu.hidden;
    startMenu.inert = !!modal;
  }

  // Opens a dialog (Escape closes it). in: render() -> dialog element
  function showModal(render) {
    modal = { render, back: document.activeElement?.matches(':focus-visible') ? document.activeElement : null };
    setMenu(false);
    overlay.hidden = false;
    syncLayers();
    drawModal();
  }

  // Draws the open dialog in the current language
  function drawModal() {
    keepFocus(overlay, () => overlay.replaceChildren(modal.render()));
    if (!overlay.contains(document.activeElement)) overlay.querySelector('[data-first]').focus();
  }

  // Closes the dialog and gives the keyboard focus back to where it came from
  function closeModal() {
    const { back } = modal;
    modal = null;
    overlay.hidden = true;
    overlay.replaceChildren();
    syncLayers();
    if (back?.isConnected) back.focus();
  }

  // About dialog: what the game is, author, school, course, year and the controls
  function showAbout() {
    showModal(() => el('div', { class: 'dialog glass', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'about-title' },
      el('div', { class: 'dialog-top' }, el('p', { class: 'eyebrow', text: t('ui.about.eyebrow') }), langSwitch()),
      el('h1', { id: 'about-title', text: t('ui.title') }),
      el('p', { class: 'lead', text: t('ui.about.intro') }),
      el('dl', {}, ...CREDITS.flatMap(key => [el('dt', { text: t(`ui.about.${key}`) }), el('dd', { text: t(`ui.about.${key}.v`) })])),
      el('h2', { text: t('ui.about.controls') }),
      el('ul', { class: 'controls' }, ...CONTROLS.map(key => el('li', {}, ...withKeys(t(`ui.about.c.${key}`))))),
      el('div', { class: 'row' },
        el('button', { class: 'btn primary big', type: 'button', text: t('ui.close'), 'data-first': true, 'data-key': 'about:close', onclick: closeModal }))));
  }

  // What "yes" in the confirm dialog does, by kind of question
  const LEAVE = {
    restart: () => ctx.actions.restartLevel(),
    giveup: () => ctx.actions.giveUp(),
    reset: () => {
      ctx.actions.resetProgress();
      drawStart();
    },
  };

  // Asks before the build or the saved results are thrown away.
  // in: kind – 'restart' | 'giveup' | 'reset' (key of LEAVE and of the texts ui.confirm.<kind>.*)
  function confirmLeave(kind) {
    showModal(() => el('div', { class: 'dialog small glass', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'confirm-title', 'aria-describedby': 'confirm-text' },
      el('h2', { id: 'confirm-title', text: t(`ui.confirm.${kind}.title`) }),
      el('p', { id: 'confirm-text', text: t(`ui.confirm.${kind}.text`) }),
      el('div', { class: 'row' },
        el('button', { class: 'btn', type: 'button', text: t('ui.confirm.no'), 'data-first': true, 'data-key': 'confirm:no', onclick: closeModal }),
        el('button', {
          class: 'btn danger', type: 'button', text: t(`ui.confirm.${kind}.yes`), 'data-key': 'confirm:yes',
          onclick: () => {
            closeModal();
            LEAVE[kind]();
          },
        }))));
  }

  // ============================================================
  // Start menu: the levels with their budgets and results. It covers the view
  // (the scene stays visible behind it) at the start and between levels.
  // ============================================================
  const ceilings = new Map(); // level id -> { score, grade } best possible result | null when it cannot be told
  let ceilingsAsked = false;

  // Asks levels.js for the best possible result of every level, one level at
  // a time so the page keeps drawing, and writes each into its card when it arrives
  async function loadCeilings() {
    if (ceilingsAsked) return;
    ceilingsAsked = true;
    for (const level of LEVELS) {
      await new Promise(resolve => setTimeout(resolve)); // the menu is drawn before the search starts
      ceilings.set(level.id, await bestScore(level).catch(() => null));
      if (!startMenu.hidden) drawStart();
    }
  }

  // in:  label – text key, value – text, cls – extra class; out: "label ... value" line of a level card
  function levelStat(label, value, cls = '') {
    return el('span', { class: `level-stat ${cls}` }, el('small', { text: t(label) }), el('b', { text: value }));
  }

  // in:  level – entry of LEVELS; out: its card, a button that starts the level
  function levelCard(level) {
    const mine = ctx.game.progress()[level.id];
    const top = ceilings.get(level.id);
    return el('button', { class: 'level', type: 'button', 'data-key': `level:${level.id}`, onclick: () => ctx.actions.startLevel(level.id) },
      el('span', { class: 'eyebrow', text: t('ui.start.level', { n: level.id }) }),
      el('strong', { text: t(level.nameKey) }),
      el('span', { class: 'level-brief', text: t(level.briefKey) }),
      levelStat('ui.start.budget', money(level.budget), 'big'),
      levelStat('ui.start.yours', mine ? scoreText(mine) : t('ui.start.none'), mine ? 'mine' : 'none'),
      levelStat('ui.start.possible', top ? scoreText(top) : top === null ? '–' : '…'));
  }

  // Draws the start menu in the current language
  function drawStart() {
    keepFocus(startMenu, () => startMenu.replaceChildren(el('div', { class: 'start-box' },
      el('div', { class: 'dialog-top' }, el('p', { class: 'eyebrow', text: t('ui.about.eyebrow') }), langSwitch()),
      el('h1', { id: 'start-title', text: t('ui.title') }),
      el('p', { class: 'lead', text: t('ui.start.lead') }),
      el('div', { class: 'levels' }, ...LEVELS.map(levelCard)),
      el('footer', {},
        el('p', { text: CREDITS.map(key => t(`ui.about.${key}.v`)).join(' · ') }),
        el('div', { class: 'row' },
          Object.keys(ctx.game.progress()).length
            ? el('button', { class: 'btn', type: 'button', 'data-key': 'reset', onclick: () => confirmLeave('reset') }, t('ui.start.reset'))
            : null,
          el('button', { class: 'btn', type: 'button', 'data-key': 'how', onclick: showAbout }, icon('about'), t('ui.start.how')))))));
  }

  // Shows the start menu: at the start and when core comes back from a level
  function showMenu() {
    setMenu(false);
    startMenu.hidden = false;
    syncLayers();
    drawStart();
    if (!startMenu.contains(document.activeElement)) startMenu.focus();
    loadCeilings();
  }

  // A level begins (level = null: it ended): the budget line and the tasks
  // follow, the start menu goes away, and the first level of the session
  // has the pictures of the first shop page made
  ctx.on('level', level => {
    syncBudget();
    syncTasks();
    if (!level) return;
    startMenu.hidden = true;
    syncLayers();
    if (started) return;
    started = true;
    warmUp.push(...CATALOG.filter(part => part.type === shop.tab)); // the shop then opens with its first pictures ready
    drawThumbs();
  });

  // The build was thrown away: what belonged to it goes too, and the shop is back at its catalog
  function clearRound() {
    cart.clear();
    if (shop.tab === RETURNS) shop.tab = CATEGORIES[0].type;
    lastCheck = lastGrade = null;
    for (const id of ['shop', 'check', 'grade']) wins[id].close();
  }
  for (const name of ROUND_EVENTS) ctx.on(name, clearRound);

  // ============================================================
  // Gear button (top right) and its settings menu
  // ============================================================
  const gearBtn = el('button', { class: 'gear glass', type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': 'false', 'data-key': 'gear', onclick: e => setMenu(menu.hidden, !e.detail) }, icon('gear'));
  const menu = el('div', { class: 'menu glass', role: 'menu', hidden: true });
  const gearBox = el('div', { class: 'gear-box', 'data-ui': true }, gearBtn, menu);
  hud.append(gearBox);

  // What the menu items do, by item id. Sound stays in the menu (its switch flips), the others close it.
  const MENU = {
    sound() {
      muted = !muted;
      ctx.actions.setMuted?.(muted);
      drawMenu();
    },
    scene() {
      guiShown = !guiShown;
      ctx.gui.show(guiShown);
      if (guiShown) ctx.gui.open();
      setMenu(false);
    },
    tasks() {
      setMenu(false);
      setTasks(true);
    },
    restart: () => confirmLeave('restart'),
    giveup: () => confirmLeave('giveup'),
    about: showAbout,
  };

  // in:  id – key of MENU, icon and text; on – switch state of an on / off item (leave out for a plain item)
  // out: menu button
  function menuItem(id, on) {
    const toggle = on !== undefined;
    return el('button', {
      class: 'menu-item', type: 'button', role: toggle ? 'menuitemcheckbox' : 'menuitem', 'aria-checked': toggle ? String(on) : null, 'data-key': `menu:${id}`, onclick: MENU[id],
    }, icon(id === 'sound' && muted ? 'muted' : id), el('span', { text: t(`ui.menu.${id}`) }), toggle && el('span', { class: 'switch' }));
  }

  // Draws the gear button texts and the menu in the current language and state
  function drawMenu() {
    muted = ctx.audio?.muted ?? muted;
    gearBtn.title = t('ui.menu');
    gearBtn.setAttribute('aria-label', t('ui.menu'));
    menu.setAttribute('aria-label', t('ui.menu'));
    keepFocus(menu, () => menu.replaceChildren(
      el('div', { class: 'menu-row', 'data-key': 'menu:lang' }, icon('lang'), el('span', { text: t('ui.menu.lang') }), langSwitch()),
      menuItem('sound', !muted),
      menuItem('scene', guiShown),
      menuItem('tasks'),
      menuItem('about'),
      el('hr'),
      menuItem('restart'),
      menuItem('giveup')));
  }

  // Opens or closes the menu. in: open, byKeyboard – the focus goes into the menu / back to the gear
  function setMenu(open, byKeyboard = false) {
    if (open === !menu.hidden) return;
    menu.hidden = !open;
    gearBtn.setAttribute('aria-expanded', String(open));
    if (open) drawMenu();
    if (byKeyboard) (open ? menu.querySelector('button') : gearBtn).focus();
  }

  // Up / Down walk through the menu buttons
  menu.addEventListener('keydown', e => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const items = [...menu.querySelectorAll('button')];
    items[(items.indexOf(document.activeElement) + step + items.length) % items.length].focus();
  });
  // A press or the focus anywhere else closes the menu
  window.addEventListener('pointerdown', e => !gearBox.contains(e.target) && setMenu(false), true);
  gearBox.addEventListener('focusout', e => e.relatedTarget && !gearBox.contains(e.relatedTarget) && setMenu(false));

  // ============================================================
  // Redraw, keyboard, start
  // ============================================================
  let refreshQueued = false;

  // in:  on – the PC is running (the legend then says how to turn it off)
  function setPowered(on) {
    powered = on;
    syncLegend();
  }

  // Redraws everything that shows game state (budget, shop, tasks, chips); an
  // open check window is checked again so it never shows an outdated list
  function refresh() {
    syncBudget();
    syncTasks();
    if (wins.shop.isOpen()) wins.shop.draw();
    if (wins.check.isOpen() && ctx.getBuild) {
      lastCheck = checkBuild(ctx.getBuild());
      wins.check.draw();
    }
    syncChips();
  }

  // Game events redraw the UI once per frame, however many arrive
  for (const name of REFRESH_EVENTS) {
    ctx.on(name, () => {
      if (refreshQueued) return;
      refreshQueued = true;
      requestAnimationFrame(() => {
        refreshQueued = false;
        refresh();
      });
    });
  }

  onLangChange(() => {
    drawMenu();
    syncLegend();
    syncTasks();
    syncChips();
    syncBudget();
    if (!startMenu.hidden) drawStart();
    Object.values(wins).forEach(win => win.isOpen() && win.draw());
    if (modal) drawModal();
  });

  // H shows / hides the legend. Escape closes the dialog, else the menu, else the
  // top window (not while something is held: core and steps.js put that back first).
  // Under the start menu the game takes no keys.
  window.addEventListener('keydown', e => {
    const typing = e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input, select, textarea');
    if (modal) return e.key === 'Escape' && closeModal();
    if (!startMenu.hidden) return;
    if (e.code === 'KeyH' && !typing) return setLegend(!legendShown);
    if (e.key !== 'Escape') return;
    if (!menu.hidden) return setMenu(false, gearBox.contains(document.activeElement));
    if (HOLDING.includes(ctx.mode)) return;
    Object.values(wins).filter(win => win.isOpen()).sort((a, b) => b.order() - a.order())[0]?.close();
  });

  // A mouse click must not leave the focus on a button: Space / Enter belong to the 3D view then
  // (a text field of the shop keeps it: the player types there)
  hud.addEventListener('click', e => {
    if (e.detail && hud.contains(document.activeElement) && !document.activeElement.matches('input')) document.activeElement.blur();
  });

  ctx.gui.domElement.dataset.ui = '';
  ctx.gui.show(false);
  drawMenu();
  syncLegend();
  syncChips();
  setInterval(syncLegend, LEGEND_MS);
  showMenu();

  return { toast, setHint, showCheck, showGrade, setPowered, refresh, showTooltip, openShop, showMenu, insetHost };
}
