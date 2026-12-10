/**
 * Home View - Argott Utils
 * Pantalla de inicio compacta: saludo, buscador de herramientas con atajos de teclado y accesos directos agrupados
 * por sección. Las tarjetas se generan desde SIDEBAR_MENU_SCHEMA, así toda herramienta del menú aparece aquí.
 */

/**
 * Descripción y tono de color de cada herramienta (clave = view del menú).
 * Una herramienta del menú sin entrada aquí se muestra igual, con tono por defecto y sin descripción.
 */
const HOME_TOOL_META = {
  "git-diff": { tone: "rose", desc: "Compara dos textos y resalta las diferencias por línea y por palabra." },
  "json-tools": { tone: "amber", desc: "Formatea, minifica, valida y compara estructuras JSON." },
  "jwt-decoder": { tone: "pink", desc: "Decodifica header y payload y revisa la expiración del token." },
  "base64-tool": { tone: "emerald", desc: "Codifica y decodifica texto y archivos, con vista previa." },
  "sql-formatter": { tone: "cyan", desc: "Formatea y minifica SQL: PostgreSQL, MySQL, T-SQL y Oracle." },
  "http-client": { tone: "indigo", desc: "Prueba APIs REST con headers, body JSON y Bearer auth." },
  "code-converter": { tone: "blue", desc: "Convierte entre JSON, Go structs, interfaces TS y SQL." },
  "code-helper": { tone: "emerald", desc: "Cheatsheets de Git, Docker, SQL y Linux listos para copiar." },
  "view-icons": { tone: "amber", desc: "Explora y copia íconos SVG de Heroicons / Tailwind." },
  "pricing": { tone: "blue", desc: "Genera la propuesta comercial y descárgala en PDF." },
  "investment": { tone: "emerald", desc: "Simula una inversión a plazo: rentabilidad neta y valor final." },
  "gmf-calculator": { tone: "rose", desc: "Calcula el 4x1000 y los valores a transferir." }
};

/** Grupos del menú con sus herramientas, enriquecidas con su descripción y tono */
function getHomeToolGroups() {
  const schema = typeof SIDEBAR_MENU_SCHEMA !== "undefined" ? SIDEBAR_MENU_SCHEMA : [];
  return schema
    .filter(node => node.type === "group" && Array.isArray(node.items) && node.items.length > 0)
    .map(group => ({
      label: group.label,
      icon: group.icon,
      tools: group.items.map(item => ({
        ...item,
        group: group.label,
        tone: (HOME_TOOL_META[item.view] || {}).tone || "indigo",
        desc: (HOME_TOOL_META[item.view] || {}).desc || ""
      }))
    }));
}

function getHomeGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Buenos días";
  if (hour < 19) return "Buenas tardes";
  return "Buenas noches";
}

/** Texto sin tildes y en minúsculas, para buscar sin importar acentos */
function normalizeHomeSearch(text) {
  return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function renderDashboardView(container) {
  const appName = typeof APP_NAME !== "undefined" ? APP_NAME : "Argott Utils";
  const groups = getHomeToolGroups();
  const totalTools = groups.reduce((sum, g) => sum + g.tools.length, 0);

  const sectionsHtml = groups.map(group => `
    <section class="home-section" data-home-section>
      <header class="home-section-header">
        <h2><i class="ph ${group.icon}"></i> ${escapeHTML(group.label)}</h2>
        <span class="home-section-count" data-home-count>${group.tools.length}</span>
      </header>
      <div class="home-tools-grid">
        ${group.tools.map(tool => `
          <button type="button" class="home-tool tone-${tool.tone}" data-view="${tool.view}"
            data-search="${escapeHTML(normalizeHomeSearch(`${tool.label} ${tool.desc} ${tool.group}`))}">
            <span class="home-tool-icon"><i class="ph ${tool.icon}"></i></span>
            <span class="home-tool-info">
              <span class="home-tool-name">${escapeHTML(tool.label)}</span>
              ${tool.desc ? `<span class="home-tool-desc">${escapeHTML(tool.desc)}</span>` : ""}
            </span>
            <i class="ph ph-arrow-right home-tool-arrow"></i>
          </button>
        `).join("")}
      </div>
    </section>
  `).join("");

  container.innerHTML = `
    <div class="home-container">

      <div class="home-header">
        <div class="home-header-text">
          <span class="home-eyebrow"><i class="ph ph-sparkle"></i> ${escapeHTML(appName)}</span>
          <h1 class="home-title"><span id="home-greeting">${getHomeGreeting()}</span></h1>
          <p class="home-subtitle">${totalTools} herramientas que se ejecutan en tu navegador, sin instalar nada.</p>
        </div>

        <div class="home-header-actions">
          <label class="home-search" for="home-search-input">
            <i class="ph ph-magnifying-glass"></i>
            <input id="home-search-input" type="search" placeholder="Buscar herramienta..." autocomplete="off" spellcheck="false">
            <kbd title="Atajo para buscar">/</kbd>
          </label>

          <div class="home-clock" title="Fecha y hora actual">
            <i class="ph ph-clock"></i>
            <div>
              <span id="live-dashboard-time" class="home-clock-time">--:--</span>
              <span id="live-dashboard-date" class="home-clock-date">--</span>
            </div>
          </div>
        </div>
      </div>

      <div id="home-sections" class="home-sections">${sectionsHtml}</div>

      <div id="home-empty" class="home-empty" hidden>
        <i class="ph ph-magnifying-glass"></i>
        <p>No hay herramientas que coincidan con "<span id="home-empty-term"></span>".</p>
      </div>

      <p class="home-hint">
        <kbd>/</kbd> o <kbd>Ctrl</kbd> + <kbd>K</kbd> para buscar · <kbd>Enter</kbd> abre el primer resultado · <kbd>Esc</kbd> limpia
      </p>
    </div>
  `;

  setupHomeEvents(container);
}

let dashboardClockInterval = null;
let homeShortcutsBound = false;

function setupHomeEvents(container) {
  // Reloj (se detiene solo cuando la vista ya no está en pantalla)
  if (dashboardClockInterval) {
    clearInterval(dashboardClockInterval);
    dashboardClockInterval = null;
  }

  const updateClock = () => {
    const dateEl = document.getElementById("live-dashboard-date");
    const timeEl = document.getElementById("live-dashboard-time");
    const greetingEl = document.getElementById("home-greeting");
    if (!dateEl || !timeEl) {
      if (dashboardClockInterval) clearInterval(dashboardClockInterval);
      dashboardClockInterval = null;
      return;
    }
    const now = new Date();
    dateEl.textContent = now.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
    timeEl.textContent = now.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", hour12: true });
    if (greetingEl) greetingEl.textContent = getHomeGreeting(now);
  };

  updateClock();
  dashboardClockInterval = setInterval(updateClock, 1000);

  // Navegación desde las tarjetas
  container.querySelectorAll(".home-tool").forEach(card => {
    card.addEventListener("click", () => openHomeTool(card.getAttribute("data-view")));
  });

  // Buscador
  const searchInput = container.querySelector("#home-search-input");
  const emptyEl = container.querySelector("#home-empty");
  const emptyTermEl = container.querySelector("#home-empty-term");

  const filter = () => {
    const term = normalizeHomeSearch(searchInput.value.trim());
    let visibleTotal = 0;

    container.querySelectorAll("[data-home-section]").forEach(section => {
      let visible = 0;
      section.querySelectorAll(".home-tool").forEach(card => {
        const match = !term || card.dataset.search.includes(term);
        card.hidden = !match;
        if (match) visible++;
      });
      section.hidden = visible === 0;
      section.querySelector("[data-home-count]").textContent = visible;
      visibleTotal += visible;
    });

    emptyEl.hidden = visibleTotal > 0;
    emptyTermEl.textContent = searchInput.value.trim();
  };

  searchInput.addEventListener("input", filter);
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const first = container.querySelector(".home-tool:not([hidden])");
      if (first) openHomeTool(first.getAttribute("data-view"));
    } else if (e.key === "Escape") {
      searchInput.value = "";
      filter();
      searchInput.blur();
    }
  });

  // Atajos globales: se registran una sola vez y solo actúan si el buscador del inicio está en pantalla
  if (!homeShortcutsBound) {
    homeShortcutsBound = true;
    document.addEventListener("keydown", (e) => {
      const input = document.getElementById("home-search-input");
      if (!input || document.activeElement === input) return;

      const target = e.target;
      const typing = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      const isSlash = e.key === "/" && !typing;
      const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
      if (isSlash || isCtrlK) {
        e.preventDefault();
        input.focus();
        input.select();
      }
    });
  }
}

function openHomeTool(view) {
  if (view && window.argottApp) {
    window.argottApp.navigateTo(view);
  }
}
