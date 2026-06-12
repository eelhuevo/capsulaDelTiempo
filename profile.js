const API = "http://127.0.0.1:8000/api";
const token = localStorage.getItem("access_token");
const username = new URLSearchParams(window.location.search).get("username");

// Función única de carga
async function cargarPerfil() {
    const params = new URLSearchParams(window.location.search);
    const usernamePerfil = params.get('username');
    const miUsername = localStorage.getItem("username");

    console.log("Comparando:", usernamePerfil, "vs", miUsername);

    const btnEditar = document.getElementById("btn_editar_perfil");

    // FORZAMOS la visibilidad si coinciden
    if (miUsername && usernamePerfil && usernamePerfil === miUsername) {
        if (btnEditar) {
            btnEditar.style.display = "block"; // Aseguramos que sea bloque
            btnEditar.style.visibility = "visible"; // Por si acaso hay un CSS ocultándolo
            console.log("Botón detectado y mostrado.");
        } else {
            console.error("No se encontró el elemento con ID 'btn_editar_perfil' en el HTML.");
        }
    } else {
        console.log("No es tu perfil, el botón se mantiene oculto.");
    }

    // Asegúrate de que esto se ejecute al cargar
    document.addEventListener("DOMContentLoaded", cargarPerfil);

    try {
        const miUsernameLogueado = localStorage.getItem("username");
        const esMiPropioPerfil = (username.toLowerCase() === miUsernameLogueado.toLowerCase());

        const res = await fetch(`${API}/users/profile/${username}`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            }
        });

        if (!res.ok) throw new Error("Error consultando el perfil.");
        const user = await res.json();

        // 1. INYECCIÓN DE DATOS (Lo que faltaba)
        document.getElementById("username").innerText = `@${user.username}`;
        document.getElementById("full_name").innerText = `${user.name} ${user.last_name || ''}`;
        document.getElementById("email").innerText = user.email;
        document.getElementById("phone").innerText = user.phone || "No especificado";
        document.getElementById("gender").innerText = user.gender || "No especificado";

        if (user.profile_photo) {
            document.getElementById("avatar_usuario").style.backgroundImage = `url(${user.profile_photo})`;
        }

        // 2. GESTIÓN DE IDs
        const btnAgregar = document.getElementById("btn-agregar-amigo");
        const btnInvitar = document.getElementById("btn-invitar-capsula");
        
        if (btnAgregar) {
            btnAgregar.setAttribute("data-id", user.user_id);
        }
        window.ID_DEL_USUARIO_VISITADO = user.user_id;

        // 3. LÓGICA DE BOTONES (Reemplaza tu bloque actual en cargarPerfil)

        // Ocultar ambos por defecto para no mostrar cosas viejas
        if (btnAgregar) btnAgregar.style.display = "none";
        if (btnInvitar) btnInvitar.style.display = "none";

        // ELIMINAR botón de eliminar previo si existe para no duplicar
        const btnEliminarExistente = document.getElementById("btn-eliminar-amigo");
        if (btnEliminarExistente) btnEliminarExistente.remove();

        if (!esMiPropioPerfil) {
            if (user.es_amigo) {
                // MOSTRAR: Eliminar Amigo y Invitar Cápsula
                if (btnInvitar) btnInvitar.style.display = "block";
                
                // Creamos el botón con la CLASE que YA TIENE ESTILOS
                const btnEliminar = document.createElement("button");
                btnEliminar.id = "btn-eliminar-amigo";
                btnEliminar.className = "btn_borrar_notif_individual"; // <--- ESTO LE DA LOS ESTILOS
                btnEliminar.innerText = "Eliminar amigo";
                btnEliminar.onclick = () => eliminarAmistad(user.user_id);
                
                // Lo insertamos después del botón de invitar
                btnInvitar.insertAdjacentElement('afterend', btnEliminar);

            } else if (user.solicitud_pendiente) {
                // Botón deshabilitado (Solicitud enviada)
                const btnEstado = document.createElement("button");
                btnEstado.className = "btn_borrar_notif_individual"; // Usa la misma clase para que tenga estilo
                btnEstado.style.backgroundColor = "#888"; // Gris para que se vea deshabilitado
                btnEstado.innerText = "Solicitud enviada";
                btnEstado.disabled = true;
                btnAgregar.insertAdjacentElement('afterend', btnEstado);
            } else {
                // Son desconocidos, mostrar agregar
                btnAgregar.style.display = "block";
            }
        }

        // 4. PINTAR CÁPSULAS
        filtrarCapsulas(user.capsules, esMiPropioPerfil);

    } catch (error) {
        console.error("Error cargando perfil:", error);
    }
}

// Abrir el modal
function abrirModalEdicion() {
    const modal = document.getElementById("modal_edicion");
    if (modal) {
        modal.style.display = "flex";
    }
}

// Cerrar el modal
function ocultarModalEdicion() {
    const modal = document.getElementById("modal_edicion");
    if (modal) {
        modal.style.display = "none";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("form_editar_perfil");
    
    if (form) {
        form.addEventListener("submit", async (e) => {
            e.preventDefault();
            
            try {
                const formData = new FormData();
                const nombre = document.getElementById("edit_name").value;
                const apellido = document.getElementById("edit_last_name").value;
                const telefono = document.getElementById("edit_phone").value;
                
                formData.append("name", nombre);
                formData.append("last_name", apellido);
                formData.append("phone", telefono);
                
                const fotoInput = document.getElementById("input_foto");
                if (fotoInput.files[0]) {
                    formData.append("profile_photo", fotoInput.files[0]);
                }

                const res = await fetch(`${API}/profile/update`, {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${token}` },
                    body: formData
                });

                const data = await res.json(); // Leemos qué nos dice el servidor
                console.log("Respuesta del servidor:", data); // ¡MIRA ESTO EN CONSOLA!

                if (res.ok) {
                    alert("Perfil actualizado correctamente");
                    ocultarModalEdicion();
                    location.reload();
                } else {
                    alert("Error: " + (data.message || "No se pudo actualizar"));
                }
            } catch (e) {
                console.error("Error crítico:", e);
                alert("Error de conexión: revisa la consola.");
            }
        });
    }
});

// Función única de filtrado
function filtrarCapsulas(capsules, esMiPerfil) {
    const pub = document.getElementById("public_capsules");
    const friends = document.getElementById("friends_capsules");
    const priv = document.getElementById("private_capsules");
    pub.innerHTML = friends.innerHTML = priv.innerHTML = "";

    capsules.forEach(c => {
        const div = document.createElement("div");
        const emotionId = parseInt(c.emotion_id, 10);
        const privacyId = parseInt(c.privacy_id, 10);
        
        // REINTEGRAMOS LA LÓGICA DE BLOQUEO
        const estaBloqueada = (c.title === "ENCRIPTADO");

        if (estaBloqueada) {
            div.className = "item_capsula_perfil capsula_privada_bloqueada";
            div.innerHTML = `<h4>🔒 ENCRIPTADO</h4><p>No eres colaborador de esta cápsula.</p>`;
        } else {
            div.className = `item_capsula_perfil capsula-emocion-${emotionId}`;
            div.innerHTML = `<h4>${c.title}</h4><p>${c.description || 'Sin descripción.'}</p>`;
            
            // Re-agregamos el clic solo si no está bloqueada
            div.addEventListener("click", () => {
                if (typeof verDetalleCapsula === "function") verDetalleCapsula(c.capsule_id);
            });
        }

        if (privacyId === 2) pub.appendChild(div);
        else if (privacyId === 3) friends.appendChild(div);
        else priv.appendChild(div);
    });
}

// Lógica del Modal
async function abrirModalInvitacion() {
    const res = await fetch(`${API}/capsules`, { 
        headers: { "Authorization": `Bearer ${token}` }
    });
    const data = await res.json();
    const select = document.getElementById("select-mis-capsulas");
    
    select.innerHTML = '<option value="">-- Selecciona --</option>';
    
    // Solo mostramos cápsulas donde privacy_id == 3 (Amigos)
    data.capsules.filter(c => c.privacy_id === 3).forEach(c => {
        select.innerHTML += `<option value="${c.capsule_id}">${c.title}</option>`;
    });

    if (select.options.length === 1) {
        alert("No tienes cápsulas de tipo 'Amigos' disponibles para invitar.");
        return;
    }
    
    document.getElementById("modal-invitacion").style.display = "block";
}

async function enviarInvitacion() {
    const capsuleSelect = document.getElementById("select-mis-capsulas");
    const capsuleId = capsuleSelect.value;
    
    if (!capsuleId) {
        alert("Por favor, selecciona una cápsula.");
        return;
    }

    try {
        const res = await fetch(`${API}/capsules/members`, {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${localStorage.getItem("access_token")}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                capsule_id: capsuleId,
                user_id: window.ID_DEL_USUARIO_VISITADO,
                role_id: 2, // Rol por defecto
            })
        });

        const data = await res.json();
        if (res.ok) {
            alert("¡Invitación enviada!");
            document.getElementById("modal-invitacion").style.display = "none";
        } else {
            alert(data.message || "Error al enviar invitación.");
        }
    } catch (error) {
        console.error("Error:", error);
    }
}

function cerrarModal() { document.getElementById("modal-invitacion").style.display = "none"; }
function volver() { window.location.href = "dashboard.html"; }

// Vinculación segura
document.addEventListener("DOMContentLoaded", () => {
    cargarPerfil(); // Llamamos a la carga
    
    const btnAgregar = document.getElementById("btn-agregar-amigo");
    if (btnAgregar) {
        btnAgregar.addEventListener("click", () => {
            const idParaAgregar = btnAgregar.getAttribute("data-id");
            if (idParaAgregar) {
                enviarSolicitudAmistad(idParaAgregar);
            }
        });
    }

    document.getElementById("btn-invitar-capsula").addEventListener("click", abrirModalInvitacion);
});

async function enviarSolicitudAmistad(friendId) {
    const btn = event.target; // El botón que disparó el evento
    btn.disabled = true; // Desactivar inmediatamente
    btn.innerText = "Enviando...";

    try {
        const res = await fetch(`${API}/friends/request`, {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ friend_id: friendId })
        });

        if (res.ok) {
            alert("¡Solicitud enviada!");
            btn.style.display = "none";
        } else {
            btn.disabled = false;
            btn.innerText = "Agregar amigo";
        }
    } catch (error) {
        btn.disabled = false;
        btn.innerText = "Agregar amigo";
        console.error("Error:", error);
    }
}

async function eliminarAmistad(friendId) {
    if (!confirm("¿Seguro que quieres eliminar a este amigo?")) return;

    // Referencias a los botones
    const btnEliminar = document.getElementById("btn-eliminar-amigo");
    const btnInvitar = document.getElementById("btn-invitar-capsula");
    const btnAgregar = document.getElementById("btn-agregar-amigo");

    try {
        const res = await fetch(`${API}/friends/remove`, {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ sender_id: friendId }) 
        });

        if (res.ok) {
            alert("Amistad eliminada");
            
            // CAMBIO VISUAL INSTANTÁNEO
            if (btnEliminar) btnEliminar.remove();
            if (btnInvitar) btnInvitar.style.display = "none";
            if (btnAgregar) btnAgregar.style.display = "block"; // Aquí aparece el de agregar
        }
    } catch (error) {
        console.error("Error:", error);
    }
}