// The ring demo. Odds are made up; mod tiers and values are real (rings, game data 3.30).
(function () {
  "use strict";

  const TARGET = "Life";
  const TARGET_TIER = 2; // T2 or better
  const SAFE_ROLLS = 3; // the target cannot land on the first three rolls
  const LAST_ROLL = 8; // and always lands by the eighth
  const HIT_CHANCE = 0.3;
  const LOG_ROWS = 8;

  // Each "#" in text takes a value from the matching [min, max] range.
  const POOL = [
    {
      group: "Life", kind: "prefix", text: "+# to maximum Life",
      tiers: [
        { tier: 1, ranges: [[100, 114]] },
        { tier: 2, ranges: [[85, 99]] },
        { tier: 3, ranges: [[70, 84]] },
        { tier: 4, ranges: [[55, 69]] },
        { tier: 5, ranges: [[40, 54]] },
        { tier: 6, ranges: [[25, 39]] },
        { tier: 7, ranges: [[10, 24]] },
      ],
    },
    {
      group: "Mana", kind: "prefix", text: "+# to maximum Mana",
      tiers: [
        { tier: 2, ranges: [[69, 73]] },
        { tier: 5, ranges: [[55, 59]] },
        { tier: 7, ranges: [[45, 49]] },
      ],
    },
    {
      group: "Fire Damage to Attacks", kind: "prefix", text: "Adds # to # Fire Damage to Attacks",
      tiers: [
        { tier: 3, ranges: [[13, 18], [27, 31]] },
        { tier: 4, ranges: [[11, 15], [23, 27]] },
      ],
    },
    {
      group: "Lightning Damage to Attacks", kind: "prefix", text: "Adds # to # Lightning Damage to Attacks",
      tiers: [{ tier: 4, ranges: [[1, 4], [40, 43]] }],
    },
    {
      group: "Fire Resistance", kind: "suffix", text: "+#% to Fire Resistance",
      tiers: [
        { tier: 3, ranges: [[36, 41]] },
        { tier: 5, ranges: [[24, 29]] },
      ],
    },
    {
      group: "Cold Resistance", kind: "suffix", text: "+#% to Cold Resistance",
      tiers: [
        { tier: 2, ranges: [[42, 45]] },
        { tier: 4, ranges: [[30, 35]] },
      ],
    },
    {
      group: "Strength", kind: "suffix", text: "+# to Strength",
      tiers: [
        { tier: 3, ranges: [[38, 42]] },
        { tier: 5, ranges: [[28, 32]] },
      ],
    },
    {
      group: "Dexterity", kind: "suffix", text: "+# to Dexterity",
      tiers: [
        { tier: 2, ranges: [[43, 50]] },
        { tier: 6, ranges: [[23, 27]] },
      ],
    },
  ];

  const isTarget = (group, tier) => group === TARGET && tier <= TARGET_TIER;

  // sinceUnlock: rolls already made since the start or the last unlock (0 for the first one).
  function roll(sinceUnlock, random = Math.random) {
    const number = sinceUnlock + 1;
    const hit = number >= LAST_ROLL || (number > SAFE_ROLLS && random() < HIT_CHANCE);
    const pick = (list) => list[Math.floor(random() * list.length)];

    const pickTwo = (kind) => {
      const rest = POOL.filter((mod) => mod.kind === kind);
      const chosen = [];
      if (hit && kind === "prefix") {
        chosen.push(...rest.splice(rest.findIndex((mod) => mod.group === TARGET), 1));
      }
      while (chosen.length < 2) {
        chosen.push(...rest.splice(Math.floor(random() * rest.length), 1));
      }
      return chosen.sort((a, b) => POOL.indexOf(a) - POOL.indexOf(b));
    };

    const mods = [...pickTwo("prefix"), ...pickTwo("suffix")].map((mod) => {
      const { tier, ranges } = pick(
        mod.tiers.filter((t) => mod.group !== TARGET || isTarget(mod.group, t.tier) === hit)
      );
      let i = 0;
      const text = mod.text.replace(/#/g, () => {
        const [min, max] = ranges[i++];
        return String(min + Math.floor(random() * (max - min + 1)));
      });
      return { group: mod.group, kind: mod.kind, tier, text };
    });

    return { mods, hit };
  }

  function start(demo) {
    const modsEl = demo.querySelector("#mods");
    const logEl = demo.querySelector("#log");
    const statusEl = demo.querySelector("#status");
    const rollBtn = demo.querySelector("#roll");
    const unlockBtn = demo.querySelector("#unlock");

    let total = 0;
    let sinceUnlock = 0;

    function element(tag, className, text) {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text) el.textContent = text;
      return el;
    }

    function modLine(mod) {
      const line = element("li", isTarget(mod.group, mod.tier) ? "hit" : "");
      for (const part of mod.text.split(/([+\d%]+)/)) {
        if (part) line.append(/\d/.test(part) ? element("span", "num", part) : part);
      }
      return line;
    }

    function showMods(mods) {
      modsEl.replaceChildren(...mods.map(modLine));
    }

    function addRow(className, ...cells) {
      const row = element("li", className);
      row.append(...cells);
      logEl.append(row);
      while (logEl.children.length > LOG_ROWS) logEl.firstElementChild.remove();
    }

    function onRoll() {
      const state = demo.dataset.state;
      if (state === "blocked") return;
      if (state === "stopped") {
        demo.dataset.state = "blocked";
        addRow("blocked", element("span", "", "click blocked"));
        statusEl.textContent = "Click blocked";
        return;
      }

      const { mods, hit } = roll(sinceUnlock);
      total += 1;
      sinceUnlock += 1;

      const life = mods.find((mod) => mod.group === TARGET);
      const result = life ? `Life T${life.tier}` : "no Life";
      const cells = [element("span", "n", String(total)), element("span", "", result)];
      if (hit) cells.push(element("span", "", "stop"));

      modsEl.classList.add("fresh");
      showMods(mods);
      addRow(hit ? "stop" : "", ...cells);
      statusEl.textContent = `Roll ${total}. ${result}.${hit ? " Stopped." : ""}`;
      demo.dataset.state = hit ? "stopped" : "rolling";
    }

    function onUnlock() {
      sinceUnlock = 0;
      demo.dataset.state = "rolling";
      statusEl.textContent = "";
      rollBtn.focus({ preventScroll: true }); // the Unlock button is about to disappear
    }

    // A held Enter repeats clicks; one press must stay one roll. Space only fires on release.
    demo.addEventListener("keydown", (event) => {
      if (event.repeat && event.key === "Enter") event.preventDefault();
    });
    rollBtn.addEventListener("click", onRoll);
    unlockBtn.addEventListener("click", onUnlock);

    showMods([
      { group: "Life", tier: 6, text: "+31 to maximum Life" },
      { group: "Mana", tier: 7, text: "+47 to maximum Mana" },
      { group: "Cold Resistance", tier: 4, text: "+33% to Cold Resistance" },
      { group: "Dexterity", tier: 6, text: "+24 to Dexterity" },
    ]);
    logEl.replaceChildren();
    demo.dataset.state = "idle";
    demo.classList.remove("still");
  }

  if (typeof document !== "undefined") {
    const demo = document.getElementById("demo");
    if (demo) start(demo);
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { POOL, roll };
  }
})();
