# 🛠️ Argott Utils

**Argott Utils** suite de herramientas de desarrollo web en formato **Single Page Application (SPA)**. Diseñada en Vanilla JavaScript, HTML5 y CSS3, proporciona a los desarrolladores una colección de utilidades esenciales para simplificar el flujo de trabajo diario sin necesidad de depender de servicios externos o servidores backend.

---

## 🛠️ Tecnologías Utilizadas

- **Frontend Core**: HTML5 Semántico, Vanilla JavaScript (ES6+) cargado con `<script>` clásicos (sin bundler ni build).
- **Estilos**: Vanilla CSS con variables CSS nativas, efectos de *Glassmorphism*, diseño responsive y soporte para temas.
- **Iconografía**: [Phosphor Icons](https://phosphoricons.com/).
- **Modales y Alertas**: [SweetAlert2](https://sweetalert2.github.io/).
- **Seguridad**: Web Crypto API (Hashing SHA-256 para PIN de acceso).
- **Almacenamiento**: LocalStorage (sesión, tema, estado del menú y preferencias de las vistas).
- **Exportación PDF** (vista Pricing): [html2canvas](https://html2canvas.hertzen.com/) + [jsPDF](https://github.com/parallax/jsPDF), cargados bajo demanda.

---

## 📁 Estructura del Proyecto

```text
argott-utils/
├── assets/
│   ├── css/
│   │   ├── components.css  # Estilos de componentes UI reusables
│   │   ├── layout.css      # Estructura del Layout (Sidebar, Navbar, Contenedores)
│   │   ├── main.css        # Variables globales, temas y estilos base
│   │   └── views.css       # Estilos específicos de cada vista/herramienta
│   └── images/             # Logotipo y recursos visuales
├── src/
│   ├── components/         # Componentes UI (LoginScreen, Navbar, Sidebar)
│   ├── config/             # Constantes globales y logo embebido de la propuesta (proposalLogo.js)
│   ├── utils/              # Helper utilities (Alertas, Criptografía)
│   ├── views/              # Lógica de renderizado de cada módulo de la SPA
│   └── main.js             # Orquestador principal de la aplicación SPA
└── index.html              # Punto de entrada principal HTML
```

---

## 🚀 Uso

No requiere instalación ni servidor.
1. Clona el repositorio:
   ```bash
   git clone https://github.com/dannyargoty88/argott-utils.git
   ```
2. Abre el archivo `index.html` en tu navegador preferido (también funciona servido desde cualquier servidor estático).

> Los íconos, SweetAlert2, las fuentes y las librerías de PDF se cargan desde CDN, por lo que se necesita conexión a internet.

---

## 🔒 Autenticación por Defecto

La aplicación incluye una pantalla de bloqueo mediante PIN. El PIN ingresado se compara contra un hash SHA-256 definido en `src/config/constants.js` (`PIN_HASH_TARGET`) y, si coincide, la sesión queda marcada en `localStorage`.

> ⚠️ **Es un bloqueo de interfaz, no un mecanismo de seguridad.** Todo ocurre en el navegador: la marca de sesión puede establecerse manualmente desde la consola y un PIN corto se obtiene fácilmente por fuerza bruta a partir de su hash. Úsalo solo para evitar accesos casuales y no protejas con él información sensible.

Para cambiar el PIN, genera su hash SHA-256 y reemplaza `PIN_HASH_TARGET`. Por ejemplo, desde la consola del navegador:

```js
hashSHA256("tu-nuevo-pin").then(console.log);
```
