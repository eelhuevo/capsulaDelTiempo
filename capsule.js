const API = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("access_token");

const capsuleId = new URLSearchParams(window.location.search).get("id");

// Si no detectamos el ID en la URL, devolvemos al usuario al Dashboard
if (!capsuleId) {
    alert("Cápsula no encontrada o parámetro no válido.");
    window.location.href = "dashboard.html";
}

// Ejecutar la consulta automáticamente al cargar la pantalla
document.addEventListener("DOMContentLoaded", () => {
    cargarCapsula();
});

async function cargarCapsula() {
    try {
        const res = await fetch(`${API}/capsules/${capsuleId}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "Authorization": `Bearer ${token}`
            }
        });

        if (!res.ok) {
            throw new Error("No se pudo obtener la información de la cápsula.");
        }

        const data = await res.json();
        
        // Dependiendo de si tu API anida los datos dentro de un objeto 'capsule' o directo:
        const c = data.capsule ? data.capsule : data;

        // Inyectamos textos en el HTML
        document.getElementById("title").innerText = c.title;
        document.getElementById("description").innerText = c.description || "Esta cápsula no tiene una descripción redactada.";
        document.getElementById("opening_date").innerText = new Date(c.opening_date).toLocaleDateString();

        // Relaciones resueltas desde Laravel Eloquent
        const mapaEmociones = {
            1: "Feliz 😊",
            2: "Triste 😢",
            3: "Ansioso 😰",
            4: "Conflictivo 🤨",
            5: "Futuro 🚀",
            6: "Preocupado 😟",
            7: "Musical 🎵",
            8: "Calmado 🍃"
        };

        // Mapeo manual de Privacidad basado en tu select del Dashboard
        const mapaPrivacidad = {
            1: "Personal 🔒",
            2: "Público 🌍",
            3: "Amigos 👥"
        };

        // Pintamos usando el ID numérico que viene directo de la base de datos
        document.getElementById("emotion").innerText = mapaEmociones[c.emotion_id] || "Neutral";
        document.getElementById("privacy").innerText = mapaPrivacidad[c.privacy_id] || "No especificado";

        // ========================================================
        // 🔥 ¡AQUÍ ESTÁ LA CORRECCIÓN! LLAMAMOS A LA FUNCIÓN MULTIMEDIA
        // Se evalúan propiedades comunes de Laravel ('file_path' o 'file_url')
        // ========================================================
        let rutaArchivo = null;
        
        // Comprobamos si el backend envió el listado relacional 'archives'
        if (c.archives && c.archives.length > 0) {
            rutaArchivo = c.archives[0].file_url;
        } 
        // Por si acaso mapeaste la relación en singular en tu backend
        else if (c.archive && c.archive.file_url) {
            rutaArchivo = c.archive.file_url;
        } 
        // Fallback clásico por si quedó algún registro con la columna antigua directo en cápsulas
        else if (c.file_url || c.file_path) {
            rutaArchivo = c.file_url || c.file_path;
        }
        if (data.capsule.archives && data.capsule.archives.length > 0) {
            mostrarMultimediaCapsula(data.capsule.archives); 
        } else {
            // Si no hay archivos, manejamos el caso vacío
            mostrarMultimediaCapsula([]); 
        }

        // Renderizadores con validación de arreglos integrados
        renderPredictions(c.predictions || []);
        renderCollaborators(c.users || []);

    } catch (error) {
        console.error("Error al procesar la cápsula:", error);
        alert("Ocurrió un error cargando los datos de la cápsula.");
        volver();
    }
}

function renderCollaborators(users) {
    const cont = document.getElementById("collaborators");
    if (!cont) return;
    cont.innerHTML = "";

    if (users.length === 0) {
        cont.innerHTML = `<p class="texto_vacio">No hay colaboradores agregados.</p>`;
        return;
    }

    cont.innerHTML = users.map(u => `
        <div class="item_colaborador">
            👤 @${u.username} ${u.pivot?.role ? `(${u.pivot.role})` : ""}
        </div>
    `).join("");
}

function renderPredictions(predictions) {
    const cont = document.getElementById("predictions");
    if (!cont) return;
    cont.innerHTML = "";

    if (predictions.length === 0) {
        cont.innerHTML = `<p class="texto_vacio">No hay predicciones registradas aún.</p>`;
        return;
    }

    cont.innerHTML = predictions.map(p => `
        <div class="item_prediccion">
            <p>" ${p.description} "</p>
            <small>📍 Estado ID: ${p.result_id || 'Pendiente'}</small>
        </div>
    `).join("");
}

async function crearPrediccion() {
    const inputTexto = document.getElementById("prediction_text");
    if (!inputTexto) return;
    const description = inputTexto.value.trim();

    if (description === "") {
        alert("Por favor escribe una predicción antes de enviarla.");
        return;
    }

    try {
        const response = await fetch(`${API}/predictions`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                description: description,
                result_id: 1, // 1 = Registrado / Pendiente por defecto
                capsule_id: parseInt(capsuleId)
            })
        });

        if (response.ok) {
            inputTexto.value = ""; // Limpiamos la caja de texto
            cargarCapsula(); // Recargamos la vista para mostrar la nueva predicción al instante
        } else {
            const errData = await response.json();
            alert(`No se pudo guardar la predicción: ${errData.message || ''}`);
        }
    } catch (error) {
        console.error("Error al guardar predicción:", error);
    }
}

// FUNCIÓN PARA MOSTRAR EL ARCHIVO MULTIMEDIA DEPENDIENDO DE SU TIPO
// Ahora recibe un ARRAY de objetos de archivo (asumiendo que vienen de tu relación 'archives')
function mostrarMultimediaCapsula(archivos) {
    const contenedorMedia = document.getElementById("contenedor_multimedia_detalle");
    if (!contenedorMedia) return;

    // Limpiamos el contenedor solo una vez al inicio
    contenedorMedia.innerHTML = "";

    if (!archivos || archivos.length === 0) {
        contenedorMedia.innerHTML = "<p style='color: rgba(255,255,255,0.4); font-style: italic;'>Esta cápsula no contiene archivos adjuntos.</p>";
        return;
    }

    // Contenedor flexible para poner archivos uno al lado del otro
    contenedorMedia.style.display = "flex";
    contenedorMedia.style.flexWrap = "wrap";
    contenedorMedia.style.gap = "10px";

    archivos.forEach(archivo => {
        const urlArchivo = archivo.file_url;
        const urlMinuscula = urlArchivo.toLowerCase();
        
        // Creamos un wrapper pequeño para cada archivo
        const wrapper = document.createElement("div");
        wrapper.style.width = "120px"; // Tamaño pequeño
        wrapper.style.height = "120px";
        wrapper.style.overflow = "hidden";
        wrapper.style.border = "1px solid rgba(0,188,255,0.3)";
        wrapper.style.borderRadius = "4px";

        // Lógica de visualización en miniatura
        if (urlMinuscula.match(/\.(jpeg|jpg|gif|png|webp)$/)) {
            wrapper.innerHTML = `<img src="${urlArchivo}" style="width:100%; height:100%; object-fit:cover;">`;
        } 
        else if (urlMinuscula.match(/\.(mp4|webm|ogg)$/)) {
            wrapper.innerHTML = `<video style="width:100%; height:100%; object-fit:cover;"><source src="${urlArchivo}"></video>`;
        } 
        else if (urlMinuscula.match(/\.(mp3|wav|ogg|m4a)$/)) {
            wrapper.innerHTML = `<div style="display:flex; align-items:center; justify-content:center; height:100%; background:#222; color:#00bcff; font-size: 10px;">🎵 AUDIO</div>`;
        } 
        else {
            wrapper.innerHTML = `<div style="display:flex; align-items:center; justify-content:center; height:100%; background:#333; color:#fff; font-size: 10px; text-align:center;">📄 DOC</div>`;
        }

        // Al hacer clic, podrías abrirlo en grande (opcional)
        wrapper.style.cursor = "pointer";
        wrapper.onclick = () => window.open(urlArchivo, '_blank');

        contenedorMedia.appendChild(wrapper);
    });
}

function volver() {
    window.location.href = "dashboard.html";
}