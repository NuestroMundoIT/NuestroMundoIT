// =====================================================================
// 1) ELEMENTOS DE LA PÁGINA
// =====================================================================
const contenedorRecursos = document.getElementById("contenedorRecursos");
const menuComenzaRecorrido = document.getElementById("categorias-comenza-recorrido");
const descargo = document.getElementById("descargo-responsabilidad");
const discordAnuncio = document.getElementById("discordAnuncio");

// Categoría que se muestra apenas carga la página
const CATEGORIA_INICIAL = "cursos_gratuitos";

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

    const p = document.createElement("p");
    p.textContent = texto;
    enlace.append(p);

    if (element.aclaracion && element.aclaracion.trim() !== "") {
        const nota = document.createElement("span");
        nota.className = "carrera-aclaracion";
        nota.textContent = element.aclaracion.trim();
        enlace.append(nota);
    }

    tarjeta.append(enlace);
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
// 5) REGIONES Y ZONAS
// =====================================================================

const REGIONES = [
    { clave: "pampeana", titulo: "Región Pampeana" },
    { clave: "cuyo", titulo: "Región de Cuyo" },
    { clave: "patagonic", titulo: "Región Patagónica" },
    { clave: "noroeste", titulo: "Región del Noroeste (NOA)" }
];

// Región donde caen los centros que NO tienen campo "categoria" en el JSON.
// Hoy todos los centros son de Buenos Aires, así que van a la Pampeana.
const REGION_DE_LOS_CENTROS = REGIONES[0].titulo;

// Zona donde caen los centros sin zona válida en el campo "provincia".
const ZONA_SIN_ASIGNAR = "Sin zona asignada";

// Convierte la categoría de una universidad (o centro) en el título de región.
function obtenerRegion(categoria) {
    const norm = normalizar(categoria);
    if (norm.includes("100% virtuales") || norm.includes("virtuales y gratuitas")) {
        return "Carreras 100% virtuales y gratuitas";
    }
    const conocida = REGIONES.find((r) => norm.includes(r.clave));
    if (conocida) return conocida.titulo;
    return String(categoria || "").replace(/^Universidades en\s+/i, "").trim() || "Otras";
}

// Posición de una región en el orden de la página.
function ordenRegion(titulo) {
    if (normalizar(titulo).includes("virtuales")) return -1;
    const i = REGIONES.findIndex((r) => r.titulo === titulo);
    return i === -1 ? 99 : i;
}

// =====================================================================
// 5.b) FILTROS (REGIÓN Y PROVINCIA/ZONA) Y FLECHA PARA SUBIR
// =====================================================================

// Valores elegidos en los filtros. "" = todas. Guardan la clave
// normalizada (la misma que usan los Map del árbol).
let filtroRegion = "";
let filtroZona = "";
let barraFiltro = null;

// Arma la barra con los dos <select>. Arranca oculta: solo se muestra en
// la categoría de universidades.
function crearBarraFiltro() {
    const barra = document.createElement("div");
    barra.className = "filtro-regiones";
    barra.hidden = true;

    // Filtro 1: región
    const grupoRegion = document.createElement("div");
    grupoRegion.className = "filtro-grupo";

    const labelRegion = document.createElement("label");
    labelRegion.htmlFor = "filtroRegion";
    labelRegion.textContent = "Región:";

    const selectRegion = document.createElement("select");
    selectRegion.id = "filtroRegion";
    selectRegion.addEventListener("change", () => {
        filtroRegion = selectRegion.value;
        filtroZona = ""; // al cambiar de región, se reinicia la provincia/zona
        mostrarCategoria(CLAVE_UNIVERSIDADES);
    });

    grupoRegion.append(labelRegion, selectRegion);

    // Filtro 2: provincia / zona (depende de la región elegida)
    const grupoZona = document.createElement("div");
    grupoZona.className = "filtro-grupo";

    const labelZona = document.createElement("label");
    labelZona.htmlFor = "filtroZona";
    labelZona.textContent = "Provincia / zona:";

    const selectZona = document.createElement("select");
    selectZona.id = "filtroZona";
    selectZona.addEventListener("change", () => {
        filtroZona = selectZona.value;
        mostrarCategoria(CLAVE_UNIVERSIDADES);
    });

    grupoZona.append(labelZona, selectZona);

    barra.append(grupoRegion, grupoZona);
    return barra;
}

// Llena los selects con lo que realmente hay en los datos.
function llenarFiltro(regiones) {
    const selectRegion = barraFiltro.querySelector("#filtroRegion");
    const selectZona = barraFiltro.querySelector("#filtroZona");

    // Regiones: se llenan una sola vez (así el select no pierde el foco)
    if (selectRegion.options.length === 0) {
        selectRegion.append(new Option("Todas las regiones", ""));
        [...regiones.entries()]
            .sort((a, b) => ordenRegion(a[1].titulo) - ordenRegion(b[1].titulo))
            .forEach(([clave, { titulo }]) => selectRegion.append(new Option(titulo, clave)));
    }
    selectRegion.value = filtroRegion;

    // Provincias / zonas: se rearman según la región elegida
    selectZona.replaceChildren(new Option("Todas", ""));

    const region = regiones.get(filtroRegion);
    if (region) {
        [...region.contenido.entries()]
            .filter(([, { titulo }]) => titulo) // salta las zonas sin nombre
            .sort((a, b) => a[1].titulo.localeCompare(b[1].titulo, "es"))
            .forEach(([clave, { titulo }]) => selectZona.append(new Option(titulo, clave)));
    }

    // Sin región elegida (o sin zonas para elegir) no hay nada que filtrar
    selectZona.disabled = selectZona.options.length <= 1;
    selectZona.value = filtroZona;
}

// Botón de flecha que lleva de nuevo al menú. Va al final del contenedor.
function crearBotonSubir() {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-subir";
    boton.setAttribute("aria-label", "Volver al menú");
    boton.textContent = "↑";
    boton.addEventListener("click", () => {
        const destino =
            (menuComenzaRecorrido && menuComenzaRecorrido.closest(".titulo-recorrido")) ||
            menuComenzaRecorrido;
        if (destino) destino.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return boton;
}

// Los inserto en la página (solo si existen el menú y el contenedor).
if (menuComenzaRecorrido && contenedorRecursos) {
    barraFiltro = crearBarraFiltro();
    menuComenzaRecorrido.after(barraFiltro);
    contenedorRecursos.after(crearBotonSubir());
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

// Saca la localidad de un centro (campo "localidad" o dentro de la descripción).
function extraerLocalidad(centro) {
    if (centro.localidad) return centro.localidad;
    const desc = centro.descripcion || "";
    const loc = desc.match(/Localidad:\s*([^.]+)\./);
    if (loc) return loc[1].trim();
    const dis = desc.match(/Distrito:\s*([^.]+)\./);
    return dis ? dis[1].trim() : "Sin localidad";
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
    const regiones = new Map();

    const obtenerZona = (region, zona) => {
        const zonas = obtenerGrupo(regiones, region, () => new Map());
        return obtenerGrupo(zonas, zona, () => ({
            unis: new Map(),
            localidades: new Map()
        }));
    };

    // Universidades: cada fila del JSON es una carrera.
    universidades.filter((item) => item.universidad).forEach((item) => {
        const region = obtenerRegion(item.categoria);
        const esVirtual = normalizar(region).includes("virtuales");
        const zonaNombre = esVirtual ? "" : item.provincia;
        const zona = obtenerZona(region, zonaNombre);
        const carreras = obtenerGrupo(zona.unis, item.universidad, () => []);

        const nombre = (item.nombre || "").trim();
        if (nombre && !carreras.some((c) => normalizar(c.nombre) === normalizar(nombre))) {
            carreras.push({
                nombre,
                enlace: item.enlace,
                aclaracion: item.aclaracion || ""
            });
        }
    });

    // Centros: CFP primero y después CFL. Si el centro tiene "categoria" en
    // el JSON, va a esa región; si no, cae en la Pampeana.
    [...cfp, ...cfl].forEach((centro) => {
        const region = centro.categoria
            ? obtenerRegion(centro.categoria)
            : REGION_DE_LOS_CENTROS;
        const zona = obtenerZona(region, obtenerZonaDeCentro(centro));
        const centros = obtenerGrupo(zona.localidades, extraerLocalidad(centro), () => []);
        centros.push(centro);
    });

    return regiones;
}

// Convierte el árbol en elementos HTML, aplicando los filtros de región
// y de provincia/zona.
function construirPaginaUniversidades(regiones) {
    const elementos = [];

    [...regiones.entries()]
        .filter(([clave]) => !filtroRegion || clave === filtroRegion)
        .sort((a, b) => ordenRegion(a[1].titulo) - ordenRegion(b[1].titulo))
        .forEach(([, { titulo: region, contenido: zonas }]) => {
            elementos.push(crearTitulo("subtitulo-categoria", region));

            [...zonas.entries()]
                .filter(([claveZona]) => !filtroZona || claveZona === filtroZona)
                .forEach(([, { titulo: zona, contenido: { unis, localidades } }]) => {
                    if (zona) elementos.push(crearTitulo("subtitulo-zona", zona));

                    const hayUnis = unis.size > 0;
                    const hayCentros = localidades.size > 0;

                    if (hayUnis) {
                        if (hayCentros) elementos.push(crearTitulo("subtitulo-tipo", "Universidades"));
                        elementos.push(construirGrupoUniversidades(unis));
                    }

                    if (hayCentros) {
                        elementos.push(
                            crearTitulo("subtitulo-tipo", "Centros de Formación Profesional y Laboral")
                        );
                        elementos.push(construirGrupoCentros(localidades));
                    }
                });
        });

    return elementos;
}

// =====================================================================
// 9) MOSTRAR UNA CATEGORÍA Y MENÚ
// =====================================================================

function mostrarCategoria(clave) {
    if (!contenedorRecursos) return;

    const esUniversidades = clave === CLAVE_UNIVERSIDADES;
    contenedorRecursos.classList.toggle("modo-universidades", esUniversidades);

    // Los filtros solo se ven en universidades
    if (barraFiltro) barraFiltro.hidden = !esUniversidades;

    // --- Universidades y centros (con filtros) ---
    if (esUniversidades) {
        const regiones = construirArbol(
            datos.universidades_gratuitas || [],
            datos.centros_formacion_profesional || [],
            datos.centro_formacion_laboral || []
        );
        if (barraFiltro) llenarFiltro(regiones);

        contenedorRecursos.replaceChildren(...construirPaginaUniversidades(regiones));
        return;
    }

    // --- Categorías con varias listas (cursos) ---
    const grupos = CATEGORIAS_COMPUESTAS[clave];
    if (grupos) {
        const elementos = [];

        grupos.forEach(({ clave: claveLista, titulo }) => {
            const lista = Array.isArray(datos[claveLista]) ? datos[claveLista] : [];
            const items = quitarRepetidos(lista.filter((item) => esEnlaceSeguro(item.enlace)));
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

    // --- Resto de categorías (recursos simples) ---
    const lista = Array.isArray(datos[clave]) ? datos[clave] : [];
    const items = lista.filter((item) => esEnlaceSeguro(item.enlace));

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

if (contenedorRecursos) {
    fetch("../document.json")
        .then((response) => {
            if (!response.ok) throw new Error(`Error ${response.status}`);
            return response.json();
        })
        .then((data) => {
            datos = data;
            activarBoton(CATEGORIA_INICIAL);
            mostrarCategoria(CATEGORIA_INICIAL);
        })
        .catch((error) => {
            console.error("Error al cargar el JSON:", error);
            mostrarMensaje("No se pudieron cargar los recursos.");
        });
}