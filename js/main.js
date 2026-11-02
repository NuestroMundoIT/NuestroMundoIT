// Elementos del HTML
const contenedorRecursos = document.getElementById("contenedorRecursos");
const menuComenzaRecorrido = document.getElementById("categorias-comenza-recorrido");

const CATEGORIA_INICIAL = "cursos_virtuales";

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
    const grupos = new Map();

    lista.forEach((item) => {
        const universidad = item.universidad.trim();
        if (!grupos.has(universidad)) grupos.set(universidad, []);
        grupos.get(universidad).push(item);
    });

    return grupos;
}

// Tarjeta de universidad: nombre arriba y sus carreras como links abajo
function crearTarjetaUniversidad(universidad, carreras) {
    const tarjeta = document.createElement("div");
    tarjeta.className = "tarjeta-universidad";

    const titulo = document.createElement("p");
    titulo.className = "tarjeta-titulo";
    titulo.textContent = universidad;

    const lista = document.createElement("ul");
    carreras.forEach((carrera) => {
        const li = document.createElement("li");
        li.append(crearEnlace(carrera.enlace, carrera.nombre.trim()));
        lista.append(li);
    });

    tarjeta.append(titulo, lista);
    return tarjeta;
}

// Dibuja en la misma página el array de la categoría elegida
function mostrarCategoria(clave) {
    const lista = Array.isArray(datos[clave]) ? datos[clave] : [];

    // descarta objetos vacíos y enlaces inválidos
    const items = lista.filter((element) => esEnlaceSeguro(element.enlace));

    if (items.length === 0) {
        mostrarMensaje("Todavía no hay recursos en esta categoría.");
        return;
    }

    // si los items tienen "universidad", se agrupan; si no, tarjetas simples
    if (items.every((item) => item.universidad && item.nombre)) {
        const grupos = agruparPorUniversidad(items);
        const tarjetas = [...grupos].map(([universidad, carreras]) =>
            crearTarjetaUniversidad(universidad, carreras)
        );
        contenedorRecursos.replaceChildren(...tarjetas);
        return;
    }

    contenedorRecursos.replaceChildren(...items.map(crearTarjeta));
}

function activarBoton(clave) {
    menuComenzaRecorrido.querySelectorAll("button").forEach((boton) => {
        boton.setAttribute("aria-pressed", String(boton.dataset.categoria === clave));
    });
}

// Un solo listener para todo el menú
menuComenzaRecorrido.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button[data-categoria]");
    if (!boton) return;

    activarBoton(boton.dataset.categoria);
    mostrarCategoria(boton.dataset.categoria);
});

// Llamo al JSON en comenzar recorrido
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