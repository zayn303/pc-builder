/*
 * PC Builder 3D – parts.js
 * Part catalog (real AMD / Intel / NVIDIA hardware, street prices of
 * late 2026), the shop filters, the physical fit rules, the build
 * check rules and the 100-point build grade (free play, or measured
 * against the goal and the budget of a level).
 * Author:  Andrii Kolomiiets
 * Version: 3.2, 2026-12-01
 */

import { addMessages, t, getLang } from './i18n.js';

// ============================================================
// Texts
// ============================================================
addMessages({
  en: {
    'cat.board': 'Motherboard',
    'cat.cpu': 'Processor',
    'cat.cooler': 'CPU cooler',
    'cat.ram': 'Memory',
    'cat.ssd': 'Storage',
    'cat.gpu': 'Graphics card',
    'cat.psu': 'Power supply',

    'spec.board': 'Socket {socket} · {ram} · {chipset} chipset · {form}',
    'spec.cpu': '{socket} · {cores} cores / {threads} threads · up to {ghz} GHz · {watts} W · {igpu}',
    'spec.igpu.yes': 'integrated graphics',
    'spec.igpu.no': 'no integrated graphics',
    'spec.cooler': '{kind} · cools up to {tdp} W · {sockets}',
    'spec.kind.stock': 'Stock cooler',
    'spec.kind.tower': 'Tower cooler',
    'spec.ram': '{ram}-{mhz} · {gb} GB · 1 stick · {form}',
    'spec.ssd': 'M.2 NVMe · {size} · PCIe {gen}.0',
    'spec.ssd.sata': '2.5" SATA · {size} · 6 Gb/s',
    'spec.gpu': '{vram} GB VRAM · {watts} W · {fans}× fan · {conn} power plug',
    'spec.gpu.noPlug': '{vram} GB VRAM · {watts} W · {fans}× fan · no power plug',
    'spec.psu': '{watts} W · 80 PLUS {rating} · {form} · graphics plugs: {plugs}',
    'spec.form.dimm': 'DIMM (desktop)',
    'spec.form.sodimm': 'SO-DIMM (laptop)',
    'spec.form.matx': 'Micro-ATX',
    'spec.form.sfx': 'SFX (small)',
    'spec.form.sata25': '2.5" SATA',
    'spec.conn.none': 'No plug',
    'spec.conn.8pin': '8-pin PCIe',
    'spec.conn.16pin': '16-pin 12V-2x6',

    'filter.socket': 'Socket',
    'filter.sockets': 'For socket',
    'filter.ram': 'Memory type',
    'filter.form': 'Form factor',
    'filter.brand': 'Brand',
    'filter.igpu': 'Integrated graphics',
    'filter.kind': 'Type',
    'filter.gb': 'Capacity',
    'filter.mhz': 'Speed',
    'filter.gen': 'Interface',
    'filter.vram': 'Video memory',
    'filter.conn': 'Power plug',
    'filter.watts': 'Wattage',
    'filter.rating': '80 PLUS rating',
    'filter.yes': 'Yes',
    'filter.no': 'No',
    'filter.psu.watts.0': 'up to 500 W',
    'filter.psu.watts.501': '550–800 W',
    'filter.psu.watts.801': '850–1000 W',
    'filter.psu.watts.1001': 'over 1000 W',

    'fit.cpuSocket': '{cpu} will not go in: it is made for socket {need}, and its notches and contacts do not line up with the {have} socket on this board.',
    'fit.ramType': '{ram} will not go in: it is {type} and this board takes {need}, so the notch of the stick is not where the key of the slot is.',
    'fit.ramForm': '{ram} will not go in: it is a laptop SO-DIMM stick, about half as long as a desktop memory slot.',
    'fit.coolerSocket': '{cooler} cannot be mounted: it has no bracket for socket {socket}, so its screws do not meet the holes around the processor.',
    'fit.ssdForm': '{ssd} will not go in: it is a 2.5-inch SATA drive, far too big for the M.2 slot, and this case has no drive bay for it.',
    'fit.psuForm': '{psu} cannot be mounted: it is a small SFX unit, and its screw holes do not match the ATX opening of the case without an adapter bracket.',
    'fit.gpuPlug': '{psu} has no {plug} cable for {gpu} (it only has {have}), so it cannot power this card.',
    'fit.gpuNoSocket': '{gpu} has no power socket: it takes all its power from the slot, so there is nowhere to plug this cable in.',

    'check.noBoard': 'No motherboard in the case. Every other part plugs into it.',
    'check.noCpu': 'No processor installed.',
    'check.cpuSocket': '{cpu} needs socket {need}, but the {board} board has {have}. They do not fit together.',
    'check.cpuOk': '{cpu} fits the {socket} socket.',
    'check.cpuUnlocked': 'The socket lever is still open, so the processor is not locked in. Close the lever.',
    'check.noPaste': 'No thermal paste between the processor and the cooler. The processor will overheat and slow down.',
    'check.noCooler': 'No CPU cooler. The processor would overheat within seconds.',
    'check.coolerSocket': '{cooler} has no mounting kit for socket {socket}.',
    'check.coolerWeak': '{cooler} can cool about {tdp} W, but {cpu} gives off up to {watts} W. It will run hot and throttle.',
    'check.coolerOk': '{cooler} can handle {cpu} ({tdp} W of cooling for {watts} W).',
    'check.noRam': 'No memory installed. The PC cannot start without RAM.',
    'check.ramType': '{type} memory in slot {slot} does not fit. This board takes {need} only, and the notch sits in a different place.',
    'check.ramSingle': 'One stick ({gb} GB) runs in single channel. Two sticks in A2 + B2 are faster.',
    'check.ramSameChannel': 'Both sticks are in channel {channel} ({where}), so memory runs in single channel. Move them to A2 + B2.',
    'check.ramSlots': 'The board manual asks for A2 + B2 when you use two sticks. They are in {where} now.',
    'check.ramThree': 'Three sticks: use two or four so both channels match.',
    'check.ramOk': '{gb} GB {type} in dual channel ({where}).',
    'check.gpuOk': '{gpu} is in the PCIe x16 slot.',
    'check.noGpuNoIgpu': '{cpu} has no integrated graphics. Install a graphics card, or the monitor stays black.',
    'check.igpu': 'No graphics card. The monitor will use the integrated graphics of {cpu}.',
    'check.ssdOk': '{ssd} is in the M.2 slot.',
    'check.noSsd': 'No storage. The PC reaches the BIOS, but there is nowhere to install an operating system.',
    'check.noPsu': 'No power supply. Nothing can turn on.',
    'check.psuWeak': 'The parts draw up to {draw} W, more than the {watts} W supply can deliver. The PC would shut down under load. Use at least {need} W.',
    'check.psuTight': 'The {watts} W supply covers the {draw} W the parts draw, but with almost no reserve. {need} W is recommended.',
    'check.psuOk': 'The {watts} W supply covers the {draw} W the parts draw ({need} W recommended).',
    'check.cableMain': 'The 24-pin cable from the power supply to the motherboard is not plugged in.',
    'check.cableCpu': 'The 8-pin CPU power cable is not plugged in. The processor gets no power.',
    'check.cableGpu': '{gpu} needs its own power cable from the power supply ({watts} W is more than the 75 W the slot can deliver).',
    'check.cableWall': 'The mains cable from the power strip to the power supply is missing.',
    'check.switchOff': 'You forgot the switch on the back of the power supply. Flip it to "I" and try again.',
    'check.cablesOk': 'All power cables are plugged in and the power supply is switched on.',
    'check.screws.board': 'The motherboard is not fully screwed down (screws: {have}/{need}). A loose board can short against the case.',
    'check.screws.cooler': 'The cooler is not fully screwed down (screws: {have}/{need}). It does not press on the processor and cools badly.',
    'check.screws.ssd': 'The SSD is not screwed down (screws: {have}/{need}). It can slip out of the M.2 slot.',
    'check.screws.gpu': 'The graphics card is not fully screwed down (screws: {have}/{need}). A heavy card can sag in its slot.',
    'check.screws.psu': 'The power supply is not fully screwed down (screws: {have}/{need}). It can slide inside the case.',
    'check.screwsOk': 'Every part is screwed down.',

    'grade.compat.ok': 'Compatibility: all parts fit together and the PC starts.',
    'grade.compat.bad': 'Compatibility: errors that stop the PC from starting: {errors}.',
    'grade.balance.ok': 'Balance: {cpu} and {gpu} are a good match.',
    'grade.balance.cpu': 'Balance: {cpu} holds {gpu} back by about {pct} %. A faster processor would use the card fully.',
    'grade.balance.gpu': 'Balance: {cpu} could feed a much faster card than {gpu}. The money would be better spent on graphics.',
    'grade.balance.igpu': 'Balance: no graphics card, the integrated graphics is enough for office work.',
    'grade.balance.none': 'Balance: cannot be judged without a processor and graphics.',
    'grade.balance.noGpu': 'Balance: no graphics card, so the processor has nothing to work with in games.',
    'grade.balance.office': 'Balance: {gpu} sits idle in office work. A processor with integrated graphics does the job without it.',
    'grade.psu.ok': 'Power supply: {watts} W is the right size for a build that needs {need} W.',
    'grade.psu.tight': 'Power supply: {watts} W leaves too little reserve ({need} W recommended).',
    'grade.psu.weak': 'Power supply: {watts} W is not enough for the {draw} W the parts draw.',
    'grade.psu.over': 'Power supply: {watts} W is wastefully large, {ideal} W would do.',
    'grade.psu.none': 'Power supply: missing.',
    'grade.cooling.ok': 'Cooling: the cooler can handle the processor ({tdp} W for {watts} W).',
    'grade.cooling.weak': 'Cooling: the cooler is too weak ({tdp} W for {watts} W).',
    'grade.cooling.paste': 'Cooling: without thermal paste the heat cannot reach the cooler.',
    'grade.cooling.none': 'Cooling: no working cooler.',
    'grade.memory.ok': 'Memory: {gb} GB in dual channel.',
    'grade.memory.slots': 'Memory: {gb} GB in dual channel, but not in the recommended slots A2 + B2.',
    'grade.memory.single': 'Memory: {gb} GB, but only in single channel.',
    'grade.memory.uneven': 'Memory: {gb} GB, but the two channels are not filled equally.',
    'grade.memory.none': 'Memory: none that works.',
    'grade.memory.ok.need': 'Memory: {gb} GB in dual channel (this job needs {need} GB).',
    'grade.memory.slots.need': 'Memory: {gb} GB in dual channel, but not in the recommended slots A2 + B2 (this job needs {need} GB).',
    'grade.memory.single.need': 'Memory: {gb} GB, but only in single channel (this job needs {need} GB).',
    'grade.memory.uneven.need': 'Memory: {gb} GB, but the two channels are not filled equally (this job needs {need} GB).',
    'grade.storage.ok': 'Storage: {size} SSD, PCIe {gen}.0.',
    'grade.storage.ok.need': 'Storage: {size} SSD, PCIe {gen}.0 (this job needs {need}; full points from PCIe 4.0).',
    'grade.storage.none': 'Storage: no drive, nowhere to install a system.',
    'grade.assembly.ok': 'Assembly: every screw, cable and the thermal paste are in place.',
    'grade.assembly.bad': 'Assembly: something was skipped (screws {screws}/{screwsNeeded}, other steps {steps}/{stepsNeeded}).',
    'grade.value.game': 'Value for money: about {fpk} FPS for every 1000 € ({spent} € spent).',
    'grade.value.office': 'Value for money: office performance for {spent} €.',
    'grade.value.none': 'Value for money: cannot be judged.',
    'grade.goal.ok': 'Goal: about {fps} FPS at {res}, the customer asked for {target}. Memory ({ram} GB) and storage ({ssd}) are big enough.',
    'grade.goal.short': 'Goal: about {fps} FPS at {res}, the customer asked for {target}. But the customer also asked for {needRam} GB of memory and {needSsd} of storage, and gets {ram} GB and {ssd}.',
    'grade.goal.gpu': 'Goal: about {fps} FPS at {res}, the customer asked for {target} (no points below {floor}). The graphics card is the limit: a faster one is needed. Memory {ram} GB (asked: {needRam} GB), storage {ssd} (asked: {needSsd}).',
    'grade.goal.cpu': 'Goal: about {fps} FPS at {res}, the customer asked for {target} (no points below {floor}). The processor is the limit: the graphics card could draw {gpuFps} FPS. Memory {ram} GB (asked: {needRam} GB), storage {ssd} (asked: {needSsd}).',
    'grade.goal.noGpu': 'Goal: no graphics card. Integrated graphics cannot run new games at {res}.',
    'grade.goal.office.ok': 'Goal: {ram} GB of memory and {ssd} of storage, the customer asked for at least {needRam} GB and {needSsd}.',
    'grade.goal.office.short': 'Goal: the customer asked for at least {needRam} GB of memory and {needSsd} of storage, this PC has {ram} GB and {ssd}.',
    'grade.goal.dead': 'Goal: a PC that does not start cannot do the job.',
    'grade.budget.ok': 'Budget: {left} € of {budget} € left over, the customer gets it back.',
    'grade.budget.tight': 'Budget: only {left} € of {budget} € left over. Full points start at {want} € (5 %).',
    'grade.budget.goal': 'Budget: {left} € of {budget} € left over. Saved money counts only as far as the goal is reached.',
    'grade.time': 'Build time: {min} min {sec} s.',
    'grade.verdict.dead': 'This PC does not start yet. Fix the errors from the check first.',
    'grade.verdict.office': 'Office PC: fine for web, documents and video, not for games.',
    'grade.verdict.budget': 'Budget gaming PC: about {fps} FPS at 1080p, lower detail settings recommended.',
    'grade.verdict.1080p': '1080p gaming PC: about {fps} FPS in new games at Full HD.',
    'grade.verdict.1440p': '1440p gaming PC: about {fps} FPS in new games at 1440p.',
    'grade.verdict.4k': '4K gaming PC: about {fps} FPS in new games at 4K.',
  },
  sk: {
    'cat.board': 'Základná doska',
    'cat.cpu': 'Procesor',
    'cat.cooler': 'Chladič procesora',
    'cat.ram': 'Pamäť RAM',
    'cat.ssd': 'Úložisko',
    'cat.gpu': 'Grafická karta',
    'cat.psu': 'Zdroj',

    'spec.board': 'Pätica {socket} · {ram} · čipset {chipset} · {form}',
    'spec.cpu': '{socket} · {cores} jadier / {threads} vlákien · do {ghz} GHz · {watts} W · {igpu}',
    'spec.igpu.yes': 'integrovaná grafika',
    'spec.igpu.no': 'bez integrovanej grafiky',
    'spec.cooler': '{kind} · uchladí do {tdp} W · {sockets}',
    'spec.kind.stock': 'Boxový chladič',
    'spec.kind.tower': 'Vežový chladič',
    'spec.ram': '{ram}-{mhz} · {gb} GB · 1 modul · {form}',
    'spec.ssd': 'M.2 NVMe · {size} · PCIe {gen}.0',
    'spec.ssd.sata': '2,5" SATA · {size} · 6 Gb/s',
    'spec.gpu': '{vram} GB VRAM · {watts} W · {fans}× ventilátor · napájací konektor {conn}',
    'spec.gpu.noPlug': '{vram} GB VRAM · {watts} W · {fans}× ventilátor · bez napájacieho konektora',
    'spec.psu': '{watts} W · 80 PLUS {rating} · {form} · konektory pre grafiku: {plugs}',
    'spec.form.dimm': 'DIMM (stolný počítač)',
    'spec.form.sodimm': 'SO-DIMM (notebook)',
    'spec.form.matx': 'Micro-ATX',
    'spec.form.sfx': 'SFX (malý)',
    'spec.form.sata25': '2,5" SATA',
    'spec.conn.none': 'Bez konektora',
    'spec.conn.8pin': '8-pin PCIe',
    'spec.conn.16pin': '16-pin 12V-2x6',

    'filter.socket': 'Pätica',
    'filter.sockets': 'Pre päticu',
    'filter.ram': 'Typ pamäte',
    'filter.form': 'Formát',
    'filter.brand': 'Značka',
    'filter.igpu': 'Integrovaná grafika',
    'filter.kind': 'Typ',
    'filter.gb': 'Kapacita',
    'filter.mhz': 'Rýchlosť',
    'filter.gen': 'Rozhranie',
    'filter.vram': 'Grafická pamäť',
    'filter.conn': 'Napájací konektor',
    'filter.watts': 'Výkon',
    'filter.rating': 'Certifikát 80 PLUS',
    'filter.yes': 'Áno',
    'filter.no': 'Nie',
    'filter.psu.watts.0': 'do 500 W',
    'filter.psu.watts.501': '550–800 W',
    'filter.psu.watts.801': '850–1000 W',
    'filter.psu.watts.1001': 'nad 1000 W',

    'fit.cpuSocket': 'Procesor {cpu} sa nedá vložiť: je určený pre päticu {need} a jeho výrezy a kontakty nesedia s päticou {have} na tejto doske.',
    'fit.ramType': 'Modul {ram} sa nedá zasunúť: je typu {type}, ale táto doska podporuje {need}, takže zárez modulu nie je tam, kde je výstupok v slote.',
    'fit.ramForm': 'Modul {ram} sa nedá zasunúť: je to notebookový modul SO-DIMM, približne o polovicu kratší než pamäťový slot stolného počítača.',
    'fit.coolerSocket': 'Chladič {cooler} sa nedá pripevniť: nemá úchyt pre päticu {socket}, takže jeho skrutky nesedia s otvormi okolo procesora.',
    'fit.ssdForm': 'Disk {ssd} sa nedá namontovať: je to 2,5-palcový disk SATA, na slot M.2 je priveľký a táto skrinka preň nemá pozíciu.',
    'fit.psuForm': 'Zdroj {psu} sa nedá pripevniť: je to malý zdroj formátu SFX a jeho otvory na skrutky bez redukčného rámčeka nesedia s otvorom skrinky pre zdroj ATX.',
    'fit.gpuPlug': 'Zdroj {psu} nemá kábel {plug} pre kartu {gpu} (má iba {have}), takže ju nedokáže napájať.',
    'fit.gpuNoSocket': 'Karta {gpu} nemá napájací konektor: všetku energiu berie zo slotu, takže tento kábel nie je kam zapojiť.',

    'check.noBoard': 'V skrinke nie je základná doska. Všetky ostatné diely sa zapájajú do nej.',
    'check.noCpu': 'Nie je nainštalovaný procesor.',
    'check.cpuSocket': 'Procesor {cpu} potrebuje päticu {need}, ale doska {board} má päticu {have}. Nepasujú k sebe.',
    'check.cpuOk': 'Procesor {cpu} pasuje do pätice {socket}.',
    'check.cpuUnlocked': 'Páčka pätice je stále otvorená, takže procesor nie je zaistený. Zatvorte páčku.',
    'check.noPaste': 'Medzi procesorom a chladičom chýba teplovodivá pasta. Procesor sa bude prehrievať a spomaľovať.',
    'check.noCooler': 'Chýba chladič procesora. Procesor by sa prehrial v priebehu niekoľkých sekúnd.',
    'check.coolerSocket': 'Chladič {cooler} nemá úchyt pre päticu {socket}.',
    'check.coolerWeak': 'Chladič {cooler} uchladí približne {tdp} W, ale procesor {cpu} vydáva až {watts} W tepla. Bude sa prehrievať a znižovať výkon.',
    'check.coolerOk': 'Chladič {cooler} zvládne procesor {cpu} (uchladí {tdp} W, procesor vydáva {watts} W).',
    'check.noRam': 'Nie je nainštalovaná žiadna pamäť. Bez RAM sa počítač nespustí.',
    'check.ramType': 'Pamäť {type} v slote {slot} nepasuje. Táto doska podporuje iba {need} a zárez je na inom mieste.',
    'check.ramSingle': 'Jeden modul ({gb} GB) pracuje v jednokanálovom režime. Dva moduly v slotoch A2 + B2 sú rýchlejšie.',
    'check.ramSameChannel': 'Oba moduly sú v kanáli {channel} ({where}), takže pamäť pracuje v jednokanálovom režime. Presuňte ich do slotov A2 + B2.',
    'check.ramSlots': 'Príručka k doske odporúča pri dvoch moduloch sloty A2 + B2. Teraz sú v slotoch {where}.',
    'check.ramThree': 'Tri moduly: použite dva alebo štyri, aby boli oba kanály obsadené rovnako.',
    'check.ramOk': '{gb} GB {type} v dvojkanálovom režime ({where}).',
    'check.gpuOk': 'Grafická karta {gpu} je v slote PCIe x16.',
    'check.noGpuNoIgpu': 'Procesor {cpu} nemá integrovanú grafiku. Nainštalujte grafickú kartu, inak zostane monitor čierny.',
    'check.igpu': 'Bez grafickej karty. Obraz zabezpečí integrovaná grafika procesora {cpu}.',
    'check.ssdOk': 'Disk {ssd} je v slote M.2.',
    'check.noSsd': 'Chýba úložisko. Počítač sa dostane do BIOS-u, ale operačný systém nie je kam nainštalovať.',
    'check.noPsu': 'Chýba zdroj. Nič sa nezapne.',
    'check.psuWeak': 'Diely odoberajú až {draw} W, čo je viac, než dokáže dodať {watts} W zdroj. Počítač by sa pri záťaži vypol. Použite zdroj s výkonom aspoň {need} W.',
    'check.psuTight': '{watts} W zdroj pokryje {draw} W, ktoré diely odoberajú, ale takmer bez rezervy. Odporúča sa {need} W.',
    'check.psuOk': '{watts} W zdroj pokryje {draw} W, ktoré diely odoberajú (odporúča sa {need} W).',
    'check.cableMain': '24-pinový kábel zo zdroja do základnej dosky nie je zapojený.',
    'check.cableCpu': '8-pinový napájací kábel procesora nie je zapojený. Procesor nemá napájanie.',
    'check.cableGpu': 'Grafická karta {gpu} potrebuje vlastný napájací kábel zo zdroja ({watts} W je viac ako 75 W, ktoré dodá slot).',
    'check.cableWall': 'Chýba sieťový kábel z predlžovačky do zdroja.',
    'check.switchOff': 'Zabudli ste na vypínač na zadnej strane zdroja. Prepnite ho do polohy „I“ a skúste to znova.',
    'check.cablesOk': 'Všetky napájacie káble sú zapojené a zdroj je zapnutý.',
    'check.screws.board': 'Základná doska nie je úplne priskrutkovaná (skrutky: {have}/{need}). Voľná doska môže spôsobiť skrat so skrinkou.',
    'check.screws.cooler': 'Chladič nie je úplne priskrutkovaný (skrutky: {have}/{need}). Nedolieha na procesor a zle chladí.',
    'check.screws.ssd': 'Disk SSD nie je priskrutkovaný (skrutky: {have}/{need}). Môže sa zo slotu M.2 uvoľniť.',
    'check.screws.gpu': 'Grafická karta nie je úplne priskrutkovaná (skrutky: {have}/{need}). Ťažká karta sa môže v slote prehýbať.',
    'check.screws.psu': 'Zdroj nie je úplne priskrutkovaný (skrutky: {have}/{need}). Môže sa v skrinke posunúť.',
    'check.screwsOk': 'Všetky diely sú priskrutkované.',

    'grade.compat.ok': 'Kompatibilita: všetky diely k sebe pasujú a počítač sa spustí.',
    'grade.compat.bad': 'Kompatibilita: počet chýb, ktoré bránia spusteniu: {errors}.',
    'grade.balance.ok': 'Vyváženosť: {cpu} a {gpu} sa k sebe hodia.',
    'grade.balance.cpu': 'Vyváženosť: {cpu} brzdí kartu {gpu} približne o {pct} %. Rýchlejší procesor by kartu využil naplno.',
    'grade.balance.gpu': 'Vyváženosť: {cpu} by zvládol oveľa rýchlejšiu kartu než {gpu}. Peniaze by sa viac oplatilo dať do grafiky.',
    'grade.balance.igpu': 'Vyváženosť: bez grafickej karty, na kancelársku prácu integrovaná grafika stačí.',
    'grade.balance.none': 'Vyváženosť: bez procesora a grafiky sa nedá posúdiť.',
    'grade.balance.noGpu': 'Vyváženosť: bez grafickej karty nemá procesor v hrách s čím spolupracovať.',
    'grade.balance.office': 'Vyváženosť: karta {gpu} pri kancelárskej práci zaháľa. Procesor s integrovanou grafikou by to zvládol aj bez nej.',
    'grade.psu.ok': 'Zdroj: {watts} W je správna veľkosť pre zostavu, ktorá potrebuje {need} W.',
    'grade.psu.tight': 'Zdroj: {watts} W necháva príliš malú rezervu (odporúča sa {need} W).',
    'grade.psu.weak': 'Zdroj: {watts} W nestačí na {draw} W, ktoré diely odoberajú.',
    'grade.psu.over': 'Zdroj: {watts} W je zbytočne veľa, stačilo by {ideal} W.',
    'grade.psu.none': 'Zdroj: chýba.',
    'grade.cooling.ok': 'Chladenie: chladič procesor uchladí ({tdp} W na {watts} W).',
    'grade.cooling.weak': 'Chladenie: chladič je príliš slabý ({tdp} W na {watts} W).',
    'grade.cooling.paste': 'Chladenie: bez teplovodivej pasty sa teplo nedostane do chladiča.',
    'grade.cooling.none': 'Chladenie: žiadny funkčný chladič.',
    'grade.memory.ok': 'Pamäť: {gb} GB v dvojkanálovom režime.',
    'grade.memory.slots': 'Pamäť: {gb} GB v dvojkanálovom režime, ale nie v odporúčaných slotoch A2 + B2.',
    'grade.memory.single': 'Pamäť: {gb} GB, ale iba v jednokanálovom režime.',
    'grade.memory.uneven': 'Pamäť: {gb} GB, ale kanály nie sú obsadené rovnako.',
    'grade.memory.none': 'Pamäť: žiadna funkčná.',
    'grade.memory.ok.need': 'Pamäť: {gb} GB v dvojkanálovom režime (táto zákazka vyžaduje {need} GB).',
    'grade.memory.slots.need': 'Pamäť: {gb} GB v dvojkanálovom režime, ale nie v odporúčaných slotoch A2 + B2 (táto zákazka vyžaduje {need} GB).',
    'grade.memory.single.need': 'Pamäť: {gb} GB, ale iba v jednokanálovom režime (táto zákazka vyžaduje {need} GB).',
    'grade.memory.uneven.need': 'Pamäť: {gb} GB, ale kanály nie sú obsadené rovnako (táto zákazka vyžaduje {need} GB).',
    'grade.storage.ok': 'Úložisko: SSD {size}, PCIe {gen}.0.',
    'grade.storage.ok.need': 'Úložisko: SSD {size}, PCIe {gen}.0 (táto zákazka vyžaduje {need}; plný počet bodov je od PCIe 4.0).',
    'grade.storage.none': 'Úložisko: žiadny disk, systém nie je kam nainštalovať.',
    'grade.assembly.ok': 'Montáž: všetky skrutky, káble aj teplovodivá pasta sú na mieste.',
    'grade.assembly.bad': 'Montáž: niečo sa vynechalo (skrutky {screws}/{screwsNeeded}, ostatné kroky {steps}/{stepsNeeded}).',
    'grade.value.game': 'Pomer cena/výkon: približne {fpk} FPS na každých 1000 € (celkovo {spent} €).',
    'grade.value.office': 'Pomer cena/výkon: kancelársky výkon za {spent} €.',
    'grade.value.none': 'Pomer cena/výkon: nedá sa posúdiť.',
    'grade.goal.ok': 'Cieľ: približne {fps} FPS v rozlíšení {res}, zákazník chcel {target}. Pamäť ({ram} GB) aj úložisko ({ssd}) sú dostatočne veľké.',
    'grade.goal.short': 'Cieľ: približne {fps} FPS v rozlíšení {res}, zákazník chcel {target}. Zákazník však chcel aj {needRam} GB pamäte a {needSsd} úložiska a dostane {ram} GB a {ssd}.',
    'grade.goal.gpu': 'Cieľ: približne {fps} FPS v rozlíšení {res}, zákazník chcel {target} (pod {floor} FPS nie sú žiadne body). Brzdou je grafická karta: treba rýchlejšiu. Pamäť {ram} GB (zákazník chcel {needRam} GB), úložisko {ssd} (zákazník chcel {needSsd}).',
    'grade.goal.cpu': 'Cieľ: približne {fps} FPS v rozlíšení {res}, zákazník chcel {target} (pod {floor} FPS nie sú žiadne body). Brzdou je procesor: grafická karta by zvládla {gpuFps} FPS. Pamäť {ram} GB (zákazník chcel {needRam} GB), úložisko {ssd} (zákazník chcel {needSsd}).',
    'grade.goal.noGpu': 'Cieľ: bez grafickej karty. Integrovaná grafika nové hry v rozlíšení {res} nezvládne.',
    'grade.goal.office.ok': 'Cieľ: {ram} GB pamäte a {ssd} úložiska, zákazník chcel aspoň {needRam} GB a {needSsd}.',
    'grade.goal.office.short': 'Cieľ: zákazník chcel aspoň {needRam} GB pamäte a {needSsd} úložiska, tento počítač má {ram} GB a {ssd}.',
    'grade.goal.dead': 'Cieľ: počítač, ktorý sa nespustí, úlohu nesplní.',
    'grade.budget.ok': 'Rozpočet: z {budget} € zostalo {left} €, zákazník ich dostane späť.',
    'grade.budget.tight': 'Rozpočet: z {budget} € zostalo iba {left} €. Plný počet bodov je od {want} € (5 %).',
    'grade.budget.goal': 'Rozpočet: z {budget} € zostalo {left} €. Ušetrené peniaze sa počítajú len do tej miery, do akej je splnený cieľ.',
    'grade.time': 'Čas stavby: {min} min {sec} s.',
    'grade.verdict.dead': 'Tento počítač sa zatiaľ nespustí. Najprv opravte chyby z kontroly.',
    'grade.verdict.office': 'Kancelársky počítač: stačí na web, dokumenty a video, nie na hry.',
    'grade.verdict.budget': 'Lacný herný počítač: približne {fps} FPS v rozlíšení 1080p, odporúčajú sa nižšie detaily.',
    'grade.verdict.1080p': 'Herný počítač na 1080p: približne {fps} FPS v nových hrách vo Full HD.',
    'grade.verdict.1440p': 'Herný počítač na 1440p: približne {fps} FPS v nových hrách v rozlíšení 1440p.',
    'grade.verdict.4k': 'Herný počítač na 4K: približne {fps} FPS v nových hrách v rozlíšení 4K.',
  },
});

// ============================================================
// Catalog – parts on sale in late 2026, prices in EUR (memory,
// SSDs and graphics cards are expensive: the 2026 memory shortage).
// cpu.watts    = highest package power (AMD PPT, Intel turbo power),
//                so it is higher than the TDP printed on the box
// cooler.tdp   = heat in W the cooler can take away, same scale
// perf         = gaming performance index, fastest part = 100
// color        = CSS hex string (PCB colour / GPU accent colour)
// form         = size standard: the board has desktop DIMM slots and
//                one M.2 slot, the case an ATX bay for the power supply
// ssd.gen      = PCIe generation, 0 for a SATA drive
// gpu.conn     = power socket of the card; psu.conn = graphics plugs it has
// Traps to learn from: four sockets, DDR4 next to DDR5, stock
// coolers on hot processors, processors without graphics, small PSUs,
// a supply without the 16-pin plug, and parts that look right but do
// not fit: laptop SO-DIMM memory, a 2.5" SATA drive, an SFX supply.
// ============================================================
export const CATEGORIES = [
  { type: 'board' }, { type: 'cpu' }, { type: 'cooler' }, { type: 'ram' }, { type: 'ssd' }, { type: 'gpu' }, { type: 'psu' },
];

const NVIDIA = '#76b900';
const RADEON = '#ed1c24';
const ARC = '#0071c5';

export const CATALOG = [
  { id: 'board-b550', type: 'board', brand: 'MSI', name: 'B550-A PRO', short: 'B550-A PRO', price: 110, socket: 'AM4', ram: 'DDR4', chipset: 'B550', color: '#1b1d22', form: 'ATX' },
  { id: 'board-b550m', type: 'board', brand: 'Gigabyte', name: 'B550M DS3H', short: 'B550M DS3H', price: 85, socket: 'AM4', ram: 'DDR4', chipset: 'B550', color: '#1a1f2b', form: 'mATX' },
  { id: 'board-b650', type: 'board', brand: 'Gigabyte', name: 'B650 Eagle AX', short: 'B650 EAGLE', price: 140, socket: 'AM5', ram: 'DDR5', chipset: 'B650', color: '#20242c', form: 'ATX' },
  { id: 'board-x870e', type: 'board', brand: 'ASUS', name: 'ROG Strix X870E-E Gaming WiFi', short: 'ROG X870E-E', price: 480, socket: 'AM5', ram: 'DDR5', chipset: 'X870E', color: '#14151a', form: 'ATX' },
  { id: 'board-b760', type: 'board', brand: 'MSI', name: 'PRO B760-P WiFi DDR4', short: 'B760-P DDR4', price: 130, socket: 'LGA1700', ram: 'DDR4', chipset: 'B760', color: '#1c2230', form: 'ATX' },
  { id: 'board-b860', type: 'board', brand: 'ASRock', name: 'B860 Pro RS WiFi', short: 'B860 PRO RS', price: 170, socket: 'LGA1851', ram: 'DDR5', chipset: 'B860', color: '#23262b', form: 'ATX' },
  { id: 'board-z890', type: 'board', brand: 'Gigabyte', name: 'Z890 Aorus Elite WiFi7', short: 'Z890 AORUS', price: 290, socket: 'LGA1851', ram: 'DDR5', chipset: 'Z890', color: '#17191f', form: 'ATX' },

  { id: 'cpu-r5-5600', type: 'cpu', brand: 'AMD', name: 'Ryzen 5 5600', short: 'RYZEN 5 5600', price: 105, socket: 'AM4', cores: 6, threads: 12, watts: 88, ghz: 4.4, igpu: false, perf: 53 },
  { id: 'cpu-r7-5700x', type: 'cpu', brand: 'AMD', name: 'Ryzen 7 5700X', short: 'RYZEN 5700X', price: 140, socket: 'AM4', cores: 8, threads: 16, watts: 76, ghz: 4.6, igpu: false, perf: 55 },
  { id: 'cpu-r5-7600', type: 'cpu', brand: 'AMD', name: 'Ryzen 5 7600', short: 'RYZEN 5 7600', price: 180, socket: 'AM5', cores: 6, threads: 12, watts: 88, ghz: 5.1, igpu: true, perf: 68 },
  { id: 'cpu-r5-9600x', type: 'cpu', brand: 'AMD', name: 'Ryzen 5 9600X', short: 'RYZEN 9600X', price: 200, socket: 'AM5', cores: 6, threads: 12, watts: 88, ghz: 5.4, igpu: true, perf: 74 },
  { id: 'cpu-r7-7800x3d', type: 'cpu', brand: 'AMD', name: 'Ryzen 7 7800X3D', short: 'R7 7800X3D', price: 350, socket: 'AM5', cores: 8, threads: 16, watts: 162, ghz: 5.0, igpu: true, perf: 88 },
  { id: 'cpu-r7-9850x3d', type: 'cpu', brand: 'AMD', name: 'Ryzen 7 9850X3D', short: 'R7 9850X3D', price: 440, socket: 'AM5', cores: 8, threads: 16, watts: 162, ghz: 5.6, igpu: true, perf: 100 },
  { id: 'cpu-r9-9950x3d', type: 'cpu', brand: 'AMD', name: 'Ryzen 9 9950X3D', short: 'R9 9950X3D', price: 620, socket: 'AM5', cores: 16, threads: 32, watts: 200, ghz: 5.7, igpu: true, perf: 98 },
  { id: 'cpu-i5-12400f', type: 'cpu', brand: 'Intel', name: 'Core i5-12400F', short: 'i5-12400F', price: 110, socket: 'LGA1700', cores: 6, threads: 12, watts: 117, ghz: 4.4, igpu: false, perf: 52 },
  { id: 'cpu-i5-14600k', type: 'cpu', brand: 'Intel', name: 'Core i5-14600K', short: 'i5-14600K', price: 200, socket: 'LGA1700', cores: 14, threads: 20, watts: 181, ghz: 5.3, igpu: true, perf: 73 },
  { id: 'cpu-i7-14700k', type: 'cpu', brand: 'Intel', name: 'Core i7-14700K', short: 'i7-14700K', price: 330, socket: 'LGA1700', cores: 20, threads: 28, watts: 253, ghz: 5.6, igpu: true, perf: 78 },
  { id: 'cpu-u5-250k', type: 'cpu', brand: 'Intel', name: 'Core Ultra 5 250K Plus', short: 'ULTRA 5 250K', price: 210, socket: 'LGA1851', cores: 18, threads: 18, watts: 159, ghz: 5.3, igpu: true, perf: 80 },
  { id: 'cpu-u7-270k', type: 'cpu', brand: 'Intel', name: 'Core Ultra 7 270K Plus', short: 'ULTRA 7 270K', price: 330, socket: 'LGA1851', cores: 24, threads: 24, watts: 250, ghz: 5.5, igpu: true, perf: 84 },

  { id: 'cooler-wraith', type: 'cooler', brand: 'AMD', name: 'Wraith Stealth', short: 'WRAITH', price: 15, sockets: ['AM4', 'AM5'], tdp: 90, kind: 'stock' },
  { id: 'cooler-laminar', type: 'cooler', brand: 'Intel', name: 'Laminar RM1', short: 'LAMINAR RM1', price: 15, sockets: ['LGA1700', 'LGA1851'], tdp: 120, kind: 'stock' },
  { id: 'cooler-freezer36', type: 'cooler', brand: 'Arctic', name: 'Freezer 36', short: 'FREEZER 36', price: 30, sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1851'], tdp: 200, kind: 'tower' },
  { id: 'cooler-nhd15', type: 'cooler', brand: 'Noctua', name: 'NH-D15 G2', short: 'NH-D15 G2', price: 150, sockets: ['AM4', 'AM5', 'LGA1700', 'LGA1851'], tdp: 260, kind: 'tower' },

  { id: 'ram-ddr4-8', type: 'ram', brand: 'Kingston', name: 'Fury Beast 8 GB DDR4-3200', short: 'DDR4 8GB', price: 55, ram: 'DDR4', gb: 8, mhz: 3200, form: 'DIMM' },
  { id: 'ram-ddr4-16', type: 'ram', brand: 'Kingston', name: 'Fury Beast 16 GB DDR4-3200', short: 'DDR4 16GB', price: 105, ram: 'DDR4', gb: 16, mhz: 3200, form: 'DIMM' },
  { id: 'ram-ddr5-8', type: 'ram', brand: 'Crucial', name: 'Pro 8 GB DDR5-5600', short: 'DDR5 8GB', price: 100, ram: 'DDR5', gb: 8, mhz: 5600, form: 'DIMM' },
  { id: 'ram-ddr5-16', type: 'ram', brand: 'Corsair', name: 'Vengeance 16 GB DDR5-6000', short: 'DDR5 16GB', price: 200, ram: 'DDR5', gb: 16, mhz: 6000, form: 'DIMM' },
  { id: 'ram-ddr5-32', type: 'ram', brand: 'G.Skill', name: 'Trident Z5 32 GB DDR5-6400', short: 'DDR5 32GB', price: 400, ram: 'DDR5', gb: 32, mhz: 6400, form: 'DIMM' },
  { id: 'ram-sodimm-ddr4-16', type: 'ram', brand: 'Kingston', name: 'Fury Impact 16 GB DDR4-3200 SO-DIMM', short: 'SODIMM DDR4', price: 95, ram: 'DDR4', gb: 16, mhz: 3200, form: 'SO-DIMM' },
  { id: 'ram-sodimm-ddr5-16', type: 'ram', brand: 'Crucial', name: '16 GB DDR5-5600 SO-DIMM', short: 'SODIMM DDR5', price: 180, ram: 'DDR5', gb: 16, mhz: 5600, form: 'SO-DIMM' },

  { id: 'ssd-970', type: 'ssd', brand: 'Samsung', name: '970 EVO Plus 500 GB', short: '970 EVO PLUS', price: 75, gb: 500, gen: 3, form: 'M.2' },
  { id: 'ssd-nv3', type: 'ssd', brand: 'Kingston', name: 'NV3 1 TB', short: 'NV3 1TB', price: 115, gb: 1000, gen: 4, form: 'M.2' },
  { id: 'ssd-990', type: 'ssd', brand: 'Samsung', name: '990 Pro 2 TB', short: '990 PRO 2TB', price: 290, gb: 2000, gen: 4, form: 'M.2' },
  { id: 'ssd-9100', type: 'ssd', brand: 'Samsung', name: '9100 Pro 2 TB', short: '9100 PRO 2TB', price: 420, gb: 2000, gen: 5, form: 'M.2' },
  { id: 'ssd-870', type: 'ssd', brand: 'Samsung', name: '870 EVO 1 TB 2.5" SATA', short: '870 EVO SATA', price: 100, gb: 1000, gen: 0, form: '2.5"' },

  { id: 'gpu-3050', type: 'gpu', brand: 'NVIDIA', name: 'GeForce RTX 3050 6GB', short: 'RTX 3050', price: 190, watts: 70, perf: 11, vram: 6, len: 1.8, thick: 0.3, fans: 1, color: NVIDIA, conn: 'none' },
  { id: 'gpu-5050', type: 'gpu', brand: 'NVIDIA', name: 'GeForce RTX 5050', short: 'RTX 5050', price: 290, watts: 130, perf: 22, vram: 8, len: 1.9, thick: 0.3, fans: 2, color: NVIDIA, conn: '8pin' },
  { id: 'gpu-b580', type: 'gpu', brand: 'Intel', name: 'Arc B580', short: 'ARC B580', price: 330, watts: 190, perf: 24, vram: 12, len: 2.1, thick: 0.32, fans: 2, color: ARC, conn: '8pin' },
  { id: 'gpu-5060', type: 'gpu', brand: 'NVIDIA', name: 'GeForce RTX 5060', short: 'RTX 5060', price: 350, watts: 145, perf: 28, vram: 8, len: 2.0, thick: 0.32, fans: 2, color: NVIDIA, conn: '8pin' },
  { id: 'gpu-9060xt', type: 'gpu', brand: 'AMD', name: 'Radeon RX 9060 XT 16GB', short: 'RX 9060 XT', price: 480, watts: 160, perf: 32, vram: 16, len: 2.0, thick: 0.34, fans: 2, color: RADEON, conn: '8pin' },
  { id: 'gpu-5060ti', type: 'gpu', brand: 'NVIDIA', name: 'GeForce RTX 5060 Ti 16GB', short: 'RTX 5060 Ti', price: 560, watts: 180, perf: 33, vram: 16, len: 2.1, thick: 0.34, fans: 2, color: NVIDIA, conn: '8pin' },
  { id: 'gpu-9070', type: 'gpu', brand: 'AMD', name: 'Radeon RX 9070', short: 'RX 9070', price: 690, watts: 220, perf: 48, vram: 16, len: 2.2, thick: 0.4, fans: 2, color: RADEON, conn: '8pin' },
  { id: 'gpu-5070', type: 'gpu', brand: 'NVIDIA', name: 'GeForce RTX 5070', short: 'RTX 5070', price: 720, watts: 250, perf: 44, vram: 12, len: 2.2, thick: 0.4, fans: 2, color: NVIDIA, conn: '16pin' },
  { id: 'gpu-9070xt', type: 'gpu', brand: 'AMD', name: 'Radeon RX 9070 XT', short: 'RX 9070 XT', price: 800, watts: 304, perf: 54, vram: 16, len: 2.4, thick: 0.45, fans: 3, color: RADEON, conn: '8pin' },
  { id: 'gpu-5070ti', type: 'gpu', brand: 'NVIDIA', name: 'GeForce RTX 5070 Ti', short: 'RTX 5070 Ti', price: 1150, watts: 300, perf: 57, vram: 16, len: 2.4, thick: 0.45, fans: 3, color: NVIDIA, conn: '16pin' },
  { id: 'gpu-5080', type: 'gpu', brand: 'NVIDIA', name: 'GeForce RTX 5080', short: 'RTX 5080', price: 1800, watts: 360, perf: 65, vram: 16, len: 2.5, thick: 0.5, fans: 3, color: NVIDIA, conn: '16pin' },
  { id: 'gpu-5090', type: 'gpu', brand: 'NVIDIA', name: 'GeForce RTX 5090', short: 'RTX 5090', price: 4999, watts: 575, perf: 100, vram: 32, len: 2.6, thick: 0.6, fans: 3, color: NVIDIA, conn: '16pin' },

  { id: 'psu-450', type: 'psu', brand: 'be quiet!', name: 'System Power 10 450 W', short: '450 W', price: 50, watts: 450, rating: 'Bronze', form: 'ATX', conn: ['8pin'] },
  { id: 'psu-650', type: 'psu', brand: 'Corsair', name: 'RM650e 650 W', short: '650 W', price: 90, watts: 650, rating: 'Gold', form: 'ATX', conn: ['8pin', '16pin'] },
  { id: 'psu-750', type: 'psu', brand: 'Seasonic', name: 'Focus GX-750 750 W', short: '750 W', price: 115, watts: 750, rating: 'Gold', form: 'ATX', conn: ['8pin', '16pin'] },
  { id: 'psu-850', type: 'psu', brand: 'Corsair', name: 'RM850x 850 W', short: '850 W', price: 145, watts: 850, rating: 'Gold', form: 'ATX', conn: ['8pin', '16pin'] },
  { id: 'psu-1000', type: 'psu', brand: 'be quiet!', name: 'Straight Power 12 1000 W', short: '1000 W', price: 210, watts: 1000, rating: 'Platinum', form: 'ATX', conn: ['8pin', '16pin'] },
  { id: 'psu-1200', type: 'psu', brand: 'Corsair', name: 'HX1200i 1200 W', short: '1200 W', price: 300, watts: 1200, rating: 'Platinum', form: 'ATX', conn: ['8pin', '16pin'] },
  { id: 'psu-sf750', type: 'psu', brand: 'Corsair', name: 'SF750 SFX 750 W', short: 'SF750 SFX', price: 170, watts: 750, rating: 'Platinum', form: 'SFX', conn: ['8pin', '16pin'] },
];

// ============================================================
// Part description
// ============================================================

// Drive size as text. in: gb – out: '500 GB' | '2 TB'
const sizeText = gb => (gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`);

// Brand + model, the way a part is named in the check texts. in: part – out: string
const fullName = part => `${part.brand} ${part.name}`;

// Texts of the field values that are words; every other value is shown as it is
const VALUE_KEYS = {
  form: { DIMM: 'spec.form.dimm', 'SO-DIMM': 'spec.form.sodimm', mATX: 'spec.form.matx', SFX: 'spec.form.sfx', '2.5"': 'spec.form.sata25' },
  conn: { none: 'spec.conn.none', '8pin': 'spec.conn.8pin', '16pin': 'spec.conn.16pin' },
  kind: { stock: 'spec.kind.stock', tower: 'spec.kind.tower' },
  igpu: { true: 'filter.yes', false: 'filter.no' },
};

// A field value as text in the current language. in: field, value – out: string
const valueText = (field, value) => (VALUE_KEYS[field]?.[value] ? t(VALUE_KEYS[field][value]) : String(value));

// The graphics plugs of a power supply as text. in: psu – out: '8-pin PCIe + 16-pin 12V-2x6'
const plugsText = psu => psu.conn.map(c => valueText('conn', c)).join(' + ');

// One-line spec of a part in the current language; a SATA drive and a card
// without a power socket have a sentence of their own. in: part – out: string
export function partSpec(part) {
  const extra = {
    board: () => ({ form: valueText('form', part.form) }),
    cpu: () => ({
      ghz: part.ghz.toLocaleString(getLang(), { minimumFractionDigits: 1 }),
      igpu: t(part.igpu ? 'spec.igpu.yes' : 'spec.igpu.no'),
    }),
    cooler: () => ({ kind: valueText('kind', part.kind), sockets: part.sockets.join(' / ') }),
    ram: () => ({ form: valueText('form', part.form) }),
    ssd: () => ({ size: sizeText(part.gb), key: part.form === 'M.2' ? 'spec.ssd' : 'spec.ssd.sata' }),
    gpu: () => ({ conn: valueText('conn', part.conn), key: part.conn === 'none' ? 'spec.gpu.noPlug' : 'spec.gpu' }),
    psu: () => ({ form: valueText('form', part.form), plugs: plugsText(part) }),
  }[part.type];
  const { key = 'spec.' + part.type, ...params } = extra();
  return t(key, { ...part, ...params });
}

// ============================================================
// Shop filters
// FILTERS = { [type]: [{ field, labelKey, options: [{ value, labelKey? }] }] }
// An option without a labelKey is shown as String(value).
// ============================================================
const FILTER_FIELDS = {
  board: ['socket', 'ram', 'form'],
  cpu: ['brand', 'socket', 'igpu'],
  cooler: ['kind', 'sockets'],
  ram: ['ram', 'form', 'gb', 'mhz'],
  ssd: ['form', 'gen', 'gb'],
  gpu: ['brand', 'vram', 'conn'],
  psu: ['watts', 'form', 'rating'],
};

// Power supplies are filtered by wattage range: the lowest wattage of each range
const WATT_STEPS = [0, 501, 801, 1001];

// Number fields shown with their unit; the text is the same in both languages
const UNIT_TEXT = {
  'ram.gb': gb => `${gb} GB`,
  'ram.mhz': mhz => `${mhz} MHz`,
  'ssd.gb': sizeText,
  'ssd.gen': gen => (gen ? `PCIe ${gen}.0` : 'SATA'),
  'gpu.vram': gb => `${gb} GB`,
};

// Start of the wattage range a power supply belongs to. in: watts – out: one of WATT_STEPS
const wattStep = watts => WATT_STEPS.findLast(step => watts >= step);

// Values a filter offers: the ones the parts of that type really have, numbers ascending
// (a list field counts every entry, a wattage counts as its range). in: type, field – out: [value]
function filterValues(type, field) {
  const parts = CATALOG.filter(p => p.type === type);
  const values = [...new Set(parts.flatMap(p => (field === 'watts' ? wattStep(p.watts) : p[field])))];
  return typeof values[0] === 'number' ? values.sort((a, b) => a - b) : values;
}

// One filter option; the text of a number with a unit is registered as a message here.
// in: type, field, value – out: { value, labelKey? }
function filterOption(type, field, value) {
  const labelKey = `filter.${type}.${field}.${value}`;
  const unit = UNIT_TEXT[`${type}.${field}`]?.(value);
  if (unit) addMessages({ en: { [labelKey]: unit }, sk: { [labelKey]: unit } });
  if (unit || field === 'watts') return { value, labelKey };
  return VALUE_KEYS[field]?.[value] ? { value, labelKey: VALUE_KEYS[field][value] } : { value };
}

export const FILTERS = Object.fromEntries(Object.entries(FILTER_FIELDS).map(([type, fields]) => [
  type,
  fields.map(field => ({ field, labelKey: 'filter.' + field, options: filterValues(type, field).map(v => filterOption(type, field, v)) })),
]));

// True when a part passes one filter option: its field equals the value, its list field
// (cooler sockets) contains it, or its wattage lies in the range. in: part, field, value – out: bool
export function matchesFilter(part, field, value) {
  if (part.type === 'psu' && field === 'watts') return wattStep(part.watts) === value;
  return [part[field]].flat().includes(value);
}

// ============================================================
// Physical fit – what cannot be put in or plugged in at all
// ============================================================

// A refusal and the values for its text. in: key, params – out: { key, params }
const problem = (key, params) => ({ key, params });

// Per slot type: why the part cannot go in, or null. A rule that needs the board or the
// processor finds no problem while that part is missing. in: part, build – out: { key, params } | null
const FIT_RULES = {
  cpu(cpu, build) {
    const board = build.board?.part;
    return board && cpu.socket !== board.socket ? problem('fit.cpuSocket', { cpu: fullName(cpu), need: cpu.socket, have: board.socket }) : null;
  },
  cooler(cooler, build) {
    const socket = (build.board ?? build.cpu)?.part.socket;
    return socket && !cooler.sockets.includes(socket) ? problem('fit.coolerSocket', { cooler: fullName(cooler), socket }) : null;
  },
  ram(ram, build) {
    const board = build.board?.part;
    if (ram.form !== 'DIMM') return problem('fit.ramForm', { ram: fullName(ram) });
    return board && ram.ram !== board.ram ? problem('fit.ramType', { ram: fullName(ram), type: ram.ram, need: board.ram }) : null;
  },
  ssd: ssd => (ssd.form !== 'M.2' ? problem('fit.ssdForm', { ssd: fullName(ssd) }) : null),
  psu: psu => (psu.form !== 'ATX' ? problem('fit.psuForm', { psu: fullName(psu) }) : null),
};

// Physical fit of a part that is about to be put into a slot.
// in:  part, slot – { id, type }, build – see ctx.getBuild()
// out: { key, params } saying what stops it | null when it fits
export function fitProblem(part, slot, build) {
  return (part.type === slot.type && FIT_RULES[slot.type]?.(part, build)) || null;
}

// Why a power cable cannot be plugged in. Only the graphics cable can fail: the card
// has no power socket, or the power supply has no plug of the card's kind.
// in:  kind – 'main'|'cpu'|'gpu'|'wall', build – see ctx.getBuild()
// out: { key, params } | null when nothing stops it
export function cableProblem(kind, build) {
  const gpu = build.gpu?.part;
  const psu = build.psu?.part;
  if (kind !== 'gpu' || !gpu) return null;
  if (gpu.conn === 'none') return problem('fit.gpuNoSocket', { gpu: fullName(gpu) });
  if (!psu || psu.conn.includes(gpu.conn)) return null;
  return problem('fit.gpuPlug', { psu: fullName(psu), gpu: fullName(gpu), plug: valueText('conn', gpu.conn), have: plugsText(psu) });
}

// ============================================================
// Shared build analysis (used by the check and by the grade)
// ============================================================
const GPU_SLOT_WATTS = 75; // a PCIe x16 slot delivers 75 W, more needs a cable
const BASE_WATTS = 75; // board, memory, drives and fans
const PSU_HEADROOM = 1.3; // 30 % reserve keeps the supply quiet and efficient

// Estimated FPS in new games per perf point: what the processor can prepare,
// and what the graphics card can draw at each resolution
const FPS_PER_PERF = { cpu: 2.2, '1080p': 3, '1440p': 2.1, '4k': 1.2 };
const PLAYABLE_FPS = 60;

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// Power need of a build.
// draw = 75 W + processor W + graphics card W;  need = draw × 1.3, rounded up to 50 W
// in: cpu, gpu – parts or undefined; out: { draw, need } in W
function powerNeed(cpu, gpu) {
  const draw = BASE_WATTS + (cpu?.watts ?? 0) + (gpu?.watts ?? 0);
  return { draw, need: Math.ceil((draw * PSU_HEADROOM) / 50) * 50 };
}

// Memory of all sticks together. in: sticks – build.ram; out: GB
const memoryGb = sticks => sticks.reduce((sum, s) => sum + s.part.gb, 0);

// How the memory sticks sit on the board; a laptop stick or one of the other
// DDR generation is wrong. in: sticks – build.ram, board – part or undefined
// out: { mode: 'none'|'wrong'|'single'|'same'|'slots'|'three'|'dual', gb, where, wrong: [stick] }
function memoryState(sticks, board) {
  const wrong = sticks.filter(s => s.part.form !== 'DIMM' || (board && s.part.ram !== board.ram));
  const gb = memoryGb(sticks);
  const where = sticks.map(s => s.slot).sort().join(' + ');
  const channels = new Set(sticks.map(s => s.slot[0]));
  let mode = 'dual';
  if (!sticks.length) mode = 'none';
  else if (wrong.length) mode = 'wrong';
  else if (sticks.length === 1) mode = 'single';
  else if (sticks.length === 2 && channels.size === 1) mode = 'same';
  else if (sticks.length === 2 && where !== 'A2 + B2') mode = 'slots';
  else if (sticks.length === 3) mode = 'three';
  return { mode, gb, where, wrong };
}

// Estimated FPS in new games: what the card draws at a resolution, capped by
// what the processor prepares. in: cpu, gpu – parts, res – '1080p'|'1440p'|'4k'; out: FPS
const gameFps = (cpu, gpu, res) => Math.min(cpu.perf * FPS_PER_PERF.cpu, gpu.perf * FPS_PER_PERF[res]);

// Build class and the FPS it reaches: the highest resolution where the card
// alone gives 60 FPS, or the resolution a level asks for; the processor caps the result.
// in: cpu, gpu – parts or undefined, res – resolution of the level's goal or undefined
// out: { cls: 'office'|'budget'|'1080p'|'1440p'|'4k', fps } | null without a processor
function buildClass(cpu, gpu, res) {
  if (!cpu) return null;
  if (!gpu) return { cls: 'office', fps: 0 };
  const best = res ?? ['4k', '1440p', '1080p'].find(r => gpu.perf * FPS_PER_PERF[r] >= PLAYABLE_FPS);
  return { cls: best ?? 'budget', fps: Math.round(gameFps(cpu, gpu, best ?? '1080p')) };
}

// Money a build cost: everything that was ordered, unused parts included
// (a build that was not ordered in the shop: the prices of its parts). in: build – out: EUR
function moneySpent(build) {
  const installed = [build.board, build.cpu, build.cooler, ...build.ram, build.ssd, build.gpu, build.psu].filter(Boolean);
  return build.spent || installed.reduce((sum, p) => sum + p.part.price, 0);
}

// Parts that are screwed in. in: build – out: [{ type, screws, screwsNeeded }]
const screwedParts = build => ['board', 'cooler', 'ssd', 'gpu', 'psu'].filter(type => build[type]).map(type => ({ type, ...build[type] }));

// True when the graphics card needs its own cable from the power supply
const needsGpuCable = gpu => Boolean(gpu) && gpu.watts > GPU_SLOT_WATTS;

// ============================================================
// Build check
// in:  build – see ctx.getBuild()
// out: { items: [{ level: 'ok'|'warn'|'error', key, params, slot? }],
//        bad: slot ids with an error, passed: true when the PC starts }
// ============================================================
export function checkBuild(build) {
  const items = [];
  const bad = new Set();
  const add = (level, key, params = {}, slot) => {
    items.push(slot ? { level, key, params, slot } : { level, key, params });
    if (slot && level === 'error') bad.add(slot);
  };
  const board = build.board?.part;
  const cpu = build.cpu?.part;
  const cooler = build.cooler?.part;
  const ssd = build.ssd?.part;
  const gpu = build.gpu?.part;
  const psu = build.psu?.part;

  // --- motherboard and processor ---
  if (!board) add('error', 'check.noBoard');
  if (!cpu) add('error', 'check.noCpu');
  else {
    if (board && cpu.socket !== board.socket) add('error', 'check.cpuSocket', { cpu: fullName(cpu), need: cpu.socket, board: fullName(board), have: board.socket }, 'cpu');
    else if (board) add('ok', 'check.cpuOk', { cpu: fullName(cpu), socket: board.socket });
    if (!build.cpu.locked) add('error', 'check.cpuUnlocked', {}, 'cpu');
  }

  // --- cooler ---
  if (cpu && !cooler) add('error', 'check.noCooler');
  if (cpu && cooler) {
    const params = { cooler: fullName(cooler), cpu: fullName(cpu), tdp: cooler.tdp, watts: cpu.watts, socket: cpu.socket };
    if (!cooler.sockets.includes(cpu.socket)) add('error', 'check.coolerSocket', params, 'cooler');
    else if (cooler.tdp < cpu.watts) add('warn', 'check.coolerWeak', params, 'cooler');
    else add('ok', 'check.coolerOk', params);
    if (!build.cpu.paste) add('warn', 'check.noPaste', {}, 'cpu');
  }

  // --- memory ---
  const mem = memoryState(build.ram, board);
  const memParams = { gb: mem.gb, where: mem.where, channel: mem.where[0], type: board?.ram };
  mem.wrong.forEach(s => {
    const slot = 'ram-' + s.slot.toLowerCase();
    if (s.part.form !== 'DIMM') add('error', 'fit.ramForm', { ram: fullName(s.part) }, slot);
    else add('error', 'check.ramType', { type: s.part.ram, slot: s.slot, need: board.ram }, slot);
  });
  if (mem.mode === 'none') add('error', 'check.noRam');
  else if (mem.mode !== 'wrong') {
    const key = { single: 'check.ramSingle', same: 'check.ramSameChannel', slots: 'check.ramSlots', three: 'check.ramThree', dual: 'check.ramOk' }[mem.mode];
    add(mem.mode === 'dual' ? 'ok' : 'warn', key, memParams);
  }

  // --- graphics ---
  if (gpu) add('ok', 'check.gpuOk', { gpu: fullName(gpu) });
  else if (cpu && !cpu.igpu) add('error', 'check.noGpuNoIgpu', { cpu: fullName(cpu) }, 'cpu');
  else if (cpu) add('warn', 'check.igpu', { cpu: fullName(cpu) });

  // --- storage ---
  const ssdMisfit = ssd && FIT_RULES.ssd(ssd);
  if (!ssd) add('warn', 'check.noSsd');
  else if (ssdMisfit) add('error', ssdMisfit.key, ssdMisfit.params, 'ssd');
  else add('ok', 'check.ssdOk', { ssd: fullName(ssd) });

  // --- power supply: below the draw the PC shuts down, below the need it has no reserve ---
  if (!psu) add('error', 'check.noPsu');
  else {
    const psuMisfit = FIT_RULES.psu(psu);
    if (psuMisfit) add('error', psuMisfit.key, psuMisfit.params, 'psu');
    const power = { ...powerNeed(cpu, gpu), watts: psu.watts };
    if (psu.watts < power.draw) add('error', 'check.psuWeak', power, 'psu');
    else if (psu.watts < power.need) add('warn', 'check.psuTight', power, 'psu');
    else add('ok', 'check.psuOk', power);

    // --- cables and the switch ---
    const before = items.length;
    if (board && !build.cables.main) add('error', 'check.cableMain', {}, 'board');
    if (board && !build.cables.cpu) add('error', 'check.cableCpu', {}, 'board');
    const noPlug = cableProblem('gpu', build);
    if (needsGpuCable(gpu) && !build.cables.gpu && noPlug) add('error', noPlug.key, noPlug.params, 'psu');
    else if (needsGpuCable(gpu) && !build.cables.gpu) add('error', 'check.cableGpu', { gpu: fullName(gpu), watts: gpu.watts }, 'gpu');
    if (!build.cables.wall) add('error', 'check.cableWall', {}, 'psu');
    if (build.psu.switchOn === false) add('error', 'check.switchOff', {}, 'psu');
    if (items.length === before) add('ok', 'check.cablesOk');
  }

  // --- screws ---
  const screwed = screwedParts(build);
  const loose = screwed.filter(p => p.screws < p.screwsNeeded);
  loose.forEach(p => add('warn', 'check.screws.' + p.type, { have: p.screws, need: p.screwsNeeded }, p.type));
  if (screwed.length && !loose.length) add('ok', 'check.screwsOk');

  return { items, bad: [...bad], passed: !items.some(i => i.level === 'error') };
}

// ============================================================
// Build grade – 100 points.
// Free play: nine rows (compatibility, balance, power supply, cooling,
// memory, storage, assembly, value for money, build time).
// A level:   ten rows. Value for money is replaced by the goal (how close
// the PC comes to what the customer asked for) and the budget (money
// left over); compatibility, balance and assembly give fewer points.
// ============================================================
const GRADES = [[95, 'A+'], [88, 'A'], [78, 'B'], [68, 'C'], [58, 'D'], [48, 'E'], [0, 'F']];
const DEAD_PC_MAX = 40; // a PC that does not start cannot get more than an F

// Most points of the rows whose weight depends on the kind of game
const ROW_MAX = {
  free: { compat: 20, balance: 15, assembly: 15 },
  level: { compat: 10, balance: 10, assembly: 10, goal: 25, budget: 5 },
};
const FREE_NEED = { minRamGb: 32, minSsdGb: 1000 }; // amounts that give full points in free play
const GOAL_FLOOR = 0.8; // share of the target FPS where the goal row starts to give points
const SAVED_FULL = 0.05; // share of the budget left over that gives the full budget row
const RES_TEXT = { '1080p': '1080p', '1440p': '1440p', '4k': '4K' };

// One row of the grade table; points are rounded and kept inside 0..max
const row = (key, params, points, max) => ({ key, params, points: Math.round(clamp(points, 0, max)), max });

// Compatibility (20, level 10): −5 for every error of the check
function gradeCompat(check, max) {
  const errors = check.items.filter(i => i.level === 'error').length;
  return row(errors ? 'grade.compat.bad' : 'grade.compat.ok', { errors }, max - 5 * errors, max);
}

// CPU ↔ GPU balance (15, level 10).
// bottleneck = share of the card's 1440p FPS the processor cannot prepare; 40 % loses all points
// overkill   = share of the processor's FPS the card cannot draw even at 1080p;
//              the first 35 % are free, the rest costs up to 60 % of the points
// Without a card: full points, but none on a gaming level. A card on an office level: half.
// in: cpu, gpu – parts or undefined, max – points, goal – of the level or undefined
function gradeBalance(cpu, gpu, max, goal) {
  if (!cpu || (!gpu && !cpu.igpu)) return row('grade.balance.none', {}, 0, max);
  if (!gpu) return goal?.res ? row('grade.balance.noGpu', {}, 0, max) : row('grade.balance.igpu', {}, max, max);
  if (goal && !goal.res) return row('grade.balance.office', { gpu: gpu.name }, max / 2, max);
  const cpuFps = cpu.perf * FPS_PER_PERF.cpu;
  const bottleneck = clamp(1 - cpuFps / (gpu.perf * FPS_PER_PERF['1440p']), 0, 1);
  const overkill = clamp(1 - (gpu.perf * FPS_PER_PERF['1080p']) / cpuFps, 0, 1);
  const keepCpu = 1 - clamp(bottleneck / 0.4, 0, 1);
  const keepGpu = 1 - 0.6 * clamp((overkill - 0.35) / 0.5, 0, 1);
  const params = { cpu: cpu.name, gpu: gpu.name, pct: Math.round(bottleneck * 100) };
  const key = keepCpu < 0.9 ? 'grade.balance.cpu' : keepGpu < 0.9 ? 'grade.balance.gpu' : 'grade.balance.ok';
  return row(key, params, max * Math.min(keepCpu, keepGpu), max);
}

// Wattages of the ATX power supplies on sale, ascending
const PSU_SIZES = CATALOG.filter(p => p.type === 'psu' && p.form === 'ATX').map(p => p.watts).sort((a, b) => a - b);

// PSU sizing (10): weaker than the draw 0, no 30 % reserve 5, the smallest fitting
// ATX unit of the catalog or one size bigger 10, two sizes bigger 7, even bigger 4
function gradePsu(cpu, gpu, psu) {
  if (!psu) return row('grade.psu.none', {}, 0, 10);
  const { draw, need } = powerNeed(cpu, gpu);
  const ideal = PSU_SIZES.find(w => w >= need) ?? PSU_SIZES.at(-1);
  const params = { watts: psu.watts, draw, need, ideal };
  if (psu.watts < draw) return row('grade.psu.weak', params, 0, 10);
  if (psu.watts < need) return row('grade.psu.tight', params, 5, 10);
  const steps = PSU_SIZES.indexOf(psu.watts) - PSU_SIZES.indexOf(ideal);
  return steps <= 1 ? row('grade.psu.ok', params, 10, 10) : row('grade.psu.over', params, steps === 2 ? 7 : 4, 10);
}

// Cooling (10): cooler W / processor W; 1.0 or more is full, 0.5 is zero;
// without thermal paste only 20 % of that
function gradeCooling(build) {
  const cpu = build.cpu?.part;
  const cooler = build.cooler?.part;
  if (!cpu || !cooler || !cooler.sockets.includes(cpu.socket)) return row('grade.cooling.none', {}, 0, 10);
  const points = 10 * clamp((cooler.tdp / cpu.watts - 0.5) / 0.5, 0, 1);
  const params = { tdp: cooler.tdp, watts: cpu.watts };
  if (!build.cpu.paste) return row('grade.cooling.paste', params, points * 0.2, 10);
  return row(cooler.tdp < cpu.watts ? 'grade.cooling.weak' : 'grade.cooling.ok', params, points, 10);
}

// Memory (10): amount – what the job needs 4, half of it 3, a quarter 1 (free play: 32 GB);
// layout – dual channel in A2 + B2 (or four sticks) 6, other dual slots 5, three sticks 3, single channel 1
// in: build, goal – of the level or undefined (then the text does not name a need)
function gradeMemory(build, goal) {
  const mem = memoryState(build.ram, build.board?.part);
  if (mem.mode === 'none' || mem.mode === 'wrong') return row('grade.memory.none', {}, 0, 10);
  const need = (goal ?? FREE_NEED).minRamGb;
  const amount = mem.gb >= need ? 4 : mem.gb >= need / 2 ? 3 : mem.gb >= need / 4 ? 1 : 0;
  const [key, layout] = { dual: ['ok', 6], slots: ['slots', 5], three: ['uneven', 3], same: ['single', 1], single: ['single', 1] }[mem.mode];
  return goal
    ? row(`grade.memory.${key}.need`, { gb: mem.gb, need }, amount + layout, 10)
    : row('grade.memory.' + key, { gb: mem.gb }, amount + layout, 10);
}

// Storage (5): the size the job needs 3 (smaller 2; free play: 1 TB) + PCIe 4.0 or newer 2 (3.0: 1)
// in: ssd – part or undefined, goal – of the level or undefined (then the text does not name a need)
function gradeStorage(ssd, goal) {
  if (!ssd) return row('grade.storage.none', {}, 0, 5);
  const need = (goal ?? FREE_NEED).minSsdGb;
  const points = (ssd.gb >= need ? 3 : 2) + (ssd.gen >= 4 ? 2 : 1);
  const params = { size: sizeText(ssd.gb), gen: ssd.gen };
  return goal ? row('grade.storage.ok.need', { ...params, need: sizeText(need) }, points, 5) : row('grade.storage.ok', params, points, 5);
}

// Assembly quality (15, level 10): 40 % × share of screws that are in + 60 % × share of the other
// steps done (socket lever, paste, 24-pin, CPU cable, GPU cable if needed, mains cable, switch)
function gradeAssembly(build, max) {
  const screwed = screwedParts(build);
  const screws = screwed.reduce((sum, p) => sum + Math.min(p.screws, p.screwsNeeded), 0);
  const screwsNeeded = screwed.reduce((sum, p) => sum + p.screwsNeeded, 0);
  const done = [build.cpu?.locked, build.cpu?.paste, build.cables.main, build.cables.cpu, build.cables.wall, build.psu?.switchOn];
  if (needsGpuCable(build.gpu?.part)) done.push(build.cables.gpu);
  const steps = done.filter(Boolean).length;
  const params = { screws, screwsNeeded, steps, stepsNeeded: done.length };
  const complete = screwsNeeded > 0 && screws === screwsNeeded && steps === done.length;
  const points = (screwsNeeded ? (0.4 * max * screws) / screwsNeeded : 0) + (0.6 * max * steps) / done.length;
  return row(complete ? 'grade.assembly.ok' : 'grade.assembly.bad', params, points, max);
}

// Value for money (10, free play only): gaming PC – 1080p FPS per 1000 EUR, 70 or more is full;
// office PC – processor perf per 1000 EUR, 100 or more is full.
function gradeValue(build) {
  const cpu = build.cpu?.part;
  const gpu = build.gpu?.part;
  const spent = moneySpent(build);
  if (!cpu || !spent || (!gpu && !cpu.igpu)) return row('grade.value.none', {}, 0, 10);
  if (!gpu) return row('grade.value.office', { spent }, (10 * cpu.perf * 1000) / spent / 100, 10);
  const fpk = Math.round((gameFps(cpu, gpu, '1080p') * 1000) / spent);
  return row('grade.value.game', { fpk, spent }, (10 * fpk) / 70, 10);
}

// Share of a level's goal that a processor and a graphics card reach, before the amounts
// asked for: the estimated FPS at the level's resolution against the target FPS; the target
// or more is 1, 80 % of it or less is 0, linear in between. An office level asks for no
// FPS: 1. A gaming level without a card: 0.
// in: cpu, gpu – parts (gpu may be missing), goal – of the level; out: 0..1
function goalPerformance(cpu, gpu, goal) {
  if (!goal.res) return 1;
  if (!gpu) return 0;
  return clamp((Math.round(gameFps(cpu, gpu, goal.res)) / goal.fps - GOAL_FLOOR) / (1 - GOAL_FLOOR), 0, 1);
}

// Goal of a level (25): how close the PC comes to what the customer asked for.
// performance = goalPerformance() of the processor and the card
// amounts     = memory and storage against the amounts asked for, half each, by their share
// points = 25 × performance × amounts; a PC that does not start gets nothing.
// in: build, check – of the build, goal – { res, fps, minRamGb, minSsdGb }
function gradeGoal(build, check, goal) {
  const max = ROW_MAX.level.goal;
  if (!check.passed) return row('grade.goal.dead', {}, 0, max);
  const gpu = build.gpu?.part;
  const ram = memoryGb(build.ram);
  const ssd = build.ssd?.part.gb ?? 0;
  const amounts = (Math.min(1, ram / goal.minRamGb) + Math.min(1, ssd / goal.minSsdGb)) / 2;
  const asked = { ram, ssd: sizeText(ssd), needRam: goal.minRamGb, needSsd: sizeText(goal.minSsdGb) };
  if (!goal.res) return row(amounts === 1 ? 'grade.goal.office.ok' : 'grade.goal.office.short', asked, max * amounts, max);
  if (!gpu) return row('grade.goal.noGpu', { res: RES_TEXT[goal.res] }, 0, max);
  const fps = Math.round(gameFps(build.cpu.part, gpu, goal.res));
  const gpuFps = Math.round(gpu.perf * FPS_PER_PERF[goal.res]);
  const performance = goalPerformance(build.cpu.part, gpu, goal);
  const params = { ...asked, fps, gpuFps, res: RES_TEXT[goal.res], target: goal.fps, floor: Math.round(goal.fps * GOAL_FLOOR) };
  const key = fps < goal.fps ? (fps < gpuFps ? 'cpu' : 'gpu') : amounts < 1 ? 'short' : 'ok';
  return row('grade.goal.' + key, params, max * performance * amounts, max);
}

// Budget of a level (5): one point for every 1 % of the budget that is left over, times the
// share of the goal row that was reached (a cheap PC that cannot do the job saves nothing).
// Money counts everything that was ordered, unused parts included.
// in: build, budget – EUR of the level, goalRow – row of gradeGoal()
function gradeBudget(build, budget, goalRow) {
  const max = ROW_MAX.level.budget;
  const left = budget - moneySpent(build);
  const saved = clamp(left / budget / SAVED_FULL, 0, 1);
  const reached = goalRow.points / goalRow.max;
  const key = reached < 1 ? 'grade.budget.goal' : saved < 1 ? 'grade.budget.tight' : 'grade.budget.ok';
  return row(key, { left, budget, want: Math.ceil(budget * SAVED_FULL) }, max * saved * reached, max);
}

// Build time (5): up to 10 minutes is full, every further 3 minutes started costs a point
function gradeTime(seconds = 0) {
  const late = Math.ceil(Math.max(0, seconds - 600) / 180);
  return row('grade.time', { min: Math.floor(seconds / 60), sec: Math.floor(seconds % 60) }, 5 - late, 5);
}

// Grades a build: the rows, their sum as the score, a letter and a one-line verdict
// naming the build class with its estimated FPS. With a level the score measures how
// good a PC was built for this money and this job, and the verdict names the FPS at
// the resolution the level asks for.
// in:  build – see ctx.getBuild(); level – { budget, goal } from levels.js, or nothing in free play
// out: { score, grade: 'A+'..'F', rows: [{ key, params, points, max }], verdict: { key, params } }
export function gradeBuild(build, level) {
  const check = checkBuild(build);
  const cpu = build.cpu?.part;
  const gpu = build.gpu?.part;
  const goal = level?.goal;
  const max = level ? ROW_MAX.level : ROW_MAX.free;
  const goalRow = level && gradeGoal(build, check, goal);
  const rows = [
    ...(level ? [goalRow, gradeBudget(build, level.budget, goalRow)] : []),
    gradeCompat(check, max.compat),
    gradeBalance(cpu, gpu, max.balance, goal),
    gradePsu(cpu, gpu, build.psu?.part),
    gradeCooling(build),
    gradeMemory(build, goal),
    gradeStorage(build.ssd?.part, goal),
    gradeAssembly(build, max.assembly),
    ...(level ? [] : [gradeValue(build)]),
    gradeTime(build.seconds),
  ];
  const sum = rows.reduce((total, r) => total + r.points, 0);
  const score = check.passed ? sum : Math.min(sum, DEAD_PC_MAX);
  const cls = buildClass(cpu, gpu, goal?.res);
  const verdict = check.passed && cls ? { key: 'grade.verdict.' + cls.cls, params: { fps: cls.fps } } : { key: 'grade.verdict.dead', params: {} };
  return { score, grade: GRADES.find(([min]) => score >= min)[1], rows, verdict };
}

// Most points any build around one processor and one graphics card can get on a level:
// all 100, less what the pair itself loses in the goal, budget and balance rows. The
// best-score search of levels.js skips the pairs that cannot beat a score it already has.
// in: cpu, gpu – parts (gpu: null = integrated graphics), level; out: points
export function gradeLimit(cpu, gpu, level) {
  const max = ROW_MAX.level;
  const goal = Math.round(max.goal * goalPerformance(cpu, gpu, level.goal));
  const budget = Math.round((max.budget * goal) / max.goal);
  const balance = gradeBalance(cpu, gpu, max.balance, level.goal).points;
  return 100 - (max.goal - goal) - (max.budget - budget) - (max.balance - balance);
}
