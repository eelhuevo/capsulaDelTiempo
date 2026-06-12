const API_URL = "http://127.0.0.1:8000/api";
let todasLasNotificaciones = [];

document.addEventListener("DOMContentLoaded", () => {
    cargarBandejaNotificaciones();
    configurarPestanas();
    document.getElementById("btn_marcar_todas_leidas").addEventListener("click", marcarTodasComoLeidas);
});

async function cargarBandejaNotificaciones() {
    const token = localStorage.getItem("access_token");
    const contenedor = document.getElementById("lista_notificaciones_completa");
    
    try {
        const res = await fetch(`${API_URL}/notifications`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        
        if (!res.ok) throw new Error("Error en la API");
        
        todasLasNotificaciones = await res.json();
        renderizarLista("todas");
    } catch (e) {
        contenedor.innerHTML = "<p class='msg_vacio'>Error cargando notificaciones.</p>";
    }
}

function renderizarLista(filtro) {
    const contenedor = document.getElementById("lista_notificaciones_completa");
    contenedor.innerHTML = "";

    let datos = todasLasNotificaciones;
    if (filtro === "capsulas") datos = todasLasNotificaciones.filter(n => n.message.toLowerCase().includes("cápsula") || n.message.toLowerCase().includes("invit"));
    if (filtro === "social") datos = todasLasNotificaciones.filter(n => n.message.toLowerCase().includes("amigo") || n.message.toLowerCase().includes("predic"));

    if (datos.length === 0) {
        contenedor.innerHTML = "<p class='msg_vacio'>Bandeja vacía.</p>";
        return;
    }

    datos.forEach(n => {
        const div = document.createElement("div");
        div.className = `tarjeta_notificacion_completa ${n.notif_status_id === 1 ? 'leida' : ''}`;
        
        let botonesHTML = "";
        
        // DEPURACIÓN: Esto nos dirá qué está pasando realmente
        console.log("ID:", n.notification_id, "| Mensaje:", n.message, "| SenderID:", n.sender_id, "| CapsuleID:", n.capsule_id);

        const msg = n.message.toLowerCase();
        
        // REGLA NUEVA: Solo botones si dice solicitud PERO NO dice aceptado ni rechazado
        const esSolicitudPendiente = msg.includes("solicitud de amistad") && 
                                     !msg.includes("aceptado") && 
                                     !msg.includes("rechazado");

        if (n.sender_id && esSolicitudPendiente) {
            botonesHTML = `
                <div class="botones_accion" style="display: flex; gap: 10px; margin-top: 5px;">
                    <button class="btn_borrar_notif_individual" onclick="responderSolicitud(${n.sender_id}, 'accepted', ${n.notification_id}, event, 'friend_request')">Aceptar</button>
                    <button class="btn_borrar_notif_individual" onclick="responderSolicitud(${n.sender_id}, 'ignored', ${n.notification_id}, event, 'friend_request')">Ignorar</button>
                </div>`;
        } 
        else if (n.capsule_id && msg.includes("invitado a colaborar")) {
            botonesHTML = `
                <div class="botones_accion" style="display: flex; gap: 10px; margin-top: 5px;">
                    <button class="btn_borrar_notif_individual" onclick="responderSolicitud(null, 'accepted', ${n.notification_id}, event, 'capsule_invite', ${n.capsule_id})">Aceptar</button>
                    <button class="btn_borrar_notif_individual" onclick="responderSolicitud(null, 'ignored', ${n.notification_id}, event, 'capsule_invite', ${n.capsule_id})">Rechazar</button>
                </div>`;
        }

        div.innerHTML = `
            <div class="notif_cuerpo_izquierdo">
                <div class="notif_icono_tipo">🔔</div>
                <div class="notif_detalles_texto">
                    <p>${n.message}</p>
                    ${botonesHTML}
                </div>
            </div>
            <button class="btn_borrar_notif_individual" onclick="eliminar(${n.notification_id})">🗑</button>
        `;
        
        contenedor.appendChild(div);
    });
}

/* async function responderSolicitud(senderId, accion, notificationId, event) {
    console.log("Datos recibidos:", { senderId, accion, notificationId });

    if (!senderId) {
        console.error("Error: senderId es null o undefined. Revisa la base de datos o el bucle de notificaciones.");
        return;
    }
    // 1. Obtener los elementos del botón que se hizo clic
    const btnContainer = event.target.closest('.botones_accion');
    const botones = btnContainer.querySelectorAll('button');
    
    // 2. Desactivar botones inmediatamente para evitar clics múltiples
    botones.forEach(b => b.disabled = true);
    btnContainer.style.opacity = "0.5"; // Indicador visual de "procesando"

    const token = localStorage.getItem("access_token");
    const endpoint = accion === 'accepted' ? '/friends/accept' : '/friends/remove';

    try {
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ sender_id: senderId })
        });

        if (res.ok) {
            // 3. SI EL SERVIDOR RESPONDE OK, eliminamos la tarjeta del DOM
            const tarjeta = event.target.closest('.tarjeta_notificacion_completa');
            if (tarjeta) {
                tarjeta.remove(); 
            }
            alert(accion === 'accepted' ? "¡Solicitud aceptada!" : "Solicitud ignorada.");
        } else {
            // Si hubo error, reactivamos botones
            botones.forEach(b => b.disabled = false);
            btnContainer.style.opacity = "1";
            alert("Hubo un error al procesar.");
        }
    } catch (error) {
        console.error("Error:", error);
        botones.forEach(b => b.disabled = false);
        btnContainer.style.opacity = "1";
    }
} */

async function responderSolicitud(senderId, accion, notificationId, event, tipo = 'friend_request', capsuleId = null) {
    console.log("Procesando:", { senderId, accion, tipo, capsuleId });

    // 1. Desactivar botones para evitar clics múltiples
    const btnContainer = event.target.closest('.botones_accion');
    const botones = btnContainer.querySelectorAll('button');
    botones.forEach(b => b.disabled = true);
    btnContainer.style.opacity = "0.5";

    const token = localStorage.getItem("access_token");

    // 2. Definir endpoints exactos basándonos en tus rutas de api.php
    let endpoint = '';
    let bodyData = {};

    if (tipo === 'capsule_invite') {
        endpoint = '/capsules/accept-invite'; // Ajusta si tu ruta tiene algún prefijo extra
        bodyData = { capsule_id: capsuleId };
    } else {
        // Estas rutas coinciden con las que me pasaste
        endpoint = accion === 'accepted' ? '/friends/accept' : '/friends/remove';
        bodyData = { sender_id: senderId };
    }

    try {
        // Asegúrate de que API_URL sea simplemente 'http://127.0.0.1:8000/api'
        const res = await fetch(`${API_URL}${endpoint}`, {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(bodyData)
        });

        if (res.ok) {
            console.log("¡Respuesta del servidor exitosa!");
            
            // Vamos a buscar el elemento padre más cercano, pero vamos a imprimirlo en consola
            const tarjeta = event.target.closest('.tarjeta_notificacion_completa');
            
            console.log("Tarjeta encontrada:", tarjeta); // Si esto sale null, ahí está el problema

            if (tarjeta) {
                tarjeta.remove();
                console.log("Tarjeta eliminada correctamente.");
            } else {
                alert("La petición funcionó, pero no encontré el div de la notificación para borrarlo.");
            }
            
            alert(accion === 'accepted' ? "¡Solicitud aceptada!" : "Acción realizada.");
        }
    } catch (error) {
        console.error("Error catch:", error);
        botones.forEach(b => b.disabled = false);
        btnContainer.style.opacity = "1";
        alert("Hubo un error: " + error.message);
    }
}

async function marcarLeida(id) {
    const token = localStorage.getItem("access_token");
    await fetch(`${API_URL}/notifications/${id}/read`, {
        method: "PATCH",
        headers: { "Authorization": `Bearer ${token}` }
    });
    cargarBandejaNotificaciones();
}

async function eliminar(id) {
    const token = localStorage.getItem("access_token");
    await fetch(`${API_URL}/notifications/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${token}` }
    });
    cargarBandejaNotificaciones();
}

function configurarPestanas() {
    document.querySelectorAll(".tab_notif").forEach(tab => {
        tab.addEventListener("click", (e) => {
            document.querySelectorAll(".tab_notif").forEach(t => t.classList.remove("activa"));
            e.target.classList.add("activa");
            renderizarLista(e.target.dataset.filtro);
        });
    });
}

async function marcarTodasComoLeidas() {
    const token = localStorage.getItem("access_token");
    await fetch(`${API_URL}/notifications/read-all`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` }
    });
    cargarBandejaNotificaciones();
}