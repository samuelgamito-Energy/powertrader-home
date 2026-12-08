(function () {
  "use strict";

  // Factor impuestos aproximado en España: IEE (5,1126963%) + IVA (21%) => 1.051127 * 1.21 ≈ 1.27186
  const TAX_FACTOR = 1.2719;
  const DEFAULT_PRICE = 0.16;

  function formatEur(val) {
    if (val < 0.01 && val > 0) return "< 0,01 €";
    return val.toLocaleString("es-ES", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }) + " €";
  }

  function formatKwh(val) {
    return val.toLocaleString("es-ES", {
      minimumFractionDigits: val < 10 ? 2 : 1,
      maximumFractionDigits: val < 10 ? 2 : 1
    }) + " kWh";
  }

  function initWidget(root) {
    const name = root.dataset.name || "Electrodoméstico";
    const wattsInit = parseFloat(root.dataset.watts || "1000");
    const wattsMin = parseFloat(root.dataset.wattsMin || "10");
    const wattsMax = parseFloat(root.dataset.wattsMax || "5000");
    const hoursInit = parseFloat(root.dataset.hours || "2");
    const daysInit = parseFloat(root.dataset.days || "30");
    const priceInit = parseFloat(root.dataset.price || String(DEFAULT_PRICE));

    let presets = [];
    try {
      if (root.dataset.presets) presets = JSON.parse(root.dataset.presets);
    } catch (e) {
      presets = [];
    }

    const presetsHtml = presets.length
      ? `<div class="pt-calc-presets" role="group" aria-label="Potencias habituales">
          ${presets
            .map(
              (p, i) =>
                `<button type="button" class="pt-preset-btn${i === 0 ? " active" : ""}" data-p-watts="${p.watts}" data-p-hours="${p.horas}">${p.label}</button>`
            )
            .join("")}
        </div>`
      : "";

    root.innerHTML = `
      <div class="pt-calc-header">
        <span class="pt-calc-badge">⚡ Calculadora PowerTrader</span>
        <span style="font-size:0.85rem;color:var(--pt-muted);">${name} · España 2.0TD</span>
      </div>
      ${presetsHtml}
      <div class="pt-calc-grid">
        <div class="pt-field">
          <div class="pt-field-top">
            <label class="pt-field-label" for="pt-watts-num">Potencia del aparato</label>
            <div class="pt-num-wrap">
              <input id="pt-watts-num" class="pt-num-input" type="number" min="1" max="25000" step="10" value="${wattsInit}">
              <span class="pt-num-unit">W</span>
            </div>
          </div>
          <input id="pt-watts-range" class="pt-range" type="range" min="${wattsMin}" max="${wattsMax}" step="10" value="${wattsInit}" aria-label="Potencia en vatios">
        </div>

        <div class="pt-field">
          <div class="pt-field-top">
            <label class="pt-field-label" for="pt-hours-num">Horas de uso al día</label>
            <div class="pt-num-wrap">
              <input id="pt-hours-num" class="pt-num-input" type="number" min="0.05" max="24" step="0.1" value="${hoursInit}">
              <span class="pt-num-unit">h/día</span>
            </div>
          </div>
          <input id="pt-hours-range" class="pt-range" type="range" min="0.1" max="24" step="0.1" value="${hoursInit}" aria-label="Horas de uso al día">
        </div>

        <div class="pt-field">
          <div class="pt-field-top">
            <label class="pt-field-label" for="pt-days-num">Días de uso al mes</label>
            <div class="pt-num-wrap">
              <input id="pt-days-num" class="pt-num-input" type="number" min="1" max="31" step="1" value="${daysInit}">
              <span class="pt-num-unit">días</span>
            </div>
          </div>
          <input id="pt-days-range" class="pt-range" type="range" min="1" max="31" step="1" value="${daysInit}" aria-label="Días al mes">
        </div>

        <div class="pt-field">
          <div class="pt-field-top">
            <label class="pt-field-label" for="pt-price-num">Precio de tu tarifa</label>
            <div class="pt-num-wrap">
              <input id="pt-price-num" class="pt-num-input" type="number" min="0.01" max="1.50" step="0.01" value="${priceInit}">
              <span class="pt-num-unit">€/kWh</span>
            </div>
          </div>
          <input id="pt-price-range" class="pt-range" type="range" min="0.04" max="0.45" step="0.01" value="${priceInit}" aria-label="Precio del kWh">
          <div class="pt-tariff-pills">
            <button type="button" class="pt-tariff-pill" data-price="0.10">Valle P3 (0,10 €)</button>
            <button type="button" class="pt-tariff-pill active" data-price="0.16">Media (0,16 €)</button>
            <button type="button" class="pt-tariff-pill" data-price="0.24">Punta P1 (0,24 €)</button>
          </div>
        </div>
      </div>

      <div class="pt-tax-row">
        <label class="pt-tax-toggle">
          <input type="checkbox" id="pt-tax-check">
          <span>Sumar impuestos estimados (IEE 5,11 % + IVA 21 %)</span>
        </label>
        <span id="pt-kw-equiv">Equivale a ${(wattsInit / 1000).toFixed(2).replace(".", ",")} kW</span>
      </div>

      <div class="pt-results-grid">
        <div class="pt-kpi-card">
          <div class="pt-kpi-period">Por hora</div>
          <div class="pt-kpi-eur" id="pt-out-hour-eur">—</div>
          <div class="pt-kpi-kwh" id="pt-out-hour-kwh">—</div>
        </div>
        <div class="pt-kpi-card">
          <div class="pt-kpi-period">Al día</div>
          <div class="pt-kpi-eur" id="pt-out-day-eur">—</div>
          <div class="pt-kpi-kwh" id="pt-out-day-kwh">—</div>
        </div>
        <div class="pt-kpi-card highlight">
          <div class="pt-kpi-period">Al mes</div>
          <div class="pt-kpi-eur" id="pt-out-month-eur">—</div>
          <div class="pt-kpi-kwh" id="pt-out-month-kwh">—</div>
        </div>
        <div class="pt-kpi-card">
          <div class="pt-kpi-period">Al año</div>
          <div class="pt-kpi-eur" id="pt-out-year-eur">—</div>
          <div class="pt-kpi-kwh" id="pt-out-year-kwh">—</div>
        </div>
      </div>

      <div class="pt-tramos-box">
        <div class="pt-tramos-title">Comparativa mensual según el tramo horario (2.0TD)</div>
        <div class="pt-tramo-row">
          <span>Valle P3 (0,10 €)</span>
          <div class="pt-bar-track"><div class="pt-bar-fill pt-bar-valle" id="pt-bar-valle" style="width:42%"></div></div>
          <strong id="pt-valle-eur" style="text-align:right">—</strong>
        </div>
        <div class="pt-tramo-row">
          <span>Llano P2 (0,16 €)</span>
          <div class="pt-bar-track"><div class="pt-bar-fill pt-bar-llano" id="pt-bar-llano" style="width:67%"></div></div>
          <strong id="pt-llano-eur" style="text-align:right">—</strong>
        </div>
        <div class="pt-tramo-row">
          <span>Punta P1 (0,24 €)</span>
          <div class="pt-bar-track"><div class="pt-bar-fill pt-bar-punta" id="pt-bar-punta" style="width:100%"></div></div>
          <strong id="pt-punta-eur" style="text-align:right">—</strong>
        </div>
      </div>

      <div class="pt-calc-footer-note">
        <span>Cálculo local en tu navegador · Fórmula: (W / 1.000) × horas × €/kWh</span>
        <a href="https://energyflash.powertrader.es/" target="_blank" rel="noopener">Ver precio OMIE / PVPC hoy →</a>
      </div>
    `;

    const wNum = root.querySelector("#pt-watts-num");
    const wRange = root.querySelector("#pt-watts-range");
    const hNum = root.querySelector("#pt-hours-num");
    const hRange = root.querySelector("#pt-hours-range");
    const dNum = root.querySelector("#pt-days-num");
    const dRange = root.querySelector("#pt-days-range");
    const pNum = root.querySelector("#pt-price-num");
    const pRange = root.querySelector("#pt-price-range");
    const taxCheck = root.querySelector("#pt-tax-check");

    function update() {
      const watts = Math.max(0, parseFloat(wNum.value) || 0);
      const hours = Math.max(0, Math.min(24, parseFloat(hNum.value) || 0));
      const days = Math.max(0, Math.min(31, parseFloat(dNum.value) || 0));
      const price = Math.max(0, parseFloat(pNum.value) || 0);
      const mult = taxCheck.checked ? TAX_FACTOR : 1;

      const kw = watts / 1000;
      const kwhDay = kw * hours;
      const kwhMonth = kwhDay * days;
      const kwhYear = kwhMonth * 12;

      root.querySelector("#pt-kw-equiv").textContent =
        "Equivale a " + kw.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " kW";

      root.querySelector("#pt-out-hour-eur").textContent = formatEur(kw * price * mult);
      root.querySelector("#pt-out-hour-kwh").textContent = formatKwh(kw);

      root.querySelector("#pt-out-day-eur").textContent = formatEur(kwhDay * price * mult);
      root.querySelector("#pt-out-day-kwh").textContent = formatKwh(kwhDay);

      root.querySelector("#pt-out-month-eur").textContent = formatEur(kwhMonth * price * mult);
      root.querySelector("#pt-out-month-kwh").textContent = formatKwh(kwhMonth);

      root.querySelector("#pt-out-year-eur").textContent = formatEur(kwhYear * price * mult);
      root.querySelector("#pt-out-year-kwh").textContent =
        kwhYear >= 1000
          ? (kwhYear / 1000).toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " MWh"
          : formatKwh(kwhYear);

      const valle = kwhMonth * 0.10 * mult;
      const llano = kwhMonth * 0.16 * mult;
      const punta = kwhMonth * 0.24 * mult;
      root.querySelector("#pt-valle-eur").textContent = formatEur(valle);
      root.querySelector("#pt-llano-eur").textContent = formatEur(llano);
      root.querySelector("#pt-punta-eur").textContent = formatEur(punta);
    }

    function bindPair(numEl, rangeEl) {
      numEl.addEventListener("input", function () {
        rangeEl.value = numEl.value;
        update();
      });
      rangeEl.addEventListener("input", function () {
        numEl.value = rangeEl.value;
        update();
      });
    }

    bindPair(wNum, wRange);
    bindPair(hNum, hRange);
    bindPair(dNum, dRange);
    bindPair(pNum, pRange);
    taxCheck.addEventListener("change", update);

    root.querySelectorAll(".pt-preset-btn").forEach((btn) => {
      btn.addEventListener("click", function () {
        root.querySelectorAll(".pt-preset-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const pw = btn.dataset.pWatts;
        const ph = btn.dataset.pHours;
        if (pw) {
          wNum.value = pw;
          wRange.value = pw;
        }
        if (ph) {
          hNum.value = ph;
          hRange.value = ph;
        }
        update();
      });
    });

    root.querySelectorAll(".pt-tariff-pill").forEach((pill) => {
      pill.addEventListener("click", function () {
        root.querySelectorAll(".pt-tariff-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        pNum.value = pill.dataset.price;
        pRange.value = pill.dataset.price;
        update();
      });
    });

    update();
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".pt-calc-widget").forEach(initWidget);
  });
})();
