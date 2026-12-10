/**
 * Main Application Orchestrator - Argott SPA
 * Enrutamiento por hash (#/vista): la vista se conserva al recargar, funcionan atrás/adelante del navegador
 * y cada herramienta tiene su propio enlace.
 */

/**
 * Registro de rutas: id de la vista (el mismo `view` del menú) -> función que la renderiza.
 * Para agregar una herramienta: una línea aquí y su entrada en SIDEBAR_MENU_SCHEMA (sidebar.js).
 */
const APP_ROUTES = {
  "dashboard": renderDashboardView,
  "git-diff": renderGitDiffView,
  "json-tools": renderJsonToolsView,
  "jwt-decoder": renderJwtDecoderView,
  "base64-tool": renderBase64ToolView,
  "sql-formatter": renderSqlFormatterView,
  "http-client": renderHttpClientView,
  "code-converter": renderCodeConverterView,
  "code-helper": renderCodeHelperView,
  "view-icons": renderViewIconsView,
  "pricing": renderPricingView,
  "investment": renderInvestmentView,
  "gmf-calculator": renderGmfCalculatorView,
  "settings": renderSettingsView
};

const DEFAULT_ROUTE = "dashboard";

class App {
  constructor() {
    this.loginScreenContainer = document.getElementById("login-screen");
    this.dashboardScreen = document.getElementById("dashboard-screen");
    this.mainContent = document.getElementById("main-content-view");
    this.appMain = document.querySelector(".app-main");
    this.sidebar = null;
    this.navbar = null;
    this.loginComponent = null;

    this.init();
  }

  init() {
    // Restaurar Tema
    this.initTheme();

    // Inicializar componente Navbar
    this.navbar = new Navbar("app-navbar", {
      onLogout: () => this.logout(),
      onToggleTheme: () => this.toggleTheme()
    });
    this.updateThemeIcon();

    // Inicializar componente LoginScreen
    this.loginComponent = new LoginScreen("login-screen", {
      onSuccess: () => this.checkAuth()
    });

    // Actualizar nombre dinámico de la empresa
    this.initBrandName();

    // Atrás / adelante del navegador, enlaces #/vista y cambios manuales de la URL
    window.addEventListener("hashchange", () => this.handleRoute());

    // Verificar sesión al inicio
    this.checkAuth();
  }

  initBrandName() {
    const brandTextEl = document.querySelector(".brand-text");
    const loginTitleEl = document.querySelector(".login-title");
    const name = typeof APP_NAME !== "undefined" ? APP_NAME : "Argott Utils";

    document.title = name;

    if (brandTextEl) brandTextEl.textContent = name;
    if (loginTitleEl) loginTitleEl.textContent = name;
  }

  initTheme() {
    const savedTheme = localStorage.getItem("argott_theme") || "dark";
    document.documentElement.setAttribute("data-theme", savedTheme);
  }

  toggleTheme() {
    const currentTheme = document.documentElement.getAttribute("data-theme") || "dark";
    const newTheme = currentTheme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("argott_theme", newTheme);
    this.updateThemeIcon();
  }

  updateThemeIcon() {
    const theme = document.documentElement.getAttribute("data-theme") || "dark";
    if (this.navbar) {
      this.navbar.updateThemeIcon(theme);
    }
  }

  checkAuth() {
    const isAuth = localStorage.getItem(STORAGE_KEY_AUTH) === "true";

    if (isAuth) {
      if (this.loginScreenContainer) this.loginScreenContainer.classList.remove("active");
      if (this.dashboardScreen) this.dashboardScreen.classList.add("active");

      // Inicializar Sidebar si no existe
      if (!this.sidebar) {
        this.sidebar = new Sidebar((viewName) => this.navigateTo(viewName));
      }

      // Cargar la vista de la URL (o la de inicio si no hay ninguna)
      this.handleRoute();
    } else {
      if (this.dashboardScreen) this.dashboardScreen.classList.remove("active");
      if (this.loginScreenContainer) this.loginScreenContainer.classList.add("active");
      document.title = typeof APP_NAME !== "undefined" ? APP_NAME : "Argott Utils";
    }
  }

  /**
   * Navega a una vista cambiando la URL; el evento hashchange la renderiza.
   * Si ya es la vista actual, la vuelve a renderizar (reinicia su estado, como al hacer clic en el menú).
   */
  navigateTo(viewName) {
    const view = APP_ROUTES[viewName] ? viewName : DEFAULT_ROUTE;
    if (this.getRouteFromHash() === view) {
      this.renderView(view);
    } else {
      window.location.hash = `#/${view}`;
    }
  }

  /** Vista indicada en la URL (#/vista), sin parámetros */
  getRouteFromHash() {
    const raw = window.location.hash.replace(/^#\/?/, "").split(/[?/]/)[0];
    try {
      return decodeURIComponent(raw);
    } catch {
      return "";
    }
  }

  /**
   * Renderiza la vista de la URL. Sin sesión no hace nada (la ruta se conserva para después del login).
   * Una ruta vacía o desconocida se reemplaza por la de inicio sin dejar entrada en el historial.
   */
  handleRoute() {
    if (localStorage.getItem(STORAGE_KEY_AUTH) !== "true") return;

    const view = this.getRouteFromHash();
    if (!APP_ROUTES[view]) {
      // location.replace dispara hashchange, que vuelve a entrar aquí con una ruta válida
      window.location.replace(`#/${DEFAULT_ROUTE}`);
      return;
    }
    this.renderView(view);
  }

  renderView(viewName) {
    if (!this.mainContent) return;

    // Mantener sincronizado el ítem activo del sidebar sin importar desde dónde se navegue
    if (this.sidebar) this.sidebar.setActive(viewName);

    APP_ROUTES[viewName](this.mainContent);

    document.title = `${getViewLabel(viewName)} · ${typeof APP_NAME !== "undefined" ? APP_NAME : "Argott Utils"}`;
    if (this.appMain) this.appMain.scrollTop = 0;
  }

  logout() {
    localStorage.removeItem(STORAGE_KEY_AUTH);
    this.checkAuth();
  }
}

// Arrancar App cuando el DOM esté listo
document.addEventListener("DOMContentLoaded", () => {
  window.argottApp = new App();
});
