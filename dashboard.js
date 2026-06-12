// ==========================================================================
// CONFIGURACIÓN INICIAL Y AUTENTICACIÓN
// ==========================================================================
const API_URL = "http://127.0.0.1:8000/api";
const TOKEN = localStorage.getItem("access_token"); 

// Si no hay token, directo al login
if (!TOKEN) {
    window.location.href = "index.html"; 
}

// Variable global para guardar la emoción elegida (por defecto vacía o 1)
let emocionSeleccionadaId = null;

// Esperamos a que la pantalla cargue para configurar los botones
document.addEventListener("DOMContentLoaded", () => {
    const botonesEmocion = document.querySelectorAll(".btn_emocion");

    botonesEmocion.forEach(boton => {
        boton.addEventListener("click", (e) => {
            e.preventDefault(); 

            // 1. Quitamos la clase 'seleccionada' de TODOS los botones de emociones
            botonesEmocion.forEach(btn => btn.classList.remove("seleccionada"));

            // 2. Le ponemos la clase 'seleccionada' SOLO al botón que tocamos
            boton.classList.add("seleccionada");

            // 3. Guardamos el número de la emoción (data-emotion="X") en nuestra variable
            emocionSeleccionadaId = boton.getAttribute("data-emotion");
            
            console.log("Emoción seleccionada para la cápsula:", emocionSeleccionadaId);
        });
    });
    // ---- CONFIGURACIONES BASE DEL NAVBAR ----
    const btnConfig = document.getElementById("btn_configuracion");
    const dropdown = document.getElementById("dropdown_configuracion");
    const navToggle = document.getElementById("navbar_toggle");
    const navMenu = document.getElementById("navbar_menu");

    if (btnConfig && dropdown) {
        btnConfig.addEventListener("click", (e) => {
            e.stopPropagation();
            dropdown.classList.toggle("show");
        });
    }

    if (navToggle && navMenu) {
        navToggle.addEventListener("click", () => {
            navMenu.classList.toggle("active");
        });
    }

    document.addEventListener("click", () => {
        if (dropdown) dropdown.classList.remove("show");
    });

    // Redirección dinámica a MI PROPIO PERFIL desde el engranaje
    const opcionMiPerfil = document.getElementById("opcion_mi_perfil");
    if (opcionMiPerfil) {
        opcionMiPerfil.addEventListener("click", (e) => {
            e.preventDefault();
            const miUsername = localStorage.getItem("username");
            if (miUsername) {
                window.location.href = `profile.html?username=${miUsername}`;
            } else {
                alert("No se encontró sesión de usuario activa.");
            }
        });
    }

    const btnNotif = document.getElementById("btn_notificaciones");
    const panelNotif = document.getElementById("panel_notifications");
    
    if (btnNotif && panelNotif) {
        btnNotif.addEventListener("click", (e) => {
            e.stopPropagation(); // Evita que otros eventos del documento lo cierren al hacer clic
            const estaOculto = panelNotif.style.display === "none" || panelNotif.style.display === "";
            panelNotif.style.display = estaOculto ? "block" : "none";
        });
    }

    // Cerrar el panel flotante si el usuario hace clic en cualquier otro lado de la pantalla
    document.addEventListener("click", (e) => {
        if (panelNotif && !panelNotif.contains(e.target) && e.target !== btnNotif) {
            panelNotif.style.display = "none";
        }
    });

    // Cargar la vista previa e inyectar el contador al entrar a la página
    cargarVistaPreviaNotificaciones();

    // Cargar datos básicos de cabecera al iniciar la página
    inyectarDatosCabecera();
    
    // Escuchar el envío del formulario de actualización de datos de usuario
    document.getElementById("form_editar_perfil")?.addEventListener("submit", guardarCambiosPerfil);
    // Escuchar el envío del formulario de actualización de cápsulas
    document.getElementById("form_editar_capsula")?.addEventListener("submit", guardarCambiosCapsula);
});

// Función para rellenar la información del usuario en el Sidebar y Navbar
/* function inyectarDatosCabecera() {
    const miUsername = localStorage.getItem("username");
    const miNombreCompleto = localStorage.getItem("full_name") || "Usuario Temporal";
    const miFotoPerfil = localStorage.getItem("profile_photo");

    if (document.getElementById("nombre_usuario_actual")) {
        document.getElementById("nombre_usuario_actual").innerText = miNombreCompleto;
    }
    if (document.getElementById("nombre_usuario_sidebar")) {
        document.getElementById("nombre_usuario_sidebar").innerText = `@${miUsername}`;
    }

    if (miFotoPerfil) {
        const urlEstilo = `url(${miFotoPerfil})`;
        if (document.getElementById("mini_avatar_nav")) {
            document.getElementById("mini_avatar_nav").style.backgroundImage = urlEstilo;
        }
        if (document.getElementById("avatar_usuario")) {
            document.getElementById("avatar_usuario").style.backgroundImage = urlEstilo;
        }
    }
} */
function inyectarDatosCabecera() {
    // Recuperamos datos con fallback a valores por defecto
    const miUsername = localStorage.getItem("username") || "Usuario";
    const miNombreCompleto = localStorage.getItem("full_name") || "Usuario Temporal";
    const miFotoPerfil = localStorage.getItem("profile_photo");

    // Actualizamos el nombre en el sidebar
    const elNombreSidebar = document.getElementById("nombre_usuario_sidebar");
    if (elNombreSidebar) {
        elNombreSidebar.textContent = `@${miUsername}`;
    }

    // Actualizamos el avatar (fondo del div)
    const avatarSidebar = document.getElementById("avatar_usuario");
    if (avatarSidebar && miFotoPerfil) {
        avatarSidebar.style.backgroundImage = `url(${miFotoPerfil})`;
        avatarSidebar.style.backgroundSize = "cover";
        avatarSidebar.style.backgroundPosition = "center";
    }

    console.log("Datos inyectados:", { miUsername, miNombreCompleto });
}

// ==========================================================================
// CONTROL DE MODALES Y EDICIONES DINÁMICAS (LÓGICA SOLICITADA)
// ==========================================================================

// Inyección de botones de control cuando renderizas la lista de "MIS CÁPSULAS"
// Llama a esta subfunción cuando pintes las cajitas en el contenedor_lista_capsulas
function generarBotonesAccionCapsula(capsule) {
    // Supongamos que en el array que te manda el backend, cada cápsula contiene 
    // su propiedad "pivot" con el "role_id" correspondiente.
    const esDueno = capsule.pivot && parseInt(capsule.pivot.role_id) === 1;

    let htmlBotones = `<div class="capsula-acciones-container">`;
    // Todos los colaboradores/co-creadores pueden editar
    htmlBotones += `<button type="button" class="btn-mini-accion edit" onclick="event.stopPropagation(); abrirModalEditarCapsula(${capsule.capsule_id}, '${capsule.title}', '${capsule.description || ''}')">✏️ Editar</button>`;
    
    // CONDICIÓN SOLICITADA: Solo si eres el dueño absoluto puedes eliminar
    if (esDueno) {
        htmlBotones += `<button type="button" class="btn-mini-accion delete" onclick="event.stopPropagation(); eliminarCapsula(${capsule.capsule_id})">🗑️ Eliminar</button>`;
    }
    htmlBotones += `</div>`;
    return htmlBotones;
}




async function guardarCambiosCapsula(e) {
    e.preventDefault();
    
    const id = document.getElementById("edit_capsule_id").value;

    // 1. Creamos el FormData para empaquetar el archivo binario
    const formData = new FormData();
    
    // Capturamos lo que el usuario escribió en el modal
    formData.append("title", document.getElementById("edit_capsule_title").value);
    formData.append("description", document.getElementById("edit_capsule_desc").value);
    
    // 2. 🔥 RESPALDOS INTELIGENTES PARA LAS REGLAS DE LARAVEL
    // Si tu backend pide estos datos obligatorios en el update pero no están en el modal,
    // extraemos los valores que ya tenía la cápsula desde tu variable global de edición (ej: capsulaActiva).
    // Si no tienes esa variable, usamos valores por defecto válidos para pasar la validación.
    
    const fechaOrigen = (typeof capsulaActiva !== 'undefined' && capsulaActiva.opening_date) 
                        ? capsulaActiva.opening_date 
                        : new Date(Date.now() + 86400000).toISOString().split('T')[0]; // Mañana por si acaso
                        
    const privacidadOrigen = (typeof capsulaActiva !== 'undefined' && capsulaActiva.privacy_id) ? capsulaActiva.privacy_id : 1;
    const emocionOrigen = (typeof capsulaActiva !== 'undefined' && capsulaActiva.emotion_id) ? capsulaActiva.emotion_id : 1;
    const estadoOrigen = (typeof capsulaActiva !== 'undefined' && capsulaActiva.status_id) ? capsulaActiva.status_id : 1;

    formData.append("opening_date", fechaOrigen);
    formData.append("privacy_id", privacidadOrigen);
    formData.append("emotion_id", emocionOrigen);
    formData.append("status_id", estadoOrigen);

    // 3. 📸 CAPTURAMOS LA NUEVA IMAGEN/ARCHIVO DEL NUEVO INPUT
    const inputArchivoEdicion = document.getElementById("edit_capsule_file");
    if (inputArchivoEdicion && inputArchivoEdicion.files.length > 0) {
        formData.append("file", inputArchivoEdicion.files[0]);
    }

    // 4. TRUCO DE ENMASCARAMIENTO PARA LARAVEL (Enviar PUT por método POST)
    formData.append("_method", "PUT");

    try {
        const res = await fetch(`${API}/capsules/${id}`, {
            method: "POST", // Se envía como POST para que lea el archivo perfectamente
            headers: {
                "Accept": "application/json",
                "Authorization": `Bearer ${token}`
                // RECORDATORIO: Nunca pongas Content-Type si usas FormData
            },
            body: formData
        });

        if (res.ok) {
            alert("Cápsula actualizada correctamente.");
            cerrarModal("modal_editar_capsula");
            window.location.reload(); // Recargamos para ver los cambios reflejados
        } else {
            const errData = await res.json();
            console.error("Error devuelto por Laravel:", errData);
            alert(`No se pudo actualizar: ${errData.message || 'Comprueba los campos obligatorios en la consola.'}`);
        }
    } catch (err) { 
        console.error("Error de red o de ejecución:", err); 
    }
}

async function eliminarCapsula(id) {
    if (confirm("¿Estás seguro de eliminar permanentemente esta cápsula?")) {
        try {
            const res = await fetch(`${API}/capsules/${id}`, {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (res.ok) {
                alert("Cápsula eliminada con éxito.");
                window.location.reload();
            }
        } catch (err) { console.error(err); }
    }
}

// Funciones para abrir el Modal de tu Perfil desde el Sidebar o Ajustes
function abrirModalEditarPerfil() {
    // Pre-rellenamos los campos con lo que hay actualmente en localStorage
    document.getElementById("edit_name").value = localStorage.getItem("name") || "";
    document.getElementById("edit_last_name").value = localStorage.getItem("last_name") || "";
    document.getElementById("edit_phone").value = localStorage.getItem("phone") || "";
    document.getElementById("edit_gender").value = localStorage.getItem("gender") || "No especificado";
    document.getElementById("edit_photo").value = localStorage.getItem("profile_photo") || "";
    document.getElementById("modal_editar_perfil").style.display = "flex";
}

async function guardarCambiosPerfil(e) {
    e.preventDefault();
    const userId = localStorage.getItem("user_id");
    
    const datos = {
        name: document.getElementById("edit_name").value,
        last_name: document.getElementById("edit_last_name").value,
        phone: document.getElementById("edit_phone").value,
        gender: document.getElementById("edit_gender").value,
        profile_photo: document.getElementById("edit_photo").value
    };

    try {
        const res = await fetch(`${API}/users/${userId}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify(datos)
        });

        if (res.ok) {
            const userActualizado = await res.json();
            // Actualizamos nuestras variables locales del navegador
            localStorage.setItem("name", userActualizado.name);
            localStorage.setItem("last_name", userActualizado.last_name || "");
            localStorage.setItem("full_name", `${userActualizado.name} ${userActualizado.last_name || ''}`);
            localStorage.setItem("profile_photo", userActualizado.profile_photo || "");
            localStorage.setItem("phone", userActualizado.phone || "");
            localStorage.setItem("gender", userActualizado.gender || "No especificado");

            localStorage.setItem("username", respuesta.user.username);
            localStorage.setItem("full_name", `${respuesta.user.name} ${respuesta.user.last_name || ''}`);
            localStorage.setItem("profile_photo", respuesta.user.profile_photo || "");

            alert("Tus datos de perfil se han actualizado.");
            cerrarModal("modal_editar_perfil");
            inyectarDatosCabecera();
        }
    } catch (err) { console.error(err); }
}

function cerrarModal(idModal) {
    document.getElementById(idModal).style.display = "none";
}

// Al cargar el documento ejecutamos las peticiones iniciales
document.addEventListener("DOMContentLoaded", async () => {
    inyectarDatosCabecera();
    // Primero obtenemos los datos del usuario logueado para pintar el Header/Sidebar
    await obtenerUsuarioAutenticado();
    // Luego cargamos sus cápsulas
    cargarMisCapsulas();
    inicializarEventos();
    cargarVistaPreviaNotificaciones();
});

// Headers globales listos para Laravel Sanctum
const obtenerHeaders = () => ({
    "Content-Type": "application/json",
    "Accept": "application/json",
    "Authorization": `Bearer ${TOKEN}`
});

// ==========================================================================
// 1. CARGA DINÁMICA DE DATOS DEL USUARIO LOGUEADO
// ==========================================================================

// Como en tu login solo guardas el token, le preguntamos a Laravel quién está usando este token
// 🔥 REEMPLAZA ESTA FUNCIÓN COMPLETA EN TU dashboard.js:
function obtenerUsuarioAutenticado() {
    const usernameGuardado = localStorage.getItem('username');
    
    // Guardamos los elementos en variables
    const elNombreActual = document.getElementById("nombre_usuario_actual");
    const elNombreSidebar = document.getElementById("nombre_usuario_sidebar");
    
    if (usernameGuardado) {
        // Solo cambiamos el texto SI el elemento realmente existe en el HTML
        if (elNombreActual) {
            elNombreActual.textContent = usernameGuardado.toUpperCase();
        }
        if (elNombreSidebar) {
            elNombreSidebar.textContent = `@${usernameGuardado}`;
        }
    } else {
        if (elNombreActual) {
            elNombreActual.textContent = "EXPLORADOR";
        }
        if (elNombreSidebar) {
            elNombreSidebar.textContent = "@usuario";
        }
    }
}

// Carga el listado completo de tus cápsulas al entrar al Dashboard
async function cargarMisCapsulas() {
    try {
        const response = await fetch(`${API_URL}/capsules`, {
            method: "GET",
            headers: obtenerHeaders()
        });
        const data = await response.json();
        
        if (response.ok) {
            renderizarCapsulas(data.capsules);
        }
    } catch (error) {
        console.error("Error al cargar cápsulas:", error);
    }
}

// Dibuja las cajitas de las cápsulas en el HTML
function renderizarCapsulas(capsules) {
    const contenedor = document.getElementById("contenedor_lista_capsulas");
    contenedor.innerHTML = ""; 

    if (!capsules || capsules.length === 0) {
        contenedor.innerHTML = `<p class="msg_vacio" style="text-align:center;">No se encontraron cápsulas.</p>`;
        return;
    }

    capsules.forEach(capsule => {
        const div = document.createElement("div");
        
        // Mantenemos tus clases de color de emoción y la base
        div.className = `item_capsula capsula-emocion-${capsule.emotion_id}`;
        
        // Inyectamos el HTML con los botones usando tus clases del CSS (.capsula_acciones, .btn_accion, etc.)
        div.innerHTML = `
            <div class="capsula_header">
                <h4 class="capsula_titulo">${capsule.title}</h4>
                <div class="capsula_acciones">
                    <button type="button" class="btn_accion btn_editar" title="Editar cápsula">✏️ Editar</button>
                    <button type="button" class="btn_accion btn_eliminar" title="Eliminar cápsula">🗑️ Eliminar</button>
                </div>
            </div>
            <p class="capsula_meta">${capsule.description || 'Sin descripción'}</p>
            <small style="color: rgba(255,255,255,0.4); font-size: 11px; display:block; margin-top: 5px;">
                📅 Apertura: ${new Date(capsule.opening_date).toLocaleDateString()}
            </small>
        `;
        
        // --- CONTROL DE CLICS ---
        
        // 1. Si hace clic en la tarjeta (pero NO en los botones), abre el detalle de la cápsula
        div.addEventListener("click", (e) => {
            if (!e.target.classList.contains('btn_accion')) {
                verDetalleCapsula(capsule.capsule_id);
            }
        });

        // 2. Evento para el botón Editar
        div.querySelector(".btn_editar").addEventListener("click", (e) => {
            e.stopPropagation(); // Evita que se abra el detalle al hacer clic aquí
            prepararEdicionCapsula(capsule);
        });

        // 3. Evento para el botón Eliminar
        div.querySelector(".btn_eliminar").addEventListener("click", (e) => {
            e.stopPropagation(); // Evita que se abra el detalle al hacer clic aquí
            eliminarCapsulaDelTiempo(capsule.capsule_id);
        });

        contenedor.appendChild(div);
    });
}

// ==========================================================================
// 2. BUSCADOR DINÁMICO DE USUARIOS
// ==========================================================================
const inputBuscarUsuario = document.getElementById("buscar_usuario");
const cajaResultadosUsuarios = document.getElementById("resultados_usuarios");

inputBuscarUsuario.addEventListener("input", async (e) => {
    const query = e.target.value.trim();

    if (query === "") {
        cajaResultadosUsuarios.innerHTML = "";
        cajaResultadosUsuarios.style.display = "none";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/users/search?query=${query}`, {
            method: "GET",
            headers: obtenerHeaders()
        });
        const usuarios = await response.json();

        cajaResultadosUsuarios.innerHTML = "";

        if (usuarios.length === 0) {
            cajaResultadosUsuarios.innerHTML = `<div style="padding: 10px; color: rgba(255,255,255,0.5); font-size: 13px;">No hay resultados</div>`;
            cajaResultadosUsuarios.style.display = "block";
            return;
        }

        usuarios.forEach(user => {
            const item = document.createElement("div");
            item.style.padding = "8px 12px";
            item.style.cursor = "pointer";
            item.style.color = "#fff";
            item.style.borderBottom = "1px solid rgba(255,255,255,0.05)";
            item.innerHTML = `<span>@${user.username}</span>`;
            
            // Al hacer clic, vamos a la pantalla de perfil pasando el nombre por parámetro URL
            item.addEventListener("click", () => {
                window.location.href = `profile.html?username=${user.username}`;
            });
            
            // Efecto hover simple por JS
            item.addEventListener("mouseenter", () => item.style.background = "rgba(0, 188, 255, 0.2)");
            item.addEventListener("mouseleave", () => item.style.background = "transparent");
            
            cajaResultadosUsuarios.appendChild(item);
        });

        cajaResultadosUsuarios.style.display = "block";

    } catch (error) {
        console.error("Error buscando usuarios:", error);
    }
});

// Cerrar el dropdown si se hace clic fuera
document.addEventListener("click", (e) => {
    if (!inputBuscarUsuario.contains(e.target) && !cajaResultadosUsuarios.contains(e.target)) {
        cajaResultadosUsuarios.style.display = "none";
    }
});

// ==========================================================================
// 3. FILTRADO FILTRAR/BUSCAR CÁPSULAS
// ==========================================================================

document.getElementById("filtro_nombre").addEventListener("input", ejecutarFiltroCapsulas);
document.getElementById("btn_filtrar_fecha").addEventListener("click", ejecutarFiltroCapsulas);

async function ejecutarFiltroCapsulas() {
    const title = document.getElementById("filtro_nombre").value.trim();
    const dateFrom = document.getElementById("fecha_inicio").value;
    const dateTo = document.getElementById("fecha_fin").value;

    let url = `${API_URL}/capsules/search?title=${title}&date_from=${dateFrom}&date_to=${dateTo}`;

    try {
        const response = await fetch(url, {
            method: "GET",
            headers: obtenerHeaders()
        });
        const data = await response.json();

        if (response.ok) {
            renderizarCapsulas(data.capsules);
        }
    } catch (error) {
        console.error("Error al filtrar cápsulas:", error);
    }
}

document.getElementById("btn_limpiar_fecha").addEventListener("click", () => {
    document.getElementById("filtro_nombre").value = "";
    document.getElementById("fecha_inicio").value = "";
    document.getElementById("fecha_fin").value = "";
    cargarMisCapsulas(); 
});

// ==========================================================================
// 4. CREACIÓN DE NUEVAS CÁPSULAS (FORMULARIO)
// ==========================================================================
function inicializarEventos() {
    const botonesEmocion = document.querySelectorAll(".cuadricula_emociones .btn_emocion");
    botonesEmocion.forEach(btn => {
        btn.addEventListener("click", (e) => {
            botonesEmocion.forEach(b => b.style.boxShadow = "none");
            
            if (e.target.dataset.emotion) {
                // Resaltamos visualmente la emoción seleccionada con un borde brillante
                e.target.style.boxShadow = "0 0 10px #00bcff";
                emocionSeleccionada = parseInt(e.target.dataset.emotion);
            }
        });
    });

    const formulario = document.getElementById("formulario_capsula");
    
    // ==========================================================================
// REEMPLAZA TU EVENTO SUBMIT ACTUAL CON ESTE BLOQUE EXACTO:
// ==========================================================================
document.getElementById("formulario_capsula").addEventListener("submit", async (e) => {
    e.preventDefault();

    const tokenSeguro = localStorage.getItem("access_token");
    const formData = new FormData();

    // 1. Recolectamos tus datos del formulario
    formData.append("title", document.getElementById("title").value);
    formData.append("description", document.getElementById("description").value);
    formData.append("opening_date", document.getElementById("opening_date").value);
    formData.append("privacy_id", document.getElementById("privacy_id").value);
    formData.append("emotion_id", emocionSeleccionadaId || 1);
    formData.append("status_id", 1);
    
    if (typeof emocionSeleccionadaId !== 'undefined' && emocionSeleccionadaId) {
        formData.append("emotion_id", parseInt(emocionSeleccionadaId));
    } else {
        formData.append("emotion_id", 1); 
    }

    if (archivosSeleccionados.length > 0) {
        archivosSeleccionados.forEach((archivo) => {
            formData.append("files[]", archivo); // Laravel recibirá esto como un array llamado 'files'
        });
    }

    // 2. DETECTOR DE MODO: ¿Crear o Editar?
    let urlFinal = "http://127.0.0.1:8000/api/capsules";
    let metodoHTTP = "POST";

    // Si la variable modoEdicionId tiene un ID adentro, significa que el usuario pulsó el lápiz
    if (typeof modoEdicionId !== 'undefined' && modoEdicionId) {
        urlFinal = `http://127.0.0.1:8000/api/capsules/${modoEdicionId}`;
        metodoHTTP = "POST"; // Dejar en POST porque FormData no sube archivos por PUT nativo
        formData.append("_method", "PUT"); // Truco para que Laravel entienda que es un PUT
    }

    // 3. Enviamos la petición al servidor
    try {
        const response = await fetch(urlFinal, {
            method: metodoHTTP,
            headers: {
                "Authorization": `Bearer ${tokenSeguro}`
            },
            body: formData 
        });

        if (response.ok) {
            // Si todo sale bien, avisamos dinámicamente si se creó o se editó
            alert(typeof modoEdicionId !== 'undefined' && modoEdicionId ? "¡Cápsula actualizada correctamente!" : "¡Cápsula creada con éxito!");
            
            // Limpiamos el formulario y regresamos al estado "Crear" original
            if (typeof restaurarFormularioOriginal === "function") {
                restaurarFormularioOriginal();
            } else {
                document.getElementById("formulario_capsula").reset();
            }
            
            if (typeof eliminarAdjunto === "function") eliminarAdjunto();
            if (typeof cargarMisCapsulas === "function") cargarMisCapsulas(); 
            if (typeof cargarCapsulas === "function") cargarCapsulas();
        } else {
            const errorData = await response.json();
            console.error("Detalles de la validación de Laravel:", errorData);
            alert(`Error en el formulario: ${JSON.stringify(errorData.errors || errorData.message)}`);
        }
    } catch (error) {
            console.error("Error en la petición:", error);
            alert("Error de comunicación con el servidor.");
        }
    });
}

// ==========================================================================
// 5. CONTROL DE CIERRE DE SESIÓN (LOGOUT)
// ==========================================================================
document.getElementById("btn_logout").addEventListener("click", async () => {
    try {
        await fetch(`${API_URL}/logout`, {
            method: "POST",
            headers: obtenerHeaders()
        });
    } catch (error) {
        console.error("Error al revocar token en servidor:", error);
    } finally {
        localStorage.clear();
        window.location.href = "index.html";
    }
});

function verDetalleCapsula(id) {
    window.location.href = `capsule.html?id=${id}`;
}

// ==========================================================================
// 6. CONTROL DEL MENU DESPLEGABLE DEL ENGRANAJE (SETTINGS DROPDOWN)
// ==========================================================================

// Buscamos el botón del engranaje basándonos en la estructura de tu HTML
const btnEngranaje = document.querySelector('.dropdown_wrapper > button');
const menuDesplegable = document.querySelector('.dropdown_menu');

if (btnEngranaje && menuDesplegable) {
    // 1. Alternar el menú al hacer clic en el engranaje
    btnEngranaje.addEventListener('click', (e) => {
        e.stopPropagation(); // Evita que el clic se propague al documento
        
        // Verificamos si ya está visible o no
        const estaAbierto = menuDesplegable.style.display === 'block';
        menuDesplegable.style.display = estaAbierto ? 'none' : 'block';
    });

    // 2. Cerrar el menú automáticamente si el usuario hace clic en cualquier otra parte de la pantalla
    document.addEventListener('click', (e) => {
        if (!menuDesplegable.contains(e.target) && e.target !== btnEngranaje) {
            menuDesplegable.style.display = 'none';
        }
    });
}

// ==========================================================================
// CONTROLES MULTIMEDIA CORREGIDOS (SOPORTE MULTI-ARCHIVO)
// ==========================================================================
let archivosSeleccionados = []; 

function seleccionarMultimedia(tipoAceptado) {
    const inputOculto = document.getElementById("input_multimedia_oculto");
    if (inputOculto) {
        inputOculto.accept = tipoAceptado;
        inputOculto.multiple = true; // Permite seleccionar varios archivos a la vez en la ventana flotante
        inputOculto.click();
    }
}

// Escuchamos la selección consecutiva de archivos
document.addEventListener("DOMContentLoaded", () => {
    const inputOculto = document.getElementById("input_multimedia_oculto");
    if (inputOculto) {
        inputOculto.addEventListener("change", (e) => {
            const files = Array.from(e.target.files);
            
            // Acumulamos los nuevos archivos de forma consecutiva
            archivosSeleccionados = archivosSeleccionados.concat(files);
            
            // Renderizamos la lista en pantalla
            renderizarListaAdjuntosPantalla();
        });
    }
});

// Muestra en pantalla de forma limpia los archivos NUEVOS sin interferir con la nube
function renderizarListaAdjuntosPantalla() {
    const contenedorTexto = document.getElementById("lista_adjuntos_espera");
    if (!contenedorTexto) return;

    // Buscamos si ya existen archivos de la nube en la interfaz para protegerlos y mantenerlos
    const bloqueNube = document.getElementById("bloque_archivos_nube_interno");
    let htmlNube = bloqueNube ? bloqueNube.outerHTML : "";

    // Construimos la lista visual únicamente para los archivos que están en cola para subirse
    let htmlNuevos = "";
    if (archivosSeleccionados.length > 0) {
        htmlNuevos += `<div id="bloque_archivos_nuevos_espera" style="margin-top: 10px;">`;
        archivosSeleccionados.forEach((file, index) => {
            const tamanoMB = (file.size / (1024 * 1024)).toFixed(2);
            htmlNuevos += `
                <div class="nuevo-adjunto-fila" style="background: rgba(0, 188, 255, 0.15); padding: 8px; border-radius: 4px; display: flex; justify-content: space-between; align-items: center; border: 1px solid #00bcff; margin-top: 5px;">
                    <span style="color: #fff; max-width: 70%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        📎 En cola [Nuevo]: <b>${file.name}</b> (${tamanoMB} MB)
                    </span>
                    <span style="cursor:pointer; color:#ef4444; font-weight:bold; font-size:13px;" onclick="quitarNuevoAdjuntoDeLista(${index})">✕ Quitar</span>
                </div>
            `;
        });
        htmlNuevos += `</div>`;
    }

    // Volvemos a inyectar la nube protegida combinada con la cola nueva
    contenedorTexto.innerHTML = htmlNube + htmlNuevos;
}

// Saca un archivo específico de la lista de subida por su índice
function quitarNuevoAdjuntoDeLista(index) {
    archivosSeleccionados.splice(index, 1);
    renderizarListaAdjuntosPantalla();
}

// Limpia por completo la cola de archivos nuevos
function eliminarAdjunto() {
    archivosSeleccionados = [];
    const inputOculto = document.getElementById("input_multimedia_oculto");
    if (inputOculto) inputOculto.value = "";
    renderizarListaAdjuntosPantalla();
}

// Escuchamos el momento exacto en el que el usuario selecciona el archivo
document.addEventListener("DOMContentLoaded", () => {
    const inputOculto = document.getElementById("input_multimedia_oculto");
    const contenedorTexto = document.getElementById("lista_adjuntos_espera");

    inputOculto.addEventListener("change", (e) => {
        const file = e.target.files[0];
        
        if (file) {
            // Guardamos el archivo en nuestra variable global
            archivoSeleccionado = file;
            
            // Convertimos los bytes a Megabytes para mostrárselo de forma clara al usuario
            const tamanoMB = (file.size / (1024 * 1024)).toFixed(2);
            
            // Mostramos un indicador visual en pantalla (Diseño intuitivo)
            contenedorTexto.innerHTML = `📎 Listo para subir: <b>${file.name}</b> (${tamanoMB} MB) <span style="cursor:pointer; color:#ef4444; margin-left:10px;" onclick="eliminarAdjunto()">✕ Quitar</span>`;
        }
    });
});

// Agrega esto al cargar el DOM en tu dashboard.js
document.addEventListener("DOMContentLoaded", () => {
    cargarVistaPreviaNotificaciones();

    // Configurar que al hacer clic en el botón de la campana 🔔 muestre/oculte el panel flotante
    const btnNotif = document.getElementById("btn_notificaciones");
    const panelNotif = document.getElementById("panel_notificaciones");
    
    if (btnNotif && panelNotif) {
        btnNotif.addEventListener("click", () => {
            const estaOculto = panelNotif.style.display === "none";
            panelNotif.style.display = estaOculto ? "block" : "none";
        });
    }
});

// ==========================================================================
// 🔔 CONTROL Y RENDERIZADO DE NOTIFICACIONES (CAMPANITA)
// ==========================================================================
async function cargarVistaPreviaNotificaciones() {
    const tokenSeguro = localStorage.getItem("access_token");
    const panelNotif = document.getElementById("panel_notifications");
    const btnNotif = document.getElementById("btn_notificaciones");

    // Si los elementos no existen en el HTML actual, detenemos la función para evitar errores
    if (!panelNotif || !btnNotif) return;

    try {
        const response = await fetch("http://127.0.0.1:8000/api/notifications", {
            headers: { "Authorization": `Bearer ${tokenSeguro}` }
        });

        if (response.ok) {
            const data = await response.json();
            const notificaciones = data.notifications || data;

            // 1. Tomamos únicamente las últimas 4 notificaciones para la vista rápida
            const vistaPrevia = notificaciones.slice(0, 4);

            // 2. Contamos de forma estricta las que están sin leer (notif_status_id === 1)
            const noLeidas = notificaciones.filter(n => n.notif_status_id === 2).length; 
            
            // Limpiamos cualquier badge (círculo rojo) viejo para que no se duplique
            const badgeExistente = btnNotif.querySelector(".badge_notif");
            if (badgeExistente) badgeExistente.remove();

            // 🔥 CONDICIÓN: Solo se dibuja el badge si hay más de 0 notificaciones pendientes
            if (noLeidas > 0) {
                btnNotif.innerHTML += `<span class="badge_notif" style="position: absolute; top: -2px; right: -2px; background: #e53935; color: #fff; border-radius: 50%; font-size: 10px; width: 16px; height: 16px; display: flex; align-items: center; justify-content: center; font-weight: bold; pointer-events: none;">${noLeidas}</span>`;
            }

            // 3. Renderizamos la cabecera del panel flotante con el botón hacia notification.html
            panelNotif.innerHTML = `
                <div class="panel_notif_header" style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(0,188,255,0.2); padding-bottom: 8px; margin-bottom: 8px; font-size: 13px; font-weight: bold; color: #00bcff;">
                    <span>Notificaciones recientes</span>
                    <button type="button" onclick="window.location.href='notification.html'" style="background: rgba(0,188,255,0.1); border: 1px solid #00bcff; color: #00bcff; padding: 3px 8px; border-radius: 4px; font-size: 11px; cursor: pointer; transition: background 0.2s;">👁 Ver todas</button>
                </div>
            `;

            // Si el arreglo está vacío, mostramos el mensaje de control
            if (vistaPrevia.length === 0) {
                panelNotif.innerHTML += `<p class="msg_vacio" style="padding: 10px; font-size: 12px; color: #8892b0; text-align: center; margin: 0;">No tienes notificaciones.</p>`;
                return;
            }

            // 4. Pintamos la lista de notificaciones cortas
            vistaPrevia.forEach(notif => {
                const item = document.createElement("div");
                
                // Si la notificación ya fue leída (status === 2), le añadimos opacidad o estilos
                item.className = `item_notif ${notif.notif_status_id === 1 ? 'leida' : ''}`;
                item.style.padding = "8px 6px";
                item.style.borderBottom = "1px solid rgba(255,255,255,0.05)";
                item.style.cursor = "pointer";
                item.style.fontSize = "12px";
                item.style.color = notif.notif_status_id === 2 ? "#8892b0" : "#ffffff";
                item.innerHTML = `<div>${notif.message}</div>`;
                
                // REGLA: Al hacer clic en cualquier notificación del menú rápido, te lleva al gestor completo
                item.addEventListener("click", () => {
                    window.location.href = "notification.html";
                });

                panelNotif.appendChild(item);
            });
        }
    } catch (error) {
        console.error("Error cargando notificaciones de vista previa:", error);
    }
}

// Función por si el usuario se arrepiente y quiere borrar el archivo antes de enviar
function eliminarAdjunto() {
    archivoSeleccionado = null;
    document.getElementById("input_multimedia_oculto").value = "";
    document.getElementById("lista_adjuntos_espera").innerHTML = "";
}

async function eliminarCapsulaDelTiempo(capsuleId) {
    // Preguntamos al usuario para evitar accidentes ("for dummies")
    const confirmar = confirm("⚠ ¿Estás seguro de que quieres eliminar esta cápsula del tiempo? Esta acción no se puede deshacer.");
    
    if (!confirmar) return;

    const tokenSeguro = localStorage.getItem("access_token");

    try {
        const response = await fetch(`http://127.0.0.1:8000/api/capsules/${capsuleId}`, {
            method: "DELETE",
            headers: {
                "Authorization": `Bearer ${tokenSeguro}`,
                "Content-Type": "application/json"
            }
        });

        if (response.ok) {
            alert("🗑 ¡Cápsula eliminada correctamente!");
            
            // Recargamos la lista automáticamente para que desaparezca de la pantalla
            if (typeof cargarMisCapsulas === "function") cargarMisCapsulas();
            if (typeof cargarCapsulas === "function") cargarCapsulas();
        } else {
            const errorData = await response.json();
            alert(`No se pudo eliminar la cápsula: ${errorData.message || 'Error del servidor'}`);
        }
    } catch (error) {
        console.error("Error al eliminar:", error);
        alert("Error de conexión al intentar eliminar.");
    }
}

// Variable global para saber si estamos editando o creando
let modoEdicionId = null;

async function prepararEdicionCapsula(capsule) {
    modoEdicionId = capsule.capsule_id;
    archivosSeleccionados = []; // Reseteamos archivos nuevos en cola al cambiar de edición

    document.querySelector(".columna_creacion h3").innerText = "📝 EDITAR CÁPSULA DEL TIEMPO";
    document.getElementById("title").value = capsule.title;
    document.getElementById("description").value = capsule.description || "";
    document.getElementById("opening_date").value = capsule.opening_date.split("T")[0];
    document.getElementById("privacy_id").value = capsule.privacy_id;

    const botonEmocion = document.querySelector(`.btn_emocion[data-emotion="${capsule.emotion_id}"]`);
    if (botonEmocion) botonEmocion.click();

    const btnSubmit = document.querySelector("#formulario_capsula .boton_primario");
    btnSubmit.innerHTML = "💾 Guardar Cambios";
    
    if (!document.getElementById("btn_cancelar_edicion")) {
        const btnCancelar = document.createElement("button");
        btnCancelar.type = "button";
        btnCancelar.id = "btn_cancelar_edicion";
        btnCancelar.className = "boton_secundario";
        btnCancelar.style.marginRight = "10px";
        btnCancelar.innerText = "✕ Cancelar";
        btnCancelar.addEventListener("click", restaurarFormularioOriginal);
        btnSubmit.parentNode.insertBefore(btnCancelar, btnSubmit);
    }

    const contenedorTexto = document.getElementById("lista_adjuntos_espera");
    if (!contenedorTexto) return;

    contenedorTexto.innerHTML = "<span style='color: #00bcff; font-style: italic;'>Buscando archivos guardados...</span>";

    try {
        const response = await fetch(`${API_URL}/capsules/${capsule.capsule_id}`, {
            method: "GET",
            headers: {
                "Accept": "application/json",
                "Authorization": `Bearer ${TOKEN}`
            }
        });

        if (response.ok) {
            const data = await response.json();
            const c = data.capsule ? data.capsule : data;
            contenedorTexto.innerHTML = ""; 

            // Creamos la estructura blindada con el ID esperado por renderizarListaAdjuntosPantalla
            if (c.archives && c.archives.length > 0) {
                let htmlArchivosViejos = `<div id="bloque_archivos_nube_interno" style="margin-bottom: 10px;">`;
                
                c.archives.forEach(archivo => {
                    const nombreArchivo = archivo.file_url.split('/').pop();
                    htmlArchivosViejos += `
                        <div class="archivo-guardado-bd" id="archivo_bd_${archivo.archive_id}" style="background: rgba(255, 255, 255, 0.05); padding: 8px; border-radius: 4px; display: flex; justify-content: space-between; align-items: center; border: 1px solid rgba(255,255,255,0.2); margin-top: 5px;">
                            <span style="color: #aaa; max-width: 70%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                                📁 En la nube: <b>${nombreArchivo}</b>
                            </span>
                            <span style="cursor:pointer; color:#ef4444; font-weight:bold; font-size:13px;" onclick="eliminarArchivoServidorReal(${archivo.archive_id})">✕ Eliminar</span>
                        </div>
                    `;
                });
                
                htmlArchivosViejos += `</div>`;
                contenedorTexto.innerHTML = htmlArchivosViejos;
            }
        } else {
            contenedorTexto.innerHTML = "";
        }
    } catch (error) {
        console.error("Error al traer los archivos:", error);
        contenedorTexto.innerHTML = "";
    }
}

// Función encargada de borrar archivos directamente de la base de datos
async function eliminarArchivoServidorReal(archiveId) {
    if (!confirm("¿Deseas borrar permanentemente este archivo del servidor?")) return;
    
    try {
        const res = await fetch(`${API_URL}/archives/${archiveId}`, {
            method: "DELETE",
            headers: { 
                "Authorization": `Bearer ${TOKEN}`,
                "Accept": "application/json" // Importante: Laravel necesita esto para responder bien
            }
        });

        if (res.ok) {
            alert("Archivo eliminado correctamente.");
            // 🔥 AQUÍ ESTÁ LA CLAVE: El ID debe coincidir exactamente con el que pusiste en el HTML
            const elementoDOM = document.getElementById(`archivo_bd_${archiveId}`);
            if (elementoDOM) {
                elementoDOM.remove();
            } else {
                console.warn("No se encontró el elemento en el DOM con ID:", `archivo_bd_${archiveId}`);
            }
        } else {
            alert("Error al borrar el archivo en el servidor.");
        }
    } catch (e) { 
        console.error("Error de conexión:", e); 
    }
}

// Limpia todo el formulario y variables para regresar a modo "Crear"
function restaurarFormularioOriginal() {
    modoEdicionId = null;
    archivosSeleccionados = []; 
    
    document.querySelector(".columna_creacion h3").innerText = "CREAR CÁPSULA DEL TIEMPO";
    document.getElementById("formulario_capsula").reset();
    
    const btnSubmit = document.querySelector("#formulario_capsula .boton_primario");
    btnSubmit.innerHTML = "＋ Crear Cápsula";
    
    const btnCancelar = document.getElementById("btn_cancelar_edicion");
    if (btnCancelar) btnCancelar.remove();

    const botonesEmocion = document.querySelectorAll(".btn_emocion");
    botonesEmocion.forEach(btn => btn.classList.remove("seleccionada"));
    emocionSeleccionadaId = null;

    const contenedorTexto = document.getElementById("lista_adjuntos_espera");
    if (contenedorTexto) contenedorTexto.innerHTML = "";
    
    const inputOculto = document.getElementById("input_multimedia_oculto");
    if (inputOculto) inputOculto.value = "";
}