/**
 * Investment View - Argott Utils (Financiero)
 * Simulador de inversiones a plazo (CDT y similares): proyecta en vivo la rentabilidad bruta, la retención en la
 * fuente, el GMF, la rentabilidad neta y el valor final con interés compuesto sobre la tasa E.A. (base 360 días).
 * Mismas fórmulas del módulo INVERSIÓN del backend Argott (src/utils/finance.js). No guarda información.
 */

const INVESTMENT_DEFAULTS = {
  tasa: "",
  plazo: "30",
  retefuente: "4",
  aplicaGmf: true
};

function renderInvestmentView(container) {
  container.innerHTML = `
    <div class="finance-view-container">

      <div class="panel-box">
        <div class="panel-header" style="margin-bottom: 0;">
          <div>
            <h2 class="panel-title" style="font-size: 1.25rem;">
              <i class="ph ph-trend-up" style="color: var(--accent-primary);"></i> Inversión
            </h2>
            <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 0.2rem;">
              Simula una inversión a plazo y proyecta su rentabilidad neta y valor final (interés compuesto sobre la tasa E.A., base 360 días). Los datos no se guardan.
            </p>
          </div>
        </div>
      </div>

      <div class="finance-grid">

        <!-- Parámetros -->
        <div class="panel-box finance-form-box">
          <span class="finance-section-title"><i class="ph ph-sliders-horizontal"></i> Parámetros de la inversión</span>

          <div class="finance-form-grid">
            <label class="converter-select-group finance-span-2">
              <span class="converter-label">Valor a invertir *</span>
              <div class="finance-money-input">
                <span>$</span>
                <input id="inv-valor" class="form-control" type="text" inputmode="numeric" placeholder="Ej: 10.000.000" autocomplete="off">
              </div>
            </label>

            <label class="converter-select-group">
              <span class="converter-label">Tasa E.A. (%) *</span>
              <input id="inv-tasa" class="form-control" type="number" min="0" max="1000" step="0.01" placeholder="0.00" value="${INVESTMENT_DEFAULTS.tasa}">
            </label>

            <label class="converter-select-group">
              <span class="converter-label">Plazo (días) *</span>
              <input id="inv-plazo" class="form-control" type="number" min="1" max="3650" step="1" placeholder="30" value="${INVESTMENT_DEFAULTS.plazo}">
            </label>

            <label class="converter-select-group">
              <span class="converter-label">Retención en la fuente (%)</span>
              <input id="inv-retefuente" class="form-control" type="number" min="0" max="100" step="0.01" placeholder="4.00" value="${INVESTMENT_DEFAULTS.retefuente}">
            </label>

            <label class="converter-select-group">
              <span class="converter-label">Fecha de inicio</span>
              <input id="inv-fecha" class="form-control" type="date" value="${financeToday()}">
            </label>

            <label class="diff-checkbox-label finance-span-2 finance-check">
              <input type="checkbox" id="inv-gmf"${INVESTMENT_DEFAULTS.aplicaGmf ? " checked" : ""}>
              <span>Aplica GMF (${FINANCE_GMF_POR_MIL} x 1000) sobre la rentabilidad bruta</span>
            </label>
          </div>

          <div id="inv-errors" class="finance-errors" hidden></div>

          <div class="finance-actions">
            <button id="btn-inv-clear" class="btn-secondary" type="button">
              <i class="ph ph-eraser"></i> Limpiar
            </button>
          </div>
        </div>

        <!-- Resultados -->
        <div class="panel-box finance-results-box">
          <span class="finance-section-title"><i class="ph ph-chart-line-up"></i> Resultados proyectados</span>

          <div class="finance-result-list">
            <div class="finance-result-row">
              <span>Fecha de vencimiento</span>
              <strong id="inv-res-fechafin">—</strong>
            </div>
            <div class="finance-result-row tone-emerald">
              <span>Rentabilidad bruta</span>
              <strong id="inv-res-bruta">$ 0</strong>
            </div>
            <div class="finance-result-row tone-rose">
              <span>Retención en la fuente <em id="inv-res-rete-pct"></em></span>
              <strong id="inv-res-rete">$ 0</strong>
            </div>
            <div class="finance-result-row tone-blue">
              <span>Subtotal rentabilidad</span>
              <strong id="inv-res-subtotal">$ 0</strong>
            </div>
            <div class="finance-result-row tone-amber">
              <span>Deducción GMF (${FINANCE_GMF_POR_MIL} x 1000)</span>
              <strong id="inv-res-gmf">$ 0</strong>
            </div>
            <div class="finance-result-row tone-emerald strong">
              <span>Rentabilidad neta</span>
              <strong id="inv-res-neta">$ 0</strong>
            </div>
          </div>

          <div class="finance-highlight">
            <div>
              <span class="finance-highlight-label">Valor final estimado (inversión + rentabilidad neta)</span>
              <strong id="inv-res-final" class="finance-highlight-value">$ 0</strong>
              <span class="finance-highlight-note">Tasa neta E.A.: <b id="inv-res-tasaneta">0,00 %</b></span>
            </div>
            <button id="btn-inv-copy" class="finance-copy-btn" type="button" title="Copiar valor final">
              <i class="ph ph-copy"></i>
            </button>
          </div>
        </div>

      </div>
    </div>
  `;

  const $ = (id) => container.querySelector(`#${id}`);
  const inputs = {
    valor: $("inv-valor"),
    tasa: $("inv-tasa"),
    plazo: $("inv-plazo"),
    retefuente: $("inv-retefuente"),
    fecha: $("inv-fecha"),
    gmf: $("inv-gmf")
  };
  const errorsEl = $("inv-errors");
  let lastFinal = 0;

  const readParams = () => ({
    valor: readMoneyInput(inputs.valor),
    tasa: readDecimalInput(inputs.tasa),
    plazo: readDecimalInput(inputs.plazo),
    retefuente: readDecimalInput(inputs.retefuente),
    fecha: inputs.fecha.value,
    aplicaGmf: inputs.gmf.checked
  });

  // Mismos límites que valida el backend
  const validate = (p) => {
    const errors = [];
    if (p.valor > FINANCE_VALOR_MAXIMO) errors.push("El valor a invertir supera el máximo permitido.");
    if (Number.isFinite(p.tasa) && (p.tasa < 0 || p.tasa > 1000)) errors.push("La tasa E.A. debe estar entre 0 y 1000 %.");
    if (Number.isFinite(p.plazo) && (!Number.isInteger(p.plazo) || p.plazo < 1 || p.plazo > 3650)) errors.push("El plazo debe ser un número entero de días entre 1 y 3650.");
    if (Number.isFinite(p.retefuente) && (p.retefuente < 0 || p.retefuente > 100)) errors.push("La retención en la fuente debe estar entre 0 y 100 %.");
    return errors;
  };

  const setText = (id, text) => { $(id).textContent = text; };

  const render = () => {
    const p = readParams();
    const errors = validate(p);
    errorsEl.hidden = errors.length === 0;
    errorsEl.innerHTML = errors.map(e => `<span><i class="ph ph-warning-circle"></i> ${escapeHTML(e)}</span>`).join("");

    const ready = errors.length === 0 && p.valor > 0 && Number.isFinite(p.tasa) && Number.isFinite(p.plazo);
    const c = ready
      ? calcularInversion(p.valor, p.tasa, p.plazo, Number.isFinite(p.retefuente) ? p.retefuente : 0, p.aplicaGmf)
      : calcularInversion(0, 0, 0, 0, false);

    const fechaFin = errors.length === 0 && Number.isFinite(p.plazo) ? financeAddDays(p.fecha, p.plazo) : null;
    setText("inv-res-fechafin", fechaFin ? financeLongDate(fechaFin) : "—");
    setText("inv-res-bruta", formatCOP(c.rentabilidadBruta));
    setText("inv-res-rete-pct", Number.isFinite(p.retefuente) ? `(${formatPercent(p.retefuente)})` : "");
    setText("inv-res-rete", c.valorRetefuente > 0 ? `− ${formatCOP(c.valorRetefuente)}` : formatCOP(0));
    setText("inv-res-subtotal", formatCOP(c.subtotalRentabilidad));
    setText("inv-res-gmf", c.valorGmf > 0 ? `− ${formatCOP(c.valorGmf)}` : formatCOP(0));
    setText("inv-res-neta", formatCOP(c.rentabilidadNeta));
    setText("inv-res-final", formatCOP(ready ? c.valorFinal : 0));
    setText("inv-res-tasaneta", formatPercent(c.tasaNeta));
    lastFinal = ready ? c.valorFinal : 0;
  };

  bindMoneyInput(inputs.valor, render);
  [inputs.tasa, inputs.plazo, inputs.retefuente, inputs.fecha].forEach(input => input.addEventListener("input", render));
  inputs.gmf.addEventListener("change", render);

  $("btn-inv-clear").addEventListener("click", () => {
    inputs.valor.value = "";
    inputs.tasa.value = INVESTMENT_DEFAULTS.tasa;
    inputs.plazo.value = INVESTMENT_DEFAULTS.plazo;
    inputs.retefuente.value = INVESTMENT_DEFAULTS.retefuente;
    inputs.fecha.value = financeToday();
    inputs.gmf.checked = INVESTMENT_DEFAULTS.aplicaGmf;
    render();
    inputs.valor.focus();
  });

  $("btn-inv-copy").addEventListener("click", () => copyFinanceValue(lastFinal));

  render();
}
