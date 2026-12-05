// =====================================================================
// 1) ELEMENTOS DE LA PÁGINA
// =====================================================================
// Acá agarro los elementos del HTML con los que voy a trabajar.
// Si alguno no existe en la página actual, queda en null, y más abajo
// cada función chequea eso antes de usarlo para no romper nada.
const contenedorRecursos = document.getElementById("contenedorRecursos");
const menuComenzaRecorrido = document.getElementById("categorias-comenza-recorrido");
const descargo = document.getElementById("descargo-responsabilidad");
const discordAnuncio = document.getElementById("discordAnuncio");

const CLAVE_VIRTUALES = "carreras 100% virtuales y gratuitas";

// Categoría que se muestra apenas carga la página
const CATEGORIA_INICIAL = "cursos_virtuales";

// =====================================================================
// 2) AVISOS (ventanitas de SweetAlert)
// =====================================================================

// Al hacer click en "Sumate a Discord" se muestra un aviso de que todavía
// está en construcción.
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

// Al hacer click en el descargo de responsabilidad se abre una ventana con
// el texto legal completo.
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

// Dice si un enlace es seguro de abrir. Solo acepta http y https, así se
// bloquean cosas peligrosas como "javascript:" o "data:".
function esEnlaceSeguro(enlace) {
    try {
        const url = new URL(enlace);
        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
}

// Reemplaza todo el contenido de la página por un mensaje de texto
// (por ejemplo "Todavía no hay recursos en esta categoría").
function mostrarMensaje(texto) {
    // Si el contenedor no existe en esta página, no hago nada.
    if (!contenedorRecursos) return;
    const p = document.createElement("p");
    p.className = "mensaje-vacio";
    p.textContent = texto;
    contenedorRecursos.replaceChildren(p);
}

// Crea un link que abre en una pestaña nueva. El "noopener noreferrer"
// evita que la página de destino tenga control sobre la nuestra.
function crearEnlace(url, texto) {
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.textContent = texto;
    return enlace;
}

// Tarjeta simple, la que usan los cursos y los recursos: un cuadrado con
// el nombre y todo el cuadrado funciona como link.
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
// Formación Profesional". Ese botón muestra las universidades y también
// los centros de formación, todo junto y ordenado por región y zona.
const CLAVE_UNIVERSIDADES = "universidades_gratuitas";

// Texto "limpio" para poder comparar: pasa todo a minúsculas, saca las
// tildes y los espacios de más. Así "Bahía Blanca", "Bahia Blanca " y
// "bahia  blanca" se consideran el mismo texto.
function normalizar(texto) {
    return String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
}

// Busca un grupo dentro de un Map y, si todavía no existe, lo crea.
// Devuelve el contenido del grupo. Compara con normalizar(), así que
// no importa si el nombre viene con distinta tilde, mayúscula o espacio.
// El título se guarda tal como apareció la primera vez.
function obtenerGrupo(mapa, texto, crearContenido) {
    const titulo = String(texto || "").replace(/\s+/g, " ").trim();
    const clave = normalizar(titulo);
    if (!mapa.has(clave)) {
        mapa.set(clave, { titulo, contenido: crearContenido() });
    }
    return mapa.get(clave).contenido;
}

// Crea un título de texto con la clase de CSS que le pase (por ejemplo
// "subtitulo-categoria" para una región o "subtitulo-zona" para una zona).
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

// Regiones principales, en el orden en que se muestran. Todo lo que no
// sea una de estas (CABA, Noreste, carreras virtuales...) se muestra
// después, con su propio título y en el orden en que viene en el JSON.
const REGIONES = [
    { clave: "pampeana", titulo: "Región Pampeana" },
    { clave: "cuyo", titulo: "Región de Cuyo" },
    { clave: "patagonic", titulo: "Región Patagónica" },
    { clave: "noroeste", titulo: "Región del Noroeste (NOA)" }
];

// Todos los centros de formación del JSON son de la provincia de Buenos
// Aires, así que los ubico dentro de la Región Pampeana.
const REGION_DE_LOS_CENTROS = REGIONES[0].titulo;

// Zona donde caen los centros que no tienen una zona válida en el campo
// "provincia" del JSON (vacío, o que solo dice "Buenos Aires"). Si ves esta
// zona en la página, hay que completar ese dato en el JSON.
const ZONA_SIN_ASIGNAR = "Sin zona asignada";

// Convierte la categoría de una universidad en el título de región que se
// muestra en la página.
function obtenerRegion(categoria) {
    const norm = normalizar(categoria);
    if (norm.includes("100% virtuales") || norm.includes("virtuales y gratuitas")) {
        return "Carreras 100% virtuales y gratuitas";
    }
    const conocida = REGIONES.find((r) => norm.includes(r.clave));
    if (conocida) return conocida.titulo;
    return String(categoria || "").replace(/^Universidades en\s+/i, "").trim() || "Otras";
}

// Devuelve la posición de una región en el orden de la página.
// "Carreras 100% virtuales y gratuitas" va primero (-1).
function ordenRegion(titulo) {
    if (normalizar(titulo).includes("virtuales")) return -1;
    const i = REGIONES.findIndex((r) => r.titulo === titulo);
    return i === -1 ? 99 : i;
}

// =====================================================================
// 6) UNIVERSIDADES
// =====================================================================

// Tarjeta desplegable: arriba se ve el nombre y la cantidad (por ejemplo
// "12 carreras") y al hacer click se abre la lista. Usa la etiqueta
// <details>, que ya trae el abrir/cerrar y funciona con el teclado.
// Si no hay nada para listar (universidades sin carreras cargadas) devuelve
// una tarjeta simple, solo con el nombre.
function crearTarjetaDesplegable(titulo, etiqueta, items) {
    if (items.length === 0) {
        const tarjeta = document.createElement("div");
        tarjeta.className = "tarjeta-universidad";
        tarjeta.append(crearTitulo("tarjeta-titulo", titulo));
        return tarjeta;
    }

    const tarjeta = document.createElement("details");
    tarjeta.className = "tarjeta-universidad";

    // Parte siempre visible: nombre + cantidad
    const resumen = document.createElement("summary");

    const nombre = document.createElement("span");
    nombre.className = "tarjeta-titulo";
    nombre.textContent = titulo;

    const cantidad = document.createElement("span");
    cantidad.className = "tarjeta-cantidad";
    cantidad.textContent = etiqueta;

    resumen.append(nombre, cantidad);

    // Parte que se despliega: la lista
    const lista = document.createElement("ul");
    lista.append(...items);

    tarjeta.append(resumen, lista);
    return tarjeta;
}

// Arma la tarjeta de una universidad con sus carreras. Cada carrera es un
// link si tiene enlace válido, y si no, texto común. Si la carrera tiene
// una aclaración (por ejemplo "requiere una tecnicatura previa") la
// muestra debajo en letra más chica.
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

// Arma el bloque con todas las tarjetas de universidades de una zona,
// ordenadas alfabéticamente.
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

// Saca la localidad de un centro. Los CFL traen un campo "localidad". Los
// CFP la traen escrita adentro de la descripción ("Distrito: X. Localidad:
// Y."). Si un CFP no tiene localidad, uso el distrito.
function extraerLocalidad(centro) {
    if (centro.localidad) return centro.localidad;
    const desc = centro.descripcion || "";
    const loc = desc.match(/Localidad:\s*([^.]+)\./);
    if (loc) return loc[1].trim();
    const dis = desc.match(/Distrito:\s*([^.]+)\./);
    return dis ? dis[1].trim() : "Sin localidad";
}

// Dice a qué zona pertenece un centro. Usa el campo "provincia" del JSON,
// que en los centros trae la misma zona que usan las universidades (por
// ejemplo "GBA Zona Sur"). Si el campo está vacío, o solo dice "Buenos
// Aires" (que no es una zona), lo manda a "sin zona asignada" y deja un
// aviso en la consola del navegador para poder corregirlo en el JSON.
function obtenerZonaDeCentro(centro) {
    const zona = (centro.provincia || "").trim();
    if (!zona || normalizar(zona) === "buenos aires") {
        console.warn("Centro sin zona válida en el JSON:", centro);
        return ZONA_SIN_ASIGNAR;
    }
    return zona;
}

// Dice si un dato de contacto sirve para mostrarse. Descarta los vacíos y
// los que dicen "sin datos" o "-".
function tieneDato(valor) {
    const v = normalizar(valor);
    return v !== "" && v !== "-" && v !== "sin datos";
}

// Crea una línea chica de texto (domicilio, teléfono, mail). Si es un mail,
// lo convierte en un link para escribir directamente.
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

// Arma la fila de un centro dentro de la tarjeta de su localidad: el
// nombre y, si los tiene, domicilio, teléfono y mail. Los CFL traen estos
// datos de contacto y los CFP no.
function crearItemCentro(centro) {
    const li = document.createElement("li");
    li.append(centro.nombre_completo || centro.nombre || "");

    if (tieneDato(centro.domicilio)) li.append(crearDetalle(centro.domicilio));
    if (tieneDato(centro.telefono)) li.append(crearDetalle("Tel: " + centro.telefono));
    if (tieneDato(centro.correo)) li.append(crearDetalle(centro.correo, true));

    return li;
}

// Arma el bloque de los centros de una zona: una tarjeta por localidad con
// todos sus centros adentro, ordenadas alfabéticamente. Se le agrega la
// clase "grupo-centros" para que el CSS los acomode en columnas (masonry),
// con la lista siempre abierta.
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
// Primero reparte las universidades según su categoría (región) y su campo
// "provincia" (zona). Después reparte los centros: todos van a la Región
// Pampeana, y la zona sale del campo "provincia" de cada centro.
function construirArbol(universidades, cfp, cfl) {
    const regiones = new Map();

    // Devuelve el espacio de una zona dentro de una región (lo crea si no
    // existe). Cada zona guarda dos cosas: sus universidades y sus centros.
    const obtenerZona = (region, zona) => {
        const zonas = obtenerGrupo(regiones, region, () => new Map());
        return obtenerGrupo(zonas, zona, () => ({
            unis: new Map(),
            localidades: new Map()
        }));
    };

    // Universidades: cada fila del JSON es una carrera. Las agrupo por
    // universidad y evito cargar dos veces la misma carrera. Si una fila
    // no tiene nombre de carrera, la universidad igual se muestra, solo
    // que sin lista.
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

    // Centros: primero los CFP y después los CFL. Los agrupo por localidad
    // dentro de la zona que les corresponde. Los CFP van primero para que
    // el nombre de la localidad quede escrito como lo puso el CFP (con tildes).
    [...cfp, ...cfl].forEach((centro) => {
        const zona = obtenerZona(REGION_DE_LOS_CENTROS, obtenerZonaDeCentro(centro));
        const centros = obtenerGrupo(zona.localidades, extraerLocalidad(centro), () => []);
        centros.push(centro);
    });

    return regiones;
}

// Convierte el árbol en elementos HTML, en este orden:
//   título de región
//     título de zona
//       (etiqueta "Universidades" solo si la zona tiene los dos tipos)
//       tarjetas de universidades
//       etiqueta "Centros de Formación Profesional y Laboral"
//       tarjetas de centros por localidad
function construirPaginaUniversidades(universidades, cfp, cfl) {
    const regiones = construirArbol(universidades, cfp, cfl);
    const elementos = [];

    [...regiones.values()]
        .sort((a, b) => ordenRegion(a.titulo) - ordenRegion(b.titulo))
        .forEach(({ titulo: region, contenido: zonas }) => {
            elementos.push(crearTitulo("subtitulo-categoria", region));

            zonas.forEach(({ titulo: zona, contenido: { unis, localidades } }) => {
                // Si la zona no tiene nombre (dato vacío en el JSON), no se muestra título
                if (zona) elementos.push(crearTitulo("subtitulo-zona", zona));

                const hayUnis = unis.size > 0;
                const hayCentros = localidades.size > 0;

                if (hayUnis) {
                    // La etiqueta "Universidades" solo hace falta cuando
                    // la zona también tiene centros; si no, sería ruido.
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

// Dibuja en la página la categoría elegida en el menú.
//  - Para universidades (y centros) arma la jerarquía región > zona.
//  - Para cursos y recursos arma tarjetas simples, solo con los que
//    tienen un link válido.
function mostrarCategoria(clave) {
    if (!contenedorRecursos) return;

    // Esta clase le avisa al CSS que estamos en el modo "universidades"
    // para que use los estilos de tarjetas desplegables y de títulos.
    const esUniversidades = clave === CLAVE_UNIVERSIDADES;
    contenedorRecursos.classList.toggle("modo-universidades", esUniversidades);

    if (esUniversidades) {
        const elementos = construirPaginaUniversidades(
            datos.universidades_gratuitas || [],
            datos.centros_formacion_profesional || [],
            datos.centro_formacion_laboral || []
        );
        contenedorRecursos.replaceChildren(...elementos);
        return;
    }

    // Cursos y recursos: me quedo solo con los que tienen enlace válido.
    const lista = Array.isArray(datos[clave]) ? datos[clave] : [];
    const items = lista.filter((item) => esEnlaceSeguro(item.enlace));

    if (items.length === 0) {
        mostrarMensaje("Todavía no hay recursos en esta categoría.");
        return;
    }

    contenedorRecursos.replaceChildren(...items.map(crearTarjeta));
}

// Marca como "apretado" solo el botón de la categoría activa. El CSS usa
// ese estado para subrayarlo.
function activarBoton(clave) {
    if (!menuComenzaRecorrido) return;
    menuComenzaRecorrido.querySelectorAll("button").forEach((boton) => {
        boton.setAttribute("aria-pressed", String(boton.dataset.categoria === clave));
    });
}

// Un solo listener para todo el menú: cuando se hace click en un botón,
// lo marco como activo y muestro su categoría.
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

// Descarga el JSON (solo si esta página tiene el contenedor de recursos),
// lo guarda en "datos" y muestra la categoría inicial. Si falla la
// descarga, muestra un mensaje de error.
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