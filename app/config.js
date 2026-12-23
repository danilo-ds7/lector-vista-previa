// Configuración opcional del Lector.
// API.Bible (cuenta de Danilo, app «Conociendo Lector», plan Starter no comercial): versiones con derechos leídas en vivo.
// La clave va como APIBIBLE_KEY en Netlify (función netlify/functions/apibible.mjs); la página nunca la ve.
// «proxy» = https://<sitio>.netlify.app/api/apibible  ·  Ids comprobados el 21-12-2026 (todas responden 200). Las 4 últimas son en inglés/griego (añadidas 21-12).
// IA (pestaña Preguntar): Claude Haiku 5.5 por defecto, tope de 5 preguntas al día por persona, a través de la función de Netlify netlify/functions/asistente.mjs,
// APAGADA hasta que Danilo cargue ANTHROPIC_API_KEY en Netlify y se ponga aquí la dirección (proxy).
// igual que el chat de DSDATA. La clave ANTHROPIC_API_KEY queda en Netlify. Los embeddings de Análisis usan Gemini (GEMINI_KEY).
window.LECTOR_CONFIG = {
  ia: {
    proxy: "",            // por ejemplo "https://conociendo-ia.netlify.app/api/asistente"
    modelo: "claude-haiku-5-5",
    embeddings: "gemini-embedding-001"
  },
  apibible: {
    proxy: "https://conociendo-descargas.netlify.app/api/apibible",
    biblias: [
      { id: "01c25b8715dbb632-01", n: "Nueva Versión Internacional (NVI)", corto: "NVI", c: "es" },
      { id: "826f63861180e056-01", n: "Nueva Traducción Viviente (NTV)", corto: "NTV", c: "es" },
      { id: "ce11b813f9a27e20-01", n: "Nueva Biblia de las Américas (NBLA)", corto: "NBLA", c: "es" },
      { id: "e1592fe262f26754-01", n: "Nueva Biblia Viva (NBV)", corto: "NBV", c: "es" },
      { id: "b32b9d1b64b4ef29-01", n: "La Biblia en Español Sencillo", corto: "BES", c: "es" },
      { id: "48acedcf8595c754-01", n: "Palabra de Dios para ti", corto: "PDT", c: "es" },
      { id: "482ddd53705278cc-02", n: "Versión Biblia Libre", corto: "VBL", c: "es" },
      { id: "317e03834065a236-01", n: "Berean Standard Bible (inglés)", corto: "BSB", c: "en" },
      { id: "bf8f1c7f3f9045a5-01", n: "JPS Tanakh 1917 (inglés, AT)", corto: "JPS", c: "en", at: true },
      { id: "ec290b5045ff54a5-01", n: "Targum Onkelos, trad. Etheridge (inglés, Pentateuco)", corto: "Onkelos", c: "en", at: true },
      { id: "3aefb10641485092-01", n: "Textus Receptus (griego, NT)", corto: "TR 1550", c: "grc", nt: true }
    ]
  }
};
