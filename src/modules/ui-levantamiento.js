// ============================================================================
// ui-levantamiento.js — encapsulado en IIFE (sin exponer todo a window; ver export list abajo)
// ============================================================================
// VISTA_LEVANTAMIENTO_TAB se declara fuera del IIFE (con `var`) porque
// archivo-estado-app.js le hace reasignación directa -- ver nota igual en
// ui-tabla-calculadora.js sobre por qué esto es necesario.
var VISTA_LEVANTAMIENTO_TAB = "detallado";
// Notas de zona — un comentario de campo asociado a una zona/nivel entera
// (no a una fila puntual, que ya tiene su propio campo Nota). Se guarda
// CON el proyecto (mismo patrón que GRUPOS_CUANTIFICACION/PLANOS). Kevin,
// 10/09/2026: "poder colocar una nota a una zona... Cuarto Eléctrico Nivel
// 1... Tiene estructura de cielo instalada".
var NOTAS_ZONA = {};

(function () {
const DIAMETROS_COMUNES = [
  { label: '1/4"', v: 0.25 }, { label: '1/2"', v: 0.5 }, { label: '5/8"', v: 0.625 }, { label: '3/4"', v: 0.75 },
  { label: '7/8"', v: 0.875 }, { label: '1"', v: 1 }, { label: '1 1/4"', v: 1.25 }, { label: '1 1/2"', v: 1.5 },
  { label: '2"', v: 2 }, { label: '2 1/2"', v: 2.5 }, { label: '3"', v: 3 }, { label: '4"', v: 4 },
  { label: '6"', v: 6 }, { label: '8"', v: 8 },
];
const DIAMETROS_COMUNES_REDUCIDO = DIAMETROS_COMUNES.filter(d => d.v !== 0.625 && d.v !== 0.875);
function levDiametrosParaTipo(L) {
  return ["Cables Sueltos", "Cables en Paso Repenetrable"].includes(L) ? DIAMETROS_COMUNES : DIAMETROS_COMUNES_REDUCIDO;
}
const ANULAR_COMUNES = [
  { label: '0"', v: 0 }, { label: '1/4"', v: 0.25 }, { label: '1/2"', v: 0.5 }, { label: '3/4"', v: 0.75 }, { label: '1"', v: 1 },
];
const ESPESOR_AISLAMIENTO_COMUNES = [
  { label: '1/2"', v: 0.5 }, { label: '3/4"', v: 0.75 }, { label: '1"', v: 1 }, { label: '1 1/2"', v: 1.5 }, { label: '2"', v: 2 },
];
function levEsAislado(L) { return /aislad/i.test(L || ""); }
function levUsaOcupacion(L) { return ["Bandeja de Cables", "Pasante Múltiple"].includes(L); }
function levUsaSelectorMultiple(L) { return ["Bandeja de Cables", "Pasante Múltiple", "Vacío"].includes(L); }

const CAJA_PRESETS = {
  "10x10x5": [10, 10, 5],
  "10x5x5": [10, 5, 5],
};
function aplicarPresetCaja(preset) {
  LEV.cajaPreset = preset;
  if (preset === "custom") return;
  const [a, b, h] = CAJA_PRESETS[preset];
  const factor = LEV.dimUnidad === "in" ? (1 / 2.54) : 1;
  const round2 = (v) => Math.round(v * factor * 100) / 100;
  LEV.dimA = round2(a); LEV.dimB = round2(b); LEV.profCaja = round2(h);
}
function levOcultaAnular(L) { return ["Pasante Múltiple", "Vacío", "Caja Electromecánica UL"].includes(L); }
function levPermiteVacioRedondo(L) { return L === "Vacío"; }
function levUsaDiametroLibre(L) { return ["Ducto Redondo", "Ducto Redondo Aislado"].includes(L); }
function levUsaDiametroCable(L) { return L === "Cables en Paso Repenetrable"; }
const UMBRAL_CAJA_PUTTY_CM2 = 444.1775;
function levAreaCajaActualCm2() {
  const factor = LEV.dimUnidad === "in" ? 2.54 : 1;
  const a = parseFloat(LEV.dimA) * factor, b = parseFloat(LEV.dimB) * factor, h = parseFloat(LEV.profCaja) * factor;
  if (isNaN(a) || isNaN(b) || isNaN(h)) return null;
  return a * b + 2 * a * h + 2 * b * h;
}
const TIPOS_LEVANTAMIENTO = OPTS_L;
const TIPO_LABEL_CORTO = {
  "Tubería Metal": "Tubería metal",
  "Tubería Metal Aislado": "Metal aislada",
  "Tubería Cobre Aislado HVAC": "Cobre HVAC aislado",
  "Tubería EMT": "EMT",
  "Tubería Combustible (PVC, CPVC, PEX, PP-R)": "Tubería combustible",
  "Tubería Combustible Aislada (PVC, CPVC, PEX, PP-R)": "Tubería combustible aislada",
  "Bandeja de Cables": "Bandeja de cables",
  "Cable Armado": "Cable armado",
  "Cables en Paso Repenetrable": "Paso repenetrable",
  "Cables Sueltos": "Cables sueltos",
  "Caja Electromecánica UL": "Caja electromec.",
  "Ducto Rectangular": "Ducto rectangular",
  "Ducto Rectangular Aislado": "Ducto rect. aislado",
  "Ducto Redondo": "Ducto redondo",
  "Ducto Redondo Aislado": "Ducto red. aislado",
  "Pasante Múltiple": "Pasante múltiple",
  "Vacío": "Vacío",
  "Viga W": "Viga I/W",
  "Viga Canal": "Viga canal",
  "Viga Tubo Rectangular": "Viga tubo rect.",
  "Viga Angular": "Viga angular",
  "Viga Concreto": "Viga concreto",
  "Viga Tensor Redondo": "Viga tensor red.",
};

function abrirVisorFotosFila(id, tipo) {
  const row = tipo === "junta" ? ROWS_J.find(r => r._id === id) : ROWS.find(r => r._id === id);
  const fotos = row && row.fotos ? row.fotos : [];
  if (!fotos.length) return;

  const overlay = document.createElement("div");
  overlay.className = "instr-modal-overlay open";
  overlay.id = "lev-fotos-lightbox";
  overlay.innerHTML = `
    <div class="instr-modal lev-fotos-lightbox-box">
      <div class="instr-modal-header">
        <span>${fotos.length > 1 ? `Fotos (${fotos.length})` : "Foto"}</span>
        <button type="button" id="lev-fotos-lightbox-cerrar" aria-label="Cerrar"><svg class="icon"><use href="#i-close"/></svg></button>
      </div>
      <div class="instr-modal-content lev-fotos-lightbox-content">
        ${fotos.map(f => `<img src="${f}" class="lev-fotos-lightbox-img" alt="Foto de la línea">`).join("")}
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  document.body.classList.add("modal-open");
  const cerrar = () => { overlay.remove(); document.body.classList.remove("modal-open"); };
  document.getElementById("lev-fotos-lightbox-cerrar").addEventListener("click", cerrar);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) cerrar(); });
}

let LEV_MODE = "penetrantes"; // "penetrantes" | "juntas"

function comprimirFotoFile(file, maxAncho = 1200, calidad = 0.78) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer el archivo de foto."));
    reader.onload = () => {
      img.onerror = () => reject(new Error("No se pudo decodificar la imagen."));
      img.onload = () => {
        const escala = Math.min(1, maxAncho / img.width);
        const w = Math.round(img.width * escala);
        const h = Math.round(img.height * escala);
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", calidad));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function fotoSectionHtml(prefijo, fotosArray) {
  const fotos = fotosArray || [];
  return `
      <div class="lev-section">
        <label>Fotos <span class="lev-hint-sticky">· opcional, evidencia de esta línea</span></label>
        ${fotos.length ? `
          <div class="lev-foto-grid">
            ${fotos.map((f, i) => `
              <div class="lev-foto-item">
                <img src="${f}" alt="Foto ${i + 1}">
                <button type="button" class="lev-foto-item-quitar" data-${prefijo}-foto-quitar-idx="${i}" aria-label="Quitar esta foto">×</button>
              </div>
            `).join("")}
          </div>
        ` : ""}
        <label class="lev-foto-btn" for="${prefijo}-foto-input">
          <svg class="icon"><use href="#i-camera"/></svg>${fotos.length ? "Agregar otra foto" : "Agregar foto"}
        </label>
        <input type="file" accept="image/*" capture="environment" id="${prefijo}-foto-input" class="lev-foto-input-oculto">
      </div>
  `;
}

function buscarPinDeFila(filaId, filaTipo) {
  if (filaId == null || typeof PLANOS === "undefined") return null;
  for (const plano of PLANOS) {
    const pin = (plano.pines || []).find(p => p.filaId === filaId && p.filaTipo === filaTipo);
    if (pin) return { plano, pin };
  }
  return null;
}

function pinSectionHtml(prefijo, filaId, filaTipo, pinPendiente) {
  const existente = filaId != null ? buscarPinDeFila(filaId, filaTipo) : null;
  let cuerpo;
  if (existente) {
    cuerpo = `
      <div class="lev-pin-estado">
        <span>📍 Ubicada en <strong>${escapeHtml(existente.plano.nombre)}</strong></span>
        <span class="lev-pin-botones">
          <button type="button" class="lev-foto-item-quitar-texto" id="${prefijo}-btn-plano-pin-modificar">Modificar</button>
          <button type="button" class="lev-foto-item-quitar-texto" id="${prefijo}-btn-plano-pin-quitar">Quitar</button>
        </span>
      </div>`;
  } else if (pinPendiente) {
    cuerpo = `
      <div class="lev-pin-estado">
        <span>📍 Ubicación guardada en <strong>${escapeHtml(pinPendiente.planoNombre)}</strong> · se vincula al guardar</span>
        <button type="button" class="lev-foto-item-quitar-texto" id="${prefijo}-btn-plano-pin-quitar">Quitar</button>
      </div>`;
  } else {
    cuerpo = `<button type="button" id="${prefijo}-btn-plano-pin" class="lev-foto-btn">📍 Vincular punto en plano</button>`;
  }
  return `
      <div class="lev-section">
        <label>Ubicación en plano <span class="lev-hint-sticky">· opcional</span></label>
        ${cuerpo}
      </div>
  `;
}

const LEV = {
  zona: "", nivel: "",
  tipo: null,
  diametro: "", dimA: "", dimB: "", profCaja: "", dimUnidad: "cm", vacioModo: "dim", diametroLibre: "",
  espesorAislamiento: "", espesorAislamientoOtro: false,
  ocupacion: "",
  anular: 0.5, anularOtro: false,
  barrera: "Pared", material: "Panel de Yeso", fRating: "-", membrana: false,
  cantidad: 1, nota: "", puttySize: 7, puttyInst: "Fuera", puttyPlast: false, materialMultiple: "Pasta FS ONE MAX",
  cajaPreset: "10x10x5",
  fotos: [],
  pinPendiente: null,
  editandoId: null,
  familia: null,
};

const ANCHOS_JUNTA_PRESET = [
  { v: 0, label: "0\"" }, { v: 0.25, label: "1/4\"" }, { v: 0.5, label: "1/2\"" },
  { v: 0.625, label: "5/8\"" }, { v: 1, label: "1\"" }, { v: 2, label: "2\"" },
  { v: 4, label: "4\"" }, { v: 6, label: "6\"" }, { v: 8, label: "8\"" },
];
function anchoJuntaComoPreset(anchoPulgadas) {
  if (anchoPulgadas === "" || anchoPulgadas === null || anchoPulgadas === undefined || isNaN(anchoPulgadas)) {
    return { ancho: "", anchoEsOtro: false };
  }
  const val = Math.round(n(anchoPulgadas) * 1000) / 1000;
  const match = ANCHOS_JUNTA_PRESET.find(a => Math.abs(a.v - val) < 0.001);
  return match ? { ancho: String(match.v), anchoEsOtro: false } : { ancho: String(val), anchoEsOtro: true };
}

const LEV_J = {
  zona: "", nivel: "",
  junta: null, tipo: null, barreras: null, posicion: null,
  pePosicion: null,
  posicionPI: "Superior e Inferior",
  lados: "Ambos lados",
  producto: null,
  dimUnidad: "cm", longitud: "", ancho: "", anchoEsOtro: false, anchoLana: "", anchoLanaManual: false,
  espesorPared: "", espesorParedManual: false,
  cantidad: 1, calcularLana: true, nota: "",
  fotos: [],
  pinPendiente: null,
  editandoId: null,
  _filaRespaldo: null,
};

function levUsaDimAB(L) {
  return camposRequeridos(L).F;
}

// ---------------------------------------------------------------------------
// Selector de tipo de penetrante agrupado por familias (13 botones). El dato que
// se guarda sigue siendo el tipo COMPLETO (ej. "Ducto Redondo Aislado"): las
// familias, el aislamiento, la forma y el subtipo de viga son solo la forma de
// elegirlo en pantalla. Por eso el cálculo, los PDF y los proyectos viejos no cambian.
const LEV_FAMILIAS = [
  { id: "tub_metal", label: "Tubería Metal", nombre: "Tubería metal", tipos: ["Tubería Metal", "Tubería Metal Aislado"], aislable: true },
  { id: "cobre", label: "Cobre Aislado", nombre: "Cobre HVAC aislado", tipos: ["Tubería Cobre Aislado HVAC"] },
  { id: "emt", label: "EMT", nombre: "EMT", tipos: ["Tubería EMT"] },
  { id: "comb", label: "Tubería Combustible", nombre: "Combustible (PVC)", tipos: ["Tubería Combustible (PVC, CPVC, PEX, PP-R)", "Tubería Combustible Aislada (PVC, CPVC, PEX, PP-R)"], aislable: true },
  { id: "bandeja", label: "Bandeja de Cables", nombre: "Bandeja de cables", tipos: ["Bandeja de Cables"] },
  { id: "cable_armado", label: "Cable Armado", nombre: "Cable armado", tipos: ["Cable Armado"] },
  { id: "paso", label: "Paso Repenetrable", nombre: "Paso repenetrable", tipos: ["Cables en Paso Repenetrable"] },
  { id: "sueltos", label: "Cables Sueltos", nombre: "Cables sueltos", tipos: ["Cables Sueltos"] },
  { id: "caja", label: "Caja Electromec.", nombre: "Caja electromec.", tipos: ["Caja Electromecánica UL"] },
  { id: "ducto", label: "Ducto", nombre: "Ducto", tipos: ["Ducto Rectangular", "Ducto Rectangular Aislado", "Ducto Redondo", "Ducto Redondo Aislado"], ducto: true },
  { id: "pasante", label: "Pasante Múltiple", nombre: "Pasante múltiple", tipos: ["Pasante Múltiple"] },
  { id: "vacio", label: "Vacío", nombre: "Vacío", tipos: ["Vacío"] },
  { id: "viga", label: "Viga", nombre: "Viga", viga: true,
    tipos: ["Viga W", "Viga Canal", "Viga Angular", "Viga Tubo Rectangular", "Viga Concreto", "Viga Tensor Redondo"] },
];
const LEV_VIGA_SUBTIPOS = [
  { tipo: "Viga Concreto", label: "Concreto" }, { tipo: "Viga W", label: "I / W" }, { tipo: "Viga Canal", label: "Canal" },
  { tipo: "Viga Angular", label: "Angular" }, { tipo: "Viga Tubo Rectangular", label: "Tubo rectangular" },
  { tipo: "Viga Tensor Redondo", label: "Tensor redondo" },
];
function levFamiliaDeTipo(L) {
  const f = LEV_FAMILIAS.find(x => x.tipos.includes(L));
  return f ? f.id : null;
}
function levTipoDucto(redondo, aislado) {
  if (redondo) return aislado ? "Ducto Redondo Aislado" : "Ducto Redondo";
  return aislado ? "Ducto Rectangular Aislado" : "Ducto Rectangular";
}
// Reinicia los datos del formulario al elegir un tipo (misma lógica de siempre).
function levResetPorTipo(valor) {
  LEV.tipo = valor;
  LEV.diametro = ""; LEV.dimA = ""; LEV.dimB = ""; LEV.profCaja = ""; LEV.vacioModo = "dim"; LEV.diametroLibre = "";
  LEV.espesorAislamiento = ""; LEV.espesorAislamientoOtro = false; LEV.ocupacion = ""; LEV.materialMultiple = "Pasta FS ONE MAX";
  LEV.anularOtro = false;
  LEV.anular = valor === "Bandeja de Cables" ? 0 : 0.5;
  LEV.puttyPlast = false;
  // F Rating: "-" por defecto; en cajas electromecánicas sí cuenta, así que parte en 1 Hora.
  LEV.fRating = (valor === "Caja Electromecánica UL") ? (LEV.fRating === "-" ? "1 Hora" : LEV.fRating) : "-";
  if (valor === "Caja Electromecánica UL") {
    LEV.barrera = "Pared"; LEV.material = "Panel de Yeso"; LEV.membrana = true;
    aplicarPresetCaja("10x10x5");
  }
}
function levSeccionTipoHTML() {
  const fam = LEV.familia ? LEV_FAMILIAS.find(f => f.id === LEV.familia) : null;
  const sub = (titulo, chips) => `<div class="lev-section"><label>${titulo}</label><div class="lev-chip-grid lev-chip-grid-2">${chips}</div></div>`;
  // La lista de tipos siempre queda visible (el botón elegido se resalta).
  let html = `<div class="lev-section"><label>Penetrante</label><div class="lev-chip-grid lev-chip-grid-compacto">${LEV_FAMILIAS.map(f => levChip("familia", f.id, f.label, LEV.familia === f.id)).join("")}</div></div>`;
  if (fam && fam.viga) {
    html += sub("Tipo de viga", LEV_VIGA_SUBTIPOS.map(v => levChip("subviga", v.tipo, v.label, LEV.tipo === v.tipo)).join(""));
  }
  if (fam && fam.ducto && LEV.tipo) {
    const red = /Redondo/.test(LEV.tipo);
    html += sub("Forma", levChip("forma", "rect", "Rectangular", !red) + levChip("forma", "red", "Redondo", red));
  }
  if (fam && (fam.aislable || fam.ducto) && LEV.tipo) {
    const ais = levEsAislado(LEV.tipo);
    html += sub("Aislamiento", levChip("aislamiento", "no", "Sin aislar", !ais) + levChip("aislamiento", "si", "Aislado", ais));
  }
  return html;
}

function levChip(grupo, valor, label, activo, deshabilitado) {
  if (deshabilitado) return `<button type="button" class="lev-chip lev-chip-disabled" disabled title="No disponible para este tipo de penetrante">${label}</button>`;
  return `<button type="button" class="lev-chip ${activo ? "lev-chip-active" : ""}" data-lev-grupo="${grupo}" data-lev-valor="${escapeHtml(valor)}">${label}</button>`;
}

function levJChip(grupo, valor, label, activo, iconIds) {
  if (iconIds) {
    const ids = Array.isArray(iconIds) ? iconIds : [iconIds];
    const iconsHtml = ids.map(id => `<svg class="icon-junta"><use href="#${id}"/></svg>`).join("");
    return `<button type="button" class="lev-chip lev-chip-icon ${activo ? "lev-chip-active" : ""}" data-levj-grupo="${grupo}" data-levj-valor="${escapeHtml(valor)}">
      <span class="icon-junta-row">${iconsHtml}</span>
      <span>${escapeHtml(label)}</span>
    </button>`;
  }
  return `<button type="button" class="lev-chip ${activo ? "lev-chip-active" : ""}" data-levj-grupo="${grupo}" data-levj-valor="${escapeHtml(valor)}">${escapeHtml(label)}</button>`;
}

function iconoJuntaTipo(junta, tipo) {
  if (junta === "Vertical" && tipo === "Pared - Pared") return "ij-vert-pared-pared";
  if (junta === "Horizontal" && tipo === "Entrepiso - Entrepiso") return "ij-horiz-entrepiso-entrepiso";
  if (junta === "Horizontal" && tipo === "Muro Cortina") return "ij-horiz-muro-cortina";
  if (junta === "Horizontal" && tipo === "Pared - Entrepiso") {
    return ["ij-horiz-pared-entrepiso-superior", "ij-horiz-pared-entrepiso-lateral", "ij-horiz-pared-entrepiso-inferior"];
  }
  return null;
}
function iconoJuntaPosicion(tipo, posicion) {
  if (tipo !== "Pared - Entrepiso") return null;
  if (posicion === "Superior") return "ij-horiz-pared-entrepiso-superior";
  if (posicion === "Inferior") return "ij-horiz-pared-entrepiso-inferior";
  if (posicion === "Lateral") return "ij-horiz-pared-entrepiso-lateral";
  return null;
}

function iconoPosicionPE(macro) {
  if (macro === "Lateral") return "ij-horiz-pared-entrepiso-lateral";
  if (macro === "Superior") return "ij-horiz-pared-entrepiso-superior";
  if (macro === "Inferior") return "ij-horiz-pared-entrepiso-inferior";
  if (macro === "Superior e Inferior") return ["ij-horiz-pared-entrepiso-superior", "ij-horiz-pared-entrepiso-inferior"];
  return null;
}
function usaLadosSelector(tipo, pePosicionOPosicion) {
  if (tipo === "Entrepiso - Entrepiso") return false;
  if (tipo === "Muro Cortina") return false;
  if (tipo === "Pared - Entrepiso" && pePosicionOPosicion === "Lateral") return false;
  return true;
}

const POSICION_DEFAULT_PREFERIDA = {
  "Concreto - Panel de yeso": "Perpendicular",
  "Concreto - Fachada": "Sistema Intertek",
};

function barrerasParaPosicionPE(macro) {
  if (macro === "Lateral") return ["Concreto - Concreto"];
  if (macro === "Superior") return ["Concreto - Concreto", "Panel de yeso - Concreto"];
  if (macro === "Inferior") return ["Panel de yeso - Concreto"];
  if (macro === "Superior e Inferior") return ["Panel de yeso - Concreto"];
  return [];
}
function aplicarPosicionDesdeMacroPE() {
  const macro = LEV_J.pePosicion;
  if (LEV_J.barreras === "Concreto - Concreto") {
    LEV_J.posicion = macro;
    LEV_J.posicionPI = null;
  } else if (LEV_J.barreras === "Panel de yeso - Concreto") {
    LEV_J.posicion = null;
    LEV_J.posicionPI = macro === "Superior" ? "Solo superior" : macro === "Inferior" ? "Solo inferior" : "Superior e Inferior";
  }
}

function materialSwatchClase(material) {
  if (/panel de yeso/i.test(material || "")) return "swatch-gypsum";
  if (/fachada/i.test(material || "")) return "swatch-fachada";
  return "swatch-concreto";
}
function materialLabelCorto(material) {
  return (material || "").replace(/panel de yeso/i, "Gypsum").trim();
}
function barrerasLabelCorto(barreras) {
  const [a, b] = (barreras || "").split(" - ");
  return `${materialLabelCorto(a)} + ${materialLabelCorto(b)}`;
}
function levJChipTipo(item, activo) {
  const iconIds = iconoJuntaTipo(item.junta, item.tipo);
  const iconsHtml = iconIds ? `<span class="icon-junta-row">${(Array.isArray(iconIds) ? iconIds : [iconIds]).map(id => `<svg class="icon-junta"><use href="#${id}"/></svg>`).join("")}</span>` : "";
  return `<button type="button" class="lev-chip lev-chip-icon ${activo ? "lev-chip-active" : ""}" data-levj-grupo="tipo" data-levj-valor="${escapeHtml(item.tipo)}">
    ${iconsHtml}
    <span>${escapeHtml(item.tipo)}</span>
    <span class="lev-chip-caption">${item.junta}</span>
  </button>`;
}

function levJChipBarreras(valor, activo) {
  const [a, b] = (valor || "").split(" - ");
  return `<button type="button" class="lev-chip lev-chip-swatch ${activo ? "lev-chip-active" : ""}" data-levj-grupo="barreras" data-levj-valor="${escapeHtml(valor)}">
    <span class="swatch-pair"><span class="swatch ${materialSwatchClase(a)}"></span><span class="swatch ${materialSwatchClase(b)}"></span></span>
    <span>${escapeHtml(barrerasLabelCorto(valor))}</span>
  </button>`;
}


function opcionesLevJ() {
  const juntas = juntasDisponibles();
  const tipos = LEV_J.junta ? tiposParaJunta(LEV_J.junta) : [];
  const barreras = (LEV_J.junta && LEV_J.tipo) ? barrerasParaTipo(LEV_J.junta, LEV_J.tipo) : [];
  const posiciones = (LEV_J.junta && LEV_J.tipo && LEV_J.barreras) ? posicionesParaCombo(LEV_J.junta, LEV_J.tipo, LEV_J.barreras) : [];
  const superiorInferior = (LEV_J.junta && LEV_J.tipo && LEV_J.barreras) ? esComboSuperiorInferior(LEV_J.junta, LEV_J.tipo, LEV_J.barreras) : false;
  const posicionActiva = superiorInferior ? (LEV_J.posicionPI === "Solo inferior" ? "Inferior" : "Superior") : LEV_J.posicion;
  const productos = (LEV_J.junta && LEV_J.tipo && LEV_J.barreras && posicionActiva) ? productosParaCombo(LEV_J.junta, LEV_J.tipo, LEV_J.barreras, posicionActiva) : [];
  const esMuroCortina = LEV_J.tipo === "Muro Cortina";
  const usaEspPared = (LEV_J.tipo && LEV_J.posicion !== null) ? usaEspesorPared(LEV_J.tipo, LEV_J.posicion) : (LEV_J.tipo ? usaEspesorPared(LEV_J.tipo, LEV_J.posicion) : false);
  return { juntas, tipos, tiposTodos: todosLosTipos(), barreras, posiciones, superiorInferior, posicionActiva, productos, esMuroCortina, usaEspPared };
}

function tieneDatosCompletosLevJ(o) {
  if (!LEV_J.junta || !LEV_J.tipo || !LEV_J.barreras || !LEV_J.producto) return false;
  if (o.superiorInferior) { if (!LEV_J.posicionPI) return false; } else if (o.posiciones.length > 1 && !LEV_J.posicion) return false;
  if (!(n(LEV_J.longitud) > 0)) return false;
  return true;
}

function autoseleccionarProductoLevJ() {
  const o = opcionesLevJ();
  if (o.productos.includes("CP 606")) LEV_J.producto = "CP 606";
  else if (o.productos.length === 1) LEV_J.producto = o.productos[0];
}

// Decimales en Levantamiento Juntas: el teclado del iPhone (región Costa Rica)
// escribe coma y un <input type="number"> a veces no deja ni escribir el
// separador. Estos campos son de texto con teclado decimal; acá se acepta
// coma o punto (se guarda con punto) y se descarta lo que no sea número.
// No toca fórmulas: solo cómo se captura el dato. Kevin, 10/12/2026.
function limpiarDecimalLev(txt) {
  let t = String(txt == null ? "" : txt).replace(/,/g, ".").replace(/[^0-9.]/g, "");
  const i = t.indexOf(".");
  if (i !== -1) t = t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, "");
  return t;
}

// Quita el "ruido" de coma flotante de una medida en cm (4 cm guardado como
// 3.9999999999999996 tras pasar por pulgadas). Redondea a 6 decimales: no
// cambia ningún valor real, solo evita que se vea 3.999999 en pantalla.
function limpiarNumCm(v) {
  const x = parseFloat(v);
  return isNaN(x) ? v : Math.round(x * 1e6) / 1e6;
}

function renderLevantamientoJuntas(cont) {
  const o = opcionesLevJ();
  const editando = LEV_J.editandoId !== null;

  const anchoLanaDefault = LEV_J.ancho === "" ? "" : (LEV_J.dimUnidad === "in" ? LEV_J.ancho : round2(n(LEV_J.ancho) * 2.54));

  cont.innerHTML = `
    <div class="lev-wrap">
      <div class="lev-sticky-bar">
        <div class="lev-field">
          <label>Zona / Descripción</label>
          <input type="text" id="levj-zona" placeholder="Ej. Cuarto eléctrico" value="${escapeHtml(LEV_J.zona)}">
        </div>
        <div class="lev-field lev-field-small">
          <label>Nivel</label>
          <input type="text" id="levj-nivel" placeholder="Opcional" value="${escapeHtml(LEV_J.nivel)}">
        </div>
        <button type="button" id="levj-btn-nota-zona-activa" class="lev-sticky-nota-btn ${NOTAS_ZONA[claveNotaZona(LEV_J.zona, LEV_J.nivel)] ? "lev-zona-accion-btn-activo" : ""}" title="${NOTAS_ZONA[claveNotaZona(LEV_J.zona, LEV_J.nivel)] ? "Editar nota de esta zona" : "Agregar nota a esta zona"}" aria-label="Nota de zona"><svg class="icon"><use href="#i-clipboard"/></svg></button>
      </div>

      ${editando ? `<div class="lev-editing-banner"><svg class="icon"><use href="#i-edit"/></svg>Editando un elemento de la lista — al tocar "Guardar cambios" se actualiza. <button type="button" id="levj-btn-cancelar">Cancelar</button></div>` : ""}

      <div class="lev-section">
        <label>Tipo de junta</label>
        <div class="lev-chip-grid">
          ${o.tiposTodos.map(item => levJChipTipo(item, LEV_J.tipo === item.tipo)).join("")}
        </div>
      </div>

      ${LEV_J.tipo === "Pared - Entrepiso" ? `
      <div class="lev-section">
        <label>Posición</label>
        <div class="lev-chip-grid">
          ${["Lateral", "Superior", "Inferior", "Superior e Inferior"].map(v => levJChip("pePosicion", v, v, LEV_J.pePosicion === v, iconoPosicionPE(v))).join("")}
        </div>
      </div>

      ${LEV_J.pePosicion ? `
      <div class="lev-section">
        <label>Barreras Cortafuego</label>
        <div class="lev-chip-grid">
          ${barrerasParaPosicionPE(LEV_J.pePosicion).map(v => levJChipBarreras(v, LEV_J.barreras === v)).join("")}
        </div>
      </div>` : ""}

      ${LEV_J.barreras && usaLadosSelector(LEV_J.tipo, LEV_J.pePosicion) ? `
      <div class="lev-section">
        <label>Lados</label>
        <div class="lev-toggle-group">
          ${["Ambos lados", "Un lado"].map(v => levJChip("lados", v, v, LEV_J.lados === v)).join("")}
        </div>
      </div>` : ""}
      ` : `

      ${LEV_J.tipo ? `
      <div class="lev-section">
        <label>Barreras Cortafuego</label>
        <div class="lev-chip-grid">
          ${o.barreras.map(v => levJChipBarreras(v, LEV_J.barreras === v)).join("")}
        </div>
      </div>` : ""}

      ${LEV_J.barreras && usaLadosSelector(LEV_J.tipo) ? `
      <div class="lev-section">
        <label>Lados</label>
        <div class="lev-toggle-group">
          ${["Ambos lados", "Un lado"].map(v => levJChip("lados", v, v, LEV_J.lados === v)).join("")}
        </div>
      </div>` : ""}

      ${LEV_J.barreras && o.posiciones.length > 1 ? `
      <div class="lev-section">
        <label>${o.esMuroCortina ? "Sistema" : "Posición"}</label>
        <div class="lev-toggle-group">
          ${o.posiciones.map(v => levJChip("posicion", v, o.esMuroCortina ? v.replace(/^Sistema /, "") : v, LEV_J.posicion === v)).join("")}
        </div>
      </div>` : ""}
      `}

      ${o.productos.length > 0 ? `
      <div class="lev-section">
        <label>Producto</label>
        <div class="lev-chip-grid">
          ${o.productos.map(v => levJChip("producto", v, v, LEV_J.producto === v)).join("")}
        </div>
      </div>` : ""}

      ${LEV_J.producto ? `
      <div class="lev-section">
        <div class="lev-section-head-row">
          <label>Medidas de la junta — ancho 0 si está topada</label>
          <div class="lev-unidad-toggle-mini">
            <button type="button" class="lev-unidad-btn ${LEV_J.dimUnidad === "cm" ? "lev-unidad-btn-active" : ""}" data-levj-grupo="dimUnidad" data-levj-valor="cm">cm</button>
            <button type="button" class="lev-unidad-btn ${LEV_J.dimUnidad === "in" ? "lev-unidad-btn-active" : ""}" data-levj-grupo="dimUnidad" data-levj-valor="in">in</button>
          </div>
        </div>
        <label class="lev-sublabel">Longitud de Junta (${LEV_J.dimUnidad})</label>
        <input type="text" inputmode="decimal" autocomplete="off" id="levj-longitud" placeholder="Longitud" value="${LEV_J.longitud}" class="lev-input-otro lev-input-otro-compact" style="margin-top:0;">
        <label class="lev-sublabel" style="margin-top:12px;">Ancho de Junta (botones en in · "Otro" en cm)</label>
        <div class="lev-chip-grid lev-chip-grid-compact">
          ${ANCHOS_JUNTA_PRESET.map(a => `<button type="button" class="lev-chip lev-chip-compact ${!LEV_J.anchoEsOtro && LEV_J.ancho !== "" && n(LEV_J.ancho) === a.v ? "lev-chip-active" : ""}" data-levj-ancho-preset="${a.v}">${a.label}</button>`).join("")}
          <input type="text" inputmode="decimal" autocomplete="off" id="levj-ancho-otro" class="lev-chip lev-chip-input lev-chip-otro-grande ${LEV_J.anchoEsOtro ? "lev-chip-active" : ""}" placeholder="Otro (cm)" value="${LEV_J.anchoEsOtro && LEV_J.ancho !== "" ? round2(n(LEV_J.ancho) * 2.54) : ""}">
        </div>
      </div>

      ${o.esMuroCortina ? `
      <div class="lev-section">
        <label>Ancho del sector de lana o bandeja (${LEV_J.dimUnidad})</label>
        <input type="text" inputmode="decimal" autocomplete="off" id="levj-anchoLana" class="lev-input-otro lev-input-otro-compact" style="margin-top:0;" value="${LEV_J.anchoLana !== "" ? LEV_J.anchoLana : anchoLanaDefault}">
      </div>` : ""}

      ${o.usaEspPared ? `
      <div class="lev-inline-discreto">
        <label for="levj-espesorPared">Espesor de pared (cm)</label>
        <input type="text" inputmode="decimal" autocomplete="off" id="levj-espesorPared" value="${LEV_J.espesorPared}">
      </div>` : ""}

      <div class="lev-section">
        <label class="lev-checkbox-row">
          <input type="checkbox" id="levj-calcularLana" ${LEV_J.calcularLana ? "checked" : ""}>
          Calcular lana mineral
        </label>
      </div>

      <div class="lev-section">
        <label>Cantidad</label>
        <div class="lev-stepper lev-stepper-full">
          <div class="qty-btn-group qty-btn-group-minus">
            <button type="button" data-levj-cant="-10">− 10</button>
            <button type="button" data-levj-cant="-5">− 5</button>
            <button type="button" data-levj-cant="-1">− 1</button>
          </div>
          <input type="number" inputmode="numeric" id="levj-cantidad" value="${LEV_J.cantidad}" min="1">
          <div class="qty-btn-group qty-btn-group-plus">
            <button type="button" data-levj-cant="1">+ 1</button>
            <button type="button" data-levj-cant="5">+ 5</button>
            <button type="button" data-levj-cant="10">+ 10</button>
          </div>
        </div>
      </div>

      <div class="lev-section">
        <label>Nota (opcional)</label>
        <input type="text" id="levj-nota" class="lev-input-otro" style="margin-top:0;" value="${escapeHtml(LEV_J.nota)}">
      </div>

      ${fotoSectionHtml("levj", LEV_J.fotos)}

      ${pinSectionHtml("levj", LEV_J.editandoId, "junta", LEV_J.pinPendiente)}

      <button type="button" class="primary lev-add-btn" id="levj-btn-guardar">${editando ? "Guardar cambios" : "Agregar a la lista"}</button>` : ""}
    </div>
    <div class="lev-wrap" style="padding-top:0;">
      <div id="levj-lista"></div>
    </div>
  `;

  renderListaLevJ();
  attachLevantamientoJuntasEvents(cont);
}

function agruparJuntasPorZona() {
  const grupos = [];
  const idxPorClave = new Map();
  ROWS_J.filter(tieneDatosMinimosJunta).forEach(r => {
    const zonaRaw = r.A || "(sin zona)";
    const nivel = r.B || "";
    const key = zonaRaw + "‖" + nivel;
    if (!idxPorClave.has(key)) {
      const label = nivel ? `${zonaRaw} — Nivel ${nivel}` : zonaRaw;
      idxPorClave.set(key, grupos.length);
      grupos.push({ zona: label, zonaRaw, nivel, items: [] });
    }
    grupos[idxPorClave.get(key)].items.push(r);
  });
  return grupos;
}

// ============================================================================
// Descargar en ZIP todas las fotos guardadas en el levantamiento
// (Penetrantes + Juntas), organizadas en carpetas por zona/nivel, con el
// penetrante o junta en el nombre de cada foto. Usa el escritor de ZIP
// propio (zip-writer.js) — sin librería externa. Vive acá (no en
// excel-export-import.js, donde se puso al principio por cercanía con las
// otras exportaciones de levantamiento) porque no tiene nada que ver con
// Excel — esto es levantamiento y fotos, mismo dueño que
// agruparPorZona()/agruparJuntasPorZona() de arriba. Kevin, 08/09/2026.
// ============================================================================
function exportarFotosLevantamientoZip() {
  if (!window.construirZip || !window.base64ADatosBinarios || !window.nombreDeArchivoSeguro) {
    mostrarToast("No se pudo generar el ZIP (falta el módulo zip-writer.js).", "error");
    return;
  }
  const archivos = [];
  let totalFotos = 0;

  agruparPorZona().forEach((g) => {
    const carpeta = nombreDeArchivoSeguro(g.zona);
    let idx = 0;
    g.items.forEach((r) => {
      idx++;
      const fotos = r.fotos || (r.foto ? [r.foto] : []);
      if (!fotos.length) return;
      const etiqueta = nombreDeArchivoSeguro(`${idx}. ${TIPO_LABEL_CORTO[r.L] || r.L}`);
      fotos.forEach((foto, i) => {
        try {
          const datos = window.base64ADatosBinarios(foto);
          archivos.push({ ruta: `Penetrantes/${carpeta}/${etiqueta} - foto${i + 1}.jpg`, datos });
          totalFotos++;
        } catch (e) {
          console.error("No se pudo procesar una foto de penetrante para el ZIP", e);
        }
      });
    });
  });

  agruparJuntasPorZona().forEach((g) => {
    const carpeta = nombreDeArchivoSeguro(g.zona);
    let idx = 0;
    g.items.forEach((r) => {
      idx++;
      const fotos = r.fotos || (r.foto ? [r.foto] : []);
      if (!fotos.length) return;
      const etiqueta = nombreDeArchivoSeguro(`${idx}. Junta ${r.tipo || ""}`.trim());
      fotos.forEach((foto, i) => {
        try {
          const datos = window.base64ADatosBinarios(foto);
          archivos.push({ ruta: `Juntas/${carpeta}/${etiqueta} - foto${i + 1}.jpg`, datos });
          totalFotos++;
        } catch (e) {
          console.error("No se pudo procesar una foto de junta para el ZIP", e);
        }
      });
    });
  });

  if (archivos.length === 0) {
    mostrarToast("No hay fotos guardadas en el levantamiento todavía.", "error");
    return;
  }

  const zipBytes = window.construirZip(archivos);
  const blob = new Blob([zipBytes], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const nombreProy = (PROJECT_INFO && PROJECT_INFO.nombre) ? PROJECT_INFO.nombre.trim() : "";
  const nombreArchivo = (nombreDeArchivoSeguro(nombreProy || "proyecto").replace(/\s+/g, "-") || "proyecto") + "-fotos-levantamiento.zip";
  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  mostrarToast(`ZIP generado: ${totalFotos} foto(s).`);
}

function describirItemLevJ(r) {
  const c = computeSingleJuntaRow(r);
  const posTxt = c.superiorInferior ? ` · ${r.posicionPI}` : (r.posicion ? ` · ${r.posicion}` : "");
  return `${r.cantidad}x ${escapeHtml(r.junta)} ${escapeHtml(r.tipo)} (${escapeHtml(barrerasLabelCorto(r.barreras))})${posTxt} · ${escapeHtml(r.producto)} · ${limpiarNumCm(r.longitud)}×${limpiarNumCm(r.ancho)}cm · ${escapeHtml(r.lados)}`;
}

function renderListaLevJ() {
  const cont = document.getElementById("levj-lista");
  if (!cont) return;
  const grupos = agruparJuntasPorZona();
  if (grupos.length === 0) { cont.innerHTML = `<div class="hint" style="margin:0;">Todavía no agregaste ninguna junta.</div>`; return; }
  cont.innerHTML = grupos.map(g => `
    <div class="lev-zona-group">
      ${zonaEncabezadoHTML("junta", g, true)}
      <div class="lev-recent-list">
        ${g.items.map(r => `
        <div class="lev-recent-item">
          <div class="lev-recent-main">
            <span>${describirItemLevJ(r)}</span>
            ${r.nota ? `<span class="lev-recent-nota">${escapeHtml(r.nota)}</span>` : ""}
          </div>
          <span class="lev-recent-actions">
            <span class="qty-stepper">
              <button type="button" data-levj-qty-btn="${r._id}" data-delta="-1" aria-label="Restar 1">−</button>
              <span class="qty-val">${r.cantidad}</span>
              <button type="button" data-levj-qty-btn="${r._id}" data-delta="1" aria-label="Sumar 1">+</button>
            </span>
            <button type="button" data-levj-edit-btn="${r._id}" aria-label="Editar"><svg class="icon"><use href="#i-edit"/></svg></button>
            <button type="button" data-levj-del-btn="${r._id}" aria-label="Eliminar"><svg class="icon"><use href="#i-close"/></svg></button>
          </span>
        </div>`).join("")}
      </div>
    </div>`).join("");
  cont.querySelectorAll("[data-levj-qty-btn]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = parseInt(btn.dataset.levjQtyBtn, 10);
      const delta = parseInt(btn.dataset.delta, 10);
      const row = ROWS_J.find(r => r._id === id);
      if (row) { pushUndo(); row.cantidad = Math.max(1, row.cantidad + delta); marcarCambio(); renderListaLevJ(); }
    });
  });
  cont.querySelectorAll("[data-levj-edit-btn]").forEach(btn => {
    btn.addEventListener("click", () => editarItemLevJ(parseInt(btn.dataset.levjEditBtn, 10)));
  });
  cont.querySelectorAll("[data-levj-del-btn]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = parseInt(btn.dataset.levjDelBtn, 10);
      const fila = ROWS_J.find(r => r._id === id);
      borrarConConfirmacionSiHayFotos(fila, () => {
        pushUndo();
        ROWS_J = ROWS_J.filter(r => r._id !== id);
        marcarCambio();
        renderListaLevJ();
      });
    });
  });
  adjuntarAccionesZona(cont);
}

function editarItemLevJ(id) {
  const row = ROWS_J.find(r => r._id === id);
  if (!row) return;
  let pePosicion = null;
  if (row.tipo === "Pared - Entrepiso") {
    if (row.posicionPI) pePosicion = row.posicionPI === "Solo superior" ? "Superior" : row.posicionPI === "Solo inferior" ? "Inferior" : "Superior e Inferior";
    else pePosicion = row.posicion;
  }
  Object.assign(LEV_J, {
    zona: row.A, nivel: row.B, junta: row.junta, tipo: row.tipo, barreras: row.barreras, posicion: row.posicion,
    pePosicion, posicionPI: row.posicionPI || "Superior e Inferior", lados: row.lados, producto: row.producto,
    dimUnidad: "cm", longitud: row.longitud,
    ...anchoJuntaComoPreset(row.ancho !== "" && row.ancho != null ? n(row.ancho) / 2.54 : ""),
    anchoLana: row.anchoLana || "",
    espesorPared: row.espesorPared || "", cantidad: row.cantidad, calcularLana: row.calcularLana, nota: row.nota || "",
    fotos: (row.fotos || (row.foto ? [row.foto] : [])).slice(),
    editandoId: id,
  });
  renderLevantamiento();
}

function limpiarFormularioLevJ(mantenerZona) {
  Object.assign(LEV_J, {
    junta: null, tipo: null, barreras: null, posicion: null, pePosicion: null, posicionPI: "Superior e Inferior", lados: "Ambos lados",
    producto: null, dimUnidad: "cm", longitud: "", ancho: "", anchoEsOtro: false, anchoLana: "", anchoLanaManual: false,
    espesorPared: "", espesorParedManual: false, cantidad: 1, calcularLana: true, nota: "", fotos: [], editandoId: null,
  });
  if (!mantenerZona) { LEV_J.zona = ""; LEV_J.nivel = ""; }
}

function limpiarMedidasLevJ() {
  LEV_J.longitud = ""; LEV_J.ancho = ""; LEV_J.anchoEsOtro = false; LEV_J.anchoLana = ""; LEV_J.anchoLanaManual = false;
  LEV_J.cantidad = 1; LEV_J.nota = ""; LEV_J.fotos = []; LEV_J.editandoId = null; LEV_J.pinPendiente = null;
}

function guardarItemLevJ() {
  const o = opcionesLevJ();
  if (!tieneDatosCompletosLevJ(o)) { mostrarToast("Completá la longitud de la junta antes de guardar.", "error"); return; }
  pushUndo();
  const data = {
    A: LEV_J.zona, B: LEV_J.nivel, junta: LEV_J.junta, tipo: LEV_J.tipo, barreras: LEV_J.barreras,
    posicion: o.superiorInferior ? null : LEV_J.posicion, posicionPI: o.superiorInferior ? LEV_J.posicionPI : null,
    lados: LEV_J.lados, producto: LEV_J.producto,
    longitud: limpiarNumCm(LEV_J.dimUnidad === "in" ? n(LEV_J.longitud) * 2.54 : n(LEV_J.longitud)),
    ancho: limpiarNumCm(n(LEV_J.ancho) * 2.54),
    anchoLana: limpiarNumCm(LEV_J.anchoLana !== "" ? (LEV_J.dimUnidad === "in" ? n(LEV_J.anchoLana) * 2.54 : n(LEV_J.anchoLana)) : n(LEV_J.ancho) * 2.54),
    espesorPared: LEV_J.espesorPared !== "" ? n(LEV_J.espesorPared) : espesorParedPorDefecto(LEV_J.barreras),
    cantidad: LEV_J.cantidad, calcularLana: LEV_J.calcularLana, nota: LEV_J.nota, fotos: LEV_J.fotos.slice(),
  };
  const fueEdicion = LEV_J.editandoId !== null;
  let idFinal;
  if (fueEdicion) {
    const idx = ROWS_J.findIndex(r => r._id === LEV_J.editandoId);
    idFinal = LEV_J.editandoId;
    if (idx >= 0) ROWS_J[idx] = Object.assign({ _id: idFinal }, data);
  } else {
    idFinal = ROW_J_SEQ++;
    ROWS_J.push(Object.assign({ _id: idFinal }, data));
  }
  if (LEV_J.pinPendiente) {
    confirmarPinPendiente(LEV_J.pinPendiente, idFinal, "junta");
    LEV_J.pinPendiente = null;
  }
  limpiarMedidasLevJ();
  marcarCambio();
  renderLevantamiento();
  mostrarToast(fueEdicion ? "Cambios guardados." : `Agregado: ${data.cantidad}x ${data.junta} ${data.tipo}`);
}

function attachLevantamientoJuntasEvents(cont) {
  const zonaEl = cont.querySelector("#levj-zona");
  if (zonaEl) zonaEl.addEventListener("input", () => { LEV_J.zona = zonaEl.value; });
  const nivelEl = cont.querySelector("#levj-nivel");
  if (nivelEl) nivelEl.addEventListener("input", () => { LEV_J.nivel = nivelEl.value; });
  const btnNotaZonaActivaJ = cont.querySelector("#levj-btn-nota-zona-activa");
  if (btnNotaZonaActivaJ) btnNotaZonaActivaJ.addEventListener("click", () => abrirModalNotaZona(LEV_J.zona, LEV_J.nivel));

  const fotoInputJ = cont.querySelector("#levj-foto-input");
  if (fotoInputJ) fotoInputJ.addEventListener("change", async () => {
    const file = fotoInputJ.files && fotoInputJ.files[0];
    if (!file) return;
    try {
      const dataUrl = await comprimirFotoFile(file);
      LEV_J.fotos.push(dataUrl);
      renderLevantamiento();
    } catch (e) {
      mostrarToast("No se pudo procesar la foto. Probá de nuevo.", "error");
    }
  });
  cont.querySelectorAll("[data-levj-foto-quitar-idx]").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.levjFotoQuitarIdx, 10);
      LEV_J.fotos.splice(idx, 1);
      renderLevantamiento();
    });
  });
  const btnPlanoPinJ = cont.querySelector("#levj-btn-plano-pin");
  if (btnPlanoPinJ) btnPlanoPinJ.addEventListener("click", () => {
    if (LEV_J.editandoId != null) {
      abrirVisorPlanos({ filaId: LEV_J.editandoId, filaTipo: "junta" });
    } else {
      abrirVisorPlanos({ borrador: true, onColocar: (ubicacion) => { LEV_J.pinPendiente = ubicacion; renderLevantamiento(); } });
    }
  });
  const btnPlanoPinJModificar = cont.querySelector("#levj-btn-plano-pin-modificar");
  if (btnPlanoPinJModificar) btnPlanoPinJModificar.addEventListener("click", () => {
    abrirVisorPlanos({ filaId: LEV_J.editandoId, filaTipo: "junta" });
  });
  const btnPlanoPinJQuitar = cont.querySelector("#levj-btn-plano-pin-quitar");
  if (btnPlanoPinJQuitar) btnPlanoPinJQuitar.addEventListener("click", () => {
    if (LEV_J.editandoId != null) {
      const existente = buscarPinDeFila(LEV_J.editandoId, "junta");
      if (existente) existente.plano.pines = existente.plano.pines.filter(p => p.id !== existente.pin.id);
      marcarCambio();
    } else {
      LEV_J.pinPendiente = null;
    }
    renderLevantamiento();
  });

  cont.querySelectorAll("[data-levj-grupo]").forEach(btn => {
    btn.addEventListener("click", () => {
      const grupo = btn.dataset.levjGrupo;
      const valor = btn.dataset.levjValor;
      const yaActivo = { tipo: LEV_J.tipo, pePosicion: LEV_J.pePosicion, barreras: LEV_J.barreras, posicion: LEV_J.posicion, posicionPI: LEV_J.posicionPI, lados: LEV_J.lados, producto: LEV_J.producto, dimUnidad: LEV_J.dimUnidad };
      if (yaActivo[grupo] === valor) return;
      if (grupo === "tipo") {
        LEV_J.junta = juntaParaTipo(valor); LEV_J.tipo = valor; LEV_J.barreras = null; LEV_J.posicion = null; LEV_J.posicionPI = null; LEV_J.pePosicion = null; LEV_J.producto = null;
        if (valor === "Entrepiso - Entrepiso" || valor === "Muro Cortina") LEV_J.lados = "Un lado";
        else LEV_J.lados = "Ambos lados";
        if (valor !== "Pared - Entrepiso") {
          const barrerasPosibles = barrerasParaTipo(LEV_J.junta, valor);
          if (barrerasPosibles.length === 1) {
            LEV_J.barreras = barrerasPosibles[0];
            const posibles = posicionesParaCombo(LEV_J.junta, LEV_J.tipo, LEV_J.barreras);
            const preferida = POSICION_DEFAULT_PREFERIDA[LEV_J.barreras];
            LEV_J.posicion = posibles.length === 1 ? posibles[0] : (preferida && posibles.includes(preferida) ? preferida : null);
            if (!LEV_J.espesorParedManual) LEV_J.espesorPared = round2(espesorParedPorDefecto(LEV_J.barreras));
            autoseleccionarProductoLevJ();
          }
        }
      } else if (grupo === "pePosicion") {
        LEV_J.pePosicion = valor; LEV_J.barreras = null; LEV_J.posicion = null; LEV_J.posicionPI = null; LEV_J.producto = null;
        if (valor === "Lateral") LEV_J.lados = "Un lado";
        else LEV_J.lados = "Ambos lados";
        const posiblesBarreras = barrerasParaPosicionPE(valor);
        if (posiblesBarreras.length === 1) {
          LEV_J.barreras = posiblesBarreras[0];
          aplicarPosicionDesdeMacroPE();
          if (!LEV_J.espesorParedManual) LEV_J.espesorPared = round2(espesorParedPorDefecto(LEV_J.barreras));
          autoseleccionarProductoLevJ();
        }
      } else if (grupo === "barreras") {
        LEV_J.barreras = valor; LEV_J.producto = null;
        if (LEV_J.tipo === "Pared - Entrepiso") {
          aplicarPosicionDesdeMacroPE();
        } else {
          const posibles = posicionesParaCombo(LEV_J.junta, LEV_J.tipo, valor);
          const preferida = POSICION_DEFAULT_PREFERIDA[valor];
          LEV_J.posicion = posibles.length === 1 ? posibles[0] : (preferida && posibles.includes(preferida) ? preferida : null);
        }
        if (!LEV_J.espesorParedManual) LEV_J.espesorPared = round2(espesorParedPorDefecto(valor));
        autoseleccionarProductoLevJ();
      } else if (grupo === "posicion") {
        LEV_J.posicion = valor; LEV_J.producto = null;
        autoseleccionarProductoLevJ();
      } else if (grupo === "posicionPI") {
        LEV_J.posicionPI = valor;
        autoseleccionarProductoLevJ();
      } else if (grupo === "lados") {
        LEV_J.lados = valor;
      } else if (grupo === "producto") {
        LEV_J.producto = valor;
      } else if (grupo === "dimUnidad") {
        if (valor !== LEV_J.dimUnidad) {
          const factor = valor === "in" ? (1 / 2.54) : 2.54;
          const conv = (v) => (v === "" || v === null || isNaN(parseFloat(v))) ? v : round2(parseFloat(v) * factor);
          LEV_J.longitud = conv(LEV_J.longitud); LEV_J.anchoLana = conv(LEV_J.anchoLana);
          LEV_J.dimUnidad = valor;
        }
      }
      renderLevantamiento();
    });
  });

  ["longitud", "anchoLana", "espesorPared", "nota"].forEach(campo => {
    const el = cont.querySelector("#levj-" + campo);
    if (el) el.addEventListener("input", () => {
      if (campo !== "nota") { const limpio = limpiarDecimalLev(el.value); if (limpio !== el.value) el.value = limpio; }
      LEV_J[campo] = el.value;
      if (campo === "anchoLana") LEV_J.anchoLanaManual = true;
      if (campo === "espesorPared") LEV_J.espesorParedManual = true;
    });
  });
  const espejearAnchoLana = () => {
    if (LEV_J.anchoLanaManual) return;
    LEV_J.anchoLana = LEV_J.ancho === "" ? "" : (LEV_J.dimUnidad === "in" ? LEV_J.ancho : String(round2(n(LEV_J.ancho) * 2.54)));
  };
  cont.querySelectorAll("[data-levj-ancho-preset]").forEach(btn => {
    btn.addEventListener("click", () => {
      LEV_J.ancho = btn.dataset.levjAnchoPreset;
      LEV_J.anchoEsOtro = false;
      espejearAnchoLana();
      renderLevantamiento();
    });
  });
  const anchoOtroInput = cont.querySelector("#levj-ancho-otro");
  if (anchoOtroInput) anchoOtroInput.addEventListener("input", () => {
    const cm = limpiarDecimalLev(anchoOtroInput.value);
    if (cm !== anchoOtroInput.value) anchoOtroInput.value = cm;
    LEV_J.ancho = (cm === "" || cm === ".") ? "" : String(n(cm) / 2.54);
    LEV_J.anchoEsOtro = cm !== "";
    espejearAnchoLana();
  });
  const longitudEl = cont.querySelector("#levj-longitud");
  if (longitudEl) longitudEl.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); guardarItemLevJ(); } });
  if (anchoOtroInput) anchoOtroInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); guardarItemLevJ(); } });
  const calcularLanaEl = cont.querySelector("#levj-calcularLana");
  if (calcularLanaEl) calcularLanaEl.addEventListener("change", () => { LEV_J.calcularLana = calcularLanaEl.checked; });
  const cantidadEl = cont.querySelector("#levj-cantidad");
  if (cantidadEl) cantidadEl.addEventListener("input", () => { LEV_J.cantidad = Math.max(1, parseInt(cantidadEl.value, 10) || 1); });
  cont.querySelectorAll("[data-levj-cant]").forEach(btn => {
    btn.addEventListener("click", () => {
      const delta = parseInt(btn.dataset.levjCant, 10);
      LEV_J.cantidad = Math.max(1, (LEV_J.cantidad || 1) + delta);
      renderLevantamiento();
    });
  });
  const btnGuardar = cont.querySelector("#levj-btn-guardar");
  if (btnGuardar) btnGuardar.addEventListener("click", guardarItemLevJ);
  const btnCancelar = cont.querySelector("#levj-btn-cancelar");
  if (btnCancelar) btnCancelar.addEventListener("click", () => { limpiarFormularioLevJ(true); renderLevantamiento(); });
}

function abrirLevantamiento() {
  LEV_MODE = "penetrantes";
  document.body.classList.add("modo-levantamiento");
  const t = document.querySelector(".lev-fullscreen-title");
  if (t) t.textContent = "Levantamiento Penetrantes";
  renderLevantamiento();
}

function abrirLevantamientoJuntas() {
  LEV_MODE = "juntas";
  document.body.classList.add("modo-levantamiento");
  const t = document.querySelector(".lev-fullscreen-title");
  if (t) t.textContent = "Levantamiento Juntas";
  renderLevantamiento();
}

// Salida animada (fade + baja 6px) antes de cortar de golpe. La entrada la
// anima CSS solo (animation en la regla body.modo-levantamiento
// #levantamiento-fullscreen de styles.css, se retriggerea cada vez que el
// elemento pasa de display:none a block). La salida SÍ necesita este paso
// por JS: el corte real pasa en el mismo instante en que se saca la clase
// del <body>, y CSS no puede animar una desaparición atada a remover una
// clase — necesita el intervalo para que la transición de salida corra
// antes de que el contenido de atrás (Calculadora/Levantamiento tab)
// vuelva a aparecer.
function cerrarLevantamiento() {
  const reducida = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // El re-render de la tabla de atrás (puede ser pesado con muchas filas)
  // se hace ACÁ, ANTES de arrancar el fade — mientras el overlay todavía
  // tapa todo. Antes corría adentro de finalizar(), es decir DESPUÉS de
  // los 200ms del fade, y esa reconstrucción de tabla se sumaba como una
  // pausa extra visible justo cuando el fade ya debería haber terminado.
  // Kevin, 08/09/2026: "el fade out es mucho más largo que el resto".
  if (ACTIVE_TAB === "levantamiento-tab") renderLevantamientoTab();
  else renderTable();
  const finalizar = () => {
    document.body.classList.remove("modo-levantamiento");
    document.body.classList.remove("levantamiento-saliendo");
  };
  if (reducida) { finalizar(); return; }
  document.body.classList.add("levantamiento-saliendo");
  setTimeout(finalizar, 200);
}

function agruparPorZona() {
  const grupos = [];
  const idxPorClave = new Map();
  ROWS.filter(tieneDatosMinimos).forEach(r => {
    const zonaRaw = r.A || "(sin zona)";
    const nivel = r.B || "";
    const key = zonaRaw + "‖" + nivel;
    if (!idxPorClave.has(key)) {
      const label = nivel ? `${zonaRaw} — Nivel ${nivel}` : zonaRaw;
      idxPorClave.set(key, grupos.length);
      grupos.push({ zona: label, zonaRaw, nivel, items: [] });
    }
    grupos[idxPorClave.get(key)].items.push(r);
  });
  return grupos;
}

// ============================================================================
// Acciones de zona/nivel (penetrantes Y juntas): renombrar tocando el título,
// Duplicar (una copia por toque), Multiplicar/Dividir cantidades y Nota.
// `tipo` = "pen" (ROWS) | "junta" (ROWS_J). Kevin, 11/2026.
// ============================================================================
function filasZona(tipo, zonaRaw, nivel) {
  const arr = tipo === "junta" ? ROWS_J : ROWS;
  return arr.filter(r => (r.A || "(sin zona)") === zonaRaw && (r.B || "") === nivel);
}
function campoCantidadZona(tipo) { return tipo === "junta" ? "cantidad" : "C"; }
function tituloZona(zonaRaw, nivel) {
  return (zonaRaw === "(sin zona)" ? "Sin zona" : zonaRaw) + (nivel ? " " + nivel : "");
}
function claveNotaZona(zonaRaw, nivel) { return (zonaRaw || "(sin zona)") + "‖" + (nivel || ""); }
function refrescarTrasCambioZona() {
  if (document.body.classList.contains("modo-levantamiento")) renderLevantamiento();
  renderLevantamientoTab();
}

function abrirModalRenombrarZona(tipo, zonaRaw, nivel) {
  const filas = filasZona(tipo, zonaRaw, nivel);
  const zonaActual = zonaRaw === "(sin zona)" ? "" : zonaRaw;
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal-box">
      <label class="lev-field-label" style="display:block;">Zona
        <input type="text" id="lev-renombrar-zona" value="${escapeHtml(zonaActual)}" placeholder="Ej. Cuarto eléctrico">
      </label>
      <label class="lev-field-label" style="display:block;margin-top:10px;">Nivel
        <input type="text" id="lev-renombrar-nivel" value="${escapeHtml(nivel)}" placeholder="Opcional">
      </label>
      <div class="modal-actions">
        <button class="secondary" data-act="cancel">Cancelar</button>
        <button class="primary" data-act="guardar">Guardar</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || e.target.dataset.act === "cancel") { overlay.remove(); return; }
    if (e.target.dataset.act === "guardar") {
      const nuevaZona = document.getElementById("lev-renombrar-zona").value.trim();
      const nuevoNivel = document.getElementById("lev-renombrar-nivel").value.trim();
      pushUndo();
      filas.forEach(r => { r.A = nuevaZona; r.B = nuevoNivel; });
      // La nota de zona acompaña al renombrado (si nadie más usa la clave vieja).
      const claveVieja = claveNotaZona(zonaRaw, nivel), claveNueva = claveNotaZona(nuevaZona, nuevoNivel);
      if (claveVieja !== claveNueva && NOTAS_ZONA[claveVieja]) {
        const sigueEnUso = ROWS.concat(ROWS_J).some(r => claveNotaZona(r.A, r.B) === claveVieja);
        if (!sigueEnUso) {
          if (!NOTAS_ZONA[claveNueva]) NOTAS_ZONA[claveNueva] = NOTAS_ZONA[claveVieja];
          delete NOTAS_ZONA[claveVieja];
        }
      }
      marcarCambio();
      overlay.remove();
      refrescarTrasCambioZona();
      mostrarToast(`Zona actualizada en ${filas.length} fila(s).`);
    }
  });
}

function duplicarZona(tipo, zonaRaw, nivel) {
  const filas = filasZona(tipo, zonaRaw, nivel);
  if (!filas.length) return;
  const arr = tipo === "junta" ? ROWS_J : ROWS;
  const base = (zonaRaw === "(sin zona)" ? "Sin zona" : zonaRaw).replace(/\s*\(\d+\)$/, "");
  const existe = (nombre) => ROWS.concat(ROWS_J).some(r => (r.A || "") === nombre && (r.B || "") === nivel);
  let k = 1;
  while (existe(`${base} (${k})`)) k++;
  const nuevoNombre = `${base} (${k})`;
  pushUndo();
  const clones = filas.map(o => {
    const c = Object.assign({}, o, { _id: tipo === "junta" ? ROW_J_SEQ++ : ROW_SEQ++, A: nuevoNombre });
    c.fotos = [];   // las fotos son evidencia de cada línea: la copia no las hereda
    delete c.foto;
    return c;
  });
  const reCopia = new RegExp("^" + base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + " \\(\\d+\\)$");
  const idxRelacionadas = arr.map((r, i) => ((filas.indexOf(r) !== -1) || (reCopia.test(r.A || "") && (r.B || "") === nivel)) ? i : -1).filter(i => i !== -1);
  const ultimo = Math.max.apply(null, idxRelacionadas);
  arr.splice.apply(arr, [ultimo + 1, 0].concat(clones));
  const nota = NOTAS_ZONA[claveNotaZona(zonaRaw, nivel)];
  if (nota) NOTAS_ZONA[claveNotaZona(nuevoNombre, nivel)] = nota;
  marcarCambio();
  refrescarTrasCambioZona();
  mostrarToast(`Duplicada como «${tituloZona(nuevoNombre, nivel)}».`);
}

function abrirModalMultiplicarZona(tipo, zonaRaw, nivel) {
  const filas = filasZona(tipo, zonaRaw, nivel);
  const campo = campoCantidadZona(tipo);
  let modo = "x", valor = 2;
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal-box">
      <div class="lev-mult-modos">
        <button type="button" class="lev-chip lev-chip-active" data-modo="x">× Multiplicar</button>
        <button type="button" class="lev-chip" data-modo="div">÷ Dividir</button>
      </div>
      <div class="lev-mult-stepper">
        <button type="button" data-paso="-1" aria-label="Menos">−</button>
        <input type="number" id="lev-mult-valor" min="2" max="99" value="2" inputmode="numeric" aria-label="Cantidad">
        <button type="button" data-paso="1" aria-label="Más">+</button>
      </div>
      <div class="lev-mult-resumen" id="lev-mult-resumen">× 2</div>
      <div class="modal-actions">
        <button class="secondary" data-act="cancel">Cancelar</button>
        <button class="primary" data-act="aplicar">Aplicar</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  const inp = overlay.querySelector("#lev-mult-valor");
  const res = overlay.querySelector("#lev-mult-resumen");
  const leer = () => Math.max(2, Math.min(99, parseInt(inp.value, 10) || 2));
  const pintar = () => { res.textContent = (modo === "x" ? "× " : "÷ ") + valor; };
  inp.addEventListener("input", () => { const v = parseInt(inp.value, 10); if (v >= 1) { valor = Math.min(99, v); pintar(); } });
  inp.addEventListener("blur", () => { valor = leer(); inp.value = valor; pintar(); });
  overlay.addEventListener("click", (e) => {
    const t = e.target;
    if (t === overlay || t.dataset.act === "cancel") { overlay.remove(); return; }
    if (t.dataset.modo) {
      modo = t.dataset.modo;
      overlay.querySelectorAll("[data-modo]").forEach(b => b.classList.toggle("lev-chip-active", b === t));
      pintar();
      return;
    }
    if (t.dataset.paso) {
      valor = Math.max(2, Math.min(99, leer() + parseInt(t.dataset.paso, 10)));
      inp.value = valor; pintar();
      return;
    }
    if (t.dataset.act === "aplicar") {
      valor = leer();
      pushUndo();
      filas.forEach(r => {
        const c = Number(r[campo]) || 1;
        r[campo] = modo === "x" ? c * valor : Math.max(1, Math.round(c / valor));
      });
      marcarCambio();
      overlay.remove();
      refrescarTrasCambioZona();
      mostrarToast(`Cantidades ${modo === "x" ? "×" : "÷"} ${valor} en ${filas.length} fila(s). Podés deshacer.`);
    }
  });
}

function abrirModalNotaZona(zonaRaw, nivel) {
  const clave = claveNotaZona(zonaRaw, nivel);
  const notaActual = NOTAS_ZONA[clave] || "";
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal-box">
      <p style="font-weight:600;margin:0 0 12px;">Nota de zona</p>
      <textarea id="lev-nota-zona-input" class="lev-textarea" rows="3" placeholder="Ej. Tiene estructura de cielo instalada">${escapeHtml(notaActual)}</textarea>
      <div class="modal-actions">
        <button class="secondary" data-act="cancel">Cancelar</button>
        <button class="primary" data-act="guardar">Guardar</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay || e.target.dataset.act === "cancel") { overlay.remove(); return; }
    if (e.target.dataset.act === "guardar") {
      const texto = document.getElementById("lev-nota-zona-input").value.trim();
      if (texto) NOTAS_ZONA[clave] = texto; else delete NOTAS_ZONA[clave];
      marcarCambio();
      overlay.remove();
      refrescarTrasCambioZona();
      mostrarToast(texto ? "Nota de zona guardada." : "Nota de zona quitada.");
    }
  });
}

// Encabezado compacto de zona: «Zona Nivel ✎» (toque = renombrar), botones
// Duplicar / Multiplicar / Nota, y la nota en caja ámbar solo si existe.
function zonaEncabezadoHTML(tipo, g, conAcciones) {
  const attrs = `data-zona-raw="${escapeHtml(g.zonaRaw)}" data-nivel="${escapeHtml(g.nivel)}" data-lev-tipo="${tipo}"`;
  const nota = NOTAS_ZONA[claveNotaZona(g.zonaRaw, g.nivel)];
  return `
    <div class="lev-zona-head">
      <button type="button" class="lev-zona-titulo" data-lev-zona-renombrar="1" ${attrs} aria-label="Renombrar zona y nivel">
        <span class="lev-zona-titulo-txt">${escapeHtml(tituloZona(g.zonaRaw, g.nivel))}</span><svg class="icon"><use href="#i-edit"/></svg>
      </button>
      <span class="lev-hint-sticky">(${g.items.length})</span>
    </div>
    ${conAcciones ? `<div class="lev-zona-acciones">
      <button type="button" class="lev-zona-btn" data-lev-zona-duplicar="1" ${attrs}><svg class="icon"><use href="#i-copy"/></svg>Duplicar</button>
      <button type="button" class="lev-zona-btn" data-lev-zona-multiplicar="1" ${attrs}><span class="lev-zona-btn-x" aria-hidden="true">×</span>Multiplicar</button>
      ${nota ? "" : `<button type="button" class="lev-zona-btn" data-lev-zona-nota="1" ${attrs}><svg class="icon"><use href="#i-clipboard"/></svg>Nota</button>`}
      <button type="button" class="lev-zona-btn lev-zona-btn-peligro" data-lev-zona-eliminar="1" ${attrs}><svg class="icon"><use href="#i-trash"/></svg>Eliminar</button>
    </div>` : ""}
    ${nota ? `<button type="button" class="lev-zona-nota-box" data-lev-zona-nota="1" ${attrs}><strong>Nota de zona</strong><span>${escapeHtml(nota)}</span></button>` : ""}`;
}

function adjuntarAccionesZona(root) {
  if (!root) return;
  const tipoDe = (b) => b.getAttribute("data-lev-tipo") === "junta" ? "junta" : "pen";
  const z = (b) => [b.getAttribute("data-zona-raw"), b.getAttribute("data-nivel")];
  root.querySelectorAll("[data-lev-zona-renombrar]").forEach(b => b.addEventListener("click", () => abrirModalRenombrarZona(tipoDe(b), ...z(b))));
  root.querySelectorAll("[data-lev-zona-duplicar]").forEach(b => b.addEventListener("click", () => duplicarZona(tipoDe(b), ...z(b))));
  root.querySelectorAll("[data-lev-zona-multiplicar]").forEach(b => b.addEventListener("click", () => abrirModalMultiplicarZona(tipoDe(b), ...z(b))));
  root.querySelectorAll("[data-lev-zona-eliminar]").forEach(b => b.addEventListener("click", () => eliminarZona(tipoDe(b), ...z(b))));
  root.querySelectorAll("[data-lev-zona-nota]").forEach(b => b.addEventListener("click", () => abrirModalNotaZona(...z(b))));
}

// Borrar una línea: SIEMPRE pide confirmación (con aviso si tiene fotos).
function borrarConConfirmacionSiHayFotos(fila, hacerBorrado) {
  const nf = fila && (fila.fotos ? fila.fotos.length : (fila.foto ? 1 : 0));
  const msg = nf > 0 ? `¿Eliminar esta línea? Tiene ${nf} foto(s) que también se borran. Podés deshacer.` : "¿Eliminar esta línea? Podés deshacer.";
  pedirEleccion(msg, [{ label: "Cancelar", act: "cancel" }, { label: "Eliminar", act: "ok", clase: "primary" }], (act) => { if (act === "ok") hacerBorrado(); });
}

// Eliminar una zona/nivel completa (todas sus líneas), con confirmación y deshacer.
function eliminarZona(tipo, zonaRaw, nivel) {
  const filas = filasZona(tipo, zonaRaw, nivel);
  if (!filas.length) return;
  const nf = filas.reduce((acc, r) => acc + (r.fotos ? r.fotos.length : (r.foto ? 1 : 0)), 0);
  const msg = `¿Eliminar «${tituloZona(zonaRaw, nivel)}» completa? Se borran ${filas.length} línea(s)${nf ? ` y ${nf} foto(s)` : ""}. Podés deshacer.`;
  pedirEleccion(msg, [{ label: "Cancelar", act: "cancel" }, { label: "Eliminar", act: "ok", clase: "primary" }], (act) => {
    if (act !== "ok") return;
    pushUndo();
    const ids = new Set(filas.map(r => r._id));
    if (tipo === "junta") ROWS_J = ROWS_J.filter(r => !ids.has(r._id));
    else ROWS = ROWS.filter(r => !ids.has(r._id));
    marcarCambio();
    refrescarTrasCambioZona();
    mostrarToast(`Zona eliminada (${filas.length} línea(s)). Podés deshacer.`);
  });
}

function describirItemLevantamiento(r) {
  const dim = r.D !== "" ? " " + formatFraccionPulgadas(r.D) : "";
  const esRedondoLibre = levUsaDiametroLibre(r.L) && r.F !== "";
  const dimAB = esRedondoLibre ? ` ⌀${formatFraccionPulgadas(n(r.F) / 2.54)}` : (r.F !== "" ? " " + r.F + "×" + r.G + (r.H !== "" ? "×" + r.H : "") + "cm" : "");
  const aisl = (r.E && n(r.E) > 0) ? ` · aislamiento ${formatFraccionPulgadas(r.E)}` : "";
  const mem = (r.MEM ? " · membrana" : "") + (r.PPPLAST ? " · caja plástica" : "");
  return `${r.C}x ${escapeHtml(TIPO_LABEL_CORTO[r.L] || r.L)}${dim}${dimAB}${aisl} · anular ${formatFraccionPulgadas(r.I)} · ${escapeHtml(r.M)} ${escapeHtml(r.N)}${mem}`;
}

function renderListaAgrupadaHTML(grupos) {
  if (grupos.length === 0) return `<div class="hint" style="margin:0;">Todavía no agregaste nada.</div>`;
  return grupos.map(g => `
    <div class="lev-zona-group">
      ${zonaEncabezadoHTML("pen", g, true)}
      <div class="lev-recent-list">
        ${g.items.map(r => `
        <div class="lev-recent-item">
          <div class="lev-recent-main">
            <span>${describirItemLevantamiento(r)}</span>
            ${r.R ? `<span class="lev-recent-nota">${escapeHtml(r.R)}</span>` : ""}
          </div>
          <span class="lev-recent-actions">
            <span class="qty-stepper">
              <button type="button" data-lev-qty-btn="${r._id}" data-delta="-1" aria-label="Restar 1">−</button>
              <span class="qty-val">${r.C}</span>
              <button type="button" data-lev-qty-btn="${r._id}" data-delta="1" aria-label="Sumar 1">+</button>
            </span>
            <button type="button" data-lev-edit-btn="${r._id}" aria-label="Editar"><svg class="icon"><use href="#i-edit"/></svg></button>
            <button type="button" data-lev-del-btn="${r._id}" aria-label="Eliminar"><svg class="icon"><use href="#i-close"/></svg></button>
          </span>
        </div>`).join("")}
      </div>
    </div>`).join("");
}

function renderLevantamiento() {
  const cont = document.getElementById("levantamiento-content");
  if (!cont) return;
  if (LEV_MODE === "juntas") { renderLevantamientoJuntas(cont); return; }

  const tipoVisible = LEV.tipo && levUsaDimAB(LEV.tipo) && !levUsaDiametroLibre(LEV.tipo) && !(levPermiteVacioRedondo(LEV.tipo) && LEV.vacioModo === "diametro");
  const grupos = agruparPorZona();

  cont.innerHTML = `
    <div class="lev-wrap">
      <div class="lev-sticky-bar">
        <div class="lev-field">
          <label>Zona / Descripción</label>
          <input type="text" id="lev-zona" placeholder="Ej. Cuarto eléctrico" value="${escapeHtml(LEV.zona)}">
        </div>
        <div class="lev-field lev-field-small">
          <label>Nivel</label>
          <input type="text" id="lev-nivel" placeholder="Opcional" value="${escapeHtml(LEV.nivel)}">
        </div>
        <button type="button" id="lev-btn-nota-zona-activa" class="lev-sticky-nota-btn ${NOTAS_ZONA[claveNotaZona(LEV.zona, LEV.nivel)] ? "lev-zona-accion-btn-activo" : ""}" title="${NOTAS_ZONA[claveNotaZona(LEV.zona, LEV.nivel)] ? "Editar nota de esta zona" : "Agregar nota a esta zona"}" aria-label="Nota de zona"><svg class="icon"><use href="#i-clipboard"/></svg></button>
      </div>
      ${LEV.editandoId ? `<div class="lev-editing-banner"><svg class="icon"><use href="#i-edit"/></svg>Editando un elemento de la lista — al tocar "Añadir" se guardan los cambios. <button type="button" id="lev-cancelar-edicion">Cancelar</button></div>` : ""}

      ${levSeccionTipoHTML()}

      ${LEV.tipo ? `
      <div class="lev-section">
        <label>Dimensión</label>
        ${levPermiteVacioRedondo(LEV.tipo) ? `
        <div class="lev-toggle-group" style="margin-bottom:8px;">
          <button type="button" class="lev-chip ${LEV.vacioModo === "dim" ? "lev-chip-active" : ""}" data-lev-grupo="vacioModo" data-lev-valor="dim">Rectangular A×B</button>
          <button type="button" class="lev-chip ${LEV.vacioModo === "diametro" ? "lev-chip-active" : ""}" data-lev-grupo="vacioModo" data-lev-valor="diametro">Redondo (diámetro)</button>
        </div>` : ""}
        ${levUsaDiametroLibre(LEV.tipo) ? `
        <input type="text" inputmode="decimal" id="lev-diametro-libre" placeholder='Diámetro en pulgadas (ej. 24 o 1/2)' class="lev-input-otro" style="margin-top:0;" value="${LEV.diametroLibre}" >
        ` : tipoVisible ? `
        ${LEV.tipo === "Caja Electromecánica UL" ? `
        <div class="lev-toggle-group" style="margin-bottom:8px; flex-wrap:wrap;">
          ${levChip("cajaPreset", "10x10x5", "10×10×5 cm", LEV.cajaPreset === "10x10x5")}
          ${levChip("cajaPreset", "10x5x5", "10×5×5 cm", LEV.cajaPreset === "10x5x5")}
          ${levChip("cajaPreset", "custom", "Personalizado", LEV.cajaPreset === "custom")}
        </div>` : ""}
        ${(LEV.tipo !== "Caja Electromecánica UL" || LEV.cajaPreset === "custom") ? `
        <div class="lev-toggle-group" style="margin-bottom:8px; max-width:160px;">
          <button type="button" class="lev-chip ${LEV.dimUnidad === "cm" ? "lev-chip-active" : ""}" data-lev-grupo="dimUnidad" data-lev-valor="cm">cm</button>
          <button type="button" class="lev-chip ${LEV.dimUnidad === "in" ? "lev-chip-active" : ""}" data-lev-grupo="dimUnidad" data-lev-valor="in">in</button>
        </div>
        <div class="lev-dim-row">
          <input type="number" inputmode="decimal" step="0.1" id="lev-dimA" placeholder="A (${LEV.dimUnidad})" value="${LEV.dimA}">
          <span class="lev-x">×</span>
          <input type="number" inputmode="decimal" step="0.1" id="lev-dimB" placeholder="B (${LEV.dimUnidad})" value="${LEV.dimB}">
          ${LEV.tipo === "Caja Electromecánica UL" ? `<span class="lev-x">×</span><input type="number" inputmode="decimal" step="0.1" id="lev-profCaja" placeholder="Prof. (${LEV.dimUnidad})" value="${LEV.profCaja}">` : ""}
        </div>` : `
        <p class="hint" style="margin:0;">Dimensión: ${LEV.dimA} × ${LEV.dimB} × ${LEV.profCaja} ${LEV.dimUnidad}</p>`}
        ` : `
        ${levUsaDiametroCable(LEV.tipo) ? `
        <input type="text" inputmode="decimal" id="lev-diametro-otro" placeholder="Diámetro del cable en pulgadas (ej. 0.25 o 1/4)" class="lev-input-otro" style="margin-top:0;" value="${LEV.diametroOtroValor || ""}" >
        ` : `
        <div class="lev-chip-grid">
          ${levDiametrosParaTipo(LEV.tipo).map(d => levChip("diametro", d.v, d.label, LEV.diametro === d.v)).join("")}
          ${levChip("diametro", "otro", "Otro", LEV.diametro === "otro")}
        </div>
        ${LEV.diametro === "otro" ? `<input type="text" inputmode="decimal" id="lev-diametro-otro" placeholder="Diámetro en pulgadas (ej. 1/2)" class="lev-input-otro" value="${LEV.diametroOtroValor || ""}" >` : ""}`}`}
      </div>` : ""}

      ${LEV.tipo === "Caja Electromecánica UL" ? `
      <div class="lev-section">
        <label>Tamaño de Putty Pad</label>
        <div class="lev-toggle-group">
          ${levChip("puttySize", "7", '7" x 7"', LEV.puttySize === 7)}
          ${levChip("puttySize", "9", '9" x 9"', LEV.puttySize === 9)}
        </div>
      </div>
      <div class="lev-section">
        <label>Instalación</label>
        <div class="lev-toggle-group">
          ${levChip("puttyInst", "Fuera", "Por fuera", LEV.puttyInst === "Fuera")}
          ${(() => {
            const area = levAreaCajaActualCm2();
            const cajaGrande = area !== null && area > UMBRAL_CAJA_PUTTY_CM2;
            return cajaGrande
              ? `<button type="button" class="lev-chip lev-chip-disabled" disabled title="No disponible: la caja supera el umbral">Por dentro</button>`
              : levChip("puttyInst", "Dentro", "Por dentro", LEV.puttyInst === "Dentro");
          })()}
        </div>
        <div class="hint" style="margin-top:6px;">
          ${(() => {
            const area = levAreaCajaActualCm2();
            if (area === null) return "Completá la Dimensión para saber si aplica \"Por dentro\" (caja ≤ 4-11/16\" x 4-11/16\" x 2-1/2\").";
            return area > UMBRAL_CAJA_PUTTY_CM2
              ? "Esta caja supera el umbral — solo se puede instalar por fuera."
              : "Esta caja está dentro del umbral — podés elegir por fuera o por dentro.";
          })()}
        </div>
        <label class="lev-checkbox-row">
          <input type="checkbox" id="lev-pp-plast" ${LEV.puttyPlast ? "checked" : ""}>
          Caja plástica <span class="lev-hint-sticky">— Putty Pad siempre 1 capa</span>
        </label>
      </div>` : ""}

      ${levUsaSelectorMultiple(LEV.tipo) ? `
      <div class="lev-section">
        <label>Material Hilti</label>
        <div class="lev-toggle-group">
          ${levChip("materialMultiple", "Pasta FS ONE MAX", "Pasta FS ONE MAX", LEV.materialMultiple === "Pasta FS ONE MAX")}
          ${levChip("materialMultiple", "Almohadilla CFS-BL", "Almohadilla CFS-BL", LEV.materialMultiple === "Almohadilla CFS-BL")}
          ${levChip("materialMultiple", "Espuma CP 620", "Espuma CP 620", LEV.materialMultiple === "Espuma CP 620")}
        </div>
      </div>` : ""}

      ${LEV.tipo && levEsAislado(LEV.tipo) ? `
      <div class="lev-section">
        <label>Espesor de aislamiento <span class="lev-hint-sticky">· opcional</span></label>
        <div class="lev-chip-grid">
          ${ESPESOR_AISLAMIENTO_COMUNES.map(a => levChip("espesor", a.v, a.label, !LEV.espesorAislamientoOtro && LEV.espesorAislamiento === a.v)).join("")}
          ${levChip("espesor", "otro", "Otro", LEV.espesorAislamientoOtro)}
        </div>
        ${LEV.espesorAislamientoOtro ? `<input type="text" id="lev-espesor-otro" placeholder='Ej. 3/4 o 0.75' class="lev-input-otro" value="${LEV.espesorAislamientoOtroTexto || ""}">` : ""}
      </div>` : ""}

      ${LEV.tipo && levUsaOcupacion(LEV.tipo) ? `
      <div class="lev-section">
        <label>% Ocupación <span class="lev-hint-sticky">· opcional</span></label>
        <input type="number" inputmode="numeric" id="lev-ocupacion" min="0" max="100" step="1" placeholder="Ej. 40" class="lev-input-otro" style="margin-top:0;" value="${LEV.ocupacion}">
      </div>` : ""}

      ${!levOcultaAnular(LEV.tipo) ? `
      <div class="lev-section">
        <label>Anular <span class="lev-hint-sticky">· se recuerda</span></label>
        <div class="lev-chip-grid">
          ${ANULAR_COMUNES.map(a => levChip("anular", a.v, a.label, !LEV.anularOtro && LEV.anular === a.v)).join("")}
          ${levChip("anular", "otro", "Otro", LEV.anularOtro)}
        </div>
        ${LEV.anularOtro ? `<input type="text" id="lev-anular-otro" placeholder='Ej. 5/8 o 0.625' class="lev-input-otro" value="${LEV.anularOtroTexto || ""}">` : ""}
      </div>` : ""}

      <div class="lev-section">
        <label>Barrera <span class="lev-hint-sticky">· se recuerda</span></label>
        <div class="lev-toggle-group">
          ${levChip("barrera", "Pared", "Pared", LEV.barrera === "Pared", LEV.tipo === "Caja Electromecánica UL")}
          ${levChip("barrera", "Entrepiso", "Entrepiso", LEV.barrera === "Entrepiso", LEV.tipo === "Caja Electromecánica UL")}
        </div>
        <div class="lev-toggle-group" style="margin-top:6px;">
          ${levChip("material", "Panel de Yeso", "Panel de yeso", LEV.material === "Panel de Yeso", LEV.barrera === "Entrepiso")}
          ${levChip("material", "Concreto", "Concreto", LEV.material === "Concreto", LEV.tipo === "Caja Electromecánica UL")}
        </div>
        ${LEV.tipo === "Caja Electromecánica UL" ? `<p class="hint" style="margin:6px 0 0;">Las cajas electromecánicas UL solo se instalan en pared de panel de yeso.</p>` : ""}
        ${LEV.barrera === "Pared" ? `
        <label class="lev-checkbox-row ${LEV.tipo === "Caja Electromecánica UL" ? "lev-checkbox-locked" : ""}">
          <input type="checkbox" id="lev-membrana" ${LEV.membrana ? "checked" : ""} ${LEV.tipo === "Caja Electromecánica UL" ? "disabled" : ""}>
          Membrana <span class="lev-hint-sticky">${LEV.tipo === "Caja Electromecánica UL" ? "— siempre activa en cajas electromecánicas UL" : "— sella solo un lado de la pared"}</span>
        </label>` : ""}
      </div>

      <div class="lev-section">
        <label>F Rating <span class="lev-hint-sticky">· solo afecta cajas electromecánicas grandes</span></label>
        <div class="lev-toggle-group">
          ${LEV.tipo === "Caja Electromecánica UL" ? "" : levChip("frating", "-", "-", LEV.fRating === "-")}
          ${levChip("frating", "1 Hora", "1 Hora", LEV.fRating === "1 Hora")}
          ${levChip("frating", "2 Horas", "2 Horas", LEV.fRating === "2 Horas")}
        </div>
      </div>

      <div class="lev-section">
        <label>Cantidad</label>
        <div class="lev-stepper lev-stepper-full">
          <div class="qty-btn-group qty-btn-group-minus">
            <button type="button" data-lev-cant-delta="-10">− 10</button>
            <button type="button" data-lev-cant-delta="-5">− 5</button>
            <button type="button" data-lev-cant-delta="-1">− 1</button>
          </div>
          <input type="number" inputmode="numeric" id="lev-cantidad" value="${LEV.cantidad}" min="1" step="1">
          <div class="qty-btn-group qty-btn-group-plus">
            <button type="button" data-lev-cant-delta="1">+ 1</button>
            <button type="button" data-lev-cant-delta="5">+ 5</button>
            <button type="button" data-lev-cant-delta="10">+ 10</button>
          </div>
        </div>
      </div>

      <div class="lev-section">
        <label>Nota <span class="lev-hint-sticky">· opcional, solo para esta línea</span></label>
        <textarea id="lev-nota" placeholder="Ej. Tubería visible pero no se pudo medir espacio anular exacto" rows="2" class="lev-textarea">${escapeHtml(LEV.nota)}</textarea>
      </div>

      ${fotoSectionHtml("lev", LEV.fotos)}

      ${pinSectionHtml("lev", LEV.editandoId, "penetrante", LEV.pinPendiente)}

      <button type="button" class="primary lev-add-btn" id="lev-btn-agregar" ${LEV.tipo ? "" : "disabled"}>${LEV.editandoId ? "Guardar cambios" : "Añadir"}</button>

      <div class="lev-section">
        <div class="lev-lista-label-row">
          <label>Lista del levantamiento (${grupos.reduce((n, g) => n + g.items.length, 0)})</label>
          <button type="button" id="btn-deshacer-lev-fs" class="lev-undo-link" ${UNDO_STACK.length === 0 ? "disabled" : ""}><svg class="icon"><use href="#i-undo"/></svg>Deshacer</button>
        </div>
        ${renderListaAgrupadaHTML(grupos)}
      </div>
    </div>
  `;

  attachLevantamientoEvents();
}

function attachLevantamientoEvents() {
  const cont = document.getElementById("levantamiento-content");
  if (!cont) return;

  const btnDeshacerFs = document.getElementById("btn-deshacer-lev-fs");
  if (btnDeshacerFs) btnDeshacerFs.addEventListener("click", deshacerCambio);

  const zonaEl = document.getElementById("lev-zona");
  if (zonaEl) zonaEl.addEventListener("input", () => { LEV.zona = zonaEl.value; });
  const nivelEl = document.getElementById("lev-nivel");
  if (nivelEl) nivelEl.addEventListener("input", () => { LEV.nivel = nivelEl.value; });
  const btnNotaZonaActiva = document.getElementById("lev-btn-nota-zona-activa");
  if (btnNotaZonaActiva) btnNotaZonaActiva.addEventListener("click", () => abrirModalNotaZona(LEV.zona, LEV.nivel));

  const dimA = document.getElementById("lev-dimA");
  if (dimA) dimA.addEventListener("input", () => { LEV.dimA = dimA.value; });
  const dimB = document.getElementById("lev-dimB");
  if (dimB) dimB.addEventListener("input", () => { LEV.dimB = dimB.value; });
  const profCaja = document.getElementById("lev-profCaja");
  if (profCaja) profCaja.addEventListener("input", () => { LEV.profCaja = profCaja.value; });
  const diametroLibre = document.getElementById("lev-diametro-libre");
  if (diametroLibre) diametroLibre.addEventListener("input", () => { LEV.diametroLibre = diametroLibre.value; });

  const diamOtro = document.getElementById("lev-diametro-otro");
  if (diamOtro) diamOtro.addEventListener("input", () => { LEV.diametroOtroValor = diamOtro.value; });

  const espesorOtro = document.getElementById("lev-espesor-otro");
  if (espesorOtro) espesorOtro.addEventListener("input", () => { LEV.espesorAislamientoOtroTexto = espesorOtro.value; });

  const ocupacionEl = document.getElementById("lev-ocupacion");
  if (ocupacionEl) ocupacionEl.addEventListener("input", () => { LEV.ocupacion = ocupacionEl.value; });

  const anularOtro = document.getElementById("lev-anular-otro");
  if (anularOtro) anularOtro.addEventListener("input", () => { LEV.anularOtroTexto = anularOtro.value; });

  const ppPlastEl = document.getElementById("lev-pp-plast");
  if (ppPlastEl) ppPlastEl.addEventListener("change", () => { LEV.puttyPlast = ppPlastEl.checked; });

  const membranaEl = document.getElementById("lev-membrana");
  if (membranaEl) membranaEl.addEventListener("change", () => { LEV.membrana = membranaEl.checked; });

  const notaEl = document.getElementById("lev-nota");
  if (notaEl) notaEl.addEventListener("input", () => { LEV.nota = notaEl.value; });

  const fotoInput = document.getElementById("lev-foto-input");
  if (fotoInput) fotoInput.addEventListener("change", async () => {
    const file = fotoInput.files && fotoInput.files[0];
    if (!file) return;
    try {
      const dataUrl = await comprimirFotoFile(file);
      LEV.fotos.push(dataUrl);
      renderLevantamiento();
    } catch (e) {
      mostrarToast("No se pudo procesar la foto. Probá de nuevo.", "error");
    }
  });
  document.querySelectorAll("[data-lev-foto-quitar-idx]").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = parseInt(btn.dataset.levFotoQuitarIdx, 10);
      LEV.fotos.splice(idx, 1);
      renderLevantamiento();
    });
  });
  const btnPlanoPin = document.getElementById("lev-btn-plano-pin");
  if (btnPlanoPin) btnPlanoPin.addEventListener("click", () => {
    if (LEV.editandoId != null) {
      abrirVisorPlanos({ filaId: LEV.editandoId, filaTipo: "penetrante" });
    } else {
      abrirVisorPlanos({ borrador: true, onColocar: (ubicacion) => { LEV.pinPendiente = ubicacion; renderLevantamiento(); } });
    }
  });
  const btnPlanoPinModificar = document.getElementById("lev-btn-plano-pin-modificar");
  if (btnPlanoPinModificar) btnPlanoPinModificar.addEventListener("click", () => {
    abrirVisorPlanos({ filaId: LEV.editandoId, filaTipo: "penetrante" });
  });
  const btnPlanoPinQuitar = document.getElementById("lev-btn-plano-pin-quitar");
  if (btnPlanoPinQuitar) btnPlanoPinQuitar.addEventListener("click", () => {
    if (LEV.editandoId != null) {
      const existente = buscarPinDeFila(LEV.editandoId, "penetrante");
      if (existente) existente.plano.pines = existente.plano.pines.filter(p => p.id !== existente.pin.id);
      marcarCambio();
    } else {
      LEV.pinPendiente = null;
    }
    renderLevantamiento();
  });

  const cantInput = document.getElementById("lev-cantidad");
  if (cantInput) cantInput.addEventListener("input", () => {
    const v = parseInt(cantInput.value, 10);
    LEV.cantidad = isNaN(v) || v < 1 ? 1 : v;
  });
  cont.querySelectorAll("[data-lev-cant-delta]").forEach(btn => {
    btn.addEventListener("click", () => {
      const delta = parseInt(btn.dataset.levCantDelta, 10);
      LEV.cantidad = Math.max(1, (LEV.cantidad || 1) + delta);
      renderLevantamiento();
    });
  });

  cont.querySelectorAll("[data-lev-grupo]").forEach(btn => {
    btn.addEventListener("click", () => {
      const grupo = btn.dataset.levGrupo;
      let valor = btn.dataset.levValor;
      if (grupo === "familia") {
        const f = LEV_FAMILIAS.find(x => x.id === valor);
        if (f && LEV.familia === valor && (LEV.tipo || f.viga)) {
          // mismo botón otra vez: no hace nada (no borra lo ya elegido)
        } else if (f) {
          LEV.familia = valor;
          levResetPorTipo(f.viga ? null : f.tipos[0]); // siempre arranca "Sin aislar" (Ducto: rectangular)
        }
      } else if (grupo === "aislamiento") {
        const f = LEV_FAMILIAS.find(x => x.id === LEV.familia);
        const ais = valor === "si";
        if (f && f.ducto) LEV.tipo = levTipoDucto(/Redondo/.test(LEV.tipo || ""), ais);
        else if (f && f.aislable) LEV.tipo = f.tipos[ais ? 1 : 0];
        LEV.espesorAislamiento = ""; LEV.espesorAislamientoOtro = false;
      } else if (grupo === "forma") {
        LEV.tipo = levTipoDucto(valor === "red", levEsAislado(LEV.tipo || ""));
        LEV.dimA = ""; LEV.dimB = ""; LEV.diametroLibre = ""; LEV.espesorAislamiento = ""; LEV.espesorAislamientoOtro = false;
      } else if (grupo === "subviga") {
        if (LEV.tipo && levUsaDimAB(LEV.tipo) && levUsaDimAB(valor)) LEV.tipo = valor; // conserva A×B ya escritos
        else levResetPorTipo(valor);
      } else if (grupo === "tipo") {
        levResetPorTipo(valor);
      } else if (grupo === "vacioModo") {
        LEV.vacioModo = valor;
        LEV.diametro = ""; LEV.dimA = ""; LEV.dimB = "";
      } else if (grupo === "dimUnidad") {
        if (valor !== LEV.dimUnidad) {
          const factor = valor === "in" ? (1 / 2.54) : 2.54;
          const conv = (v) => (v === "" || v === null || isNaN(parseFloat(v))) ? v : Math.round(parseFloat(v) * factor * 100) / 100;
          LEV.dimA = conv(LEV.dimA); LEV.dimB = conv(LEV.dimB); LEV.profCaja = conv(LEV.profCaja);
          LEV.dimUnidad = valor;
        }
      } else if (grupo === "diametro") {
        LEV.diametro = valor === "otro" ? "otro" : parseFloat(valor);
      } else if (grupo === "espesor") {
        if (valor === "otro") { LEV.espesorAislamientoOtro = true; }
        else { LEV.espesorAislamientoOtro = false; LEV.espesorAislamiento = parseFloat(valor); }
      } else if (grupo === "anular") {
        if (valor === "otro") { LEV.anularOtro = true; }
        else { LEV.anularOtro = false; LEV.anular = parseFloat(valor); }
      } else if (grupo === "barrera") {
        LEV.barrera = valor;
        if (valor === "Entrepiso") { LEV.material = "Concreto"; LEV.membrana = false; }
      } else if (grupo === "material") {
        LEV.material = valor;
      } else if (grupo === "frating") {
        LEV.fRating = valor;
      } else if (grupo === "puttySize") {
        LEV.puttySize = parseInt(valor, 10);
      } else if (grupo === "puttyInst") {
        LEV.puttyInst = valor;
      } else if (grupo === "materialMultiple") {
        LEV.materialMultiple = valor;
      } else if (grupo === "cajaPreset") {
        aplicarPresetCaja(valor);
      }
      renderLevantamiento();
    });
  });

  const btnAgregar = document.getElementById("lev-btn-agregar");
  if (btnAgregar) btnAgregar.addEventListener("click", agregarDesdeLevantamiento);

  const btnCancelarEdicion = document.getElementById("lev-cancelar-edicion");
  if (btnCancelarEdicion) btnCancelarEdicion.addEventListener("click", () => {
    if (LEV._filaRespaldo) { ROWS.push(LEV._filaRespaldo); LEV._filaRespaldo = null; marcarCambio(); }
    LEV.editandoId = null; LEV.tipo = null; LEV.familia = null; LEV.diametro = ""; LEV.dimA = ""; LEV.dimB = ""; LEV.cantidad = 1;
    renderLevantamiento();
  });

  cont.querySelectorAll("[data-lev-del-btn]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levDelBtn);
      const idx = ROWS.findIndex(r => r._id === id);
      if (idx !== -1) borrarConConfirmacionSiHayFotos(ROWS[idx], () => {
        const i2 = ROWS.findIndex(r => r._id === id);
        if (i2 !== -1) { pushUndo(); ROWS.splice(i2, 1); renderLevantamiento(); marcarCambio(); }
      });
    });
  });

  cont.querySelectorAll("[data-lev-qty-btn]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levQtyBtn);
      const delta = parseInt(btn.dataset.delta, 10);
      const row = ROWS.find(r => r._id === id);
      if (row) {
        pushUndo();
        row.C = Math.max(1, n(row.C) + delta);
        renderLevantamiento();
        marcarCambio();
      }
    });
  });

  cont.querySelectorAll("[data-lev-edit-btn]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levEditBtn);
      editarItemLevantamiento(id);
    });
  });

  adjuntarAccionesZona(cont);
}

function editarItemLevantamiento(id, abrirFullscreen) {
  const idx = ROWS.findIndex(r => r._id === id);
  if (idx === -1) return;
  const row = ROWS[idx];
  const usaDim = levUsaDimAB(row.L);

  LEV.zona = row.A || ""; LEV.nivel = row.B || "";
  LEV.tipo = row.L;
  LEV.familia = levFamiliaDeTipo(row.L);
  LEV.vacioModo = "dim";
  LEV.dimUnidad = "cm";
  if (levUsaDiametroLibre(row.L)) {
    LEV.diametroLibre = row.F !== "" ? String(Math.round((n(row.F) / 2.54) * 100) / 100) : "";
    LEV.dimA = ""; LEV.dimB = ""; LEV.diametro = "";
  } else if (usaDim) { LEV.dimA = row.F; LEV.dimB = row.G; LEV.diametro = ""; }
  else if (levUsaDiametroCable(row.L)) {
    LEV.diametro = "otro";
    LEV.diametroOtroValor = row.D;
  } else {
    const esComun = levDiametrosParaTipo(row.L).some(d => d.v === row.D);
    LEV.diametro = esComun ? row.D : "otro";
    LEV.diametroOtroValor = esComun ? "" : row.D;
  }
  LEV.profCaja = row.L === "Caja Electromecánica UL" ? row.H : "";
  if (row.L === "Caja Electromecánica UL") {
    const match = Object.entries(CAJA_PRESETS).find(([, [a, b, h]]) => a === n(row.F) && b === n(row.G) && h === n(row.H));
    LEV.cajaPreset = match ? match[0] : "custom";
  }
  if (levEsAislado(row.L)) {
    const espComun = ESPESOR_AISLAMIENTO_COMUNES.some(a => a.v === row.E);
    LEV.espesorAislamientoOtro = !espComun;
    LEV.espesorAislamiento = espComun ? row.E : "";
    LEV.espesorAislamientoOtroTexto = espComun ? "" : String(row.E);
  } else {
    LEV.espesorAislamiento = ""; LEV.espesorAislamientoOtro = false;
  }
  LEV.ocupacion = levUsaOcupacion(row.L) && row.J ? String(Math.round(n(row.J) * 100)) : "";
  const anularComun = ANULAR_COMUNES.some(a => a.v === row.I);
  LEV.anularOtro = !anularComun;
  LEV.anular = anularComun ? row.I : LEV.anular;
  LEV.anularOtroTexto = anularComun ? "" : String(row.I);
  LEV.barrera = row.M; LEV.material = row.N; LEV.fRating = row.O; LEV.membrana = !!row.MEM;
  LEV.cantidad = row.C;
  LEV.puttySize = row.PPSIZE || 7;
  LEV.puttyInst = row.PPINST || "Fuera";
  LEV.puttyPlast = !!row.PPPLAST;
  LEV.materialMultiple = levUsaSelectorMultiple(row.L) && ["Pasta FS ONE MAX", "Almohadilla CFS-BL", "Espuma CP 620"].includes(row.P) ? row.P : "Pasta FS ONE MAX";
  LEV.nota = row.R || "";
  LEV.fotos = (row.fotos || (row.foto ? [row.foto] : [])).slice();
  LEV.pinPendiente = null;
  LEV.editandoId = id;

  LEV._filaRespaldo = Object.assign({}, row);
  ROWS.splice(idx, 1);

  if (abrirFullscreen) {
    abrirLevantamiento();
  } else {
    renderLevantamiento();
    const cont = document.getElementById("levantamiento-content");
    if (cont) cont.scrollTop = 0;
    const wrapper = document.getElementById("levantamiento-fullscreen");
    if (wrapper) wrapper.scrollTop = 0;
  }
}

function agregarDesdeLevantamiento() {
  if (!LEV.tipo) return;
  const diametroLibreActivo = levUsaDiametroLibre(LEV.tipo);
  const modoRedondo = levPermiteVacioRedondo(LEV.tipo) && LEV.vacioModo === "diametro";
  const usaDim = levUsaDimAB(LEV.tipo) && !modoRedondo && !diametroLibreActivo;

  let anularVal = 0;
  if (!levOcultaAnular(LEV.tipo)) {
    anularVal = LEV.anular;
    if (LEV.anularOtro) {
      const parsed = parseFraccion(LEV.anularOtroTexto || "");
      if (parsed === null) { mostrarToast("Ingresá un espacio anular válido (ej. 0.5 o 5/8).", "error"); return; }
      anularVal = parsed;
      LEV.anular = parsed;
    }
  }

  let diametroVal = "";
  if (diametroLibreActivo) {
    diametroVal = parseFraccion(String(LEV.diametroLibre || ""));
    if (diametroVal === null || diametroVal <= 0) { mostrarToast("Ingresá el diámetro del ducto en pulgadas.", "error"); return; }
  } else if (!usaDim) {
    if (LEV.diametro === "otro" || levUsaDiametroCable(LEV.tipo)) {
      diametroVal = parseFraccion(String(document.getElementById("lev-diametro-otro")?.value || ""));
      if (diametroVal === null) { mostrarToast("Ingresá un diámetro válido.", "error"); return; }
    } else if (LEV.diametro !== "") {
      diametroVal = LEV.diametro;
    } else {
      mostrarToast("Elegí un diámetro para este penetrante.", "error");
      return;
    }
  }
  let dimA = "", dimB = "";
  if (usaDim) {
    dimA = parseFloat(LEV.dimA); dimB = parseFloat(LEV.dimB);
    if (isNaN(dimA) || isNaN(dimB) || dimA <= 0 || dimB <= 0) {
      mostrarToast("Ingresá la Dimensión A y B para este penetrante.", "error");
      return;
    }
    if (LEV.dimUnidad === "in") { dimA *= 2.54; dimB *= 2.54; }
  } else if (diametroLibreActivo) {
    const diamCm = n(diametroVal) * 2.54;
    dimA = diamCm; dimB = diamCm;
  }

  let profCajaVal = "";
  let ppInstFinal = LEV.puttyInst;
  if (LEV.tipo === "Caja Electromecánica UL") {
    profCajaVal = parseFloat(LEV.profCaja);
    if (isNaN(profCajaVal) || profCajaVal <= 0) {
      mostrarToast("Ingresá la Profundidad de la caja.", "error");
      return;
    }
    if (LEV.dimUnidad === "in") profCajaVal *= 2.54;
    const areaCajaCm2 = dimA * dimB + 2 * dimA * profCajaVal + 2 * dimB * profCajaVal;
    if (areaCajaCm2 > UMBRAL_CAJA_PUTTY_CM2) ppInstFinal = "Fuera";
  }

  let espesorVal = 0;
  if (levEsAislado(LEV.tipo)) {
    if (LEV.espesorAislamientoOtro) {
      const parsedEsp = parseFraccion(LEV.espesorAislamientoOtroTexto || "");
      if (parsedEsp === null) { mostrarToast("Ingresá un espesor de aislamiento válido (ej. 1 o 3/4), o dejalo sin marcar si no aplica.", "error"); return; }
      espesorVal = parsedEsp;
    } else if (LEV.espesorAislamiento !== "") {
      espesorVal = LEV.espesorAislamiento;
    }
  }

  let ocupacionVal = 0;
  if (levUsaOcupacion(LEV.tipo) && LEV.ocupacion !== "") {
    const pct = parseFloat(LEV.ocupacion);
    if (isNaN(pct) || pct < 0 || pct > 100) { mostrarToast("El % de ocupación debe estar entre 0 y 100.", "error"); return; }
    ocupacionVal = pct / 100;
  }

  const nueva = Object.assign(nuevaFila(), {
    A: LEV.zona, B: LEV.nivel, C: LEV.cantidad,
    D: (usaDim || diametroLibreActivo) ? "" : diametroVal, E: espesorVal,
    F: (usaDim || diametroLibreActivo) ? dimA : "", G: (usaDim || diametroLibreActivo) ? dimB : "", H: profCajaVal,
    I: anularVal, J: ocupacionVal,
    L: LEV.tipo, M: LEV.barrera, N: LEV.material, O: (LEV.tipo === "Caja Electromecánica UL" && LEV.fRating === "-") ? "1 Hora" : LEV.fRating, MEM: LEV.barrera === "Pared" && LEV.membrana, R: LEV.nota,
    fotos: LEV.fotos.slice(),
    PPSIZE: LEV.tipo === "Caja Electromecánica UL" ? LEV.puttySize : 7,
    PPINST: LEV.tipo === "Caja Electromecánica UL" ? ppInstFinal : "Fuera",
    PPPLAST: LEV.tipo === "Caja Electromecánica UL" && !!LEV.puttyPlast,
    P: levUsaSelectorMultiple(LEV.tipo) ? LEV.materialMultiple : materialRecomendado(LEV.tipo, usaDim ? null : diametroVal),
  });
  if (LEV.editandoId != null) nueva._id = LEV.editandoId;
  if (ROWS.length > 0 && ROWS.every(r => !tieneDatosMinimos(r))) {
    ROWS = [];
  }

  ROWS.unshift(nueva);
  LEV._filaRespaldo = null;

  if (LEV.pinPendiente) {
    confirmarPinPendiente(LEV.pinPendiente, nueva._id, "penetrante");
    LEV.pinPendiente = null;
  }

  const fueEdicion = !!LEV.editandoId;
  LEV.diametro = ""; LEV.dimA = ""; LEV.dimB = ""; LEV.profCaja = ""; LEV.vacioModo = "dim"; LEV.diametroLibre = "";
  LEV.espesorAislamiento = ""; LEV.espesorAislamientoOtro = false; LEV.ocupacion = ""; LEV.cantidad = 1; LEV.editandoId = null; LEV.nota = ""; LEV.fotos = []; LEV.pinPendiente = null;
  LEV.tipo = null; LEV.familia = null; // vuelve arriba con ningún tipo elegido

  marcarCambio();
  renderLevantamiento();
  const levFs = document.getElementById("levantamiento-fullscreen");
  if (levFs) levFs.scrollTop = 0;
  const levContent = document.getElementById("levantamiento-content");
  if (levContent) levContent.scrollTop = 0;
  mostrarToast(fueEdicion ? "Cambios guardados." : `Agregado: ${nueva.C}x ${nueva.L}`);
}

const PRODUCTOS_POR_TIPO = {
  "Tubería Metal": ["Pasta FS ONE MAX","Sellador CP 606","Sellador CFS SIL GG"],
  "Tubería Metal Aislado": ["Pasta FS ONE MAX","Sellador CP 606","Sellador CFS SIL GG"],
  "Tubería Cobre Aislado HVAC": ["Cinta con Collar Metálico CP 648-E/ER","Cinta sin Collar Metálico CP 648-E","Collarín CP 643N/644"],
  "Tubería EMT": ["Pasta FS ONE MAX","Sellador CP 606","Sellador CFS SIL GG"],
  "Tubería Combustible (PVC, CPVC, PEX, PP-R)": ["Pasta FS ONE MAX","Cinta con Collar Metálico CP 648-E/ER","Cinta sin Collar Metálico CP 648-E","Collarín CP 643N/644","Sellador CP 606","Sellador CFS SIL GG"],
  "Tubería Combustible Aislada (PVC, CPVC, PEX, PP-R)": ["Pasta FS ONE MAX","Cinta con Collar Metálico CP 648-E/ER","Cinta sin Collar Metálico CP 648-E","Collarín CP 643N/644","Sellador CP 606","Sellador CFS SIL GG"],
  "Bandeja de Cables": ["Pasta FS ONE MAX","Espuma CP 620","Almohadilla CFS-BL","Sellador CFS SIL GG"],
  "Cable Armado": ["Pasta FS ONE MAX"],
  "Cables en Paso Repenetrable": ['Manga CP 653 4"','Paso de cables MSL M 3"x4"','Paso de cables MSL L 6"x4"'],
  "Cables Sueltos": ["Pasta FS ONE MAX","Sellador CP 606","Sellador CFS SIL GG"],
  "Caja Electromecánica UL": ["Putty Pad CP 617"],
  "Ducto Rectangular": ["Pasta FS ONE MAX","Sellador CP 606","Sellador CFS SIL GG"],
  "Ducto Rectangular Aislado": ["Pasta FS ONE MAX","Sellador CP 606","Sellador CFS SIL GG"],
  "Ducto Redondo": ["Pasta FS ONE MAX","Sellador CP 606","Sellador CFS SIL GG"],
  "Ducto Redondo Aislado": ["Pasta FS ONE MAX","Sellador CP 606","Sellador CFS SIL GG"],
  "Pasante Múltiple": ["Pasta FS ONE MAX","Espuma CP 620","Almohadilla CFS-BL","Mortero CP 637","Sellador CP 606","Sellador CFS SIL GG"],
  "Vacío": ["Pasta FS ONE MAX","Espuma CP 620","Almohadilla CFS-BL","Mortero CP 637","Sellador CP 606","Sellador CFS SIL GG"],
  "Viga W": ["Pasta FS ONE MAX","Sellador CP 606"],
  "Viga Canal": ["Pasta FS ONE MAX","Sellador CP 606"],
  "Viga Tubo Rectangular": ["Pasta FS ONE MAX","Sellador CP 606"],
  "Viga Angular": ["Pasta FS ONE MAX","Sellador CP 606"],
  "Viga Concreto": ["Pasta FS ONE MAX","Sellador CP 606"],
  "Viga Tensor Redondo": ["Pasta FS ONE MAX","Sellador CP 606"],
};

const PROD_LABEL = {
  "Pasta FS ONE MAX": "Pasta FS ONE MAX",
  "Cinta con Collar Metálico CP 648-E/ER": "Cinta + Collar",
  "Cinta sin Collar Metálico CP 648-E": "Cinta sin Collar",
  "Collarín CP 643N/644": "Collarín 643N/644",
  "Sellador CP 606": "Sellador CP 606",
  "Sellador CFS SIL GG": "Sellador SIL GG",
  "Espuma CP 620": "Espuma CP 620",
  "Almohadilla CFS-BL": "Almohadilla CFS-BL",
  "Mortero CP 637": "Mortero CP 637",
  'Manga CP 653 4"': 'Manga CP 653 4"',
  'Paso de cables MSL M 3"x4"': 'MSL M 3"x4"',
  'Paso de cables MSL L 6"x4"': 'MSL L 6"x4"',
  "Putty Pad CP 617": "Putty Pad CP 617",
};

function esVistaMovil() {
  try { return !!(window.matchMedia && window.matchMedia("(max-width: 899px)").matches); } catch (e) { return false; }
}

function zonaFilaMovilHTML(tipo, g, columnas) {
  const attrs = `data-zona-raw="${escapeHtml(g.zonaRaw)}" data-nivel="${escapeHtml(g.nivel)}" data-lev-tipo="${tipo}"`;
  const nota = NOTAS_ZONA[claveNotaZona(g.zonaRaw, g.nivel)];
  return `<tbody class="lev-mt-zona"><tr><td colspan="${columnas || 5}">
    <button type="button" class="lev-zona-titulo" data-lev-zona-renombrar="1" ${attrs} aria-label="Renombrar zona y nivel"><span class="lev-zona-titulo-txt">${escapeHtml(tituloZona(g.zonaRaw, g.nivel))}</span><svg class="icon"><use href="#i-edit"/></svg></button>
    ${nota ? `<button type="button" class="lev-zona-nota-box" data-lev-zona-nota="1" ${attrs}><strong>Nota de zona</strong><span>${escapeHtml(nota)}</span></button>` : ""}
  </td></tr></tbody>`;
}

function camaraYPinMovilHTML(r, tipo) {
  const pin = buscarPinDeFila(r._id, tipo === "junta" ? "junta" : "penetrante")
    ? `<button class="icon-btn" data-lev-ver-pin="${r._id}" data-lev-ver-pin-tipo="${tipo === "junta" ? "junta" : "penetrante"}" aria-label="Ver ubicación en plano"><svg class="icon"><use href="#i-pin"/></svg></button>` : "";
  const nf = r.fotos ? r.fotos.length : 0;
  const cam = nf
    ? `<button class="icon-btn" data-lev-ver-fotos="${r._id}" ${tipo === "junta" ? 'data-lev-ver-fotos-tipo="junta"' : ""} aria-label="Ver fotos"><svg class="icon"><use href="#i-camera"/></svg><span class="lev-foto-count">${nf}</span></button>` : "";
  return pin + cam;
}

function renderTablaMovilPenetrantesHTML(grupos) {
  let alt = 0;
  const cuerpo = grupos.map(g => zonaFilaMovilHTML("pen", g) + g.items.map(r => {
    const c = computeRow(r, CONFIG);
    const esAisl = n(r.E) > 0;
    const esRedondoLibre = levUsaDiametroLibre(r.L) && r.F !== "";
    let dim = "";
    if (r.D !== "") dim = " " + formatFraccionPulgadas(r.D) + (esAisl ? ` (+${formatFraccionPulgadas(r.E)} aisl)` : "");
    else if (esRedondoLibre) dim = ` ⌀${formatFraccionPulgadas(n(r.F) / 2.54)}`;
    else if (r.F !== "") dim = ` ${r.F}×${r.G}${r.H !== "" ? "×" + r.H : ""} cm` + (esAisl ? ` (+${formatFraccionPulgadas(r.E)} aisl)` : "");
    const opcs = PRODUCTOS_POR_TIPO[r.L] || [];
    const prod = opcs.length <= 1
      ? `<span class="lev-mt-prod-txt">${escapeHtml(PROD_LABEL[r.P] || r.P) || "—"}</span>`
      : `<select class="cell-input lev-prod-select lev-mt-prod" data-lev-prod-id="${r._id}">${opcs.map(p => `<option value="${escapeHtml(p)}" ${p === r.P ? "selected" : ""}>${escapeHtml(PROD_LABEL[p] || p)}</option>`).join("")}</select>`;
    const kv = [];
    if (r.O && r.O !== "-") kv.push(`<span><b>F Rating</b> ${escapeHtml(r.O)}</span>`);
    if (!levOcultaAnular(r.L)) kv.push(`<span><b>Anular</b> ${formatFraccionPulgadas(r.I)}</span>`);
    if (levUsaOcupacion(r.L) && r.J) kv.push(`<span><b>Ocup.</b> ${Math.round(n(r.J) * 100)}%</span>`);
    const esp = formatEspesorPenetrante(r.P, c.V);
    if (esp !== "—") kv.push(`<span><b>Espesor</b> ${esp}</span>`);
    if (r.P === MAT_CINTA_CON || r.P === MAT_CINTA_SIN) kv.push(`<span><b>Vueltas</b> ${vueltasCintaPenetrante(r)}</span>`);
    const esCaja = r.L === "Caja Electromecánica UL";
    const extraCaja = esCaja ? `${r.PPINST === "Dentro" ? "Por dentro" : "Por fuera"}${r.PPPLAST ? " · plástica" : ""}` : "";
    const res = detalleCalculoTexto(c);
    const gris = [extraCaja, res !== "—" ? res : ""].filter(Boolean).join(" · ");
    const ulOk = c.Qtext && c.Qtext !== "-" && !["Sin sistema", "Cambiar material a Pasta FS ONE MAX", "Cambiar material a pasta FS ONE MAX"].includes(c.Qtext);
    const ul = ulOk ? `<span class="lev-mt-ul-lbl">Sistema UL</span><a href="${escapeHtml(c.Qlink || "")}" target="_blank" rel="noopener" class="badge badge-ok" title="${escapeHtml(c.Qtext)}">${escapeHtml(c.Qtext.split(" ")[0])}</a>` : "";
    return `<tbody class="lev-mt-bloque ${(alt++ % 2) ? "b2" : "b1"}">
      <tr class="lev-mt-main">
        <td class="lev-mt-cant" rowspan="2">${r.C}</td>
        <td class="lev-mt-pen">${escapeHtml(TIPO_LABEL_CORTO[r.L] || r.L)}${escapeHtml(dim)}</td>
        <td class="lev-mt-bar">${escapeHtml(r.M)}<small>${escapeHtml(r.N)}${r.MEM ? " · membrana" : ""}</small></td>
        <td class="lev-mt-prodtd">${prod}</td>
        <td class="lev-mt-acc"><button class="icon-btn" data-lev-edit-btn="${r._id}" aria-label="Editar"><svg class="icon"><use href="#i-edit"/></svg></button></td>
      </tr>
      <tr class="lev-mt-det"><td colspan="3"><div class="lev-mt-grid">
        <div class="lev-mt-izq">
          ${kv.length ? `<div class="lev-mt-kv">${kv.join("")}</div>` : ""}
          ${gris ? `<div class="lev-mt-gris">${escapeHtml(gris)}</div>` : ""}
          ${r.R ? `<div class="lev-mt-nota">Nota: ${escapeHtml(r.R)}</div>` : ""}
        </div>
        <div class="lev-mt-der">${ul}<span class="lev-mt-iconos">${camaraYPinMovilHTML(r, "pen")}</span></div>
      </div></td><td class="lev-mt-acc lev-mt-acc-del"><button class="icon-btn icon-danger" data-lev-del-btn="${r._id}" aria-label="Eliminar"><svg class="icon"><use href="#i-trash"/></svg></button></td></tr>
    </tbody>`;
  }).join("")).join("");
  return `<div class="lev-mt-wrap"><table class="lev-mt">
    <colgroup><col style="width:10%"><col style="width:27%"><col style="width:18%"><col style="width:33%"><col style="width:12%"></colgroup>
    <thead><tr><th>Cant.</th><th>Penetrante</th><th>Barrera</th><th>Producto</th><th></th></tr></thead>
    ${cuerpo}</table></div>`;
}

function renderTablaMovilJuntasHTML(grupos) {
  let alt = 0;
  const cuerpo = grupos.map(g => zonaFilaMovilHTML("junta", g) + g.items.map(r => {
    const f = computeSingleJuntaRow(r);
    const lanaUnid = r.calcularLana ? lanaUnidadesSinRedondear(f) * r.cantidad : 0;
    const kv = [`<span><b>Long.</b> ${limpiarNumCm(r.longitud)} cm</span>`, `<span><b>Ancho</b> ${limpiarNumCm(r.ancho)} cm</span>`];
    if (f.espesorProductoIn !== null) kv.push(`<span><b>Espesor</b> ${formatFraccionPulgadas(f.espesorProductoIn)}</span>`);
    const gris = [`Sellador: ${roundup(f.volumenSellador * r.cantidad, 0)} cm³`, lanaUnid > 0 ? `Lana: ${lanaUnid.toFixed(2)} unid.` : ""].filter(Boolean).join(" · ");
    return `<tbody class="lev-mt-bloque ${(alt++ % 2) ? "b2" : "b1"}">
      <tr class="lev-mt-main">
        <td class="lev-mt-cant" rowspan="2">${r.cantidad}</td>
        <td class="lev-mt-pen">${escapeHtml(juntaLabelCorta(r, f.superiorInferior))}</td>
        <td class="lev-mt-bar">${escapeHtml(barrerasLabelCorto(r.barreras))}</td>
        <td class="lev-mt-prodtd"><span class="lev-mt-prod-txt">${escapeHtml(r.producto)}</span></td>
        <td class="lev-mt-acc"><button class="icon-btn" data-levj-tab-edit="${r._id}" aria-label="Editar"><svg class="icon"><use href="#i-edit"/></svg></button></td>
      </tr>
      <tr class="lev-mt-det"><td colspan="3"><div class="lev-mt-grid">
        <div class="lev-mt-izq">
          <div class="lev-mt-kv">${kv.join("")}</div>
          <div class="lev-mt-gris">${escapeHtml(gris)}</div>
          ${r.nota ? `<div class="lev-mt-nota">Nota: ${escapeHtml(r.nota)}</div>` : ""}
        </div>
        <div class="lev-mt-der"><span class="lev-mt-iconos">${camaraYPinMovilHTML(r, "junta")}</span></div>
      </div></td><td class="lev-mt-acc lev-mt-acc-del"><button class="icon-btn icon-danger" data-levj-tab-del="${r._id}" aria-label="Eliminar"><svg class="icon"><use href="#i-trash"/></svg></button></td></tr>
    </tbody>`;
  }).join("")).join("");
  return `<div class="lev-mt-wrap"><table class="lev-mt">
    <colgroup><col style="width:10%"><col style="width:27%"><col style="width:18%"><col style="width:33%"><col style="width:12%"></colgroup>
    <thead><tr><th>Cant.</th><th>Junta</th><th>Barreras</th><th>Producto</th><th></th></tr></thead>
    ${cuerpo}</table></div>`;
}

function renderTablaAnchaPenetrantesHTML(grupos) {
  let alt = 0;
  const cuerpo = grupos.map(g => zonaFilaMovilHTML("pen", g, 11) + g.items.map(r => {
    const c = computeRow(r, CONFIG);
    const esAisl = n(r.E) > 0;
    const esRedondoLibre = levUsaDiametroLibre(r.L) && r.F !== "";
    let dim = "";
    if (r.D !== "") dim = " " + formatFraccionPulgadas(r.D) + (esAisl ? ` (+${formatFraccionPulgadas(r.E)} aisl)` : "");
    else if (esRedondoLibre) dim = ` ⌀${formatFraccionPulgadas(n(r.F) / 2.54)}`;
    else if (r.F !== "") dim = ` ${r.F}×${r.G}${r.H !== "" ? "×" + r.H : ""} cm` + (esAisl ? ` (+${formatFraccionPulgadas(r.E)} aisl)` : "");
    const opcs = PRODUCTOS_POR_TIPO[r.L] || [];
    const prod = opcs.length <= 1
      ? `<span>${escapeHtml(PROD_LABEL[r.P] || r.P) || "—"}</span>`
      : `<select class="cell-input lev-prod-select" data-lev-prod-id="${r._id}">${opcs.map(pp => `<option value="${escapeHtml(pp)}" ${pp === r.P ? "selected" : ""}>${escapeHtml(PROD_LABEL[pp] || pp)}</option>`).join("")}</select>`;
    const extra = [];
    if (r.L === "Caja Electromecánica UL") extra.push(`${r.PPINST === "Dentro" ? "Por dentro" : "Por fuera"}${r.PPPLAST ? " · plástica" : ""}`);
    if (levUsaOcupacion(r.L) && r.J) extra.push(`Ocup. ${Math.round(n(r.J) * 100)}%`);
    const res = detalleCalculoTexto(c);
    const calcLista = res !== "—" ? res.split(" · ") : [];
    const calcInline = calcLista.length ? `<small class="lev-wt-calc-inline">${escapeHtml(calcLista.join(" · "))}</small>` : "";
    const calcCol = calcLista.length ? calcLista.map(x => `<div>${escapeHtml(x)}</div>`).join("") : "—";
    const ulOk = c.Qtext && c.Qtext !== "-" && !["Sin sistema", "Cambiar material a Pasta FS ONE MAX", "Cambiar material a pasta FS ONE MAX"].includes(c.Qtext);
    const ul = ulOk ? `<a href="${escapeHtml(c.Qlink || "")}" target="_blank" rel="noopener" class="badge badge-ok" title="${escapeHtml(c.Qtext)}">${escapeHtml(c.Qtext.split(" ")[0])}</a>` : "—";
    const esp = formatEspesorPenetrante(r.P, c.V);
    return `<tbody class="lev-mt-bloque ${(alt++ % 2) ? "b2" : "b1"}"><tr>
      <td class="lev-mt-cant">${r.C}</td>
      <td><span class="pn">${escapeHtml(TIPO_LABEL_CORTO[r.L] || r.L)}${escapeHtml(dim)}</span>${extra.length ? `<small>${escapeHtml(extra.join(" · "))}</small>` : ""}${calcInline}${r.R ? `<div class="lev-mt-nota">Nota: ${escapeHtml(r.R)}</div>` : ""}</td>
      <td>${escapeHtml(r.M)}<small>${escapeHtml(r.N)}${r.MEM ? " · membrana" : ""}</small></td>
      <td>${prod}</td>
      <td>${levOcultaAnular(r.L) ? "—" : formatFraccionPulgadas(r.I)}</td>
      <td>${esp}</td>
      <td>${(r.P === MAT_CINTA_CON || r.P === MAT_CINTA_SIN) ? vueltasCintaPenetrante(r) : "—"}</td>
      <td>${r.O && r.O !== "-" ? escapeHtml(r.O) : "—"}</td>
      <td>${ul}</td>
      <td class="lev-wt-calc-col">${calcCol}</td>
      <td class="lev-wt-acc">${camaraYPinMovilHTML(r, "pen")}<button class="icon-btn" data-lev-edit-btn="${r._id}" aria-label="Editar"><svg class="icon"><use href="#i-edit"/></svg></button><span class="lev-wt-gap"></span><button class="icon-btn icon-danger" data-lev-del-btn="${r._id}" aria-label="Eliminar"><svg class="icon"><use href="#i-trash"/></svg></button></td>
    </tr></tbody>`;
  }).join("")).join("");
  return `<div class="lev-wt-wrap"><table class="lev-wt">
    <colgroup class="cg-wide"><col style="width:5%"><col style="width:14%"><col style="width:8%"><col style="width:14%"><col style="width:5%"><col style="width:6%"><col style="width:6%"><col style="width:7%"><col style="width:9%"><col style="width:14%"><col style="width:12%"></colgroup>
    <colgroup class="cg-narrow"><col style="width:5%"><col style="width:19%"><col style="width:10%"><col style="width:14%"><col style="width:6%"><col style="width:7%"><col style="width:6%"><col style="width:7%"><col style="width:10%"><col style="width:16%"></colgroup>
    <thead><tr><th class="n">Cant.</th><th>Penetrante</th><th>Barrera</th><th>Producto</th><th>Anular</th><th>Espesor</th><th>Vueltas</th><th>F Rating</th><th>Sistema UL</th><th class="lev-wt-calc-col">Cantidades</th><th></th></tr></thead>
    ${cuerpo}</table></div>`;
}

function renderTablaAgrupadaHTML(grupos) {
  if (grupos.length === 0) return `<div class="hint" style="margin:16px 0 0;">Todavía no hay penetrantes registrados. Usá "Levantamiento" arriba.</div>`;
  if (esVistaMovil()) return renderTablaMovilPenetrantesHTML(grupos);
  return renderTablaAnchaPenetrantesHTML(grupos);
}

function claseStatNum(valor) {
  return valor > 0 ? "lev-stat-num" : "lev-stat-num is-zero";
}

function agruparPenetrantesPorCaracteristicas() {
  const grupos = [];
  const idxPorClave = new Map();
  ROWS.filter(tieneDatosMinimos).forEach(r => {
    const key = [r.L, r.D, r.F, r.G, r.H, r.I, r.P, r.M, r.N].join("‖");
    if (!idxPorClave.has(key)) {
      idxPorClave.set(key, grupos.length);
      grupos.push({ rep: r, cantidad: 0, filas: 0 });
    }
    const g = grupos[idxPorClave.get(key)];
    g.cantidad += n(r.C);
    g.filas += 1;
  });
  const ordenTipo = TIPOS_LEVANTAMIENTO || [];
  grupos.sort((a, b) => {
    const ia = ordenTipo.indexOf(a.rep.L), ib = ordenTipo.indexOf(b.rep.L);
    if (ia !== ib) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    return b.cantidad - a.cantidad;
  });
  return grupos;
}

function renderTablaMovilResumidaPenetrantesHTML(grupos) {
  let alt = 0;
  const cuerpo = grupos.map(({ rep: r, cantidad }) => {
    const c = computeRow(Object.assign({}, r, { C: cantidad }), CONFIG);
    const esAisl = n(r.E) > 0;
    const esRedondoLibre = levUsaDiametroLibre(r.L) && r.F !== "";
    let dim = "";
    if (r.D !== "") dim = " " + formatFraccionPulgadas(r.D) + (esAisl ? ` (+${formatFraccionPulgadas(r.E)} aisl)` : "");
    else if (esRedondoLibre) dim = ` ⌀${formatFraccionPulgadas(n(r.F) / 2.54)}`;
    else if (r.F !== "") dim = ` ${r.F}×${r.G}${r.H !== "" ? "×" + r.H : ""} cm` + (esAisl ? ` (+${formatFraccionPulgadas(r.E)} aisl)` : "");
    const kv = [];
    if (!levOcultaAnular(r.L)) kv.push(`<span><b>Anular</b> ${formatFraccionPulgadas(r.I)}</span>`);
    const esp = formatEspesorPenetrante(r.P, c.V);
    if (esp !== "—") kv.push(`<span><b>Espesor</b> ${esp}</span>`);
    if (r.P === MAT_CINTA_CON || r.P === MAT_CINTA_SIN) kv.push(`<span><b>Vueltas</b> ${vueltasCintaPenetrante(r)}</span>`);
    const res = detalleCalculoTexto(c);
    const ulOk = c.Qtext && c.Qtext !== "-" && !["Sin sistema", "Cambiar material a Pasta FS ONE MAX", "Cambiar material a pasta FS ONE MAX"].includes(c.Qtext);
    const ul = ulOk ? `<span class="lev-mt-ul-lbl">Sistema UL</span><a href="${escapeHtml(c.Qlink || "")}" target="_blank" rel="noopener" class="badge badge-ok" title="${escapeHtml(c.Qtext)}">${escapeHtml(c.Qtext.split(" ")[0])}</a>` : "";
    return `<tbody class="lev-mt-bloque ${(alt++ % 2) ? "b2" : "b1"}">
      <tr class="lev-mt-main">
        <td class="lev-mt-cant" rowspan="2">${cantidad}</td>
        <td class="lev-mt-pen">${escapeHtml(TIPO_LABEL_CORTO[r.L] || r.L)}${escapeHtml(dim)}</td>
        <td class="lev-mt-bar">${escapeHtml(r.M)}<small>${escapeHtml(r.N)}${r.MEM ? " · membrana" : ""}</small></td>
        <td class="lev-mt-prodtd"><span class="lev-mt-prod-txt">${escapeHtml(PROD_LABEL[r.P] || r.P) || "—"}</span></td>
      </tr>
      <tr class="lev-mt-det"><td colspan="3"><div class="lev-mt-grid">
        <div class="lev-mt-izq">
          ${kv.length ? `<div class="lev-mt-kv">${kv.join("")}</div>` : ""}
          ${res !== "—" ? `<div class="lev-mt-gris">${escapeHtml(res)}</div>` : ""}
        </div>
        <div class="lev-mt-der">${ul}</div>
      </div></td></tr>
    </tbody>`;
  }).join("");
  return `<div class="lev-mt-wrap"><table class="lev-mt lev-mt-res">
    <colgroup><col style="width:11%"><col style="width:29%"><col style="width:22%"><col style="width:38%"></colgroup>
    <thead><tr><th>Cant. total</th><th>Penetrante</th><th>Barrera</th><th>Producto</th></tr></thead>
    ${cuerpo}</table></div>`;
}

function renderTablaMovilResumidaJuntasHTML(grupos) {
  let alt = 0;
  const cuerpo = grupos.map(({ rep: r, longitudTotal }) => {
    const f = computeJuntaRow(Object.assign({}, r, { longitud: longitudTotal, cantidad: 1 }));
    const lanaUnid = r.calcularLana ? lanaUnidadesSinRedondear(f) : 0;
    const kv = [`<span><b>Ancho</b> ${limpiarNumCm(r.ancho)} cm</span>`];
    if (f.espesorProductoIn !== null) kv.push(`<span><b>Espesor</b> ${formatFraccionPulgadas(f.espesorProductoIn)}</span>`);
    const gris = [`Sellador: ${roundup(f.volumenSellador, 0)} cm³`, r.calcularLana ? (lanaUnid > 0 ? `Lana: ${lanaUnid.toFixed(2)} unid.` : "") : ""].filter(Boolean).join(" · ");
    return `<tbody class="lev-mt-bloque ${(alt++ % 2) ? "b2" : "b1"}">
      <tr class="lev-mt-main">
        <td class="lev-mt-cant" rowspan="2">${Math.round(longitudTotal)}<small>cm</small></td>
        <td class="lev-mt-pen">${escapeHtml(juntaLabelCorta(r, f.superiorInferior))}</td>
        <td class="lev-mt-bar">${escapeHtml(barrerasLabelCorto(r.barreras))}</td>
        <td class="lev-mt-prodtd"><span class="lev-mt-prod-txt">${escapeHtml(r.producto)}</span></td>
      </tr>
      <tr class="lev-mt-det"><td colspan="3"><div class="lev-mt-kv">${kv.join("")}</div><div class="lev-mt-gris">${escapeHtml(gris)}</div></td></tr>
    </tbody>`;
  }).join("");
  return `<div class="lev-mt-wrap"><table class="lev-mt lev-mt-res">
    <colgroup><col style="width:12%"><col style="width:28%"><col style="width:22%"><col style="width:38%"></colgroup>
    <thead><tr><th>Long. total</th><th>Junta</th><th>Barreras</th><th>Producto</th></tr></thead>
    ${cuerpo}</table></div>`;
}

function renderTablaAnchaResumidaPenetrantesHTML(grupos) {
  let alt = 0;
  const cuerpo = grupos.map(({ rep: r, cantidad }) => {
    const c = computeRow(Object.assign({}, r, { C: cantidad }), CONFIG);
    const esAisl = n(r.E) > 0;
    const esRedondoLibre = levUsaDiametroLibre(r.L) && r.F !== "";
    let dim = "";
    if (r.D !== "") dim = " " + formatFraccionPulgadas(r.D) + (esAisl ? ` (+${formatFraccionPulgadas(r.E)} aisl)` : "");
    else if (esRedondoLibre) dim = ` ⌀${formatFraccionPulgadas(n(r.F) / 2.54)}`;
    else if (r.F !== "") dim = ` ${r.F}×${r.G}${r.H !== "" ? "×" + r.H : ""} cm` + (esAisl ? ` (+${formatFraccionPulgadas(r.E)} aisl)` : "");
    const extra = [];
    const res = detalleCalculoTexto(c);
    const calcLista = res !== "—" ? res.split(" · ") : [];
    const calcInline = calcLista.length ? `<small class="lev-wt-calc-inline">${escapeHtml(calcLista.join(" · "))}</small>` : "";
    const calcCol = calcLista.length ? calcLista.map(x => `<div>${escapeHtml(x)}</div>`).join("") : "—";
    const ulOk = c.Qtext && c.Qtext !== "-" && !["Sin sistema", "Cambiar material a Pasta FS ONE MAX", "Cambiar material a pasta FS ONE MAX"].includes(c.Qtext);
    const ul = ulOk ? `<a href="${escapeHtml(c.Qlink || "")}" target="_blank" rel="noopener" class="badge badge-ok" title="${escapeHtml(c.Qtext)}">${escapeHtml(c.Qtext.split(" ")[0])}</a>` : "—";
    return `<tbody class="lev-mt-bloque ${(alt++ % 2) ? "b2" : "b1"}"><tr>
      <td class="lev-mt-cant">${cantidad}</td>
      <td><span class="pn">${escapeHtml(TIPO_LABEL_CORTO[r.L] || r.L)}${escapeHtml(dim)}</span>${extra.length ? `<small>${escapeHtml(extra.join(" · "))}</small>` : ""}${calcInline}</td>
      <td>${escapeHtml(r.M)}<small>${escapeHtml(r.N)}${r.MEM ? " · membrana" : ""}</small></td>
      <td>${escapeHtml(PROD_LABEL[r.P] || r.P) || "—"}</td>
      <td>${levOcultaAnular(r.L) ? "—" : formatFraccionPulgadas(r.I)}</td>
      <td>${formatEspesorPenetrante(r.P, c.V)}</td>
      <td>${(r.P === MAT_CINTA_CON || r.P === MAT_CINTA_SIN) ? vueltasCintaPenetrante(r) : "—"}</td>
      <td>${ul}</td>
      <td class="lev-wt-calc-col">${calcCol}</td>
    </tr></tbody>`;
  }).join("");
  return `<div class="lev-wt-wrap"><table class="lev-wt">
    <colgroup class="cg-wide"><col style="width:7%"><col style="width:20%"><col style="width:11%"><col style="width:13%"><col style="width:6%"><col style="width:7%"><col style="width:6%"><col style="width:9%"><col style="width:21%"></colgroup>
    <colgroup class="cg-narrow"><col style="width:8%"><col style="width:28%"><col style="width:14%"><col style="width:15%"><col style="width:8%"><col style="width:9%"><col style="width:7%"><col style="width:11%"></colgroup>
    <thead><tr><th class="n">Cant. total</th><th>Penetrante</th><th>Barrera</th><th>Producto</th><th>Anular</th><th>Espesor</th><th>Vueltas</th><th>Sistema UL</th><th class="lev-wt-calc-col">Cantidades</th></tr></thead>
    ${cuerpo}</table></div>`;
}

function renderTablaResumidaPenetrantesHTML(grupos) {
  if (grupos.length === 0) return `<div class="hint" style="margin:16px 0 0;">Todavía no hay penetrantes registrados. Usá "Levantamiento" arriba.</div>`;
  if (esVistaMovil()) return renderTablaMovilResumidaPenetrantesHTML(grupos);
  return renderTablaAnchaResumidaPenetrantesHTML(grupos);
}

function renderLevantamientoTab() {
  const statsBox = document.getElementById("lev-tab-stats");
  const listaBox = document.getElementById("lev-tab-lista");
  if (!statsBox || !listaBox) return;

  const grupos = agruparPorZona();
  const totalItems = grupos.reduce((n, g) => n + g.items.length, 0);
  const totalUnidades = grupos.reduce((acc, g) => acc + g.items.reduce((sum, r) => sum + n(r.C), 0), 0);

  statsBox.innerHTML = `
    <div class="lev-stat"><span class="${claseStatNum(totalItems)}">${totalItems}</span><span class="lev-stat-label">Filas</span></div>
    <div class="lev-stat"><span class="${claseStatNum(totalUnidades)}">${totalUnidades}</span><span class="lev-stat-label">Penetrantes</span></div>
    <div class="lev-stat"><span class="${claseStatNum(grupos.length)}">${grupos.length}</span><span class="lev-stat-label">Zonas</span></div>
  `;

  listaBox.innerHTML = totalItems === 0
    ? `<div class="hint" style="margin:16px 0 0;">Todavía no hay penetrantes registrados. Usá "Levantamiento" arriba, o cargá filas directo en la pestaña Calculadora.</div>`
    : (VISTA_LEVANTAMIENTO_TAB === "detallado"
        ? renderTablaAgrupadaHTML(grupos)
        : renderTablaResumidaPenetrantesHTML(agruparPenetrantesPorCaracteristicas()));

  listaBox.querySelectorAll("[data-lev-del-btn]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levDelBtn);
      const idx = ROWS.findIndex(r => r._id === id);
      if (idx !== -1) borrarConConfirmacionSiHayFotos(ROWS[idx], () => {
        const i2 = ROWS.findIndex(r => r._id === id);
        if (i2 !== -1) { pushUndo(); ROWS.splice(i2, 1); renderLevantamientoTab(); marcarCambio(); }
      });
    });
  });
  listaBox.querySelectorAll("[data-lev-edit-btn]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levEditBtn);
      editarItemLevantamiento(id, true);
    });
  });
  listaBox.querySelectorAll("[data-lev-ver-fotos]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levVerFotos);
      const tipo = btn.dataset.levVerFotosTipo === "junta" ? "junta" : "penetrante";
      abrirVisorFotosFila(id, tipo);
    });
  });
  listaBox.querySelectorAll("[data-lev-ver-pin]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levVerPin);
      const tipo = btn.dataset.levVerPinTipo === "junta" ? "junta" : "penetrante";
      abrirVisorPlanosEnPin(id, tipo);
    });
  });

  adjuntarAccionesZona(listaBox);
  listaBox.querySelectorAll(".lev-prod-select").forEach(sel => {
    sel.addEventListener("change", () => {
      const id = Number(sel.dataset.levProdId);
      const row = ROWS.find(r => r._id === id);
      if (row) {
        row.P = sel.value;
        marcarCambio();
        renderLevantamientoTab();
      }
    });
  });

  renderLevantamientoTabJuntas();
}

function juntaLabelCorta(r, superiorInferior) {
  let pos = superiorInferior ? r.posicionPI : r.posicion;
  if (!pos || pos === "-") return r.tipo;
  pos = pos.replace(/^Sistema /, "");
  return `${r.tipo} · ${pos}`;
}

function lanaUnidadesSinRedondear(f) {
  if (f.lanaVolumenCm3 > 0) return f.lanaVolumenCm3 / (122 * 61 * 10);
  if (f.lanaAreaCm2 > 0) return f.lanaAreaCm2 / (122 * 61);
  return 0;
}

function renderTablaAnchaJuntasHTML(grupos) {
  let alt = 0;
  const cuerpo = grupos.map(g => zonaFilaMovilHTML("junta", g, 8) + g.items.map(r => {
    const f = computeSingleJuntaRow(r);
    const lanaUnid = r.calcularLana ? lanaUnidadesSinRedondear(f) * r.cantidad : 0;
    const gris = [`Sellador: ${roundup(f.volumenSellador * r.cantidad, 0)} cm³`, r.calcularLana ? (lanaUnid > 0 ? `Lana: ${lanaUnid.toFixed(2)} unid.` : "") : "Sin lana"].filter(Boolean).join(" · ");
    return `<tbody class="lev-mt-bloque ${(alt++ % 2) ? "b2" : "b1"}"><tr>
      <td class="lev-mt-cant">${r.cantidad}</td>
      <td><span class="pn">${escapeHtml(juntaLabelCorta(r, f.superiorInferior))}</span><small>${escapeHtml(gris)}</small>${r.nota ? `<div class="lev-mt-nota">Nota: ${escapeHtml(r.nota)}</div>` : ""}</td>
      <td>${escapeHtml(barrerasLabelCorto(r.barreras))}</td>
      <td>${escapeHtml(r.producto)}</td>
      <td>${limpiarNumCm(r.longitud)} cm</td>
      <td>${limpiarNumCm(r.ancho)} cm</td>
      <td>${f.espesorProductoIn !== null ? formatFraccionPulgadas(f.espesorProductoIn) : "—"}</td>
      <td class="lev-wt-acc">${camaraYPinMovilHTML(r, "junta")}<button class="icon-btn" data-levj-tab-edit="${r._id}" aria-label="Editar"><svg class="icon"><use href="#i-edit"/></svg></button><span class="lev-wt-gap"></span><button class="icon-btn icon-danger" data-levj-tab-del="${r._id}" aria-label="Eliminar"><svg class="icon"><use href="#i-trash"/></svg></button></td>
    </tr></tbody>`;
  }).join("")).join("");
  return `<div class="lev-wt-wrap"><table class="lev-wt">
    <colgroup><col style="width:6%"><col style="width:24%"><col style="width:13%"><col style="width:15%"><col style="width:8%"><col style="width:7%"><col style="width:7%"><col style="width:20%"></colgroup>
    <thead><tr><th class="n">Cant.</th><th>Junta</th><th>Barreras</th><th>Producto</th><th>Longitud</th><th>Ancho</th><th>Espesor</th><th></th></tr></thead>
    ${cuerpo}</table></div>`;
}

function renderTablaJuntasHTML(grupos) {
  if (grupos.length === 0) return `<div class="hint" style="margin:16px 0 0;">Todavía no hay juntas registradas. Usá "Levantamiento Juntas" arriba.</div>`;
  if (esVistaMovil()) return renderTablaMovilJuntasHTML(grupos);
  return renderTablaAnchaJuntasHTML(grupos);
}

function agruparJuntasPorCaracteristicas() {
  const grupos = [];
  const idxPorClave = new Map();
  ROWS_J.filter(tieneDatosMinimosJunta).forEach(r => {
    const key = [r.junta, r.tipo, r.barreras, r.producto, limpiarNumCm(r.ancho), r.lados, r.posicion, r.posicionPI].join("‖");
    if (!idxPorClave.has(key)) {
      idxPorClave.set(key, grupos.length);
      grupos.push({ rep: r, longitudTotal: 0, filas: 0 });
    }
    const g = grupos[idxPorClave.get(key)];
    g.longitudTotal += n(r.longitud) * (n(r.cantidad) || 1);
    g.filas += 1;
  });
  return grupos;
}

function renderTablaAnchaResumidaJuntasHTML(grupos) {
  let alt = 0;
  const cuerpo = grupos.map(({ rep: r, longitudTotal }) => {
    const f = computeJuntaRow(Object.assign({}, r, { longitud: longitudTotal, cantidad: 1 }));
    const lanaUnid = r.calcularLana ? lanaUnidadesSinRedondear(f) : 0;
    const gris = [`Sellador: ${roundup(f.volumenSellador, 0)} cm³`, r.calcularLana ? (lanaUnid > 0 ? `Lana: ${lanaUnid.toFixed(2)} unid.` : "") : "Sin lana"].filter(Boolean).join(" · ");
    return `<tbody class="lev-mt-bloque ${(alt++ % 2) ? "b2" : "b1"}"><tr>
      <td class="lev-mt-cant">${Math.round(longitudTotal)}<small>cm</small></td>
      <td><span class="pn">${escapeHtml(juntaLabelCorta(r, f.superiorInferior))}</span><small>${escapeHtml(gris)}</small></td>
      <td>${escapeHtml(barrerasLabelCorto(r.barreras))}</td>
      <td>${escapeHtml(r.producto)}</td>
      <td>${limpiarNumCm(r.ancho)} cm</td>
      <td>${f.espesorProductoIn !== null ? formatFraccionPulgadas(f.espesorProductoIn) : "—"}</td>
    </tr></tbody>`;
  }).join("");
  return `<div class="lev-wt-wrap"><table class="lev-wt">
    <colgroup><col style="width:9%"><col style="width:32%"><col style="width:18%"><col style="width:21%"><col style="width:10%"><col style="width:10%"></colgroup>
    <thead><tr><th class="n">Long. total</th><th>Junta</th><th>Barreras</th><th>Producto</th><th>Ancho</th><th>Espesor</th></tr></thead>
    ${cuerpo}</table></div>`;
}

function renderTablaResumidaJuntasHTML(grupos) {
  if (grupos.length === 0) return `<div class="hint" style="margin:16px 0 0;">Todavía no hay juntas registradas. Usá "Levantamiento Juntas" arriba.</div>`;
  if (esVistaMovil()) return renderTablaMovilResumidaJuntasHTML(grupos);
  return renderTablaAnchaResumidaJuntasHTML(grupos);
}

function renderLevantamientoTabJuntas() {
  const statsBox = document.getElementById("levj-tab-stats");
  const listaBox = document.getElementById("levj-tab-lista");
  if (!statsBox || !listaBox) return;

  const grupos = agruparJuntasPorZona();
  const totalItems = grupos.reduce((acc, g) => acc + g.items.length, 0);
  const totalUnidades = grupos.reduce((acc, g) => acc + g.items.reduce((sum, r) => sum + n(r.cantidad), 0), 0);

  statsBox.innerHTML = `
    <div class="lev-stat"><span class="${claseStatNum(totalItems)}">${totalItems}</span><span class="lev-stat-label">Filas</span></div>
    <div class="lev-stat"><span class="${claseStatNum(totalUnidades)}">${totalUnidades}</span><span class="lev-stat-label">Juntas</span></div>
    <div class="lev-stat"><span class="${claseStatNum(grupos.length)}">${grupos.length}</span><span class="lev-stat-label">Zonas</span></div>
  `;

  listaBox.innerHTML = totalItems === 0
    ? `<div class="hint" style="margin:16px 0 0;">Todavía no hay juntas registradas. Usá "Levantamiento Juntas" arriba, o cargá filas directo en la pestaña Calculadora.</div>`
    : (VISTA_LEVANTAMIENTO_TAB === "detallado"
        ? renderTablaJuntasHTML(grupos)
        : renderTablaResumidaJuntasHTML(agruparJuntasPorCaracteristicas()));

  listaBox.querySelectorAll("[data-levj-tab-del]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levjTabDel);
      borrarConConfirmacionSiHayFotos(ROWS_J.find(r => r._id === id), () => {
        pushUndo();
        ROWS_J = ROWS_J.filter(r => r._id !== id);
        renderLevantamientoTabJuntas();
        marcarCambio();
      });
    });
  });
  listaBox.querySelectorAll("[data-lev-ver-fotos]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levVerFotos);
      abrirVisorFotosFila(id, "junta");
    });
  });
  listaBox.querySelectorAll("[data-lev-ver-pin]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.levVerPin);
      abrirVisorPlanosEnPin(id, "junta");
    });
  });
  adjuntarAccionesZona(listaBox);
  listaBox.querySelectorAll("[data-levj-tab-edit]").forEach(btn => {
    btn.addEventListener("click", () => {
      abrirLevantamientoJuntas();
      editarItemLevJ(Number(btn.dataset.levjTabEdit));
    });
  });
}

// Orden real de las pestañas hermanas (Calculadora / Levantamiento /
// Resultados) — decide si el panel que entra desliza desde la derecha
// (avanzando) o desde la izquierda (retrocediendo), para que la animación
// tenga sentido direccional y no sea siempre el mismo movimiento.
const TAB_ORDEN = ["calculadora", "levantamiento-tab", "resumen"];
function switchTab(tab) {
  const anterior = ACTIVE_TAB;
  ACTIVE_TAB = tab;
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  const idxAnterior = TAB_ORDEN.indexOf(anterior);
  const idxNuevo = TAB_ORDEN.indexOf(tab);
  const vaHaciaAtras = idxAnterior !== -1 && idxNuevo !== -1 && idxNuevo < idxAnterior;
  document.querySelectorAll(".tab-panel").forEach(p => {
    const esActivo = p.id === "panel-" + tab;
    p.classList.remove("tab-panel-dir-atras");
    if (esActivo && vaHaciaAtras) p.classList.add("tab-panel-dir-atras");
    p.classList.toggle("active", esActivo);
  });
  if (tab === "resumen") renderResumen();
  if (tab === "calculadora") renderTable();
  if (tab === "levantamiento-tab") renderLevantamientoTab();
}

try {
  const mqMovil = window.matchMedia("(max-width: 899px)");
  const alCambiarAncho = () => { if (ACTIVE_TAB === "levantamiento-tab") renderLevantamientoTab(); };
  if (mqMovil.addEventListener) mqMovil.addEventListener("change", alCambiarAncho);
  else if (mqMovil.addListener) mqMovil.addListener(alCambiarAncho);
} catch (e) {}

window.levOcultaAnular = levOcultaAnular;
window.levUsaDiametroLibre = levUsaDiametroLibre;
window.TIPO_LABEL_CORTO = TIPO_LABEL_CORTO;
window.barrerasLabelCorto = barrerasLabelCorto;
window.agruparJuntasPorZona = agruparJuntasPorZona;
window.exportarFotosLevantamientoZip = exportarFotosLevantamientoZip;
window.abrirLevantamiento = abrirLevantamiento;
window.getLevMode = () => LEV_MODE;
window.abrirLevantamientoJuntas = abrirLevantamientoJuntas;
window.cerrarLevantamiento = cerrarLevantamiento;
window.agruparPorZona = agruparPorZona;
// Getter, no el objeto directo — NOTAS_ZONA se REASIGNA por completo al
// cargar un proyecto (ver cargarProyectoEnApp), y una referencia directa
// expuesta a window quedaría apuntando al objeto viejo tras esa
// reasignación. La función sí ve el valor actual porque vive en el mismo
// scope de módulo.
window.obtenerNotaZona = (zonaRaw, nivel) => NOTAS_ZONA[claveNotaZona(zonaRaw, nivel)] || null;
window.renderLevantamiento = renderLevantamiento;
window.agregarDesdeLevantamiento = agregarDesdeLevantamiento;
window.PROD_LABEL = PROD_LABEL;
window.agruparPenetrantesPorCaracteristicas = agruparPenetrantesPorCaracteristicas;
window.renderLevantamientoTab = renderLevantamientoTab;
window.juntaLabelCorta = juntaLabelCorta;
window.lanaUnidadesSinRedondear = lanaUnidadesSinRedondear;
window.agruparJuntasPorCaracteristicas = agruparJuntasPorCaracteristicas;
window.renderLevantamientoTabJuntas = renderLevantamientoTabJuntas;
window.switchTab = switchTab;
window.iconoJuntaTipo = iconoJuntaTipo;
window.iconoJuntaPosicion = iconoJuntaPosicion;
})();
