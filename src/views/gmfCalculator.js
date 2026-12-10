/**
 * GMF Calculator View - Argott Utils (Financiero)
 * Calcula en vivo el gravamen a los movimientos financieros (4 x 1000) de un monto y los valores para transferencias.
 * Mismas fórmulas del procedimiento Calculadora GMF del backend Argott (src/utils/finance.js). No guarda información.
 */

function renderGmfCalculatorView(container) {
  container.innerHTML = `
    <div class="finance-view-container">

      <div class="panel-box">
        <div class="panel-header" style="margin-bottom: 0;">
          <div>
            <h2 class="panel-title" style="font-size: 1.25rem;">
              <i class="ph ph-calculator" style="color: var(--accent-primary);"></i> Calculadora GMF (4x1000)
            </h2>
            <p style="font-size: 0.82rem; color: var(--text-muted); margin-top: 0.2rem;">
              Calcula el gravamen a los movimientos financieros y los valores finales para transferencias. Los datos no se guardan.
            </p>
          </div>
        </div>
      </div>

      <div class="finance-grid">

        <!-- Entrada -->
        <div class="panel-box finance-form-box">
          <span class="finance-section-title"><i class="ph ph-currency-circle-dollar"></i> Datos del movimiento</span>

          <div class="finance-form-grid">
            <label class="converter-select-group finance-span-2">
              <span class="converter-label">Valor base *</span>
              <div class="finance-money-input large">
                <span>$</span>
                <input id="gmf-monto" class="form-control" type="text" inputmode="numeric" placeholder="Ej: 1.000.000" autocomplete="off">
              </div>
            </label>

            <label class="converter-select-group">
              <span class="converter-label">Gravamen (por mil)</span>
              <input id="gmf-porcentaje" class="form-control" type="number" min="0" max="100" step="0.01" value="${FINANCE_GMF_POR_MIL}">
            </label>
          </div>

          <div id="gmf-errors" class="finance-errors" hidden></div>

          <div class="finance-formulas">
            <span class="finance-section-title"><i class="ph ph-function"></i> Cómo se calcula</span>
            <ul>
              <li><b>GMF</b> = valor × gravamen / 1000</li>
              <li><b>Valor total</b> = valor − GMF: lo que llega si el GMF se descuenta del monto.</li>
              <li><b>Valor a transferir</b> = valor + GMF: lo que sale de la cuenta para entregar el valor completo.</li>
              <li><b>Valor a transferir (app)</b> = valor / (1 + gravamen / 1000): el monto que, sumado su GMF, agota exactamente el valor base.</li>
            </ul>
          </div>

          <div class="finance-actions">
            <button id="btn-gmf-clear" class="btn-secondary" type="button">
              <i class="ph ph-eraser"></i> Limpiar
            </button>
          </div>
        </div>

        <!-- Resultados -->
        <div class="panel-box finance-results-box">
          <span class="finance-section-title"><i class="ph ph-receipt"></i> Resultados</span>

          <div class="finance-cards">
            ${[
              { key: "valorGmf", tone: "rose", label: "Valor GMF calculado" },
              { key: "valorTotal", tone: "neutral", label: "Valor total (valor − GMF)" },
              { key: "totalTransferencia", tone: "blue", label: "Valor a transferir (valor + GMF)" },
              { key: "valorTransferirApp", tone: "emerald", label: "Valor a transferir (app)", note: "Cálculo proporcional" }
            ].map(card => `
              <div class="finance-card tone-${card.tone}">
                <div>
                  <span class="finance-card-label">${card.label}</span>
                  <strong class="finance-card-value" data-gmf-result="${card.key}">$ 0</strong>
                  ${card.note ? `<span class="finance-card-note">${card.note}</span>` : ""}
                </div>
                <button class="finance-copy-btn" type="button" data-gmf-copy="${card.key}" title="Copiar valor">
                  <i class="ph ph-copy"></i>
                </button>
              </div>
            `).join("")}
          </div>
        </div>

      </div>
    </div>
  `;

  const montoInput = container.querySelector("#gmf-monto");
  const porcentajeInput = container.querySelector("#gmf-porcentaje");
  const errorsEl = container.querySelector("#gmf-errors");
  let lastResult = calcularGmf(0);

  const render = () => {
    const monto = readMoneyInput(montoInput);
    const porcentaje = readDecimalInput(porcentajeInput);

    // Mismos límites que valida el backend
    const errors = [];
    if (monto > FINANCE_VALOR_MAXIMO) errors.push("El valor base supera el máximo permitido.");
    if (Number.isFinite(porcentaje) && (porcentaje < 0 || porcentaje > 100)) errors.push("El gravamen debe estar entre 0 y 100 por mil.");
    errorsEl.hidden = errors.length === 0;
    errorsEl.innerHTML = errors.map(e => `<span><i class="ph ph-warning-circle"></i> ${escapeHTML(e)}</span>`).join("");

    const tasa = Number.isFinite(porcentaje) ? porcentaje : FINANCE_GMF_POR_MIL;
    lastResult = errors.length === 0 ? calcularGmf(monto, tasa) : calcularGmf(0);

    container.querySelectorAll("[data-gmf-result]").forEach(el => {
      el.textContent = formatCOP(lastResult[el.dataset.gmfResult]);
    });
  };

  bindMoneyInput(montoInput, render);
  porcentajeInput.addEventListener("input", render);

  container.querySelectorAll("[data-gmf-copy]").forEach(btn => {
    btn.addEventListener("click", () => copyFinanceValue(lastResult[btn.dataset.gmfCopy]));
  });

  container.querySelector("#btn-gmf-clear").addEventListener("click", () => {
    montoInput.value = "";
    porcentajeInput.value = FINANCE_GMF_POR_MIL;
    render();
    montoInput.focus();
  });

  render();
  montoInput.focus();
}
