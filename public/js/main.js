"use strict";

// =====================================================================
// 1) ELEMENTOS DE LA PÁGINA Y CONSTANTES
// =====================================================================
const contenedorRecursos = document.getElementById("contenedorRecursos");
const menuComenzaRecorrido = document.getElementById("categorias-comenza-recorrido");
const descargo = document.getElementById("descargo-responsabilidad");
const discordAnuncio = document.getElementById("discordAnuncio");

// Categoría que se muestra apenas carga la página
const CATEGORIA_INICIAL = "cursos_gratuitos";
// Categorías cuyos ítems se agrupan por el campo "categoria" del JSON.
const CATEGORIAS_AGRUPADAS = ["recursos_opensource", "peliculas_series"];
// Clave del JSON que se muestra con el botón "Universidades y Centros de
// Formación Profesional". Tiene que coincidir con el data-categoria del botón.
const CLAVE_UNIVERSIDADES = "universidades_gratuitas";
// Categorías que juntan más de una lista del JSON en un mismo botón.
// La clave es el data-categoria del botón; cada grupo tiene la clave del
// JSON y el subtítulo que se muestra arriba de sus tarjetas.
const CATEGORIAS_COMPUESTAS = {
    cursos_gratuitos: [
        { clave: "cursos_autoasistidos", titulo: "Virtuales y autoasistidos" },
        { clave: "cursos_presenciales_o_virtuales_sincronicos", titulo: "Presenciales o virtuales sincrónicos" }
    ]
};

const CLAVE_ESTADO = "nmit_estado";
const LARGO_MAX_BUSQUEDA = 100;

// =====================================================================
// 2) AVISOS (ventanitas de SweetAlert)
// =====================================================================

function mostrarAviso(titulo, html) {
    // Si el CDN de SweetAlert no cargó, no rompemos el resto de la página
    if (typeof Swal === "undefined") return;
    Swal.fire({
        title: titulo,
        html,
        background: "#1d212eee",
        color: "#d2d2d3"
    });
}

if (discordAnuncio) {
    discordAnuncio.addEventListener("click", () => {
        mostrarAviso(
            "EN CONSTRUCCIÓN",
            "<p>¡Pronto podrás conectarte con la comunidad de Nuestro Mundo IT en Discord!</p>"
        );
    });
}

if (descargo) {
    descargo.addEventListener("click", () => {
        mostrarAviso(
            "DESCARGO DE RESPONSABILIDAD",
            "<p style='text-align: justify'><br />NMIT (Nuestro Mundo IT) es una plataforma sin fines de lucro, diseñada exclusivamente con fines informativos y educativos para centralizar y facilitar el acceso a recursos tecnológicos públicos y gratuitos. NMIT no es titular ni responsable del contenido alojado en los sitios externos enlazados. <br />Propiedad Intelectual y Enlaces Externos: <br />NMIT actúa como un directorio y curador de hipervinculos. No alojamos, revendemos, reproducimos, distribuimos, ni comercializamos el contenido de terceros. Todos los cursos, libros, herramientas, repositorios y sitios oficiales enlazados pertenecen legítimamente a sus respectivos autores, creadores, instituciones o empresas de origen. <br />Uso nombre de marcas: <br />La mención y visualización de nombres de instituciones plataformas, herramientas o empresas se realiza con fines estrictamente informativos y de referencia para facilitar al usuario la identificación de la fuente oficial de origen, y no constituye un uso comercial de las marcas ni busca suplantar identidades, infringir derechos marcarios ni generar confusión sobre el origen de los servicios. <br />Limitación de responsabilidad: <br />Los creadores de NMIT no asumen responsabilidad de ninguna índole por modificaciones en los planes de estudio, costos, gratuidad, disponibilidad de cupos, términos de servicio, políticas de privacidad o fallas operativas de los sitios web externos vinculados. Se recomienda siempre verificar la información directamente en los canales oficiales de cada organización.</p>"
        );
    });
}

// =====================================================================
// 3) DATOS Y FUNCIONES BÁSICAS
// =====================================================================

// Acá guardo el JSON completo una vez que se descarga.
let datos = {};

// Dice si un enlace es seguro de abrir. Solo acepta http y https.
function esEnlaceSeguro(enlace) {
    try {
        const url = new URL(enlace);
        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
}

// Convierte cualquier valor en un texto sin espacios de más ("" si no hay).
function limpio(valor) {
    return String(valor ?? "").trim();
}

// Texto "limpio" para poder comparar: minúsculas, sin tildes ni espacios de más.
function normalizar(texto) {
    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
}

// Reemplaza todo el contenido de la página por un mensaje de texto.
function mostrarMensaje(texto) {
    if (!contenedorRecursos) return;
    const p = document.createElement("p");
    p.className = "mensaje-vacio";
    p.textContent = texto;
    contenedorRecursos.replaceChildren(p);
}

// Mensaje cuando una lista queda vacía (distingue si hay una búsqueda activa).
function mensajeVacio() {
    return filtros.busqueda
        ? "No hay resultados para tu búsqueda."
        : "Todavía no hay recursos en esta categoría.";
}

// Crea un link que abre en una pestaña nueva.
function crearEnlace(url, texto) {
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.textContent = texto;
    return enlace;
}

// Crea un título de texto con la clase de CSS que le pase.
function crearTitulo(clase, texto) {
    const p = document.createElement("p");
    p.className = clase;
    p.textContent = texto;
    return p;
}

// Crea el contenedor donde van a vivir las tarjetas de un grupo.
function crearGrupoTarjetas() {
    const grupo = document.createElement("div");
    grupo.className = "grupo-tarjetas";
    return grupo;
}

// Sitios de fichas conocidos (se compara el dominio exacto, no un "contiene").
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

// Fila de arriba de las películas/series: ícono, tipo y año.
function crearMetaAudiovisual(element, tipo) {
    const meta = document.createElement("div");
    meta.className = "tarjeta-meta";

    const icono = document.createElement("span");
    icono.className = "tarjeta-icono";
    icono.setAttribute("aria-hidden", "true");
    icono.textContent = tipo === "serie" ? "📺" : "🎬";

    const badgeTipo = document.createElement("span");
    badgeTipo.className = tipo === "serie"
        ? "badge-media badge-serie"
        : "badge-media badge-pelicula";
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

// Tarjeta simple, la que usan los cursos, los recursos y las películas.
function crearTarjeta(element) {
    const tarjeta = document.createElement("div");
    const enlace = crearEnlace(element.enlace, "");

    const tipo = normalizar(element.categoria);
    const esAudiovisual = tipo === "pelicula" || tipo === "serie";

    if (esAudiovisual) enlace.append(crearMetaAudiovisual(element, tipo));

    const p = document.createElement("p");
    p.textContent =
        limpio(element.plataforma) ||
        limpio(element.nombre) ||
        new URL(element.enlace).hostname;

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

// Saca de una lista los ítems repetidos (mismo nombre y enlace).
function quitarRepetidos(lista) {
    const vistos = new Set();
    return lista.filter((item) => {
        const id = normalizar(item.plataforma || item.nombre) + "|" + item.enlace;
        if (vistos.has(id)) return false;
        vistos.add(id);
        return true;
    });
}

// Ítems de una lista del JSON que tienen enlace seguro, sin repetidos.
function itemsValidos(lista) {
    if (!Array.isArray(lista)) return [];
    return quitarRepetidos(lista.filter((item) => item && esEnlaceSeguro(item.enlace)));
}

// Cuenta los ítems válidos de una lista del JSON.
function contar(lista) {
    return itemsValidos(lista).length;
}

// Busca un grupo dentro de un Map y, si todavía no existe, lo crea.
// Devuelve el contenido del grupo.
function obtenerGrupo(mapa, texto, crearContenido) {
    const titulo = String(texto ?? "").replace(/\s+/g, " ").trim();
    const clave = normalizar(titulo);
    if (!mapa.has(clave)) {
        mapa.set(clave, { titulo, contenido: crearContenido() });
    }
    return mapa.get(clave).contenido;
}

// Filtra los ítems de cada grupo de un Map y descarta los grupos que quedan vacíos.
function filtrarMapa(mapa, filtrarItems) {
    const resultado = new Map();
    mapa.forEach((grupo, clave) => {
        const items = filtrarItems(grupo.contenido, grupo);
        if (items.length) resultado.set(clave, { titulo: grupo.titulo, contenido: items });
    });
    return resultado;
}

// Ejecuta la función recién cuando pasaron "ms" sin nuevas llamadas.
function conRetraso(funcion, ms) {
    let temporizador;
    return (...args) => {
        clearTimeout(temporizador);
        temporizador = setTimeout(() => funcion(...args), ms);
    };
}

// Diccionario de siglas y sinónimos ocultos para el buscador.
// Es un Map (y no un objeto) para que buscar "constructor" o "toString"
// no encuentre propiedades heredadas y rompa la búsqueda.
// Las claves y los valores van en minúsculas y sin tildes.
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

// La consulta se prepara una sola vez por búsqueda (no por cada ítem).
let consultaCache = { texto: null, q: "", compacta: "", sinonimos: [] };

function obtenerConsulta() {
    if (consultaCache.texto !== filtros.busqueda) {
        const q = normalizar(filtros.busqueda);
        consultaCache = {
            texto: filtros.busqueda,
            q,
            compacta: q.replace(/[^a-z0-9]/g, ""),
            sinonimos: (ALIAS_BUSQUEDA.get(q) || []).map(normalizar)
        };
    }
    return consultaCache;
}

// Dice si alguno de los textos coincide con lo que se buscó.
function coincideBusqueda(...textos) {
    const consulta = obtenerConsulta();
    if (!consulta.q) return true;

    const contenido = normalizar(textos.filter(Boolean).join(" "));
    if (contenido.includes(consulta.q)) return true;

    // También busca sin espacios, puntos ni guiones ("numero9" -> "numero 9")
    if (consulta.compacta && contenido.replace(/[^a-z0-9]/g, "").includes(consulta.compacta)) {
        return true;
    }

    // Si lo buscado es una sigla conocida, busca también por su nombre completo
    return consulta.sinonimos.some((s) => contenido.includes(s));
}

// =====================================================================
// 5) REGIONES Y ZONAS
// =====================================================================

// "clave" es lo que se busca dentro del campo "categoria" del JSON.
// El orden de esta lista es el orden en la página.
const REGIONES = [
    { clave: "pampeana", titulo: "Región Pampeana" },
    { clave: "cuyo", titulo: "Región de Cuyo" },
    { clave: "patagonica", titulo: "Región Patagónica" },
    { clave: "noroeste", titulo: "Región del Noroeste (NOA)" },
    { clave: "litoral", titulo: "Región del Litoral" },
    { clave: "caba", titulo: "CABA" }
];

const TITULO_VIRTUALES = "Carreras 100% virtuales y gratuitas";

// Región donde caen los centros que NO tienen campo "categoria" en el JSON.
// Hoy todos los centros son de Buenos Aires, así que van a la Pampeana.
const REGION_DE_LOS_CENTROS = REGIONES[0].titulo;

// Zona donde caen los centros sin zona válida en el campo "provincia".
const ZONA_SIN_ASIGNAR = "Sin zona asignada";

function esRegionVirtual(texto) {
    return normalizar(texto).includes("virtuales");
}

// Convierte la categoría de una universidad (o centro) en el título de región.
function obtenerRegion(categoria) {
    const norm = normalizar(categoria);
    if (esRegionVirtual(norm)) return TITULO_VIRTUALES;
    const conocida = REGIONES.find((r) => norm.includes(r.clave));
    if (conocida) return conocida.titulo;
    return limpio(categoria).replace(/^Universidades en\s+/i, "").trim() || "Otras";
}

// Posición de una región en el orden de la página.
function ordenRegion(titulo) {
    if (esRegionVirtual(titulo)) return -1;
    const i = REGIONES.findIndex((r) => r.titulo === titulo);
    return i === -1 ? REGIONES.length : i;
}

// Acorta el título de una región para que entre bien en un chip.
function textoChipRegion(titulo) {
    if (esRegionVirtual(titulo)) return "100% virtuales";
    return titulo.replace(/^Región\s+(del?\s+)?/i, "");
}

// =====================================================================
// 5.a) ESTADO DE LOS FILTROS (se guarda en la URL y en sessionStorage)
// =====================================================================

// "" = todos. Región, zona, localidad y recurso guardan la clave
// normalizada (la misma que usan los Map del árbol).
const filtros = {
    region: "",
    zona: "",
    localidad: "",
    grado: "",
    recurso: "",
    busqueda: ""
};

// Nombre que lleva cada filtro en la URL (?reg=...&zona=...).
const PARAMS_URL = {
    region: "reg",
    zona: "zona",
    localidad: "loc",
    grado: "grado",
    recurso: "sub",
    busqueda: "q"
};

let categoriaActual = CATEGORIA_INICIAL;

// Elementos de la barra de filtros (se arman más abajo).
let barraBuscador = null;
let barraFiltro = null;
let barraFiltroRecursos = null;

// Se guarda en sessionStorage: sobrevive a la recarga, pero una visita
// nueva (otra pestaña) arranca de cero. Para que recuerde también entre
// visitas, cambiá "sessionStorage" por "localStorage" en las dos funciones.
function guardarEstado() {
    try {
        sessionStorage.setItem(CLAVE_ESTADO, JSON.stringify({
            categoria: categoriaActual,
            ...filtros,
            scroll: window.scrollY
        }));
    } catch {
        // si el navegador bloquea el storage, simplemente no se guarda
    }

    // Actualiza la barra de direcciones sin llenar el historial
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
        // algunos navegadores limitan cuántas veces se puede cambiar la URL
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

// Dice si existe un botón del menú para esa categoría.
function existeBoton(clave) {
    return Boolean(
        menuComenzaRecorrido &&
        [...menuComenzaRecorrido.querySelectorAll("button[data-categoria]")]
            .some((b) => b.dataset.categoria === clave)
    );
}

// Opciones del filtro de grado. El JSON no trae este dato, así que se
// deduce del nombre de la carrera (ver obtenerGrado).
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

// Una fila del filtro: etiqueta a la izquierda y los chips al lado.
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

// Una fila del filtro que usa un select en lugar de chips.
function crearFilaSelect(etiqueta, id) {
    const fila = crearFila(etiqueta, id);

    const select = document.createElement("select");
    select.className = "filtro-select";
    select.setAttribute("aria-label", etiqueta);

    fila.querySelector(".filtro-chips").append(select);
    return fila;
}

// Dibuja los chips de una fila. Si el chip que tenía el foco se vuelve a
// dibujar, le devuelve el foco (así se puede navegar con teclado).
function pintarChips(fila, opciones, valorActual, alElegir) {
    const contenedor = fila.querySelector(".filtro-chips");
    const activo = document.activeElement;
    const valorFoco =
        activo && contenedor.contains(activo) ? activo.dataset.valor : null;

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
        const nuevo = [...contenedor.children].find((b) => b.dataset.valor === valorFoco);
        if (nuevo) nuevo.focus();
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

// Arma una barra de filtros con sus filas, su botón de limpiar y su resumen.
// Arranca oculta: cada categoría decide cuándo mostrarla.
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

    // Se espera un momento después de la última tecla para no redibujar
    // toda la página con cada letra. Se lee el valor al momento de ejecutar.
    const aplicar = conRetraso(() => {
        filtros.busqueda = input.value.trim();
        mostrarCategoria(categoriaActual);
    }, 200);
    input.addEventListener("input", aplicar);

    const btnLimpiar = crearBotonLimpiar(() => {
        input.value = "";
        filtros.busqueda = "";
        mostrarCategoria(categoriaActual);
        input.focus();
    });
    btnLimpiar.id = "btnLimpiarBusqueda";

    wrap.append(input, btnLimpiar);
    return wrap;
}

// Mantiene el texto del buscador igual al filtro (por ejemplo, al cargar desde la URL).
// Se compara sin espacios de los costados para no borrar el espacio que el
// usuario está escribiendo entre dos palabras.
function sincronizarBuscador() {
    const input = barraBuscador && barraBuscador.querySelector("#buscadorGlobal");
    if (input && input.value.trim() !== filtros.busqueda) input.value = filtros.busqueda;
}

// Muestra u oculta cada botón "Limpiar filtros" según haya algo para limpiar.
function actualizarBotonesLimpiar() {
    const estados = [
        [barraBuscador, "#btnLimpiarBusqueda", Boolean(filtros.busqueda)],
        [barraFiltro, "#btnLimpiarUnis",
            Boolean(filtros.region || filtros.zona || filtros.localidad || filtros.grado)],
        [barraFiltroRecursos, "#btnLimpiarRecursos", Boolean(filtros.recurso)]
    ];
    estados.forEach(([barra, selector, visible]) => {
        const btn = barra && barra.querySelector(selector);
        if (btn) btn.hidden = !visible;
    });
}

// Cambia uno o varios filtros de universidades y vuelve a dibujar.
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

// Llena los chips con lo que realmente hay en los datos.
function llenarFiltro(regiones) {
    const filaRegion = barraFiltro.querySelector("#filaRegion");
    const filaZona = barraFiltro.querySelector("#filaZona");
    const filaLocalidad = barraFiltro.querySelector("#filaLocalidad");
    const filaGrado = barraFiltro.querySelector("#filaGrado");

    // Región
    const opcionesRegion = [{ valor: "", texto: "Todo el país" }].concat(
        [...regiones.entries()]
            .sort((a, b) => ordenRegion(a[1].titulo) - ordenRegion(b[1].titulo))
            .map(([clave, { titulo }]) => ({ valor: clave, texto: textoChipRegion(titulo) }))
    );
    pintarChips(filaRegion, opcionesRegion, filtros.region, (valor) =>
        cambiarFiltrosUniversidades({ region: valor, zona: "", localidad: "" })
    );

    // Provincia / zona: solo aparece si hay una región elegida con zonas
    const region = regiones.get(filtros.region);
    const opcionesZona = [{ valor: "", texto: "Todas" }];
    if (region) {
        [...region.contenido.entries()]
            .filter(([, { titulo }]) => titulo) // salta las zonas sin nombre
            .sort((a, b) => a[1].titulo.localeCompare(b[1].titulo, "es"))
            .forEach(([clave, { titulo }]) => opcionesZona.push({ valor: clave, texto: titulo }));
    }
    filaZona.hidden = opcionesZona.length <= 1;
    pintarChips(filaZona, opcionesZona, filtros.zona, (valor) =>
        cambiarFiltrosUniversidades({ zona: valor, localidad: "" })
    );

    // Localidad / distrito: solo las que existen en la región y zona elegidas
    const localidades = localidadesDisponibles(regiones);
    const select = filaLocalidad.querySelector("select");
    select.replaceChildren(
        new Option("Todas", ""),
        ...[...localidades]
            .sort((a, b) => a[1].localeCompare(b[1], "es"))
            .map(([clave, titulo]) => new Option(titulo, clave))
    );
    select.value = filtros.localidad;
    // Las universidades no tienen localidad y los centros no tienen grado,
    // así que elegir una cosa limpia la otra.
    select.onchange = () =>
        cambiarFiltrosUniversidades(
            select.value ? { localidad: select.value, grado: "" } : { localidad: "" }
        );
    filaLocalidad.hidden = localidades.size === 0;

    // Grado
    const opcionesGrado = [{ valor: "", texto: "Todos" }].concat(
        GRADOS.map((g) => ({ valor: g, texto: g }))
    );
    pintarChips(filaGrado, opcionesGrado, filtros.grado, (valor) =>
        cambiarFiltrosUniversidades(valor ? { grado: valor, localidad: "" } : { grado: "" })
    );
}

// Map de clave -> nombre de las localidades según región y zona elegidas.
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

// Texto chico que dice cuántos resultados se están mostrando.
function actualizarResumen(totalUnis, totalCentros) {
    if (!barraFiltro) return;
    const resumen = barraFiltro.querySelector("#filtroResumen");
    const partes = [];
    if (totalUnis > 0) partes.push(`${totalUnis} ${totalUnis === 1 ? "universidad" : "universidades"}`);
    if (totalCentros > 0) partes.push(`${totalCentros} ${totalCentros === 1 ? "centro" : "centros"} de formación`);
    resumen.textContent = partes.length ? "Mostrando " + partes.join(" y ") : "";
}

// Botón de flecha: con un clic sube directo al menú; si se mantiene
// presionado, sube despacio.
function crearBotonSubir() {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-subir";
    boton.setAttribute("aria-label", "Volver al menú (mantené presionado para subir despacio)");
    boton.title = "Clic: ir al menú · Mantener: subir despacio";
    boton.textContent = "↑";

    // Aviso único (no vuelve a salir una vez visto)
    let aviso = document.createElement("span");
    aviso.className = "tooltip-subir";
    aviso.setAttribute("aria-hidden", "true");
    aviso.textContent = "Mantené presionada la flechita para subir despacio";
    boton.append(aviso);

    const ocultarAviso = () => {
        if (!aviso) return;
        aviso.remove();
        aviso = null;
    };

    const reducirMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
    const VELOCIDAD = 14; // píxeles por frame (subí o bajá para ajustar la velocidad)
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
        // Si lo sostenés más de 200 ms, arranca la subida continua
        temporizador = setTimeout(() => {
            manteniendo = true;
            subirPaso();
        }, 200);
    });

    ["pointerup", "pointerleave", "pointercancel"].forEach((nombre) => {
        boton.addEventListener(nombre, detenerSubida);
    });

    boton.addEventListener("click", (evento) => {
        // Si venía manteniendo presionado, no salta de golpe al menú.
        // (evento.detail === 0 es un clic con teclado: ese siempre cuenta)
        if (manteniendo && evento.detail !== 0) {
            manteniendo = false;
            return;
        }
        manteniendo = false;

        const destino =
            (menuComenzaRecorrido && menuComenzaRecorrido.closest(".titulo-recorrido")) ||
            menuComenzaRecorrido;
        const comportamiento = reducirMovimiento.matches ? "auto" : "smooth";

        if (destino) destino.scrollIntoView({ behavior: comportamiento, block: "start" });
        else window.scrollTo({ top: 0, behavior: comportamiento });
    });

    // Muestra la flecha solo después de bajar un poco
    const actualizarVisibilidad = () => {
        const abajo = window.scrollY > 350;
        boton.classList.toggle("visible", abajo);

        if (abajo && aviso && !aviso.classList.contains("visible")) {
            aviso.classList.add("visible");
            setTimeout(ocultarAviso, 5000); // se oculta solo a los 5 segundos
        }
    };

    window.addEventListener("scroll", actualizarVisibilidad, { passive: true });
    actualizarVisibilidad();

    return boton;
}

// =====================================================================
// 5.c) HERO O BANNER DE CADA CATEGORÍA (los números salen del JSON)
// =====================================================================

// Cuenta universidades, carreras y centros tal como se muestran en la página.
function resumenArbol(regiones) {
    const unis = new Set();
    let carreras = 0;
    let centros = 0;

    regiones.forEach((region) => {
        region.contenido.forEach((zona) => {
            zona.contenido.unis.forEach((uni) => {
                unis.add(normalizar(uni.titulo));
                carreras += uni.contenido.length;
            });
            zona.contenido.localidades.forEach((loc) => {
                centros += loc.contenido.length;
            });
        });
    });

    return { unis: unis.size, carreras, centros };
}

// En "titulo", cada parte es [texto, color]: "" = blanco, "azul" o "amarillo".
const HEROES = {
    eventos: {
        badges: ["Comunidad IT", "Eventos"],
        titulo: [["Eventos para ", ""], ["conectar ", "azul"], ["y ", ""], ["crecer", "amarillo"]],
        descripcion: "Encontrá eventos del mundo IT para aprender, conocer gente y seguir creciendo en tecnología.",
        stats: (d) => [{ valor: contar(d.eventos) + "", etiqueta: "Eventos" }]
    },
    recursos_opensource: {
        badges: ["Open source", "Recursos"],
        titulo: [["Recursos ", ""], ["open source ", "azul"], ["para ", ""], ["aprender", "amarillo"]],
        descripcion: "Herramientas, repositorios y sitios abiertos para estudiar y practicar por tu cuenta.",
        stats: (d) => [
            { valor: contar(d.recursos_opensource) + "", etiqueta: "Recursos" },
            { valor: "100%", etiqueta: "Open source" }
        ]
    },
    universidades_gratuitas: {
        badges: ["Federal", "100% Gratuito"],
        titulo: [["Universidades Públicas: ", ""], ["De Ushuaia ", "azul"], ["a ", ""], ["La Quiaca", "amarillo"]],
        descripcion: "Explorá carreras de grado, licenciaturas, ingenierías y tecnicaturas públicas y no aranceladas en cada rincón de nuestro país, además de centros de formación profesional y laboral.",
        stats: () => {
            const { unis, carreras, centros } = resumenArbol(obtenerArbol());
            return [
                { valor: unis + "+", etiqueta: "Universidades" },
                { valor: carreras + "+", etiqueta: "Carreras" },
                { valor: centros + "+", etiqueta: "Centros de formación" }
            ];
        }
    },
    peliculas_series: {
        badges: ["Películas y series"],
        titulo: [["Películas y ", ""], ["series ", "azul"], ["para ", ""], ["ver", "amarillo"]],
        descripcion: "Una selección de películas y series que acercan la ciencia, la tecnología, la ingeniería, y el arte a través del lenguaje audiovisual.",
        stats: (d) => [{ valor: contar(d.peliculas_series) + "", etiqueta: "Títulos" }]
    },
    cursos_gratuitos: {
        badges: ["100% Gratuito", "Cursos"],
        titulo: [["Cursos ", ""], ["gratuitos ", "azul"], ["para ", ""], ["capacitarte", "amarillo"]],
        descripcion: "Cursos virtuales autoasistidos y también presenciales o virtuales sincrónicos para formarte en tecnología sin pagar.",
        stats: (d) => {
            const auto = contar(d.cursos_autoasistidos);
            const sinc = contar(d.cursos_presenciales_o_virtuales_sincronicos);
            return [
                { valor: (auto + sinc) + "+", etiqueta: "Cursos" },
                { valor: auto + "", etiqueta: "Autoasistidos" },
                { valor: sinc + "", etiqueta: "Presenciales o sincrónicos" }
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

// Tarjeta desplegable: arriba el nombre y la cantidad, al click se abre la lista.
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

// Arma la tarjeta de una universidad con sus carreras.
function crearTarjetaUniversidad(universidad, carreras) {
    const items = carreras.map((carrera) => {
        const li = document.createElement("li");

        if (esEnlaceSeguro(carrera.enlace)) {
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

        return li;
    });

    const n = items.length;
    return crearTarjetaDesplegable(universidad, n === 1 ? "1 carrera" : `${n} carreras`, items);
}

// Bloque con todas las tarjetas de universidades de una zona, en orden alfabético.
function construirGrupoUniversidades(unis) {
    const grupo = crearGrupoTarjetas();

    [...unis.values()]
        .sort((a, b) => a.titulo.localeCompare(b.titulo, "es"))
        .forEach(({ titulo, contenido: carreras }) => {
            grupo.append(crearTarjetaUniversidad(titulo, carreras));
        });

    return grupo;
}

// =====================================================================
// 7) CENTROS DE FORMACIÓN PROFESIONAL (CFP) Y LABORAL (CFL)
// =====================================================================

// Distritos que el JSON escribe de dos formas distintas (CFP y CFL).
// Clave: nombre normalizado; valor: nombre con el que se muestra.
const DISTRITOS_UNIFICADOS = new Map([
    ["malvinas", "Malvinas Argentinas"],
    ["san nicolas", "San Nicolás de los Arroyos"],
    ["general madariaga", "General Juan Madariaga"],
    ["carmen de patagones", "Patagones"]
]);

function unificarDistrito(nombre) {
    return DISTRITOS_UNIFICADOS.get(normalizar(nombre)) || nombre;
}

// Saca el distrito de un centro (descripción de los CFP o campo "localidad" de los CFL).
function extraerDistrito(centro) {
    const desc = limpio(centro.descripcion);
    const enDescripcion = desc.match(/Distrito:\s*(.+?)\.(?:\s|$)/i);
    if (enDescripcion) return unificarDistrito(enDescripcion[1].trim());

    const directo = limpio(centro.distrito) || limpio(centro.localidad);
    if (directo) return unificarDistrito(directo);

    const localidad = desc.match(/Localidad:\s*(.+?)\.(?:\s|$)/i);
    return localidad ? unificarDistrito(localidad[1].trim()) : "Sin distrito";
}

// Localidad puntual que figura en la descripción de los CFP ("" si no hay).
function extraerLocalidadPuntual(centro) {
    const m = limpio(centro.descripcion).match(/Localidad:\s*(.+?)\.(?:\s|$)/i);
    return m ? m[1].trim() : "";
}

// Zona de un centro, a partir del campo "provincia" del JSON. Si está vacío
// o solo dice "Buenos Aires", va a "Sin zona asignada" y avisa en la consola.
function obtenerZonaDeCentro(centro) {
    const zona = limpio(centro.provincia);
    if (!zona || normalizar(zona) === "buenos aires") {
        console.warn("Centro sin zona válida en el JSON:", centro);
        return ZONA_SIN_ASIGNAR;
    }
    return zona;
}

// Dice si un dato de contacto sirve para mostrarse.
function tieneDato(valor) {
    const v = normalizar(valor);
    return v !== "" && v !== "-" && v !== "sin datos";
}

// Solo se arma un link "mailto:" si el texto parece un mail simple y completo.
const REGEX_CORREO = /^[^\s@,;<>?&]+@[^\s@,;<>?&]+\.[^\s@,;<>?&]+$/;

// Línea chica de texto (domicilio, teléfono, mail). Si es mail, es un link.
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

// Fila de un centro dentro de la tarjeta de su localidad.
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

// Bloque de los centros de una zona: una tarjeta por localidad.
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
            centros.forEach((c) => ul.append(crearItemCentro(c)));
            tarjeta.append(ul);

            grupo.append(tarjeta);
        });

    return grupo;
}

// =====================================================================
// 8) ARMADO DE LA PÁGINA DE UNIVERSIDADES Y CENTROS
// =====================================================================

// Junta universidades y centros en un solo árbol:
//   región -> zona -> { universidades, centros por localidad }
function construirArbol(universidades, cfp, cfl) {
    const regiones = new Map();

    const obtenerZona = (region, zona) => {
        const zonas = obtenerGrupo(regiones, region, () => new Map());
        return obtenerGrupo(zonas, zona, () => ({
            unis: new Map(),
            localidades: new Map()
        }));
    };

    // Universidades: cada fila del JSON es una carrera.
    universidades.filter((item) => item && item.universidad).forEach((item) => {
        const region = obtenerRegion(item.categoria);
        const zona = obtenerZona(region, esRegionVirtual(region) ? "" : item.provincia);
        const carreras = obtenerGrupo(zona.unis, item.universidad, () => []);

        const nombre = limpio(item.nombre);
        const aclaracion = limpio(item.aclaracion);
        const esDuplicada = carreras.some(
            (c) =>
                normalizar(c.nombre) === normalizar(nombre) &&
                normalizar(c.aclaracion) === normalizar(aclaracion)
        );

        if (nombre && !esDuplicada) {
            carreras.push({ nombre, enlace: item.enlace, aclaracion });
        }
    });

    // Centros: CFP primero y después CFL. Si el centro tiene "categoria" en
    // el JSON, va a esa región; si no, cae en la Pampeana.
    [...cfp, ...cfl].filter(Boolean).forEach((centro) => {
        const region = centro.categoria
            ? obtenerRegion(centro.categoria)
            : REGION_DE_LOS_CENTROS;
        const zona = obtenerZona(region, obtenerZonaDeCentro(centro));
        obtenerGrupo(zona.localidades, extraerDistrito(centro), () => []).push(centro);
    });

    return regiones;
}

// Los datos no cambian mientras la página está abierta: el árbol se arma una sola vez.
let arbolCache = null;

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

// Convierte el árbol en elementos HTML, aplicando los filtros de región,
// provincia/zona, localidad, grado y búsqueda. Devuelve también cuántos
// resultados hay.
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
                    // Las universidades no tienen localidad: si se elige una, se ocultan
                    let unisFiltradas = unis;
                    if (filtros.localidad) {
                        unisFiltradas = new Map();
                    } else if (hayFiltroDeCarrera) {
                        unisFiltradas = filtrarMapa(unis, (carreras, uni) =>
                            carreras.filter((c) =>
                                (!filtros.grado || obtenerGrado(c.nombre) === filtros.grado) &&
                                coincideBusqueda(region, zona, uni.titulo, c.nombre, c.aclaracion)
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
                    // Los centros de formación no son carreras de grado:
                    // si hay un grado elegido, no se muestran.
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
                            crearTitulo("subtitulo-tipo", "Centros de Formación Profesional y Laboral")
                        );
                        bloque.push(construirGrupoCentros(centrosFiltrados));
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

// --- Universidades y centros (con filtros) ---
function mostrarUniversidades() {
    const regiones = obtenerArbol();

    // Si un filtro guardado (o puesto a mano en la URL) ya no coincide con los
    // datos, se limpia: así no queda un filtro "fantasma" con cero resultados.
    if (filtros.region && !regiones.has(filtros.region)) {
        filtros.region = "";
        filtros.zona = "";
    }
    const regionElegida = regiones.get(filtros.region);
    if (filtros.zona && (!regionElegida || !regionElegida.contenido.has(filtros.zona))) {
        filtros.zona = "";
    }
    if (filtros.grado && !GRADOS.includes(filtros.grado)) filtros.grado = "";
    // Grado y localidad no se pueden combinar (uno oculta lo que muestra el otro)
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

// --- Recursos agrupados por "categoria" (Bibliotecas, Películas, Series, etc.) ---
function mostrarAgrupada(clave) {
    const todos = itemsValidos(datos[clave]);

    if (todos.length === 0) {
        if (barraFiltroRecursos) barraFiltroRecursos.hidden = true;
        mostrarMensaje("Todavía no hay recursos en esta categoría.");
        return;
    }

    // Los chips se arman con TODOS los ítems (sin la búsqueda), así la
    // categoría elegida no se pierde cuando una búsqueda no la incluye.
    const grupos = new Map();
    todos.forEach((item) => {
        obtenerGrupo(grupos, limpio(item.categoria) || "Otros", () => []).push(item);
    });

    const ordenados = [...grupos.entries()].sort((a, b) => {
        // "Otros" siempre al final, el resto alfabético
        const aOtros = normalizar(a[1].titulo) === "otros";
        const bOtros = normalizar(b[1].titulo) === "otros";
        if (aOtros !== bOtros) return aOtros ? 1 : -1;
        return a[1].titulo.localeCompare(b[1].titulo, "es");
    });

    // Si un filtro guardado ya no existe en el JSON, se limpia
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
            coincideBusqueda(item.nombre, item.plataforma, item.aclaracion, item.categoria)
        );
        if (visibles.length === 0) return;

        elementos.push(crearTitulo("subtitulo-categoria", titulo));
        if (clave === "peliculas_series" && normalizar(titulo) === "pelicula") {
            elementos.push(crearBannersRecomendados(PAGINAS_RECOMENDADAS_MEDIA));
        }
        elementos.push(...visibles.map(crearTarjeta));
        totalMostrados += visibles.length;
    });

    if (barraFiltroRecursos) {
        barraFiltroRecursos.querySelector("#filtroRecursosResumen").textContent = totalMostrados
            ? `Mostrando ${totalMostrados} ${totalMostrados === 1 ? "recurso" : "recursos"}`
            : "";
    }

    if (elementos.length === 0) {
        mostrarMensaje(mensajeVacio());
        return;
    }

    contenedorRecursos.replaceChildren(...elementos);
}

// --- Categorías con varias listas (cursos) ---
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

// --- Resto de categorías (recursos simples) ---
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

    const esUniversidades = clave === CLAVE_UNIVERSIDADES;
    const esAgrupada = CATEGORIAS_AGRUPADAS.includes(clave);
    contenedorRecursos.classList.toggle("modo-universidades", esUniversidades);

    // Los filtros solo se ven en su sección
    if (barraFiltro) barraFiltro.hidden = !esUniversidades;
    if (barraFiltroRecursos) barraFiltroRecursos.hidden = !esAgrupada;
    sincronizarBuscador();

    if (esUniversidades) mostrarUniversidades();
    else if (esAgrupada) mostrarAgrupada(clave);
    else if (CATEGORIAS_COMPUESTAS[clave]) mostrarCompuesta(clave);
    else mostrarSimple(clave);

    // Se guarda al final, cuando los filtros ya fueron validados
    actualizarBotonesLimpiar();
    guardarEstado();
}

// Marca como "apretado" solo el botón de la categoría activa.
function activarBoton(clave) {
    if (!menuComenzaRecorrido) return;
    menuComenzaRecorrido.querySelectorAll("button").forEach((boton) => {
        boton.setAttribute("aria-pressed", String(boton.dataset.categoria === clave));
    });
}

// Un solo listener para todo el menú.
if (menuComenzaRecorrido) {
    menuComenzaRecorrido.addEventListener("click", (evento) => {
        const boton = evento.target.closest("button[data-categoria]");
        if (!boton) return;

        activarBoton(boton.dataset.categoria);
        mostrarCategoria(boton.dataset.categoria);
    });
}

// Armado de las barras y el banner: van todos juntos, justo debajo del menú.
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

// Trae los filtros guardados: primero lo que diga la URL (por ejemplo un
// link compartido) y, si no hay nada, lo que quedó en sessionStorage.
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
    } catch (error) {
        console.error("Error al cargar el JSON:", error);
        mostrarMensaje("No se pudieron cargar los recursos.");
        return;
    }

    // "manual" evita que el navegador intente restaurar el scroll por su
    // cuenta antes de que el contenido esté dibujado (se hace más abajo).
    // El guardado al salir se activa recién ahora, para no pisar el estado
    // guardado si la persona se va antes de que termine de cargar.
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.addEventListener("pagehide", guardarEstado);

    const guardado = leerEstado();
    const categoria = restaurarFiltros(new URLSearchParams(location.search), guardado);

    activarBoton(categoria);
    mostrarCategoria(categoria);

    // El contenido se dibuja recién ahora, por eso el scroll se restaura acá
    // (solo si es la misma categoría que había guardada)
    if (guardado && guardado.categoria === categoria && Number.isFinite(guardado.scroll)) {
        requestAnimationFrame(() => window.scrollTo(0, guardado.scroll));
    }
}

iniciar();