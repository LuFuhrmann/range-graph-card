// Card tests for points_attribute header value and auto-decimals.
// HTMLElement is mocked before the card module is imported.
import { test } from "node:test";
import assert from "node:assert/strict";

class FakeClassList {
  constructor(el) { this.el = el; }
  add(...cs) { this.el.className = [...new Set(`${this.el.className} ${cs.join(" ")}`.trim().split(/\s+/).filter(Boolean))].join(" "); }
  toggle(c, force) {
    const has = this.el.className.split(/\s+/).includes(c);
    const on = force == null ? !has : !!force;
    if (on) this.add(c);
    else this.el.className = this.el.className.split(/\s+/).filter((x) => x && x !== c).join(" ");
  }
}

class FakeElement {
  constructor() {
    this.className = "";
    this.hidden = false;
    this.clientWidth = 300;
    this._text = "";
    this._html = "";
    this._kids = new Map();
    this.classList = new FakeClassList(this);
  }
  set textContent(v) { this._text = String(v ?? ""); }
  get textContent() { return this._text; }
  set innerHTML(html) {
    this._html = String(html ?? "");
    this._kids = new Map();
    for (const m of this._html.matchAll(/class="([^"]+)"/g)) {
      for (const c of m[1].split(/\s+/)) {
        if (!this._kids.has(`.${c}`)) this._kids.set(`.${c}`, new FakeElement());
      }
    }
  }
  get innerHTML() { return this._html; }
  querySelector(sel) {
    if (!this._kids.has(sel)) this._kids.set(sel, new FakeElement());
    return this._kids.get(sel);
  }
  addEventListener() {}
}

class FakeHTMLElement {
  attachShadow() {
    this.shadowRoot = new FakeElement();
    return this.shadowRoot;
  }
}

globalThis.HTMLElement = FakeHTMLElement;

const { RangeGraphCard } = await import("../range-graph-card.js");

const NBSP = "\u00a0";
const t1 = Date.now() - 3 * 24 * 3600e3;
const t2 = Date.now() - 1 * 24 * 3600e3;

function hassFor({ language = "en", state = "7", points, unit = "kg" } = {}) {
  return {
    language,
    locale: { language },
    states: {
      "sensor.body_weight": {
        state,
        last_changed: new Date(t2).toISOString(),
        last_updated: new Date(t2).toISOString(),
        attributes: { unit_of_measurement: unit, friendly_name: "Weight", measurements: points },
      },
    },
    callWS: async () => ({}),
  };
}

async function loadedCard(config, hass) {
  const card = new RangeGraphCard();
  card.setConfig(config);
  card.hass = hass;
  for (let i = 0; i < 50; i++) {
    if (card._data && !card._loading) return card;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`card did not load: ${card._error || "timeout"}`);
}

const pointsConfig = {
  entity: "sensor.body_weight",
  points_attribute: "measurements",
  points_time: "zeit",
  points_value: "kg",
  title: "Weight",
};

test("points_attribute header uses the latest attribute point, not state 7", async () => {
  const points = [
    { zeit: new Date(t1).toISOString(), kg: 60.12 },
    { zeit: new Date(t2).toISOString(), kg: 58.78 },
  ];
  const card = await loadedCard(pointsConfig, hassFor({ points, state: "7" }));
  const value = card.shadowRoot.querySelector(".value").textContent;
  assert.equal(value, `58.78${NBSP}kg`);
  assert.notEqual(value, `7${NBSP}kg`, "state count must not be used as the header value");
  assert.equal(card._decimals(0), 2);
});

test("points_attribute header formats the latest point in German", async () => {
  const points = [
    { zeit: new Date(t1).toISOString(), kg: 60.12 },
    { zeit: new Date(t2).toISOString(), kg: 58.78 },
  ];
  const card = await loadedCard(pointsConfig, hassFor({ language: "de", points, state: "7" }));
  assert.equal(card.shadowRoot.querySelector(".value").textContent, `58,78${NBSP}kg`);
});

test("points_attribute auto-decimals ignore the entity state", async () => {
  const points = [
    { zeit: new Date(t1).toISOString(), kg: "60.1" },
    { zeit: new Date(t2).toISOString(), kg: "58.8" },
  ];
  const card = await loadedCard(pointsConfig, hassFor({ points, state: "7.00" }));
  assert.equal(card._decimals(0), 1, "state 7.00 must not raise auto-decimals");
  assert.equal(card.shadowRoot.querySelector(".value").textContent, `58.8${NBSP}kg`);
});

test("without points_attribute the header still uses the entity state", async () => {
  const card = await loadedCard(
    { entity: "sensor.body_weight", title: "Weight" },
    {
      language: "en",
      locale: { language: "en" },
      states: {
        "sensor.body_weight": {
          state: "58.78",
          last_changed: new Date(t2).toISOString(),
          last_updated: new Date(t2).toISOString(),
          attributes: { unit_of_measurement: "kg" },
        },
      },
      callWS: async (msg) => {
        if (msg.type === "history/history_during_period") {
          return { "sensor.body_weight": [{ s: "58.78", lu: t2 / 1000, lc: t2 / 1000 }] };
        }
        return {};
      },
    },
  );
  assert.equal(card.shadowRoot.querySelector(".value").textContent, `58.78${NBSP}kg`);
});
