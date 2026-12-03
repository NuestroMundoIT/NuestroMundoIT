// Elementos del HTML (ahora protegidos o manejados con seguridad)
const contenedorRecursos = document.getElementById("contenedorRecursos");
const menuComenzaRecorrido = document.getElementById("categorias-comenza-recorrido");
const descargo = document.getElementById("descargo-responsabilidad");

const CATEGORIA_INICIAL = "cursos_virtuales";

// descargo de responsabilidad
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

// Acá guardo el JSON completo una sola vez
let datos = {};

// Solo permite enlaces http/https (bloquea javascript:, data:, etc.)
function esEnlaceSeguro(enlace) {
    try {
        const url = new URL(enlace);
        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
}

function mostrarMensaje(texto) {
    // Validamos que el contenedor exista antes de usarlo para evitar otros errores si falta en otra página
    if (!contenedorRecursos) return;
    const p = document.createElement("p");
    p.className = "mensaje-vacio";
    p.textContent = texto;
    contenedorRecursos.replaceChildren(p);
}

// Crea un link externo seguro
function crearEnlace(url, texto) {
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.textContent = texto;
    return enlace;
}

// Tarjeta simple: cursos y recursos
function crearTarjeta(element) {
    const tarjeta = document.createElement("div");

    // cursos usan "plataforma", el resto "nombre"; si falta, uso el dominio
    const texto =
        element.plataforma || element.nombre || new URL(element.enlace).hostname;

    const enlace = crearEnlace(element.enlace, "");
    const p = document.createElement("p");
    p.textContent = texto;
    enlace.append(p);

    tarjeta.append(enlace);
    return tarjeta;
}

// Agrupa las carreras por universidad: { "UNDeC" => [carrera1, carrera2] }
function agruparPorUniversidad(lista) {
    // creo la variable map
    const map = new Map();

    lista.forEach((item) => {
        // Si la universidad todavía no está en el mapa, la creamos
        if (!map.has(item.universidad)) {
            map.set(item.universidad, {
                carreras: [],
                aclaracion: item.aclaracion || ""
            });
        }
        // Agregamos la carrera a su respectiva universidad
        map.get(item.universidad).carreras.push({
            nombre: item.nombre,
            enlace: item.enlace
        });

    });

    return map;
}

// Tarjeta de universidad: nombre arriba y sus carreras como links abajo
function crearTarjetaUniversidad(universidad, carreras, aclaracion) {
    const tarjeta = document.createElement("div");
    tarjeta.className = "tarjeta-universidad";

    const titulo = document.createElement("p");
    titulo.className = "tarjeta-titulo";
    titulo.textContent = universidad;

    const lista = document.createElement("ul");
    if (Array.isArray(carreras)) {
        carreras.forEach((carrera) => {
            const li = document.createElement("li");
            li.append(crearEnlace(carrera.enlace, carrera.nombre.trim()));
            lista.append(li);
        });
    }

    tarjeta.append(titulo, lista);

    if (aclaracion) {
        const pAclaracion = document.createElement("p");
        pAclaracion.className = "tarjeta-aclaracion";
        pAclaracion.textContent = aclaracion;
        tarjeta.append(pAclaracion);
    }

    return tarjeta;
}

// Agrupa items por categoría, respetando el orden del JSON
function agruparPorCategoria(items) {
    const map = new Map();
    items.forEach((item) => {
        const cat = item.categoria || "";
        if (!map.has(cat)) map.set(cat, []);
        map.get(cat).push(item);
    });
    return map;
}

// Dibuja en la misma página el array de la categoría elegida
function mostrarCategoria(clave) {
    if (!contenedorRecursos) return;

    const lista = Array.isArray(datos[clave]) ? datos[clave] : [];

    // descarta objetos vacíos y enlaces inválidos
    const items = lista.filter((element) => esEnlaceSeguro(element.enlace));

    const esUniversidades =
        items.length > 0 && items.every((item) => item.universidad && item.nombre);

    // activa los estilos propios de universidades (y los saca en las demás categorías)
    contenedorRecursos.classList.toggle("modo-universidades", esUniversidades);

    if (items.length === 0) {
        mostrarMensaje("Todavía no hay recursos en esta categoría.");
        return;
    }

    if (esUniversidades) {
        // ...el bloque que ya tenés, sin cambios
    }

    if (items.length === 0) {
        mostrarMensaje("Todavía no hay recursos en esta categoría.");
        return;
    }

    // universidades: agrupadas por categoría y luego por universidad
    if (items.every((item) => item.universidad && item.nombre)) {
        const elementos = [];

        agruparPorCategoria(items).forEach((itemsCat, categoria) => {
            if (categoria) {
                const subtitulo = document.createElement("p");
                subtitulo.className = "subtitulo-categoria";
                subtitulo.textContent = categoria;
                elementos.push(subtitulo);
            }

            agruparPorUniversidad(itemsCat).forEach((info, universidad) => {
                elementos.push(
                    crearTarjetaUniversidad(universidad, info.carreras, info.aclaracion)
                );
            });
        });

        contenedorRecursos.replaceChildren(...elementos);
        return;
    }

    // cursos y recursos: tarjetas simples
    contenedorRecursos.replaceChildren(...items.map(crearTarjeta));
}
function activarBoton(clave) {
    if (!menuComenzaRecorrido) return;
    menuComenzaRecorrido.querySelectorAll("button").forEach((boton) => {
        boton.setAttribute("aria-pressed", String(boton.dataset.categoria === clave));
    });
}

// Un solo listener para todo el menú
if (menuComenzaRecorrido) {
    menuComenzaRecorrido.addEventListener("click", (evento) => {
        const boton = evento.target.closest("button[data-categoria]");
        if (!boton) return;

        activarBoton(boton.dataset.categoria);
        mostrarCategoria(boton.dataset.categoria);
    });
}

// Carga el JSON (solo si existe el contenedor en la página)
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