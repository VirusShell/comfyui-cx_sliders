// cxseed.js — CxSeedButtonWidget for cxSeed node
// Two centered buttons: Recall (recycle emoji) and Randomize (dice emoji)

import { app } from "../../scripts/app.js";
import { COLORS, MARGIN, cxLog } from "./cx_utils.js";
import { CxBaseWidget } from "./cx_base_widget.js";

export class CxSeedButtonWidget extends CxBaseWidget {
  static HEIGHT = 26;
  static BTN_SIZE = 22;
  static BTN_GAP = 8;

  _lastSeed = null;
  _hoveredButton = null;

  constructor() {
    super("cx_seed_buttons", 0, { serialize: false });
    // UI-only: excluded from workflow widgets_values. options.serialize only
    // affects the API prompt, not workflow persistence.
    this.serialize = false;
  }

  computeSize(width) {
    return [width, CxSeedButtonWidget.HEIGHT];
  }

  _draw(ctx, node, width, y, height) {
    const btnSize = CxSeedButtonWidget.BTN_SIZE;
    const gap = CxSeedButtonWidget.BTN_GAP;
    const totalW = btnSize * 2 + gap;
    const startX = (width - totalW) / 2;
    const btnY = y + (height - btnSize) / 2;
    const hasLast = this._lastSeed !== null;

    // Recall button
    const recallHover = this._hoveredButton === "recall";
    this._drawBackground(ctx, startX, btnY, btnSize, btnSize,
      recallHover ? COLORS.seed.recallHover : hasLast ? COLORS.seed.recall : COLORS.widget.background, 4);
    this._drawBorder(ctx, startX, btnY, btnSize, btnSize,
      recallHover ? COLORS.seed.recallBorderHover : hasLast ? COLORS.seed.recallBorder : COLORS.widget.borderDim, 4);

    if (!this._isLowQuality()) {
      ctx.fillStyle = hasLast ? "#fff" : "#666";
      ctx.font = "12px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("\u267b\ufe0f", startX + btnSize / 2, btnY + btnSize / 2);
    }

    // Randomize button
    const randX = startX + btnSize + gap;
    const randHover = this._hoveredButton === "randomize";
    this._drawBackground(ctx, randX, btnY, btnSize, btnSize,
      randHover ? COLORS.seed.randomizeHover : COLORS.seed.randomize, 4);
    this._drawBorder(ctx, randX, btnY, btnSize, btnSize,
      randHover ? COLORS.seed.randomizeBorderHover : COLORS.seed.randomizeBorder, 4);

    if (!this._isLowQuality()) {
      ctx.fillStyle = "#fff";
      ctx.font = "12px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("\ud83c\udfb2", randX + btnSize / 2, btnY + btnSize / 2);
    }

    // Tooltip
    if (!this._isLowQuality() && this._hoveredButton) {
      this._drawTooltip(ctx, this._hoveredButton === "recall"
        ? { x: startX, text: hasLast ? "Recall previous seed" : "No seed to recall" }
        : { x: randX, text: "Generate random seed" },
        btnSize, btnY);
    }

    // Hit areas (registered every draw for responsive positioning)
    this._hitAreas.recall = {
      bounds: [startX, btnY, btnSize, btnSize],
      onDown: (event, pos, node) => { this._doRecall(node); return true; },
    };
    this._hitAreas.randomize = {
      bounds: [randX, btnY, btnSize, btnSize],
      onDown: (event, pos, node) => { this._doRandomize(node); return true; },
    };
  }

  _mouse(event, pos, node) {
    if (event.type === "pointermove") {
      let hovered = null;
      if (this._hitAreas.recall && this._inBounds(pos, this._hitAreas.recall.bounds)) hovered = "recall";
      else if (this._hitAreas.randomize && this._inBounds(pos, this._hitAreas.randomize.bounds)) hovered = "randomize";
      if (hovered !== this._hoveredButton) {
        this._hoveredButton = hovered;
        node.setDirtyCanvas(true, false);
      }
      return false;
    }
    return false;
  }

  _drawTooltip(ctx, config, btnSize, btnY) {
    ctx.font = "11px Arial";
    const tw = ctx.measureText(config.text).width;
    const px = 4, py = 2;
    const tx = config.x + btnSize / 2 - tw / 2 - px;
    const ty = btnY - 18;
    ctx.fillStyle = "rgba(0,0,0,0.85)";
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw + px * 2, 16, 3);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(config.text, config.x + btnSize / 2, ty + 8);
  }

  _doRecall(node) {
    if (this._lastSeed === null) return;
    const seedWidget = node.widgets?.find(w => w.name === "seed");
    if (!seedWidget) { cxLog("warn", "cxSeed: seed widget not found"); return; }
    seedWidget.value = this._lastSeed;
    const controlWidget = _findControlWidget(node);
    if (controlWidget) controlWidget.value = "fixed";
    cxLog("debug", `cxSeed: recalled seed ${this._lastSeed}`);
    node.setDirtyCanvas(true, true);
  }

  _doRandomize(node) {
    const seedWidget = node.widgets?.find(w => w.name === "seed");
    if (!seedWidget) { cxLog("warn", "cxSeed: seed widget not found"); return; }
    this._lastSeed = seedWidget.value;
    const maxDigits = node.properties?.max_digits ?? 0;
    const min = node.properties?.min ?? 0;
    const max = _getEffectiveMax(node.properties?.max ?? 0xffffffffffffffff, maxDigits);
    seedWidget.value = _randomSeed(min, max);
    const controlWidget = _findControlWidget(node);
    if (controlWidget) controlWidget.value = "randomize";
    cxLog("debug", `cxSeed: randomized seed to ${seedWidget.value}`);
    node.setDirtyCanvas(true, true);
  }
}

// Module-level helpers
function _findControlWidget(node) {
  const seedWidget = node.widgets?.find(w => w.name === "seed");
  if (!seedWidget) { cxLog("warn", "cxSeed: seed widget not found in _findControlWidget"); return null; }
  if (seedWidget.linkedWidgets?.[0]) return seedWidget.linkedWidgets[0];
  const controlValues = ["fixed", "increment", "decrement", "randomize"];
  return node.widgets?.find(w =>
    w.name === "control_after_generate" ||
    (w.type === "combo" && w.options?.values &&
     controlValues.every(v => w.options.values.includes(v)))
  ) || null;
}

const UINT64_MAX = (1n << 64n) - 1n;
const UINT64_RANGE = 1n << 64n;
const RANDOM_SEED_MAX_ATTEMPTS = 128;

function _toSeedBound(value, fallback) {
  try {
    if (typeof value === "bigint") return value;
    if (typeof value === "string" && value.trim() !== "") {
      return BigInt(value.trim());
    }
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback;
    return BigInt(Math.trunc(n));
  } catch {
    return fallback;
  }
}

function _clampSeedBound(value) {
  if (value < 0n) return 0n;
  // JS Number cannot represent 2^64-1; 0xffffffffffffffff becomes 2^64.
  if (value > UINT64_MAX) return UINT64_MAX;
  return value;
}

function _randomUint64() {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj?.getRandomValues) {
    const buf = new Uint32Array(2);
    cryptoObj.getRandomValues(buf);
    return (BigInt(buf[0]) << 32n) | BigInt(buf[1]);
  }
  cxLog("warn", "cxSeed: crypto unavailable, falling back to Math.random");
  const hi = BigInt(Math.floor(Math.random() * 0x100000000));
  const lo = BigInt(Math.floor(Math.random() * 0x100000000));
  return (hi << 32n) | lo;
}

function _randomSeed(min, max) {
  let minB = _clampSeedBound(_toSeedBound(min, 0n));
  let maxB = _clampSeedBound(_toSeedBound(max, UINT64_MAX));
  if (minB > maxB) return Number(minB);
  const span = maxB - minB + 1n;
  if (span <= 1n) return Number(minB);

  // Safe integer range: uniform via Math.random
  if (span <= BigInt(Number.MAX_SAFE_INTEGER)) {
    const offset = BigInt(Math.floor(Math.random() * Number(span)));
    return Number(minB + offset);
  }

  // Full 64-bit span covers every uint64 value, so one draw is already uniform.
  // Sampling against 2^64-1 made the accept limit 0 and looped forever.
  if (span === UINT64_RANGE) {
    return Number(minB + _randomUint64());
  }

  // Rejection sampling over [0, 2^64). Accept while r < limit so r % span
  // is unbiased. A hard attempt cap keeps a bad bound from hanging the UI.
  const limit = UINT64_RANGE - (UINT64_RANGE % span);
  for (let attempt = 0; attempt < RANDOM_SEED_MAX_ATTEMPTS; attempt++) {
    const r = _randomUint64();
    if (r < limit) return Number(minB + (r % span));
  }
  cxLog("warn", "cxSeed: rejection sampling exhausted, using modulo fallback");
  return Number(minB + (_randomUint64() % span));
}

function _getEffectiveMax(max, maxDigits) {
  if (maxDigits > 0) return Math.min(max, Math.pow(10, maxDigits) - 1);
  return max;
}

// --- Registration ---
app.registerExtension({
  name: "cx.sliders.seed",
  getNodeMenuItems(node) {
    if (node.comfyClass !== "cxSeed") return [];
    const btnWidget = node.widgets?.find(w => w.name === "cx_seed_buttons");
    return [
      null,
      {
        content: "Randomize Seed Now",
        callback: () => {
          if (btnWidget) btnWidget._doRandomize(node);
        },
      },
      {
        content: "Reset to Defaults",
        callback: () => {
          node.properties.min = 0;
          node.properties.max = 0xffffffffffffffff;
          node.properties.max_digits = 0;
          if (btnWidget) {
            btnWidget._lastSeed = null;
            btnWidget._doRandomize(node);
          }
          node.setDirtyCanvas(true, true);
        },
      },
    ];
  },
  async beforeRegisterNodeDef(nodeType, nodeData) {
    if (nodeData.name !== "cxSeed") return;

    const onNodeCreated = nodeType.prototype.onNodeCreated;

    nodeType.prototype.onNodeCreated = function () {
      onNodeCreated?.apply(this, arguments);

      // Set default properties so they appear in the Properties Panel
      this.properties = this.properties || {};
      Object.assign(this.properties, {
        min: this.properties.min ?? 0,
        max: this.properties.max ?? 0xffffffffffffffff,
        max_digits: this.properties.max_digits ?? 0,
      });

      // DO NOT remove or replace the seed/control widgets.
      // Add UI-only button widget after them, before configure restores values.
      try {
        if (!this.widgets?.some((w) => w.name === "cx_seed_buttons")) {
          const btnWidget = new CxSeedButtonWidget();
          this.addCustomWidget(btnWidget);
        }
        this.setSize(this.computeSize());
        this.outputs?.forEach((o) => {
          o.label = o.name.toLowerCase();
        });
        this.setDirtyCanvas(true, true);
        cxLog("debug", "cxSeed button widget created");
      } catch (err) {
        cxLog("error", "cxSeed onNodeCreated:", err);
      }
    };

    // onConfigure — migration from v1.x
    const onConfigure = nodeType.prototype.onConfigure;
    nodeType.prototype.onConfigure = function (info) {
      try {
        onConfigure?.apply(this, arguments);
        // v1.x migration: detect old seedProps in properties
        if (
          info.properties?.seedProps ||
          info.properties?.current !== undefined
        ) {
          const old = info.properties.seedProps || {};
          this.properties.min =
            old.min ?? info.properties.min ?? 0;
          this.properties.max =
            old.max ?? info.properties.max ?? 0xffffffffffffffff;
          this.properties.max_digits =
            old.max_digits ?? info.properties.max_digits ?? 0;
          // Clean up old keys
          delete this.properties.seedProps;
          delete this.properties.current;
          delete this.properties.ver;
          cxLog("debug", "cxSeed: migrated v1.x properties");
        }
        // Ensure output labels are lowercase
        this.outputs?.forEach((o) => {
          o.label = o.name.toLowerCase();
        });
      } catch (err) {
        cxLog("error", "cxSeed onConfigure:", err);
      }
    };

    // onMouseMove — relay hover events to button widget for tooltip display
    // (LiteGraph only dispatches pointermove to widgets during drag)
    nodeType.prototype.onMouseMove = function (e, pos, canvas) {
      const btnWidget = this.widgets?.find(
        (w) => w.name === "cx_seed_buttons"
      );
      if (btnWidget) {
        btnWidget._mouse({ type: "pointermove" }, pos, this);
      }
    };

    // onMouseLeave — clear hover state when mouse exits node
    const onMouseLeave = nodeType.prototype.onMouseLeave;
    nodeType.prototype.onMouseLeave = function (e) {
      onMouseLeave?.apply(this, arguments);
      const btnWidget = this.widgets?.find(
        (w) => w.name === "cx_seed_buttons"
      );
      if (btnWidget && btnWidget._hoveredButton) {
        btnWidget._hoveredButton = null;
        this.setDirtyCanvas(true, false);
      }
    };

    // onPropertyChanged
    nodeType.prototype.onPropertyChanged = function (name, value) {
      if (name === "min" || name === "max" || name === "max_digits") {
        const seedWidget = this.widgets?.find((w) => w.name === "seed");
        if (seedWidget) {
          const min = this.properties.min ?? 0;
          const max = _getEffectiveMax(
            this.properties.max ?? 0xffffffffffffffff,
            this.properties.max_digits ?? 0
          );
          if (seedWidget.value < min) seedWidget.value = min;
          if (seedWidget.value > max) seedWidget.value = max;
        }
        this.setDirtyCanvas(true, true);
      }
    };
  },
});
