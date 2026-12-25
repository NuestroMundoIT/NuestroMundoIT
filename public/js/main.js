"use strict";

// =====================================================================
// 1) ELEMENTOS DE LA PÁGINA Y CONSTANTES
// =====================================================================
const contenedorRecursos = document.getElementById("contenedorRecursos");
const menuComenzaRecorrido = document.getElementById("categorias-comenza-recorrido");
const descargo = document.getElementById("descargo-responsabilidad");
const discordAnuncio = document.getElementById("discordAnuncio");

const CATEGORIA_INICIAL = "cursos_gratuitos";
const CATEGORIAS_AGRUPADAS = ["recursos_opensource", "peliculas_series"];
const CLAVE_UNIVERSIDADES = "universidades_gratuitas";
const CATEGORIAS_COMPUESTAS = {
    cursos_gratuitos: [
        { clave: "cursos_autoasistidos", titulo: "Virtuales y autoasistidos" },
        { clave: "cursos_presenciales_o_virtuales_sincronicos", titulo: "Presenciales o virtuales sincrónicos" }
    ]
};

const CLAVE_ESTADO = "nmit_estado";
const LARGO_MAX_BUSQUEDA = 100;
const URL_ENVIO_REPORTE = "https://formsubmit.co/ajax/efa5ec7f4a2e44e8b6e1f11908db91db";
const TIEMPO_MAX_ENVIO_MS = 10000;
const ESPERA_ENTRE_REPORTES_MS = 30000;
let ultimoReporte = 0;

const ESTILO_MODAL_SWAL = {
    background: "#1d212eee",
    color: "#d2d2d3"
};

// =====================================================================
// 2) AVISOS, COPIADO Y REPORTES
// =====================================================================

function mostrarAviso(titulo, html) {
    if (typeof Swal === "undefined") return;
    Swal.fire({ title: titulo, html, ...ESTILO_MODAL_SWAL });
}

async function copiarTextoSeguro(texto, areaFallback = null) {
    try {
        await navigator.clipboard.writeText(texto);
        return "copiado";
    } catch {
        if (!areaFallback) return "error";
        areaFallback.value = texto;
        areaFallback.select();
        return "seleccionado";
    }
}

function crearBotonCopiarEnlace(enlace) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-copiar-enlace";
    btn.textContent = "Copiar enlace oficial";
    btn.setAttribute("aria-label", `Copiar enlace oficial: ${enlace}`);

    let timer = null;
    btn.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();

        const copiado = (await copiarTextoSeguro(enlace)) === "copiado";
        btn.textContent = copiado ? "¡Enlace copiado!" : "No se pudo copiar";
        btn.classList.toggle("copiado", copiado);

        clearTimeout(timer);
        timer = setTimeout(() => {
            btn.textContent = "Copiar enlace oficial";
            btn.classList.remove("copiado");
        }, 1800);
    });

    return btn;
}

function abrirModalReporte(datosItem) {
    if (typeof Swal === "undefined") return;

    const enlaceSeguro = esEnlaceSeguro(datosItem.enlace) ? datosItem.enlace : "";
    const tieneEnlace = Boolean(enlaceSeguro);
    const textoReporte = [
        `Tipo: ${datosItem.tipo}`,
        `Institución: ${datosItem.institucion}`,
        datosItem.nombre ? `Ítem: ${datosItem.nombre}` : "",
        tieneEnlace ? `URL: ${enlaceSeguro}` : "",
        datosItem.direccion ? `Sede / Dirección: ${datosItem.direccion}` : ""
    ].filter(Boolean).join("\n");

    const estiloCampo = "width:100%;box-sizing:border-box;padding:8px;margin-bottom:8px;border-radius:8px;border:1px solid #3a4052;background:#0a0f1d;color:#efeaff;font-size:0.9rem";
    const motivos = [
        { value: "", label: "¿Qué problema hay?" },
        ...(tieneEnlace ? [{ value: "El enlace no funciona", label: "El enlace no funciona" }] : []),
        { value: "La sede o dirección está mal", label: "La sede o dirección está mal" },
        { value: "La carrera o centro ya no existe", label: "La carrera o centro ya no existe" },
        { value: "Otro", label: "Otro" }
    ];

    Swal.fire({
        title: tieneEnlace ? "Reportar enlace" : "Reportar datos",
        ...ESTILO_MODAL_SWAL,
        showConfirmButton: false,
        showCloseButton: true,
        html: `
            <select id="nmitMotivo" aria-label="Motivo del reporte" style="${estiloCampo}"></select>
            <input id="nmitDetalle" maxlength="300" placeholder="Detalle (opcional)" aria-label="Detalle" style="${estiloCampo}">
            <p style="font-size:0.9rem;margin:4px 0 10px;text-align:left">
                Se enviará al equipo de NMIT:
            </p>
            <textarea id="nmitReporteTexto" rows="6" readonly style="${estiloCampo};resize:vertical"></textarea>
            <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px">
                <button type="button" id="nmitEnviarReporte" class="swal2-confirm swal2-styled" style="margin:0">Enviar reporte</button>
                <button type="button" id="nmitCopiarReporte" class="swal2-cancel swal2-styled" style="margin:0">Copiar</button>
            </div>
        `,
        didOpen: () => {
            const motivo = document.getElementById("nmitMotivo");
            const detalle = document.getElementById("nmitDetalle");
            const area = document.getElementById("nmitReporteTexto");
            const btnEnviar = document.getElementById("nmitEnviarReporte");
            const btnCopiar = document.getElementById("nmitCopiarReporte");

            area.value = textoReporte;
            motivo.replaceChildren(
                ...motivos.map(({ value, label }) => new Option(label, value))
            );
            motivo.addEventListener("change", () => {
                motivo.style.borderColor = "#3a4052";
            });

            const armarMensaje = () => [
                motivo.value ? `Motivo: ${motivo.value}` : "",
                detalle.value.trim() ? `Detalle: ${detalle.value.trim()}` : "",
                textoReporte
            ].filter(Boolean).join("\n");

            btnEnviar.addEventListener("click", async () => {
                if (!motivo.value) {
                    motivo.style.borderColor = "#ffd43b";
                    motivo.focus();
                    return;
                }

                if (Date.now() - ultimoReporte < ESPERA_ENTRE_REPORTES_MS) {
                    Swal.showValidationMessage("Esperá unos segundos antes de enviar otro reporte.");
                    return;
                }

                btnEnviar.disabled = true;
                btnEnviar.textContent = "Enviando...";

                try {
                    const res = await fetch(URL_ENVIO_REPORTE, {
                        method: "POST",
                        signal: AbortSignal.timeout(TIEMPO_MAX_ENVIO_MS),
                        headers: {
                            "Content-Type": "application/json",
                            Accept: "application/json"
                        },
                        body: JSON.stringify({
                            _subject: `NMIT - ${motivo.value}: ${datosItem.institucion || datosItem.tipo}`,
                            _captcha: "false",
                            motivo: motivo.value,
                            detalle: detalle.value.trim(),
                            tipo: datosItem.tipo,
                            institucion: datosItem.institucion,
                            item: datosItem.nombre || "",
                            enlace: enlaceSeguro,
                            direccion: datosItem.direccion || "",
                            mensaje: armarMensaje()
                        })
                    });

                    const data = await res.json().catch(() => ({}));
                    if (!res.ok || String(data.success) === "false") {
                        throw new Error("Envío rechazado");
                    }
                    ultimoReporte = Date.now();

                    Swal.fire({
                        icon: "success",
                        title: "¡Reporte enviado!",
                        text: "Gracias por avisar. Lo revisamos para actualizar el directorio.",
                        ...ESTILO_MODAL_SWAL,
                        timer: 2200,
                        showConfirmButton: false
                    });
                } catch {
                    btnEnviar.disabled = false;
                    btnEnviar.textContent = "Reintentar envío";
                    Swal.showValidationMessage("No se pudo enviar. Reintentá o copiá el reporte.");
                }
            });

            btnCopiar.addEventListener("click", async () => {
                const estado = await copiarTextoSeguro(armarMensaje(), area);
                btnCopiar.textContent = estado === "copiado" ? "¡Copiado!" : "¡Seleccionado!";
            });
        }
    });
}

function crearBotonReporte(datosItem, texto = "Reportar enlace") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-reportar-item";
    btn.textContent = texto;
    btn.setAttribute("aria-label", `${texto}: ${datosItem.nombre || datosItem.institucion}`);
    btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        abrirModalReporte(datosItem);
    });
    return btn;
}

discordAnuncio?.addEventListener("click", () => {
    mostrarAviso(
        "EN CONSTRUCCIÓN",
        "<p>¡Pronto podrás conectarte con la comunidad de Nuestro Mundo IT en Discord!</p>"
    );
});

descargo?.addEventListener("click", () => {
    mostrarAviso(
        "DESCARGO DE RESPONSABILIDAD",
        "<p style='text-align: justify'><br />NMIT (Nuestro Mundo IT) es una plataforma sin fines de lucro, diseñada exclusivamente con fines informativos y educativos para centralizar y facilitar el acceso a recursos tecnológicos públicos y gratuitos. NMIT no es titular ni responsable del contenido alojado en los sitios externos enlazados. <br />Propiedad Intelectual y Enlaces Externos: <br />NMIT actúa como un directorio y curador de hipervínculos. No alojamos, revendemos, reproducimos, distribuimos, ni comercializamos el contenido de terceros. Todos los cursos, libros, herramientas, repositorios y sitios oficiales enlazados pertenecen legítimamente a sus respectivos autores, creadores, instituciones o empresas de origen. <br />Uso nombre de marcas: <br />La mención y visualización de nombres de instituciones, plataformas, herramientas o empresas se realiza con fines estrictamente informativos y de referencia para facilitar al usuario la identificación de la fuente oficial de origen, y no constituye un uso comercial de las marcas ni busca suplantar identidades, infringir derechos marcarios ni generar confusión sobre el origen de los servicios. <br />Limitación de responsabilidad: <br />Los creadores de NMIT no asumen responsabilidad de ninguna índole por modificaciones en los planes de estudio, costos, gratuidad, disponibilidad de cupos, términos de servicio, políticas de privacidad o fallas operativas de los sitios web externos vinculados. Se recomienda siempre verificar la información directamente en los canales oficiales de cada organización.</p>"
    );
});

// =====================================================================
// 3) DATOS Y FUNCIONES BÁSICAS
// =====================================================================

let datos = {};
let arbolCache = null;

function esEnlaceSeguro(enlace) {
    try {
        const url = new URL(enlace);
        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
}

function limpio(valor) {
    return String(valor ?? "").trim();
}

function normalizar(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
}

function limpiarDireccion(valor) {
    const texto = limpio(valor);
    return texto === "PENDIENTE_VERIFICACION" ? "" : texto;
}

function mostrarMensaje(texto) {
    if (!contenedorRecursos) return;
    contenedorRecursos.replaceChildren(crearTitulo("mensaje-vacio", texto));
}

function mensajeVacio() {
    return filtros.busqueda
        ? "No hay resultados para tu búsqueda."
        : "Todavía no hay recursos en esta categoría.";
}

function crearEnlace(url, texto) {
    const enlace = document.createElement("a");
    if (esEnlaceSeguro(url)) enlace.href = url;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.textContent = texto;
    return enlace;
}

function crearTitulo(clase, texto) {
    const p = document.createElement("p");
    p.className = clase;
    p.textContent = texto;
    return p;
}

function crearGrupoTarjetas() {
    const grupo = document.createElement("div");
    grupo.className = "grupo-tarjetas";
    return grupo;
}

const SITIOS_FICHA = [
    ["imdb.com", "IMDb"],
    ["themoviedb.org", "TMDB"],
    ["filmaffinity.com", "Filmaffinity"],
    ["wikipedia.org", "Wikipedia"]
];

function nombreDeSitio(enlace) {
    try {
        const host = new URL(enlace).hostname.replace(/^www\./, "");
        const conocido = SITIOS_FICHA.find(
            ([dominio]) => host === dominio || host.endsWith("." + dominio)
        );
        return conocido ? conocido[1] : host;
    } catch {
        return "sitio oficial";
    }
}

function crearMetaAudiovisual(element, tipo) {
    const meta = document.createElement("div");
    meta.className = "tarjeta-meta";

    const icono = document.createElement("span");
    icono.className = "tarjeta-icono";
    icono.setAttribute("aria-hidden", "true");
    icono.textContent = tipo === "serie" ? "📺" : "🎬";

    const badgeTipo = document.createElement("span");
    badgeTipo.className = `badge-media badge-${tipo}`;
    badgeTipo.textContent = limpio(element.categoria);

    meta.append(icono, badgeTipo);

    const anio = limpio(element.anio);
    if (anio) {
        const badgeAnio = document.createElement("span");
        badgeAnio.className = "badge-anio";
        badgeAnio.textContent = anio;
        meta.append(badgeAnio);
    }

    return meta;
}

function crearTarjeta(element) {
    const tarjeta = document.createElement("div");
    const enlace = crearEnlace(element.enlace, "");

    const tipo = normalizar(element.categoria);
    const esAudiovisual = tipo === "pelicula" || tipo === "serie";

    if (esAudiovisual) enlace.append(crearMetaAudiovisual(element, tipo));

    const p = document.createElement("p");
    p.textContent = limpio(element.plataforma) || limpio(element.nombre) || nombreDeSitio(element.enlace);

    const idioma = limpio(element.idioma);
    if (idioma) {
        const badge = document.createElement("span");
        badge.className = "badge-idioma";
        badge.textContent = idioma;
        p.append(" ", badge);
    }
    enlace.append(p);

    const aclaracion = limpio(element.aclaracion);
    if (aclaracion) {
        const nota = document.createElement("span");
        nota.className = "carrera-aclaracion";
        nota.textContent = aclaracion;
        enlace.append(nota);
    }

    if (esAudiovisual) {
        const fuente = document.createElement("span");
        fuente.className = "tarjeta-fuente";
        fuente.textContent = `Ver ficha en ${nombreDeSitio(element.enlace)} ↗`;
        enlace.append(fuente);
    }

    tarjeta.append(enlace);
    return tarjeta;
}

// =====================================================================
// 4) HERRAMIENTAS PARA LISTAS, GRUPOS Y BÚSQUEDA
// =====================================================================

function quitarRepetidos(lista) {
    const vistos = new Set();
    return lista.filter((item) => {
        const id = `${normalizar(item.plataforma || item.nombre)}|${item.enlace}`;
        if (vistos.has(id)) return false;
        vistos.add(id);
        return true;
    });
}

function itemsValidos(lista) {
    if (!Array.isArray(lista)) return [];
    return quitarRepetidos(lista.filter((item) => item && esEnlaceSeguro(item.enlace)));
}

function contar(lista) {
    return itemsValidos(lista).length;
}

function obtenerGrupo(mapa, texto, crearContenido) {
    const titulo = String(texto ?? "").replace(/\s+/g, " ").trim();
    const clave = normalizar(titulo);
    if (!mapa.has(clave)) {
        mapa.set(clave, { titulo, contenido: crearContenido() });
    }
    return mapa.get(clave).contenido;
}

function filtrarMapa(mapa, filtrarItems) {
    const resultado = new Map();
    mapa.forEach((grupo, clave) => {
        const items = filtrarItems(grupo.contenido, grupo);
        if (items.length) resultado.set(clave, { titulo: grupo.titulo, contenido: items });
    });
    return resultado;
}

function conRetraso(funcion, ms) {
    let temporizador = null;
    const debounced = (...args) => {
        clearTimeout(temporizador);
        temporizador = setTimeout(() => funcion(...args), ms);
    };
    debounced.cancelar = () => clearTimeout(temporizador);
    return debounced;
}

const ALIAS_BUSQUEDA = new Map(Object.entries({
    uba: ["universidad de buenos aires"],
    utn: ["universidad tecnologica nacional"],
    unlp: ["universidad nacional de la plata", "sedici"],
    unlam: ["universidad nacional de la matanza"],
    unsam: ["universidad nacional de san martin"],
    unahur: ["universidad nacional de hurlingham"],
    unq: ["universidad nacional de quilmes"],
    ungs: ["universidad nacional de general sarmiento"],
    untref: ["universidad nacional de tres de febrero"],
    unpaz: ["universidad nacional de jose c. paz", "jose c paz"],
    unlz: ["universidad nacional de lomas de zamora"],
    undav: ["universidad nacional de avellaneda"],
    unaj: ["universidad nacional arturo jauretche"],
    unc: ["universidad nacional de cordoba"],
    unr: ["universidad nacional de rosario"],
    unl: ["universidad nacional del litoral"],
    uncuyo: ["universidad nacional de cuyo"],
    conicet: ["consejo nacional de investigaciones cientificas"],
    cfp: ["centro de formacion profesional"],
    cfl: ["centro de formacion laboral"],
    js: ["javascript"],
    py: ["python"],
    ia: ["inteligencia artificial"]
}));

let consultaCache = { texto: null, q: "", compacta: "", sinonimos: [] };

function obtenerConsulta() {
    if (consultaCache.texto !== filtros.busqueda) {
        const q = normalizar(filtros.busqueda);
        consultaCache = {
            texto: filtros.busqueda,
            q,
            compacta: q.replace(/[^a-z0-9]/g, ""),
            sinonimos: ALIAS_BUSQUEDA.get(q) || []
        };
    }
    return consultaCache;
}

function coincideBusqueda(...textos) {
    const { q, compacta, sinonimos } = obtenerConsulta();
    if (!q) return true;

    const contenido = normalizar(textos.filter(Boolean).join(" "));
    return (
        contenido.includes(q) ||
        Boolean(compacta && contenido.replace(/[^a-z0-9]/g, "").includes(compacta)) ||
        sinonimos.some((s) => contenido.includes(s))
    );
}

// 5) REGIONES Y ZONAS
// =====================================================================

const REGIONES = [
    { clave: "pampeana", titulo: "Región Pampeana" },
    { clave: "cuyo", titulo: "Región de Cuyo" },
    { clave: "patagonica", titulo: "Región Patagónica" },
    { clave: "noroeste", titulo: "Región del Noroeste (NOA)" },
    { clave: "litoral", titulo: "Región del Litoral" },
    { clave: "caba", titulo: "CABA" }
];

const TITULO_VIRTUALES = "Carreras 100% virtuales y no aranceladas";
const REGION_DE_LOS_CENTROS = REGIONES[0].titulo;
const ZONA_SIN_ASIGNAR = "Sin zona asignada";

function esRegionVirtual(texto) {
    return normalizar(texto).includes("virtuales");
}

function obtenerRegion(categoria) {
    const norm = normalizar(categoria);
    if (esRegionVirtual(norm)) return TITULO_VIRTUALES;
    const conocida = REGIONES.find((r) => norm.includes(r.clave));
    if (conocida) return conocida.titulo;
    return limpio(categoria).replace(/^Universidades en\s+/i, "").trim() || "Otras";
}

function ordenRegion(titulo) {
    if (esRegionVirtual(titulo)) return -1;
    const i = REGIONES.findIndex((r) => r.titulo === titulo);
    return i === -1 ? REGIONES.length : i;
}

function textoChipRegion(titulo) {
    if (esRegionVirtual(titulo)) return "100% virtuales";
    return titulo.replace(/^Región\s+(del?\s+)?/i, "");
}

// =====================================================================
// 5.a) ESTADO DE LOS FILTROS
// =====================================================================

const filtros = {
    region: "",
    zona: "",
    localidad: "",
    grado: "",
    recurso: "",
    busqueda: ""
};

const PARAMS_URL = {
    region: "reg",
    zona: "zona",
    localidad: "loc",
    grado: "grado",
    recurso: "sub",
    busqueda: "q"
};

let categoriaActual = CATEGORIA_INICIAL;
let barraBuscador = null;
let barraFiltro = null;
let barraFiltroRecursos = null;
let cancelarBusquedaPendiente = null;

function guardarEstado() {
    try {
        sessionStorage.setItem(CLAVE_ESTADO, JSON.stringify({
            categoria: categoriaActual,
            ...filtros,
            scroll: window.scrollY
        }));
    } catch {
        // storage no disponible
    }

    const params = new URLSearchParams();
    if (categoriaActual) params.set("cat", categoriaActual);
    Object.entries(PARAMS_URL).forEach(([campo, nombre]) => {
        if (filtros[campo]) params.set(nombre, filtros[campo]);
    });
    const consulta = params.toString();

    try {
        history.replaceState(
            null,
            "",
            location.pathname + (consulta ? "?" + consulta : "") + location.hash
        );
    } catch {
        // historial limitado por el navegador
    }
}

function leerEstado() {
    try {
        const estado = JSON.parse(sessionStorage.getItem(CLAVE_ESTADO));
        return estado && typeof estado === "object" ? estado : null;
    } catch {
        return null;
    }
}

function existeBoton(clave) {
    return Boolean(
        menuComenzaRecorrido &&
        [...menuComenzaRecorrido.querySelectorAll("[data-categoria]")]
            .some((b) => b.dataset.categoria === clave)
    );
}


const GRADOS = ["Ingeniería", "Licenciatura", "Tecnicatura", "Otras"];

function obtenerGrado(nombre) {
    const n = normalizar(nombre);
    if (/tecnicatura|tecnico univ|analista/.test(n)) return "Tecnicatura";
    if (n.includes("licenciatura")) return "Licenciatura";
    if (n.includes("ingenieria")) return "Ingeniería";
    return "Otras";
}

// =====================================================================
// 5.b) BARRAS DE FILTROS, BUSCADOR Y FLECHA PARA SUBIR
// =====================================================================

function crearFila(etiqueta, id) {
    const fila = document.createElement("div");
    fila.className = "filtro-fila";
    fila.id = id;

    const label = document.createElement("span");
    label.className = "filtro-etiqueta";
    label.textContent = etiqueta;

    const chips = document.createElement("div");
    chips.className = "filtro-chips";

    fila.append(label, chips);
    return fila;
}

function crearFilaSelect(etiqueta, id) {
    const fila = crearFila(etiqueta, id);
    const select = document.createElement("select");
    select.className = "filtro-select";
    select.setAttribute("aria-label", etiqueta);
    fila.querySelector(".filtro-chips").append(select);
    return fila;
}

function pintarChips(fila, opciones, valorActual, alElegir) {
    const contenedor = fila.querySelector(".filtro-chips");
    const activo = document.activeElement;
    const valorFoco = activo && contenedor.contains(activo) ? activo.dataset.valor : null;

    contenedor.replaceChildren(
        ...opciones.map(({ valor, texto }) => {
            const boton = document.createElement("button");
            boton.type = "button";
            boton.className = "chip";
            boton.textContent = texto;
            boton.dataset.valor = valor;
            boton.setAttribute("aria-pressed", String(valor === valorActual));
            boton.addEventListener("click", () => alElegir(valor));
            return boton;
        })
    );

    if (valorFoco !== null) {
        [...contenedor.children].find((b) => b.dataset.valor === valorFoco)?.focus();
    }
}

function crearBotonLimpiar(alLimpiar) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-limpiar-filtros";
    btn.textContent = "Limpiar filtros";
    btn.hidden = true;
    btn.addEventListener("click", alLimpiar);
    return btn;
}

function crearBarra(filas, idBotonLimpiar, alLimpiar, idResumen) {
    const barra = document.createElement("div");
    barra.className = "filtro-regiones";
    barra.hidden = true;

    const btnLimpiar = crearBotonLimpiar(alLimpiar);
    btnLimpiar.id = idBotonLimpiar;

    const resumen = document.createElement("p");
    resumen.className = "filtro-resumen";
    resumen.id = idResumen;
    resumen.setAttribute("aria-live", "polite");

    barra.append(...filas, btnLimpiar, resumen);
    return barra;
}

function crearBarraFiltro() {
    return crearBarra(
        [
            crearFila("Región", "filaRegion"),
            crearFila("Provincia / zona", "filaZona"),
            crearFilaSelect("Localidad / distrito (CFP y CFL)", "filaLocalidad"),
            crearFila("Grado", "filaGrado")
        ],
        "btnLimpiarUnis",
        limpiarFiltrosUniversidades,
        "filtroResumen"
    );
}

function crearBarraFiltroRecursos() {
    return crearBarra(
        [crearFila("Categoría", "filaCategoriaRecurso")],
        "btnLimpiarRecursos",
        limpiarFiltroRecurso,
        "filtroRecursosResumen"
    );
}

function crearBarraBuscador() {
    const wrap = document.createElement("div");
    wrap.className = "barra-buscador";

    const input = document.createElement("input");
    input.type = "search";
    input.id = "buscadorGlobal";
    input.className = "input-buscador";
    input.placeholder = "Buscar por nombre, tecnología, ciudad...";
    input.maxLength = LARGO_MAX_BUSQUEDA;
    input.autocomplete = "off";
    input.setAttribute("aria-label", "Buscar recursos");

    const aplicar = conRetraso(() => {
        filtros.busqueda = input.value.trim();
        mostrarCategoria(categoriaActual);
    }, 200);
    cancelarBusquedaPendiente = aplicar.cancelar;
    input.addEventListener("input", aplicar);

    const btnLimpiar = crearBotonLimpiar(() => {
        cancelarBusquedaPendiente?.();
        input.value = "";
        filtros.busqueda = "";
        mostrarCategoria(categoriaActual);
        input.focus();
    });
    btnLimpiar.id = "btnLimpiarBusqueda";

    wrap.append(input, btnLimpiar);
    return wrap;
}

function sincronizarBuscador() {
    const input = barraBuscador?.querySelector("#buscadorGlobal");
    if (input && input.value.trim() !== filtros.busqueda) input.value = filtros.busqueda;
}

function actualizarBotonesLimpiar() {
    const estados = [
        [barraBuscador, "#btnLimpiarBusqueda", Boolean(filtros.busqueda)],
        [barraFiltro, "#btnLimpiarUnis",
            Boolean(filtros.region || filtros.zona || filtros.localidad || filtros.grado)],
        [barraFiltroRecursos, "#btnLimpiarRecursos", Boolean(filtros.recurso)]
    ];
    estados.forEach(([barra, selector, visible]) => {
        const btn = barra?.querySelector(selector);
        if (btn) btn.hidden = !visible;
    });
}

function cambiarFiltrosUniversidades(cambios) {
    Object.assign(filtros, cambios);
    mostrarCategoria(CLAVE_UNIVERSIDADES);
}

function limpiarFiltrosUniversidades() {
    cambiarFiltrosUniversidades({ region: "", zona: "", localidad: "", grado: "" });
}

function limpiarFiltroRecurso() {
    filtros.recurso = "";
    mostrarCategoria(categoriaActual);
}

function llenarFiltro(regiones) {
    const filaRegion = barraFiltro.querySelector("#filaRegion");
    const filaZona = barraFiltro.querySelector("#filaZona");
    const filaLocalidad = barraFiltro.querySelector("#filaLocalidad");
    const filaGrado = barraFiltro.querySelector("#filaGrado");

    const opcionesRegion = [{ valor: "", texto: "Todo el país" }].concat(
        [...regiones.entries()]
            .sort((a, b) => ordenRegion(a[1].titulo) - ordenRegion(b[1].titulo))
            .map(([clave, { titulo }]) => ({ valor: clave, texto: textoChipRegion(titulo) }))
    );
    pintarChips(filaRegion, opcionesRegion, filtros.region, (valor) =>
        cambiarFiltrosUniversidades({ region: valor, zona: "", localidad: "" })
    );

    const region = regiones.get(filtros.region);
    const opcionesZona = [{ valor: "", texto: "Todas" }];
    if (region) {
        [...region.contenido.entries()]
            .filter(([, { titulo }]) => titulo)
            .sort((a, b) => a[1].titulo.localeCompare(b[1].titulo, "es"))
            .forEach(([clave, { titulo }]) => opcionesZona.push({ valor: clave, texto: titulo }));
    }
    filaZona.hidden = opcionesZona.length <= 1;
    pintarChips(filaZona, opcionesZona, filtros.zona, (valor) =>
        cambiarFiltrosUniversidades({ zona: valor, localidad: "" })
    );

    const localidades = localidadesDisponibles(regiones);
    const select = filaLocalidad.querySelector("select");
    select.replaceChildren(
        new Option("Todas", ""),
        ...[...localidades]
            .sort((a, b) => a[1].localeCompare(b[1], "es"))
            .map(([clave, titulo]) => new Option(titulo, clave))
    );
    select.value = filtros.localidad;
    select.onchange = () =>
        cambiarFiltrosUniversidades(
            select.value ? { localidad: select.value, grado: "" } : { localidad: "" }
        );
    filaLocalidad.hidden = localidades.size === 0;

    const opcionesGrado = [{ valor: "", texto: "Todos" }].concat(
        GRADOS.map((g) => ({ valor: g, texto: g }))
    );
    pintarChips(filaGrado, opcionesGrado, filtros.grado, (valor) =>
        cambiarFiltrosUniversidades(valor ? { grado: valor, localidad: "" } : { grado: "" })
    );
}

function localidadesDisponibles(regiones) {
    const resultado = new Map();

    regiones.forEach((region, claveRegion) => {
        if (filtros.region && claveRegion !== filtros.region) return;

        region.contenido.forEach((zona, claveZona) => {
            if (filtros.zona && claveZona !== filtros.zona) return;

            zona.contenido.localidades.forEach(({ titulo }, clave) => {
                resultado.set(clave, titulo);
            });
        });
    });

    return resultado;
}

function actualizarResumen(totalUnis, totalCentros) {
    const resumen = barraFiltro?.querySelector("#filtroResumen");
    if (!resumen) return;
    const partes = [];
    if (totalUnis > 0) partes.push(`${totalUnis} ${totalUnis === 1 ? "universidad" : "universidades"}`);
    if (totalCentros > 0) partes.push(`${totalCentros} ${totalCentros === 1 ? "centro" : "centros"} de formación`);
    resumen.textContent = partes.length ? "Mostrando " + partes.join(" y ") : "";
}

function crearBotonSubir() {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-subir";
    boton.setAttribute("aria-label", "Volver al menú (mantené presionado para subir despacio)");
    boton.title = "Clic: ir al menú · Mantener: subir despacio";
    boton.textContent = "↑";

    let aviso = document.createElement("span");
    aviso.className = "tooltip-subir";
    aviso.setAttribute("aria-hidden", "true");
    aviso.textContent = "Mantené presionada la flechita para subir despacio";
    boton.append(aviso);

    const ocultarAviso = () => {
        aviso?.remove();
        aviso = null;
    };

    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
    const VELOCIDAD = 14;
    let rafId = null;
    let temporizador = null;
    let manteniendo = false;

    const detenerSubida = () => {
        clearTimeout(temporizador);
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    };

    const subirPaso = () => {
        if (window.scrollY <= 0) {
            detenerSubida();
            return;
        }
        window.scrollBy(0, -VELOCIDAD);
        rafId = requestAnimationFrame(subirPaso);
    };

    boton.addEventListener("pointerdown", (evento) => {
        if (evento.button !== 0) return;
        manteniendo = false;
        detenerSubida();
        temporizador = setTimeout(() => {
            manteniendo = true;
            subirPaso();
        }, 200);
    });

    ["pointerup", "pointerleave", "pointercancel"].forEach((nombre) => {
        boton.addEventListener(nombre, detenerSubida);
    });

    boton.addEventListener("click", (evento) => {
        const veniaManteniendo = manteniendo;
        manteniendo = false;
        if (veniaManteniendo && evento.detail !== 0) return;

        const destino = menuComenzaRecorrido?.closest(".titulo-recorrido") || menuComenzaRecorrido;
        const comportamiento = reducirMovimiento.matches ? "auto" : "smooth";

        if (destino) destino.scrollIntoView({ behavior: comportamiento, block: "start" });
        else window.scrollTo({ top: 0, behavior: comportamiento });
    });

    const actualizarVisibilidad = () => {
        const abajo = window.scrollY > 350;
        boton.classList.toggle("visible", abajo);

        if (abajo && aviso && !aviso.classList.contains("visible")) {
            aviso.classList.add("visible");
            setTimeout(ocultarAviso, 5000);
        }
    };

    window.addEventListener("scroll", actualizarVisibilidad, { passive: true });
    actualizarVisibilidad();

    return boton;
}

const SEO_CATEGORIAS = {
    cursos_gratuitos: {
        titulo: "Cursos gratuitos | Nuestro Mundo IT",
        descripcion: "Cursos gratuitos autoasistidos, presenciales y sincrónicos en tecnología. Enlaces informativos a sitios oficiales.",
        url: "https://nuestromundoit.nuestromundoit.workers.dev/pages/comenzaRecorrido?cat=cursos_gratuitos"
    },
    universidades_gratuitas: {
        titulo: "Universidades públicas y centros de formación | Nuestro Mundo IT",
        descripcion: "Directorio de universidades públicas y no aranceladas y centros de formación profesional en Argentina.",
        url: "https://nuestromundoit.nuestromundoit.workers.dev/pages/comenzaRecorrido?cat=universidades_gratuitas"
    },
    recursos_opensource: {
        titulo: "Recursos open source | Nuestro Mundo IT",
        descripcion: "Herramientas, repositorios y sitios abiertos para estudiar y practicar tecnología.",
        url: "https://nuestromundoit.nuestromundoit.workers.dev/pages/comenzaRecorrido?cat=recursos_opensource"
    },
    eventos: {
        titulo: "Eventos IT | Nuestro Mundo IT",
        descripcion: "Eventos y actividades del ecosistema tecnológico para aprender y conectar.",
        url: "https://nuestromundoit.nuestromundoit.workers.dev/pages/comenzaRecorrido?cat=eventos"
    },
    peliculas_series: {
        titulo: "Películas y series | Nuestro Mundo IT",
        descripcion: "Selección audiovisual vinculada a ciencia, tecnología, ingeniería y cultura.",
        url: "https://nuestromundoit.nuestromundoit.workers.dev/pages/comenzaRecorrido?cat=peliculas_series"
    }
};

function asegurarMeta(selector, attrs) {
    let el = document.querySelector(selector);
    if (!el) {
        el = document.createElement("meta");
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        document.head.append(el);
    }
    return el;
}

function asegurarCanonical() {
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
        link = document.createElement("link");
        link.rel = "canonical";
        document.head.append(link);
    }
    return link;
}

function actualizarJSONLD(clave, config) {
    let script = document.getElementById("nmit-jsonld");
    if (!script) {
        script = document.createElement("script");
        script.type = "application/ld+json";
        script.id = "nmit-jsonld";
        document.head.append(script);
    }

    const items = [];
    if (clave === "cursos_gratuitos") {
        [
            ...(Array.isArray(datos.cursos_autoasistidos) ? datos.cursos_autoasistidos : []),
            ...(Array.isArray(datos.cursos_presenciales_o_virtuales_sincronicos)
                ? datos.cursos_presenciales_o_virtuales_sincronicos
                : [])
        ]
            .filter((item) => item && esEnlaceSeguro(item.enlace))
            .slice(0, 30)
            .forEach((item, idx) => {
                items.push({
                    "@type": "ListItem",
                    position: idx + 1,
                    name: limpio(item.nombre || item.plataforma) || "Recurso oficial",
                    url: item.enlace
                });
            });
    }

    const payload = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: config.titulo,
        description: config.descripcion,
        url: config.url,
        inLanguage: "es-AR",
        isPartOf: {
            "@type": "WebSite",
            name: "Nuestro Mundo IT",
            url: "https://nuestromundoit.nuestromundoit.workers.dev/"
        },
        ...(items.length ? { mainEntity: { "@type": "ItemList", itemListElement: items } } : {})
    };

    script.textContent = JSON.stringify(payload);
}

function actualizarSEO(clave) {
    const config = SEO_CATEGORIAS[clave];
    if (!config) return;

    document.title = config.titulo;
    asegurarMeta('meta[name="description"]', { name: "description" }).content = config.descripcion;
    asegurarCanonical().href = config.url;

    asegurarMeta('meta[property="og:title"]', { property: "og:title" }).content = config.titulo;
    asegurarMeta('meta[property="og:description"]', { property: "og:description" }).content = config.descripcion;
    asegurarMeta('meta[property="og:url"]', { property: "og:url" }).content = config.url;

    actualizarJSONLD(clave, config);
}

// =====================================================================
// 5.c) HERO O BANNER DE CADA CATEGORÍA
// =====================================================================

function aLista(valor) {
    if (valor instanceof Map) return [...valor.values()];
    return Array.isArray(valor) ? valor : [];
}

function resumenArbol(regiones) {
    const unis = new Set();
    let carreras = 0;
    let centros = 0;

    for (const region of aLista(regiones)) {
        for (const zona of aLista(region?.contenido)) {
            const contenidoZona = zona?.contenido;

            for (const uni of aLista(contenidoZona?.unis)) {
                if (uni?.titulo) unis.add(normalizar(uni.titulo));
                if (Array.isArray(uni?.contenido)) carreras += uni.contenido.length;
            }

            for (const loc of aLista(contenidoZona?.localidades)) {
                if (Array.isArray(loc?.contenido)) centros += loc.contenido.length;
            }
        }
    }

    return { unis: unis.size, carreras, centros };
}

const HEROES = {
    eventos: {
        badges: ["Comunidad IT", "Eventos"],
        titulo: [["Eventos para ", ""], ["conectar ", "azul"], ["y ", ""], ["crecer", "amarillo"]],
        descripcion: "Encontrá eventos del mundo IT para aprender, conocer gente y seguir creciendo en tecnología.",
        stats: (d) => [{ valor: String(contar(d.eventos)), etiqueta: "Eventos" }]
    },
    recursos_opensource: {
        badges: ["Open source", "Recursos"],
        titulo: [["Recursos ", ""], ["open source ", "azul"], ["para ", ""], ["aprender", "amarillo"]],
        descripcion: "Herramientas, repositorios y sitios abiertos para estudiar y practicar por tu cuenta.",
        stats: (d) => [
            { valor: String(contar(d.recursos_opensource)), etiqueta: "Recursos" },
            { valor: "100%", etiqueta: "Open source" }
        ]
    },
    universidades_gratuitas: {
        badges: ["Federal", "Públicas y no aranceladas"],
        titulo: [["Universidades Públicas: ", ""], ["De Ushuaia ", "azul"], ["a ", ""], ["La Quiaca", "amarillo"]],
        descripcion: "Explorá carreras de grado, licenciaturas, ingenierías y tecnicaturas públicas y no aranceladas en cada rincón de nuestro país, además de centros de formación profesional y laboral.",
        stats: () => {
            const { unis, carreras, centros } = resumenArbol(obtenerArbol());
            return [
                { valor: `${unis}+`, etiqueta: "Universidades" },
                { valor: `${carreras}+`, etiqueta: "Carreras" },
                { valor: `${centros}+`, etiqueta: "Centros de formación" }
            ];
        }
    },
    peliculas_series: {
        badges: ["Películas y series"],
        titulo: [["Películas y ", ""], ["series ", "azul"], ["para ", ""], ["ver", "amarillo"]],
        descripcion: "Una selección de películas y series que acercan la ciencia, la tecnología, la ingeniería, y el arte a través del lenguaje audiovisual.",
        stats: (d) => [{ valor: String(contar(d.peliculas_series)), etiqueta: "Títulos" }]
    },
    cursos_gratuitos: {
        badges: ["100% Gratuito", "Cursos"],
        titulo: [["Cursos ", ""], ["gratuitos ", "azul"], ["para ", ""], ["capacitarte", "amarillo"]],
        descripcion: "Cursos virtuales autoasistidos y también presenciales o virtuales sincrónicos para formarte en tecnología sin pagar.",
        stats: (d) => {
            const auto = contar(d.cursos_autoasistidos);
            const sinc = contar(d.cursos_presenciales_o_virtuales_sincronicos);
            return [
                { valor: `${auto + sinc}+`, etiqueta: "Cursos" },
                { valor: String(auto), etiqueta: "Autoasistidos" },
                { valor: String(sinc), etiqueta: "Presenciales o sincrónicos" }
            ];
        }
    }
};

const heroCategoria = document.createElement("section");
heroCategoria.className = "hero-categoria";
heroCategoria.hidden = true;

function pintarHero(clave) {
    const config = HEROES[clave];
    if (!config) {
        heroCategoria.hidden = true;
        return;
    }

    const badges = document.createElement("div");
    badges.className = "hero-badges";
    config.badges.forEach((texto, i) => {
        const b = document.createElement("span");
        b.className = i === 0 ? "hero-badge hero-badge-acento" : "hero-badge";
        b.textContent = texto;
        badges.append(b);
    });

    const titulo = document.createElement("h1");
    titulo.className = "hero-titulo";
    config.titulo.forEach(([texto, color]) => {
        const s = document.createElement("span");
        if (color) s.className = "hero-" + color;
        s.textContent = texto;
        titulo.append(s);
    });

    const descripcion = document.createElement("p");
    descripcion.className = "hero-descripcion";
    descripcion.textContent = config.descripcion;

    const texto = document.createElement("div");
    texto.className = "hero-texto";
    texto.append(badges, titulo, descripcion);

    const stats = document.createElement("div");
    stats.className = "hero-stats";
    config.stats(datos).forEach(({ valor, etiqueta }, i) => {
        const card = document.createElement("div");
        card.className = "hero-stat";
        const v = document.createElement("strong");
        v.textContent = valor;
        if (i === 0) v.className = "hero-azul";
        const e = document.createElement("span");
        e.textContent = etiqueta;
        card.append(v, e);
        stats.append(card);
    });

    heroCategoria.replaceChildren(texto, stats);
    heroCategoria.hidden = false;
}

// =====================================================================
// 6) UNIVERSIDADES
// =====================================================================

function crearTarjetaDesplegable(titulo, etiqueta, items) {
    if (items.length === 0) {
        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta-universidad";
        tarjeta.append(crearTitulo("tarjeta-titulo", titulo));
        return tarjeta;
    }

    const tarjeta = document.createElement("details");
    tarjeta.className = "tarjeta-universidad";

    const resumen = document.createElement("summary");

    const nombre = document.createElement("span");
    nombre.className = "tarjeta-titulo";
    nombre.textContent = titulo;

    const cantidad = document.createElement("span");
    cantidad.className = "tarjeta-cantidad";
    cantidad.textContent = etiqueta;

    resumen.append(nombre, cantidad);

    const lista = document.createElement("ul");
    lista.append(...items);

    tarjeta.append(resumen, lista);
    return tarjeta;
}

function crearTarjetaUniversidad(universidad, carreras) {
    const items = carreras.map((carrera) => {
        const li = document.createElement("li");
        const tieneEnlaceSeguro = esEnlaceSeguro(carrera.enlace);

        if (tieneEnlaceSeguro) {
            li.append(crearEnlace(carrera.enlace, carrera.nombre));
        } else {
            li.append(carrera.nombre);
        }

        if (carrera.aclaracion) {
            const nota = document.createElement("span");
            nota.className = "carrera-aclaracion";
            nota.textContent = carrera.aclaracion;
            li.append(nota);
        }

        if (carrera.direccion) {
            const sede = document.createElement("span");
            sede.className = "carrera-direccion";
            sede.textContent = "Sede / Dirección: " + carrera.direccion;
            li.append(sede);
        }

        if (tieneEnlaceSeguro) {
            li.append(crearBotonCopiarEnlace(carrera.enlace));
        }

        li.append(
            crearBotonReporte({
                tipo: "Universidad",
                institucion: universidad,
                nombre: carrera.nombre,
                enlace: tieneEnlaceSeguro ? carrera.enlace : "",
                direccion: carrera.direccion || ""
            })
        );

        return li;
    });

    const n = items.length;
    return crearTarjetaDesplegable(universidad, n === 1 ? "1 carrera" : `${n} carreras`, items);
}

function construirGrupoUniversidades(unis) {
    const grupo = crearGrupoTarjetas();

    [...unis.values()]
        .sort((a, b) => a.titulo.localeCompare(b.titulo, "es"))
        .forEach(({ titulo, contenido: carreras }) => {
            grupo.append(crearTarjetaUniversidad(titulo, carreras));
        });

    return grupo;
}

// 7) CENTROS DE FORMACIÓN PROFESIONAL (CFP) Y LABORAL (CFL)
// =====================================================================

const DISTRITOS_UNIFICADOS = new Map([
    ["malvinas", "Malvinas Argentinas"],
    ["san nicolas", "San Nicolás de los Arroyos"],
    ["general madariaga", "General Juan Madariaga"],
    ["carmen de patagones", "Patagones"]
]);

function unificarDistrito(nombre) {
    return DISTRITOS_UNIFICADOS.get(normalizar(nombre)) || nombre;
}

function extraerDistrito(centro) {
    const desc = limpio(centro.descripcion);
    const enDescripcion = desc.match(/Distrito:\s*(.+?)\.(?:\s|$)/i);
    if (enDescripcion) return unificarDistrito(enDescripcion[1].trim());

    const directo = limpio(centro.distrito) || limpio(centro.localidad);
    if (directo) return unificarDistrito(directo);

    const localidad = extraerLocalidadPuntual(centro);
    return localidad ? unificarDistrito(localidad) : "Sin distrito";
}

function extraerLocalidadPuntual(centro) {
    const m = limpio(centro.descripcion).match(/Localidad:\s*(.+?)\.(?:\s|$)/i);
    return m ? m[1].trim() : "";
}

function obtenerZonaDeCentro(centro) {
    const zona = limpio(centro.provincia);
    if (!zona || normalizar(zona) === "buenos aires") {
        return ZONA_SIN_ASIGNAR;
    }
    return zona;
}

function tieneDato(valor) {
    const v = normalizar(valor);
    return v !== "" && v !== "-" && v !== "sin datos";
}

const REGEX_CORREO = /^[^\s@,;<>?&]+@[^\s@,;<>?&]+\.[^\s@,;<>?&]+$/;

function crearDetalle(texto, esCorreo = false) {
    const span = document.createElement("span");
    span.className = "carrera-aclaracion";

    if (esCorreo && REGEX_CORREO.test(texto)) {
        const a = document.createElement("a");
        a.href = "mailto:" + texto;
        a.textContent = texto;
        span.append(a);
    } else {
        span.textContent = texto;
    }
    return span;
}

function crearItemCentro(centro) {
    const li = document.createElement("li");
    li.append(limpio(centro.nombre_completo) || limpio(centro.nombre));

    const distrito = extraerDistrito(centro);
    const localidad = extraerLocalidadPuntual(centro);
    if (localidad && normalizar(localidad) !== normalizar(distrito)) {
        li.append(crearDetalle("Localidad: " + localidad));
    }

    if (tieneDato(centro.domicilio)) li.append(crearDetalle(limpio(centro.domicilio)));
    if (tieneDato(centro.telefono)) li.append(crearDetalle("Tel: " + limpio(centro.telefono)));
    if (tieneDato(centro.correo)) li.append(crearDetalle(limpio(centro.correo), true));

    return li;
}

function construirGrupoCentros(localidades) {
    const grupo = crearGrupoTarjetas();
    grupo.classList.add("grupo-centros");

    [...localidades.values()]
        .sort((a, b) => a.titulo.localeCompare(b.titulo, "es"))
        .forEach(({ titulo, contenido: centros }) => {
            const tarjeta = document.createElement("div");
            tarjeta.className = "tarjeta-universidad";
            tarjeta.append(crearTitulo("tarjeta-titulo", titulo));

            const ul = document.createElement("ul");
            ul.append(...centros.map(crearItemCentro));
            tarjeta.append(ul);

            grupo.append(tarjeta);
        });

    return grupo;
}

// =====================================================================
// 8) ARMADO DE LA PÁGINA DE UNIVERSIDADES Y CENTROS
// =====================================================================

function construirArbol(universidades, cfp, cfl) {
    const regiones = new Map();

    const obtenerZona = (region, zona) => {
        const zonas = obtenerGrupo(regiones, region, () => new Map());
        return obtenerGrupo(zonas, zona, () => ({
            unis: new Map(),
            localidades: new Map()
        }));
    };

    universidades.filter((item) => item && item.universidad).forEach((item) => {
        const region = obtenerRegion(item.categoria);
        const zona = obtenerZona(region, esRegionVirtual(region) ? "" : item.provincia);
        const carreras = obtenerGrupo(zona.unis, item.universidad, () => []);

        const nombre = limpio(item.nombre);
        const aclaracion = limpio(item.aclaracion);
        const direccion = limpiarDireccion(item.direccion);
        const esDuplicada = carreras.some(
            (c) =>
                normalizar(c.nombre) === normalizar(nombre) &&
                normalizar(c.aclaracion) === normalizar(aclaracion) &&
                normalizar(c.direccion) === normalizar(direccion)
        );

        if (nombre && !esDuplicada) {
            carreras.push({ nombre, enlace: item.enlace, aclaracion, direccion });
        }
    });

    [...cfp, ...cfl].filter(Boolean).forEach((centro) => {
        const region = centro.categoria
            ? obtenerRegion(centro.categoria)
            : REGION_DE_LOS_CENTROS;
        const zona = obtenerZona(region, obtenerZonaDeCentro(centro));
        obtenerGrupo(zona.localidades, extraerDistrito(centro), () => []).push(centro);
    });

    return regiones;
}

function obtenerArbol() {
    if (!arbolCache) {
        const lista = (clave) => (Array.isArray(datos[clave]) ? datos[clave] : []);
        arbolCache = construirArbol(
            lista("universidades_gratuitas"),
            lista("centros_formacion_profesional"),
            lista("centro_formacion_laboral")
        );
    }
    return arbolCache;
}

function construirPaginaUniversidades(regiones) {
    const elementos = [];
    let totalUnis = 0;
    let totalCentros = 0;

    const hayFiltroDeCarrera = Boolean(filtros.grado || filtros.busqueda);

    [...regiones.entries()]
        .filter(([clave]) => !filtros.region || clave === filtros.region)
        .sort((a, b) => ordenRegion(a[1].titulo) - ordenRegion(b[1].titulo))
        .forEach(([, { titulo: region, contenido: zonas }]) => {
            const bloque = [];

            [...zonas.entries()]
                .filter(([claveZona]) => !filtros.zona || claveZona === filtros.zona)
                .forEach(([, { titulo: zona, contenido: { unis, localidades } }]) => {
                    let unisFiltradas = unis;
                    if (filtros.localidad) {
                        unisFiltradas = new Map();
                    } else if (hayFiltroDeCarrera) {
                        unisFiltradas = filtrarMapa(unis, (carreras, uni) =>
                            carreras.filter((c) =>
                                (!filtros.grado || obtenerGrado(c.nombre) === filtros.grado) &&
                                coincideBusqueda(region, zona, uni.titulo, c.nombre, c.aclaracion, c.direccion)
                            )
                        );
                    }

                    let centrosFiltrados = filtros.localidad
                        ? new Map([...localidades].filter(([clave]) => clave === filtros.localidad))
                        : localidades;
                    if (filtros.busqueda) {
                        centrosFiltrados = filtrarMapa(centrosFiltrados, (centros, loc) =>
                            centros.filter((c) =>
                                coincideBusqueda(
                                    region, zona, loc.titulo,
                                    c.nombre_completo, c.nombre,
                                    c.domicilio, c.localidad, c.distrito,
                                    c.provincia, c.descripcion
                                )
                            )
                        );
                    }

                    const hayUnis = unisFiltradas.size > 0;
                    const hayCentros = !filtros.grado && centrosFiltrados.size > 0;
                    if (!hayUnis && !hayCentros) return;

                    if (zona) bloque.push(crearTitulo("subtitulo-zona", zona));

                    if (hayUnis) {
                        if (hayCentros) bloque.push(crearTitulo("subtitulo-tipo", "Universidades"));
                        bloque.push(construirGrupoUniversidades(unisFiltradas));
                        totalUnis += unisFiltradas.size;
                    }

                    if (hayCentros) {
                        bloque.push(
                            crearTitulo("subtitulo-tipo", "Centros de Formación Profesional y Laboral"),
                            crearTitulo(
                                "descripcion-seccion-centros",
                                "Son instituciones públicas y no aranceladas dedicadas a la capacitación en oficios y habilidades técnicas para el mundo laboral. Ofrecen cursos cortos con certificación oficial orientados a una salida laboral rápida o a la actualización profesional; al no contar todas con un sitio web, se muestran sus datos de sede para consultar directamente o buscar más información en sus redes sociales."
                            ),
                            construirGrupoCentros(centrosFiltrados)
                        );
                        totalCentros += [...centrosFiltrados.values()].reduce(
                            (suma, loc) => suma + loc.contenido.length, 0
                        );
                    }
                });

            if (bloque.length === 0) return;
            elementos.push(crearTitulo("subtitulo-categoria", region), ...bloque);
        });

    return { elementos, totalUnis, totalCentros };
}

// =====================================================================
// 9) MOSTRAR UNA CATEGORÍA Y MENÚ
// =====================================================================

const PAGINAS_RECOMENDADAS_MEDIA = [
    {
        nombre: "El Videoclub Argento",
        descripcion: "Archivo digital sin fines de lucro con miles de películas argentinas de distintas épocas.",
        enlace: "https://elvideoclubargento.com.ar/"
    },
    {
        nombre: "CINE.AR Play",
        descripcion: "Plataforma gratuita de video a demanda de contenidos audiovisuales argentinos: películas, series, documentales y cortos.",
        enlace: "https://play.cine.ar/bienvenida/#dondequieras"
    }
];

function crearBannersRecomendados(lista) {
    const wrap = document.createElement("div");
    wrap.className = "banners-recomendados";

    lista.forEach((sitio) => {
        const banner = crearEnlace(sitio.enlace, "");
        banner.className = "banner-recomendado";

        const info = document.createElement("div");
        info.className = "banner-recomendado-info";

        const etiqueta = document.createElement("span");
        etiqueta.className = "banner-recomendado-tag";
        etiqueta.textContent = "Página recomendada";

        const titulo = document.createElement("strong");
        titulo.textContent = sitio.nombre;

        const desc = document.createElement("span");
        desc.className = "banner-recomendado-desc";
        desc.textContent = sitio.descripcion;

        info.append(etiqueta, titulo, desc);

        const cta = document.createElement("span");
        cta.className = "banner-recomendado-cta";
        cta.textContent = "Visitar ↗";

        banner.append(info, cta);
        wrap.append(banner);
    });

    return wrap;
}

function mostrarUniversidades() {
    const regiones = obtenerArbol();

    if (filtros.region && !regiones.has(filtros.region)) {
        filtros.region = "";
        filtros.zona = "";
        filtros.localidad = "";
    }
    const regionElegida = regiones.get(filtros.region);
    if (filtros.zona && (!regionElegida || !regionElegida.contenido.has(filtros.zona))) {
        filtros.zona = "";
        filtros.localidad = "";
    }
    if (filtros.grado && !GRADOS.includes(filtros.grado)) filtros.grado = "";
    if (filtros.grado && filtros.localidad) filtros.grado = "";
    if (filtros.localidad && !localidadesDisponibles(regiones).has(filtros.localidad)) {
        filtros.localidad = "";
    }

    if (barraFiltro) llenarFiltro(regiones);

    const { elementos, totalUnis, totalCentros } = construirPaginaUniversidades(regiones);
    actualizarResumen(totalUnis, totalCentros);

    if (elementos.length === 0) {
        mostrarMensaje("No hay resultados con estos filtros.");
        return;
    }

    contenedorRecursos.replaceChildren(...elementos);
}

function mostrarAgrupada(clave) {
    const todos = itemsValidos(datos[clave]);

    if (todos.length === 0) {
        if (barraFiltroRecursos) barraFiltroRecursos.hidden = true;
        mostrarMensaje("Todavía no hay recursos en esta categoría.");
        return;
    }

    const grupos = new Map();
    todos.forEach((item) => {
        obtenerGrupo(grupos, limpio(item.categoria) || "Otros", () => []).push(item);
    });

    const ordenados = [...grupos.entries()].sort((a, b) => {
        const aOtros = normalizar(a[1].titulo) === "otros";
        const bOtros = normalizar(b[1].titulo) === "otros";
        if (aOtros !== bOtros) return aOtros ? 1 : -1;
        return a[1].titulo.localeCompare(b[1].titulo, "es");
    });

    if (filtros.recurso && !grupos.has(filtros.recurso)) filtros.recurso = "";

    if (barraFiltroRecursos) {
        const fila = barraFiltroRecursos.querySelector("#filaCategoriaRecurso");
        const opciones = [{ valor: "", texto: "Todas" }].concat(
            ordenados.map(([claveCat, { titulo }]) => ({ valor: claveCat, texto: titulo }))
        );
        pintarChips(fila, opciones, filtros.recurso, (valor) => {
            filtros.recurso = valor;
            mostrarCategoria(clave);
        });
    }
    const elementos = [];
    let totalMostrados = 0;

    ordenados.forEach(([claveCat, { titulo, contenido }]) => {
        if (filtros.recurso && claveCat !== filtros.recurso) return;

        const visibles = contenido.filter((item) =>
            coincideBusqueda(
                item.nombre,
                item.plataforma,
                item.aclaracion,
                item.categoria,
                item.subcategoria
            )
        );
        if (visibles.length === 0) return;

        elementos.push(crearTitulo("subtitulo-categoria", titulo));
        if (clave === "peliculas_series" && normalizar(titulo) === "pelicula") {
            elementos.push(crearBannersRecomendados(PAGINAS_RECOMENDADAS_MEDIA));
        }
        elementos.push(...visibles.map(crearTarjeta));
        totalMostrados += visibles.length;
    });

    const resumenRecursos = barraFiltroRecursos?.querySelector("#filtroRecursosResumen");
    if (resumenRecursos) {
        resumenRecursos.textContent = totalMostrados
            ? `Mostrando ${totalMostrados} ${totalMostrados === 1 ? "recurso" : "recursos"}`
            : "";
    }

    if (elementos.length === 0) {
        mostrarMensaje(mensajeVacio());
        return;
    }

    contenedorRecursos.replaceChildren(...elementos);
}

function mostrarCompuesta(clave) {
    const elementos = [];

    CATEGORIAS_COMPUESTAS[clave].forEach(({ clave: claveLista, titulo }) => {
        const items = itemsValidos(datos[claveLista]).filter((item) =>
            coincideBusqueda(item.nombre, item.plataforma, item.aclaracion, titulo)
        );
        if (items.length === 0) return;

        elementos.push(crearTitulo("subtitulo-categoria", titulo), ...items.map(crearTarjeta));
    });

    if (elementos.length === 0) {
        mostrarMensaje(mensajeVacio());
        return;
    }

    contenedorRecursos.replaceChildren(...elementos);
}

function mostrarSimple(clave) {
    const items = itemsValidos(datos[clave]).filter((item) =>
        coincideBusqueda(item.nombre, item.plataforma, item.aclaracion)
    );

    if (items.length === 0) {
        mostrarMensaje(mensajeVacio());
        return;
    }

    contenedorRecursos.replaceChildren(...items.map(crearTarjeta));
}

function mostrarCategoria(clave) {
    if (!contenedorRecursos) return;

    categoriaActual = clave;
    pintarHero(clave);
    actualizarSEO(clave);

    const esUniversidades = clave === CLAVE_UNIVERSIDADES;
    const esAgrupada = CATEGORIAS_AGRUPADAS.includes(clave);
    contenedorRecursos.classList.toggle("modo-universidades", esUniversidades);

    if (barraFiltro) barraFiltro.hidden = !esUniversidades;
    if (barraFiltroRecursos) barraFiltroRecursos.hidden = !esAgrupada;
    sincronizarBuscador();

    if (esUniversidades) mostrarUniversidades();
    else if (esAgrupada) mostrarAgrupada(clave);
    else if (CATEGORIAS_COMPUESTAS[clave]) mostrarCompuesta(clave);
    else mostrarSimple(clave);

    actualizarBotonesLimpiar();
    guardarEstado();
}

function activarBoton(clave) {
    menuComenzaRecorrido?.querySelectorAll("[data-categoria]").forEach((el) => {
        if (el.dataset.categoria === clave) el.setAttribute("aria-current", "page");
        else el.removeAttribute("aria-current");
    });
}


menuComenzaRecorrido?.addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-categoria]");
    if (!boton) return;

    evento.preventDefault();
    cancelarBusquedaPendiente?.();
    activarBoton(boton.dataset.categoria);
    mostrarCategoria(boton.dataset.categoria);
});


if (menuComenzaRecorrido && contenedorRecursos) {
    barraBuscador = crearBarraBuscador();
    barraFiltro = crearBarraFiltro();
    barraFiltroRecursos = crearBarraFiltroRecursos();
    menuComenzaRecorrido.after(heroCategoria, barraBuscador, barraFiltro, barraFiltroRecursos);
    contenedorRecursos.after(crearBotonSubir());
}

// =====================================================================
// 10) CARGA INICIAL
// =====================================================================

function restaurarFiltros(params, guardado) {
    let categoria = CATEGORIA_INICIAL;
    const campos = Object.keys(PARAMS_URL);

    if (params.toString() !== "") {
        const catUrl = params.get("cat") || "";
        if (existeBoton(catUrl)) categoria = catUrl;
        campos.forEach((campo) => {
            filtros[campo] = limpio(params.get(PARAMS_URL[campo])).slice(0, LARGO_MAX_BUSQUEDA);
        });
    } else if (guardado) {
        campos.forEach((campo) => {
            filtros[campo] = typeof guardado[campo] === "string"
                ? guardado[campo].slice(0, LARGO_MAX_BUSQUEDA)
                : "";
        });
        if (existeBoton(guardado.categoria)) categoria = guardado.categoria;
    }

    if (!GRADOS.includes(filtros.grado)) filtros.grado = "";
    return categoria;
}

async function iniciar() {
    if (!contenedorRecursos) return;
    try {
        const response = await fetch("../document.json");
        if (!response.ok) throw new Error(`Error ${response.status}`);
        const data = await response.json();
        datos = data && typeof data === "object" && !Array.isArray(data) ? data : {};
        arbolCache = null;
    } catch (error) {
        console.error("Error al cargar el JSON:", error);
        mostrarMensaje("No se pudieron cargar los recursos.");
        return;
    }

    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.addEventListener("pagehide", guardarEstado);

    const guardado = leerEstado();
    const categoria = restaurarFiltros(new URLSearchParams(location.search), guardado);

    activarBoton(categoria);
    mostrarCategoria(categoria);

    if (guardado && guardado.categoria === categoria && Number.isFinite(guardado.scroll)) {
        requestAnimationFrame(() => window.scrollTo(0, guardado.scroll));
    }
}

iniciar();
