// =====================================================================
// 1) ELEMENTOS DE LA PÁGINA
// =====================================================================
const contenedorRecursos = document.getElementById("contenedorRecursos");
const menuComenzaRecorrido = document.getElementById("categorias-comenza-recorrido");
const descargo = document.getElementById("descargo-responsabilidad");
const discordAnuncio = document.getElementById("discordAnuncio");

// Categoría que se muestra apenas carga la página
const CATEGORIA_INICIAL = "cursos_gratuitos";
// Categorías cuyos ítems se agrupan por el campo "categoria" del JSON.
const CATEGORIAS_AGRUPADAS = ["recursos_opensource", "peliculas_series"];

// =====================================================================
// 2) AVISOS (ventanitas de SweetAlert)
// =====================================================================

if (discordAnuncio) {
    discordAnuncio.addEventListener("click", () => {
        Swal.fire({
            title: "EN CONSTRUCCIÓN",
            html: "<p>¡Pronto podrás conectarte con la comunidad de Nuestro Mundo IT en Discord!</p>",
            background: '#1d212eee',
            color: '#d2d2d3'
        });
    });
}

if (descargo) {
    descargo.addEventListener("click", () => {
        Swal.fire({
            title: "DESCARGO DE RESPONSABILIDAD",
            html: "<p style='text-align: justify'><br />NMIT (Nuestro Mundo IT) es una plataforma sin fines de lucro, diseñada exclusivamente con fines informativos y educativos para centralizar y facilitar el acceso a recursos tecnológicos públicos y gratuitos. NMIT no es titular ni responsable del contenido alojado en los sitios externos enlazados. <br />Propiedad Intelectual y Enlaces Externos: <br />NMIT actúa como un directorio y curador de hipervinculos. No alojamos, revendemos, reproducimos, distribuimos, ni comercializamos el contenido de terceros. Todos los cursos, libros, herramientas, repositorios y sitios oficiales enlazados pertenecen legítimamente a sus respectivos autores, creadores, instituciones o empresas de origen. <br />Uso nombre de marcas: <br />La mención y visualización de nombres de instituciones plataformas, herramientas o empresas se realiza con fines estrictamente informativos y de referencia para facilitar al usuario la identificación de la fuente oficial de origen, y no constituye un uso comercial de las marcas ni busca suplantar identidades, infringir derechos marcarios ni generar confusión sobre el origen de los servicios. <br />Limitación de responsabilidad: <br />Los creadores de NMIT no asumen responsabilidad de ninguna índole por modificaciones en los planes de estudio, costos, gratuidad, disponibilidad de cupos, términos de servicio, políticas de privacidad o fallas operativas de los sitios web externos vinculados. Se recomienda siempre verificar la información directamente en los canales oficiales de cada organización.</p>",
            background: '#1d212eee',
            color: '#d2d2d3'
        });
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

// Reemplaza todo el contenido de la página por un mensaje de texto.
function mostrarMensaje(texto) {
    if (!contenedorRecursos) return;
    const p = document.createElement("p");
    p.className = "mensaje-vacio";
    p.textContent = texto;
    contenedorRecursos.replaceChildren(p);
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

// Tarjeta simple, la que usan los cursos y los recursos.
function crearTarjeta(element) {
    const tarjeta = document.createElement("div");

    const texto =
        element.plataforma || element.nombre || new URL(element.enlace).hostname;

    const enlace = crearEnlace(element.enlace, "");

    const catNorm = normalizar(element.categoria);
    const esAudiovisual = catNorm === "pelicula" || catNorm === "serie";

    if (esAudiovisual) {
        const meta = document.createElement("div");
        meta.className = "tarjeta-meta";

        const icono = document.createElement("span");
        icono.className = "tarjeta-icono";
        icono.setAttribute("aria-hidden", "true");
        icono.textContent = catNorm === "serie" ? "📺" : "🎬";

        const badgeTipo = document.createElement("span");
        badgeTipo.className = catNorm === "serie"
            ? "badge-media badge-serie"
            : "badge-media badge-pelicula";
        badgeTipo.textContent = element.categoria.trim();

        meta.append(icono, badgeTipo);

        if (element.anio && String(element.anio).trim() !== "") {
            const anio = document.createElement("span");
            anio.className = "badge-anio";
            anio.textContent = String(element.anio).trim();
            meta.append(anio);
        }

        enlace.append(meta);
    }

    const p = document.createElement("p");
    p.textContent = texto;

    if (element.idioma && element.idioma.trim() !== "") {
        const badge = document.createElement("span");
        badge.className = "badge-idioma";
        badge.textContent = element.idioma.trim();
        p.append(" ", badge);
    }

    enlace.append(p);

    if (element.aclaracion && element.aclaracion.trim() !== "") {
        const nota = document.createElement("span");
        nota.className = "carrera-aclaracion";
        nota.textContent = element.aclaracion.trim();
        enlace.append(nota);
    }

    if (esAudiovisual) {
        let sitio = "sitio oficial";
        try {
            const host = new URL(element.enlace).hostname.replace(/^www\./, "");
            if (host.includes("imdb.com")) sitio = "IMDb";
            else if (host.includes("themoviedb.org")) sitio = "TMDB";
            else if (host.includes("filmaffinity.com")) sitio = "Filmaffinity";
            else if (host.includes("wikipedia.org")) sitio = "Wikipedia";
            else sitio = host;
        } catch { }

        const fuente = document.createElement("span");
        fuente.className = "tarjeta-fuente";
        fuente.textContent = `Ver ficha en ${sitio} ↗`;
        enlace.append(fuente);
    }

    tarjeta.append(enlace);
    return tarjeta;
}

function crearTarjetaPelicula(pelicula) {
    const tarjeta = document.createElement("article");
    tarjeta.className = "tarjeta-pelicula";

    const imagen = document.createElement("img");
    imagen.src = pelicula.imagen;
    imagen.alt = pelicula.nombre;
    imagen.loading = "lazy";

    const contenido = document.createElement("div");

    const titulo = document.createElement("h3");
    titulo.textContent = pelicula.nombre;

    const descripcion = document.createElement("p");
    descripcion.textContent = pelicula.descripcion;

    contenido.append(titulo, descripcion);
    tarjeta.append(imagen, contenido);

    return tarjeta;
}

// =====================================================================
// 4) HERRAMIENTAS PARA AGRUPAR (se usan en universidades y centros)
// =====================================================================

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

// Texto "limpio" para poder comparar: minúsculas, sin tildes ni espacios de más.
function normalizar(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
}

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

// Busca un grupo dentro de un Map y, si todavía no existe, lo crea.
// Devuelve el contenido del grupo.
function obtenerGrupo(mapa, texto, crearContenido) {
    const titulo = String(texto || "").replace(/\s+/g, " ").trim();
    const clave = normalizar(titulo);
    if (!mapa.has(clave)) {
        mapa.set(clave, { titulo, contenido: crearContenido() });
    }
    return mapa.get(clave).contenido;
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

// =====================================================================
// 5) RegiónES Y ZONAS
// =====================================================================

const RegiónES = [
    { clave: "pampeana", titulo: "Región Pampeana" },
    { clave: "cuyo", titulo: "Región de Cuyo" },
    { clave: "patagonic", titulo: "Región Patagónica" },
    { clave: "noroeste", titulo: "Región del Noroeste (NOA)" }
];

// Región donde caen los centros que NO tienen campo "categoria" en el JSON.
// Hoy todos los centros son de Buenos Aires, así que van a la Pampeana.
const Región_DE_LOS_CENTROS = RegiónES[0].titulo;

// Zona donde caen los centros sin zona válida en el campo "provincia".
const ZONA_SIN_ASIGNAR = "Sin zona asignada";

// Convierte la categoría de una universidad (o centro) en el título de región.
function obtenerRegión(categoria) {
    const norm = normalizar(categoria);
    if (norm.includes("100% virtuales") || norm.includes("virtuales y gratuitas")) {
        return "Carreras 100% virtuales y gratuitas";
    }
    const conocida = RegiónES.find((r) => norm.includes(r.clave));
    if (conocida) return conocida.titulo;
    return String(categoria || "").replace(/^Universidades en\s+/i, "").trim() || "Otras";
}

// Posición de una región en el orden de la página.
function ordenRegión(titulo) {
    if (normalizar(titulo).includes("virtuales")) return -1;
    const i = RegiónES.findIndex((r) => r.titulo === titulo);
    return i === -1 ? 99 : i;
}

// =====================================================================
// 5.b) FILTROS (REGIÓN Y PROVINCIA/ZONA) Y FLECHA PARA SUBIR
// =====================================================================

// Valores elegidos en los filtros. "" = todos. Región y zona guardan la
// clave normalizada (la misma que usan los Map del árbol).
let filtroRegión = "";
let filtroZona = "";
let filtroGrado = "";
let filtroLocalidad = "";
let filtroRecurso = "";
let filtroBusqueda = "";
let barraBuscador = null;
let barraFiltroRecursos = null;
let barraFiltro = null;

// --- Recordar dónde estaba el usuario al recargar la página ---
// Se guarda en sessionStorage: sobrevive a la recarga, pero una visita
// nueva (otra pestaña) arranca de cero. Para que recuerde también entre
// visitas, cambiá "sessionStorage" por "localStorage" en las dos funciones.
const CLAVE_ESTADO = "nmit_estado";
let categoriaActual = CATEGORIA_INICIAL;

function guardarEstado() {
    const estado = {
        categoria: categoriaActual,
        Región: filtroRegión,
        zona: filtroZona,
        grado: filtroGrado,
        localidad: filtroLocalidad,
        recurso: filtroRecurso,
        q: filtroBusqueda,
        scroll: window.scrollY
    };

    try {
        sessionStorage.setItem(CLAVE_ESTADO, JSON.stringify(estado));
    } catch {
        // si el navegador bloquea el storage, simplemente no se guarda
    }

    // Actualiza la barra de direcciones sin llenar el historial al escribir
    const params = new URLSearchParams();
    if (categoriaActual) params.set("cat", categoriaActual);
    if (filtroRegión) params.set("reg", filtroRegión);
    if (filtroZona) params.set("zona", filtroZona);
    if (filtroLocalidad) params.set("loc", filtroLocalidad);
    if (filtroGrado) params.set("grado", filtroGrado);
    if (filtroRecurso) params.set("sub", filtroRecurso);
    if (filtroBusqueda) params.set("q", filtroBusqueda);

    const nuevaUrl = params.toString()
        ? `${location.pathname}?${params.toString()}`
        : location.pathname;
    history.replaceState(null, "", nuevaUrl);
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

// Acorta el título de una región para que entre bien en un chip.
function textoChipRegión(titulo) {
    if (normalizar(titulo).includes("virtuales")) return "100% virtuales";
    return titulo.replace(/^Región\s+(del?\s+)?/i, "");
}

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

// Una fila del filtro que utiliza un select en lugar de chips.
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

// Arma la barra de filtros (Región, Provincia/zona y Grado). Arranca
// oculta: solo se muestra en la categoría de universidades.
function crearBarraFiltro() {
    const barra = document.createElement("div");
    barra.className = "filtro-Regiónes";
    barra.hidden = true;

    const resumen = document.createElement("p");
    resumen.className = "filtro-resumen";
    resumen.id = "filtroResumen";
    resumen.setAttribute("aria-live", "polite");

    const btnLimpiar = crearBotonLimpiar(limpiarFiltrosUniversidades);
    btnLimpiar.id = "btnLimpiarUnis";

    barra.append(
        crearFila("Región", "filaRegión"),
        crearFila("Provincia / zona", "filaZona"),
        crearFilaSelect("Localidad (CFP / CFL)", "filaLocalidad"),
        crearFila("Grado", "filaGrado"),
        btnLimpiar,
        resumen
    );
    return barra;
}

function crearBarraFiltroRecursos() {
    const barra = document.createElement("div");
    barra.className = "filtro-Regiónes";
    barra.hidden = true;

    const resumen = document.createElement("p");
    resumen.className = "filtro-resumen";
    resumen.id = "filtroRecursosResumen";
    resumen.setAttribute("aria-live", "polite");

    barra.append(
        crearFila("Categoría", "filaCategoriaRecurso"),
        resumen
    );

    const btnLimpiar = crearBotonLimpiar(() => limpiarFiltrosRecursos(categoriaActual));
    btnLimpiar.id = "btnLimpiarRecursos";

    return barra;
}

// Diccionario de siglas y sinónimos ocultos para el buscador.
// Podés sumar todas las que necesites (siempre en minúsculas y sin tildes).
const ALIAS_BUSQUEDA = {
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
};

function compactar(texto) {
    return normalizar(texto).replace(/[^a-z0-9]/g, "");
}

function coincideBusqueda(...textos) {
    const q = normalizar(filtroBusqueda);
    if (!q) return true;

    const contenido = normalizar(textos.filter(Boolean).join(" "));
    if (contenido.includes(q)) return true;

    // También busca sin espacios, puntos ni guiones ("numero9" -> "numero 9", "walle" -> "wall-e")
    const qCompacto = compactar(q);
    if (qCompacto && compactar(contenido).includes(qCompacto)) return true;

    // Si lo buscado es una sigla conocida, busca también por su nombre completo
    const sinonimos = ALIAS_BUSQUEDA[q];
    if (sinonimos) {
        return sinonimos.some((s) => contenido.includes(normalizar(s)));
    }

    return false;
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

function crearBarraBuscador() {
    const wrap = document.createElement("div");
    wrap.className = "barra-buscador";

    const input = document.createElement("input");
    input.type = "search";
    input.id = "buscadorGlobal";
    input.className = "input-buscador";
    input.placeholder = "Buscar por nombre, tecnología, ciudad...";
    input.setAttribute("aria-label", "Buscar recursos");

    input.addEventListener("input", () => {
        filtroBusqueda = input.value.trim();
        mostrarCategoria(categoriaActual);
    });

    const btnLimpiar = crearBotonLimpiar(() => {
        filtroBusqueda = "";
        input.value = "";
        mostrarCategoria(categoriaActual);
        input.focus();
    });
    btnLimpiar.id = "btnLimpiarBusqueda";

    wrap.append(input, btnLimpiar);
    return wrap;
}

function limpiarFiltrosUniversidades() {
    filtroRegión = "";
    filtroZona = "";
    filtroLocalidad = "";
    filtroGrado = "";
    mostrarCategoria(CLAVE_UNIVERSIDADES);
}

function limpiarFiltrosRecursos(clave) {
    filtroRecurso = "";
    mostrarCategoria(clave);
}

// Llena los chips con lo que realmente hay en los datos.
function llenarFiltro(Regiónes) {
    const filaRegión = barraFiltro.querySelector("#filaRegión");
    const filaZona = barraFiltro.querySelector("#filaZona");
    const filaLocalidad = barraFiltro.querySelector("#filaLocalidad");
    const filaGrado = barraFiltro.querySelector("#filaGrado");

    // Región
    const opcionesRegión = [{ valor: "", texto: "Todo el país" }].concat(
        [...Regiónes.entries()]
            .sort((a, b) => ordenRegión(a[1].titulo) - ordenRegión(b[1].titulo))
            .map(([clave, { titulo }]) => ({ valor: clave, texto: textoChipRegión(titulo) }))
    );
    pintarChips(filaRegión, opcionesRegión, filtroRegión, (valor) => {
        filtroRegión = valor;
        filtroZona = "";
        filtroLocalidad = "";
        mostrarCategoria(CLAVE_UNIVERSIDADES);
    });

    // Provincia / zona
    const Región = Regiónes.get(filtroRegión);
    const opcionesZona = [{ valor: "", texto: "Todas" }];
    if (Región) {
        [...Región.contenido.entries()]
            .filter(([, { titulo }]) => titulo)
            .sort((a, b) => a[1].titulo.localeCompare(b[1].titulo, "es"))
            .forEach(([clave, { titulo }]) => opcionesZona.push({ valor: clave, texto: titulo }));
    }
    filaZona.hidden = opcionesZona.length <= 1;
    pintarChips(filaZona, opcionesZona, filtroZona, (valor) => {
        filtroZona = valor;
        filtroLocalidad = "";
        mostrarCategoria(CLAVE_UNIVERSIDADES);
    });

    // Localidad: solo las que existen en la región y zona elegidas
    const localidades = localidadesDisponibles(Regiónes);
    const select = filaLocalidad.querySelector("select");
    select.replaceChildren(
        new Option("Todas", ""),
        ...[...localidades]
            .sort((a, b) => a[1].localeCompare(b[1], "es"))
            .map(([clave, titulo]) => new Option(titulo, clave))
    );
    select.value = filtroLocalidad;
    select.onchange = () => {
        filtroLocalidad = select.value;
        if (filtroLocalidad) filtroGrado = "";
        mostrarCategoria(CLAVE_UNIVERSIDADES);
    };
    filaLocalidad.hidden = localidades.size === 0;

    // Grado
    const opcionesGrado = [{ valor: "", texto: "Todos" }].concat(
        GRADOS.map((g) => ({ valor: g, texto: g }))
    );
    pintarChips(filaGrado, opcionesGrado, filtroGrado, (valor) => {
        filtroGrado = valor;
        if (valor) filtroLocalidad = "";
        mostrarCategoria(CLAVE_UNIVERSIDADES);
    });
}

// Map de clave -> nombre de las localidades según región y zona elegidas
function localidadesDisponibles(Regiónes) {
    const resultado = new Map();
    Regiónes.forEach((Región, claveRegión) => {
        if (filtroRegión && claveRegión !== filtroRegión) return;
        Región.contenido.forEach((zona, claveZona) => {
            if (filtroZona && claveZona !== filtroZona) return;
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

// Botón de flecha que permite: subir directo al menu con un click o subir moderamemente al mantener presionado.
function crearBotonSubir() {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-subir";
    boton.setAttribute("aria-label", "Volver al menú (mantener para subir despacio)");
    boton.textContent = "↑";

    boton.title = "Clic: ir al menú · Mantener: subir despacio";

    // Aviso único (no vuelve a salir una vez visto)
    const CLAVE_AVISO_SUBIR = "nmit_aviso_subir";
    let avisoSubir = null;
    try {
        if (!localStorage.getItem(CLAVE_AVISO_SUBIR)) {
            avisoSubir = document.createElement("span");
            avisoSubir.className = "tooltip-subir";
            avisoSubir.textContent = "Tip: mantenela presionada para subir despacio";
            boton.append(avisoSubir);
        }
    } catch {}

    const ocultarAviso = () => {
        if (!avisoSubir) return;
        avisoSubir.classList.remove("visible");
        try {
            localStorage.setItem(CLAVE_AVISO_SUBIR, "1");
        } catch {}
        avisoSubir = null;
    };

    let rafId = null;
    let timerHold = null;
    let manteniendo = false;
    const VELOCIDAD = 14; // píxeles por frame (subí o bajá para ajustar la velocidad)

    const detenerSubida = () => {
        clearTimeout(timerHold);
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

    boton.addEventListener("pointerdown", () => {
        manteniendo = false;
        detenerSubida();
        // Si lo sostenés más de 200 ms, arranca la subida continua
        timerHold = setTimeout(() => {
            manteniendo = true;
            subirPaso();
        }, 200);
    });

    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => {
        boton.addEventListener(ev, detenerSubida);
    });

    boton.addEventListener("click", () => {
        // Si venía manteniendo presionado, no salta de golpe al menú
        if (manteniendo) {
            manteniendo = false;
            return;
        }
        const destino =
            (menuComenzaRecorrido && menuComenzaRecorrido.closest(".titulo-recorrido")) ||
            menuComenzaRecorrido;
        if (destino) destino.scrollIntoView({ behavior: "smooth", block: "start" });
        else window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Muestra la flecha solo después de bajar un poco
    const actualizarVisibilidad = () => {
        boton.classList.toggle("visible", window.scrollY > 350);

        if (window.scrollY > 350 && avisoSubir && !avisoSubir.classList.contains("visible")) {
            avisoSubir.classList.add("visible");
            setTimeout(ocultarAviso, 5000); // se oculta solo a los 5 segundos
        }
    };

    window.addEventListener("scroll", actualizarVisibilidad, { passive: true });
    actualizarVisibilidad();

    return boton;
}

// Los inserto en la página (solo si existen el menú y el contenedor).
if (menuComenzaRecorrido && contenedorRecursos) {
    barraBuscador = crearBarraBuscador();
    barraFiltro = crearBarraFiltro();
    barraFiltroRecursos = crearBarraFiltroRecursos();
    menuComenzaRecorrido.after(barraBuscador, barraFiltro, barraFiltroRecursos);
    contenedorRecursos.after(crearBotonSubir());
}

// =====================================================================
// 5.c) HERO o BANNNER DE CADA CATEGORÍA (los números salen del JSON)
// =====================================================================

// Cuenta los ítems válidos de una lista del JSON (sin repetidos).
function contar(lista) {
    if (!Array.isArray(lista)) return 0;
    return quitarRepetidos(lista.filter((i) => esEnlaceSeguro(i.enlace))).length;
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
        stats: (d) => {
            const unis = (d.universidades_gratuitas || []).filter((i) => i.universidad);
            const nombresUnis = new Set(unis.map((i) => normalizar(i.universidad)));
            const centros = (d.centros_formacion_profesional || []).length +
                (d.centro_formacion_laboral || []).length;
            return [
                { valor: nombresUnis.size + "+", etiqueta: "Universidades" },
                { valor: unis.length + "+", etiqueta: "Carreras" },
                { valor: centros + "+", etiqueta: "Centros de formación" }
            ];
        }
    },
    peliculas_series: {
        badges: ["Peliculas y series"],
        titulo: [["Películas y ", ""], ["series ", "azul"], ["para ", ""], ["ver", "amarillo"]],
        descripcion: "Una selección de películas y series que acercan la ciencia, la tecnología, la ingeniería, y el arte a través del lenguaje audiovisual.",
        stats: (d) => [{
            valor: (d.peliculas_series || []).length + "",
            etiqueta: "Títulos"
        }]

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

// Va justo debajo del menú (arriba de los filtros)
if (menuComenzaRecorrido) menuComenzaRecorrido.after(heroCategoria);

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

// Saca el distrito de un centro (campo "localidad" o dentro de la descripción).
function extraerDistrito(centro) {
    const desc = centro.descripcion || "";
    const dis = desc.match(/Distrito:\s*(.+?)\.(?:\s|$)/i);
    if (dis) return dis[1].trim();
    if (centro.distrito) return centro.distrito.trim();
    if (centro.localidad) return centro.localidad.trim();
    const loc = desc.match(/Localidad:\s*(.+?)\.(?:\s|$)/i);
    return loc ? loc[1].trim() : "Sin distrito";
}

function extraerLocalidadPuntual(centro) {
    if (centro.localidad) return centro.localidad.trim();
    const desc = centro.descripcion || "";
    const loc = desc.match(/Localidad:\s*(.+?)\.(?:\s|$)/i);
    return loc ? loc[1].trim() : "";
}

// Zona de un centro, a partir del campo "provincia" del JSON. Si está vacío
// o solo dice "Buenos Aires", va a "Sin zona asignada" y avisa en la consola.
function obtenerZonaDeCentro(centro) {
    const zona = (centro.provincia || "").trim();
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

// Línea chica de texto (domicilio, teléfono, mail). Si es mail, es un link.
function crearDetalle(texto, correo = false) {
    const span = document.createElement("span");
    span.className = "carrera-aclaracion";
    if (correo && texto.includes("@")) {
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
    li.append(centro.nombre_completo || centro.nombre || "");

    const distrito = extraerDistrito(centro);
    const localidad = extraerLocalidadPuntual(centro);
    if (localidad && normalizar(localidad) !== normalizar(distrito)) {
        li.append(crearDetalle("Localidad: " + localidad));
    }

    if (tieneDato(centro.domicilio)) li.append(crearDetalle(centro.domicilio));
    if (tieneDato(centro.telefono)) li.append(crearDetalle("Tel: " + centro.telefono));
    if (tieneDato(centro.correo)) li.append(crearDetalle(centro.correo, true));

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
    const Regiónes = new Map();

    const obtenerZona = (Región, zona) => {
        const zonas = obtenerGrupo(Regiónes, Región, () => new Map());
        return obtenerGrupo(zonas, zona, () => ({
            unis: new Map(),
            localidades: new Map()
        }));
    };

    // Universidades: cada fila del JSON es una carrera.
    universidades.filter((item) => item.universidad).forEach((item) => {
        const Región = obtenerRegión(item.categoria);
        const esVirtual = normalizar(Región).includes("virtuales");
        const zonaNombre = esVirtual ? "" : item.provincia;
        const zona = obtenerZona(Región, zonaNombre);
        const carreras = obtenerGrupo(zona.unis, item.universidad, () => []);

        const nombre = (item.nombre || "").trim();
        const aclaracion = (item.aclaracion || "").trim();
        const esDuplicada = carreras.some(
            (c) =>
                normalizar(c.nombre) === normalizar(nombre) &&
                normalizar(c.aclaracion) === normalizar(aclaracion)
        );

        if (nombre && !esDuplicada) {
            carreras.push({
                nombre,
                enlace: item.enlace,
                aclaracion
            });
        }
    });

    // Centros: CFP primero y después CFL. Si el centro tiene "categoria" en
    // el JSON, va a esa región; si no, cae en la Pampeana.
    [...cfp, ...cfl].forEach((centro) => {
        const Región = centro.categoria
            ? obtenerRegión(centro.categoria)
            : Región_DE_LOS_CENTROS;
        const zona = obtenerZona(Región, obtenerZonaDeCentro(centro));
        const centros = obtenerGrupo(zona.localidades, extraerDistrito(centro), () => []);
        centros.push(centro);
    });

    return Regiónes;
}

// Si hay un grado elegido, deja solo las carreras de ese grado y saca las
// universidades que se quedan sin carreras.
function filtrarPorGrado(unis) {
    if (!filtroGrado) return unis;
    const resultado = new Map();
    unis.forEach((uni, clave) => {
        const carreras = uni.contenido.filter((c) => obtenerGrado(c.nombre) === filtroGrado);
        if (carreras.length) resultado.set(clave, { titulo: uni.titulo, contenido: carreras });
    });
    return resultado;
}

// Convierte el árbol en elementos HTML, aplicando los filtros de región,
// provincia/zona y grado. Devuelve también cuántos resultados hay.
function construirPaginaUniversidades(Regiónes) {
    const elementos = [];
    let totalUnis = 0;
    let totalCentros = 0;

    [...Regiónes.entries()]
        .filter(([clave]) => !filtroRegión || clave === filtroRegión)
        .sort((a, b) => ordenRegión(a[1].titulo) - ordenRegión(b[1].titulo))
        .forEach(([, { titulo: Región, contenido: zonas }]) => {
            const bloque = [];


            [...zonas.entries()]
                .filter(([claveZona]) => !filtroZona || claveZona === filtroZona)
                .forEach(([, { titulo: zona, contenido: { unis, localidades } }]) => {
                    let unisFiltradas = filtroLocalidad ? new Map() : filtrarPorGrado(unis);
                    if (filtroBusqueda) {
                        const tmp = new Map();
                        unisFiltradas.forEach((uni, k) => {
                            const carreras = uni.contenido.filter((c) =>
                                coincideBusqueda(Región, zona, uni.titulo, c.nombre, c.aclaracion)
                            );
                            if (carreras.length) tmp.set(k, { titulo: uni.titulo, contenido: carreras });
                        });
                        unisFiltradas = tmp;
                    }

                    let centrosFiltrados = filtroLocalidad
                        ? new Map([...localidades].filter(([clave]) => clave === filtroLocalidad))
                        : localidades;
                    if (filtroBusqueda) {
                        const tmp = new Map();
                        centrosFiltrados.forEach((loc, k) => {
                            const centros = loc.contenido.filter((c) =>
                                coincideBusqueda(
                                    Región, zona, loc.titulo,
                                    c.nombre_completo, c.nombre,
                                    c.domicilio, c.localidad, c.distrito,
                                    c.provincia, c.descripcion
                                )
                            );
                            if (centros.length) tmp.set(k, { titulo: loc.titulo, contenido: centros });
                        });
                        centrosFiltrados = tmp;
                    }
                    const hayUnis = unisFiltradas.size > 0;
                    const hayCentros = !filtroGrado && centrosFiltrados.size > 0;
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
            elementos.push(crearTitulo("subtitulo-categoria", Región), ...bloque);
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

function mostrarCategoria(clave) {
    if (!contenedorRecursos) return;

    // Anoto en qué categoría está el usuario (para recordarla al recargar)
    categoriaActual = clave;
    guardarEstado();
    pintarHero(clave);

    const esUniversidades = clave === CLAVE_UNIVERSIDADES;
    const esAgrupada = CATEGORIAS_AGRUPADAS.includes(clave);
    contenedorRecursos.classList.toggle("modo-universidades", esUniversidades);

    // Los filtros solo se ven en su sección
    if (barraFiltro) barraFiltro.hidden = !esUniversidades;
    if (barraFiltroRecursos) barraFiltroRecursos.hidden = !esAgrupada;

    if (barraBuscador) {
        const input = barraBuscador.querySelector("#buscadorGlobal");
        if (input && input.value !== filtroBusqueda) input.value = filtroBusqueda;
        const btn = barraBuscador.querySelector("#btnLimpiarBusqueda");
        if (btn) btn.hidden = !filtroBusqueda;
    }
    if (barraFiltro) {
        const btn = barraFiltro.querySelector("#btnLimpiarUnis");
        if (btn) btn.hidden = !(filtroRegión || filtroZona || filtroLocalidad || filtroGrado);
    }
    if (barraFiltroRecursos) {
        const btn = barraFiltroRecursos.querySelector("#btnLimpiarRecursos");
        if (btn) btn.hidden = !filtroRecurso;
    }

    // --- Universidades y centros (con filtros) ---
    if (esUniversidades) {
        const Regiónes = construirArbol(
            datos.universidades_gratuitas || [],
            datos.centros_formacion_profesional || [],
            datos.centro_formacion_laboral || []
        );

        // Si un filtro guardado ya no coincide con los datos, se limpia
        // (así no queda un filtro "fantasma" que muestre cero resultados)
        if (filtroRegión && !Regiónes.has(filtroRegión)) {
            filtroRegión = "";
            filtroZona = "";
        }
        const RegiónElegida = Regiónes.get(filtroRegión);
        if (filtroZona && (!RegiónElegida || !RegiónElegida.contenido.has(filtroZona))) {
            filtroZona = "";
        }
        if (filtroGrado && !GRADOS.includes(filtroGrado)) {
            filtroGrado = "";
        }
        if (filtroLocalidad && !localidadesDisponibles(Regiónes).has(filtroLocalidad)) {
            filtroLocalidad = "";
        }
        if (barraFiltro) llenarFiltro(Regiónes);

        const { elementos, totalUnis, totalCentros } = construirPaginaUniversidades(Regiónes);
        actualizarResumen(totalUnis, totalCentros);

        if (elementos.length === 0) {
            mostrarMensaje("No hay resultados con estos filtros.");
            return;
        }

        contenedorRecursos.replaceChildren(...elementos);
        return;
    }
    // --- Recursos agrupados por "categoria" (Bibliotecas, Diseño, etc.) ---
    if (esAgrupada) {
        const lista = Array.isArray(datos[clave]) ? datos[clave] : [];
        const items = quitarRepetidos(lista.filter((item) => esEnlaceSeguro(item.enlace)))
            .filter((item) => coincideBusqueda(item.nombre, item.plataforma, item.aclaracion, item.categoria));
        if (items.length === 0) {
            if (barraFiltroRecursos) barraFiltroRecursos.hidden = true;
            mostrarMensaje("Todavía no hay recursos en esta categoría.");
            return;
        }

        const grupos = new Map();
        items.forEach((item) => {
            const titulo = (item.categoria || "").trim() || "Otros";
            obtenerGrupo(grupos, titulo, () => []).push(item);
        });

        const ordenados = [...grupos.entries()].sort((a, b) => {
            // "Otros" siempre al final, el resto alfabético
            const aOtros = normalizar(a[1].titulo) === "otros";
            const bOtros = normalizar(b[1].titulo) === "otros";
            if (aOtros !== bOtros) return aOtros ? 1 : -1;
            return a[1].titulo.localeCompare(b[1].titulo, "es");
        });

        // Si un filtro guardado ya no existe en el JSON, se limpia
        if (filtroRecurso && !grupos.has(filtroRecurso)) {
            filtroRecurso = "";
        }

        if (barraFiltroRecursos) {
            const fila = barraFiltroRecursos.querySelector("#filaCategoriaRecurso");
            const opciones = [{ valor: "", texto: "Todas" }].concat(
                ordenados.map(([claveCat, { titulo }]) => ({ valor: claveCat, texto: titulo }))
            );
            pintarChips(fila, opciones, filtroRecurso, (valor) => {
                filtroRecurso = valor;
                mostrarCategoria(clave);
            });
        }

        const elementos = [];
        let totalMostrados = 0;

        ordenados.forEach(([claveCat, { titulo, contenido }]) => {
            if (filtroRecurso && claveCat !== filtroRecurso) return;
            elementos.push(crearTitulo("subtitulo-categoria", titulo));

            if (
                clave === "peliculas_series" &&
                normalizar(titulo) === "pelicula" &&
                PAGINAS_RECOMENDADAS_MEDIA.length
            ) {
                elementos.push(crearBannersRecomendados(PAGINAS_RECOMENDADAS_MEDIA));
            }
            elementos.push(...contenido.map(crearTarjeta));
            totalMostrados += contenido.length;
        });

        if (barraFiltroRecursos) {
            const resumen = barraFiltroRecursos.querySelector("#filtroRecursosResumen");
            resumen.textContent = totalMostrados
                ? `Mostrando ${totalMostrados} ${totalMostrados === 1 ? "recurso" : "recursos"}`
                : "";
        }

        contenedorRecursos.replaceChildren(...elementos);
        return;
    }

    // --- Categorías con varias listas (cursos) ---
    const grupos = CATEGORIAS_COMPUESTAS[clave];
    if (grupos) {
        const elementos = [];

        grupos.forEach(({ clave: claveLista, titulo }) => {
            const lista = Array.isArray(datos[claveLista]) ? datos[claveLista] : [];
            const items = quitarRepetidos(lista.filter((item) => esEnlaceSeguro(item.enlace)))
                .filter((item) => coincideBusqueda(item.nombre, item.plataforma, item.aclaracion, titulo));

            if (items.length === 0) return;

            elementos.push(crearTitulo("subtitulo-categoria", titulo));
            elementos.push(...items.map(crearTarjeta));
        });

        if (elementos.length === 0) {
            mostrarMensaje("Todavía no hay recursos en esta categoría.");
            return;
        }

        contenedorRecursos.replaceChildren(...elementos);
        return;
    }

    const lista = Array.isArray(datos[clave]) ? datos[clave] : [];

    const items = lista
        .filter((item) => esEnlaceSeguro(item.enlace))
        .filter((item) => coincideBusqueda(item.nombre, item.plataforma, item.aclaracion));

    if (items.length === 0) {
        mostrarMensaje("Todavía no hay recursos en esta categoría.");
        return;
    }

    contenedorRecursos.replaceChildren(...items.map(crearTarjeta));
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

// =====================================================================
// 10) CARGA INICIAL
// =====================================================================

// Guarda la posición justo antes de recargar o salir de la página.
// "manual" evita que el navegador intente restaurar el scroll por su
// cuenta antes de que el contenido esté dibujado (se hace más abajo).
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
window.addEventListener("pagehide", guardarEstado);

if (contenedorRecursos) {
    fetch("../document.json")
        .then((response) => {
            if (!response.ok) throw new Error(`Error ${response.status}`);
            return response.json();
        })
        .then((data) => {
            datos = data;

            const params = new URLSearchParams(location.search);
            const hayUrl = params.size > 0;
            const guardado = leerEstado();
            let categoria = CATEGORIA_INICIAL;

            if (hayUrl) {
                const catUrl = params.get("cat") || "";
                if (existeBoton(catUrl)) categoria = catUrl;
                filtroRegión = params.get("reg") || "";
                filtroZona = params.get("zona") || "";
                filtroLocalidad = params.get("loc") || "";
                const gradoUrl = params.get("grado") || "";
                filtroGrado = GRADOS.includes(gradoUrl) ? gradoUrl : "";
                filtroRecurso = params.get("sub") || "";
                filtroBusqueda = (params.get("q") || "").trim();
            } else if (guardado) {
                filtroRegión = typeof guardado.Región === "string" ? guardado.Región : "";
                filtroZona = typeof guardado.zona === "string" ? guardado.zona : "";
                filtroGrado = GRADOS.includes(guardado.grado) ? guardado.grado : "";
                filtroLocalidad = typeof guardado.localidad === "string" ? guardado.localidad : "";
                filtroRecurso = typeof guardado.recurso === "string" ? guardado.recurso : "";
                filtroBusqueda = typeof guardado.q === "string" ? guardado.q : "";
                if (existeBoton(guardado.categoria)) categoria = guardado.categoria;
            }

            activarBoton(categoria);
            mostrarCategoria(categoria);

            // El contenido se dibuja recién ahora, por eso el scroll se restaura acá
            if (guardado && Number.isFinite(guardado.scroll)) {
                requestAnimationFrame(() => window.scrollTo(0, guardado.scroll));
            }
        })
        .catch((error) => {
            console.error("Error al cargar el JSON:", error);
            mostrarMensaje("No se pudieron cargar los recursos.");
        });
}