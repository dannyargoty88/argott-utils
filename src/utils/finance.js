/**
 * Finance Utils - Argott Utils
 * Fórmulas del módulo Financiero (portadas del módulo INVERSIÓN del backend Argott en Go) y helpers de formato.
 * Solo calculan: no guardan nada en ningún almacenamiento.
 */

const FINANCE_GMF_POR_MIL = 4;      // Gravamen a los movimientos financieros (4 x 1000)
const FINANCE_DIAS_BASE = 360;      // Base de días del año para la tasa efectiva anual
const FINANCE_VALOR_MAXIMO = 9999999999999;

/**
 * Redondeo a N decimales (equivalente a math.Round del backend)
 */
function financeRound(value, decimals = 0) {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Proyección de una inversión (interés compuesto sobre la tasa efectiva anual, base 360 días):
 *   rentabilidad bruta = valor × ((1 + tasa/100)^(plazo/360) − 1)
 *   retención          = bruta × %retención / 100
 *   subtotal           = bruta − retención
 *   GMF (si aplica)    = bruta × 4 / 1000
 *   rentabilidad neta  = subtotal − GMF
 *   valor final        = valor + neta
 * Cada valor se redondea a pesos enteros.
 */
function calcularInversion(valor, tasaEA, plazoDias, porcentajeRetefuente, aplicaGmf) {
  valor = financeRound(valor, 0);
  tasaEA = financeRound(tasaEA, 4);
  porcentajeRetefuente = financeRound(porcentajeRetefuente, 2);

  let bruta = 0;
  if (valor > 0 && tasaEA > 0 && plazoDias > 0) {
    bruta = valor * (Math.pow(1 + tasaEA / 100, plazoDias / FINANCE_DIAS_BASE) - 1);
  }
  bruta = financeRound(bruta, 0);
  const retencion = financeRound(bruta * porcentajeRetefuente / 100, 0);
  const subtotal = financeRound(bruta - retencion, 0);
  const gmf = aplicaGmf ? financeRound(bruta * FINANCE_GMF_POR_MIL / 1000, 0) : 0;
  const neta = financeRound(subtotal - gmf, 0);
  const valorFinal = financeRound(valor + neta, 0);

  return {
    rentabilidadBruta: bruta,
    valorRetefuente: retencion,
    subtotalRentabilidad: subtotal,
    valorGmf: gmf,
    rentabilidadNeta: neta,
    valorFinal,
    tasaNeta: calcularTasaNeta(valor, valorFinal, plazoDias)
  };
}

/**
 * Tasa efectiva anual neta (%): la que convierte el valor invertido en el valor final en el plazo (base 360)
 */
function calcularTasaNeta(valor, valorFinal, plazoDias) {
  if (valor <= 0 || plazoDias <= 0 || valorFinal <= 0) return 0;
  return financeRound((Math.pow(valorFinal / valor, FINANCE_DIAS_BASE / plazoDias) - 1) * 100, 4);
}

/**
 * Valores del gravamen para un monto y un porcentaje por mil (redondeados a pesos enteros):
 *   GMF                    = monto × porcentaje / 1000
 *   valor total            = monto − GMF        (lo que llega si el GMF se descuenta del monto)
 *   total a transferir     = monto + GMF        (lo que sale de la cuenta para entregar el monto completo)
 *   valor a transferir app = monto / (1 + porcentaje/1000)  (monto que, sumado su GMF, agota el monto base)
 */
function calcularGmf(monto, porcentaje = FINANCE_GMF_POR_MIL) {
  monto = financeRound(monto, 0);
  porcentaje = financeRound(porcentaje, 2);
  if (!(monto > 0)) {
    return { valorGmf: 0, valorTotal: 0, totalTransferencia: 0, valorTransferirApp: 0 };
  }
  const gmf = financeRound(monto * porcentaje / 1000, 0);
  return {
    valorGmf: gmf,
    valorTotal: financeRound(monto - gmf, 0),
    totalTransferencia: financeRound(monto + gmf, 0),
    valorTransferirApp: financeRound(monto / (1 + porcentaje / 1000), 0)
  };
}

/* ==========================================================================
   Formato y entradas
   ========================================================================== */

const FINANCE_COP_FORMAT = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0, maximumFractionDigits: 0 });
const FINANCE_NUMBER_FORMAT = new Intl.NumberFormat("es-CO");

function formatCOP(value) {
  return FINANCE_COP_FORMAT.format(Number.isFinite(value) ? value : 0);
}

function formatPercent(value, decimals = 2) {
  return `${(Number.isFinite(value) ? value : 0).toLocaleString("es-CO", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })} %`;
}

/** Fecha AAAA-MM-DD de hoy en la zona del navegador */
function financeToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

/** Suma días a una fecha AAAA-MM-DD (en UTC, sin efectos de horario de verano). Retorna null si es inválida. */
function financeAddDays(isoDate, days) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || "");
  if (!match) return null;
  const date = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

/** Fecha larga en español (ej: 9 de enero de 2027) de un Date en UTC */
function financeLongDate(date) {
  return date.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Lee el valor entero (pesos) de un campo de dinero con separadores de miles */
function readMoneyInput(input) {
  const digits = input.value.replace(/\D/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

/**
 * Campo de dinero: acepta solo dígitos (máx. 13) y los muestra con separadores de miles (es-CO)
 */
function bindMoneyInput(input, onChange) {
  input.addEventListener("input", () => {
    const digits = input.value.replace(/\D/g, "").slice(0, 13);
    input.value = digits ? FINANCE_NUMBER_FORMAT.format(parseInt(digits, 10)) : "";
    if (onChange) onChange();
  });
}

/** Lee un número decimal de un input (acepta coma o punto); NaN si está vacío o es inválido */
function readDecimalInput(input) {
  const raw = input.value.trim().replace(",", ".");
  return raw === "" ? NaN : Number(raw);
}

/**
 * Copia el valor (solo dígitos) de un resultado al portapapeles
 */
function copyFinanceValue(value) {
  const text = String(Math.round(value || 0));
  if (!navigator.clipboard) {
    ArgottAlert.toast("El portapapeles no está disponible", "error");
    return;
  }
  navigator.clipboard.writeText(text)
    .then(() => ArgottAlert.toast(`Valor copiado: ${text}`))
    .catch(() => ArgottAlert.toast("No se pudo copiar el valor", "error"));
}
