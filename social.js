const API_URL = "http://127.0.0.1:8000/api";
const TOKEN = localStorage.getItem("access_token");

async function cargarAmigos() {
    const contenedor = document.getElementById("lista_amigos");
    
    try {
        const res = await fetch(`${API_URL}/friends`, {
            headers: { "Authorization": `Bearer ${TOKEN}` }
        });

        const respuesta = await res.json();
        
        // Si el servidor devuelve un objeto, buscamos si tiene alguna propiedad que sea array
        // Si no, convertimos el objeto en array si es posible
        const amigos = Array.isArray(respuesta) ? respuesta : Object.values(respuesta);

        contenedor.innerHTML = "";

        if (amigos.length === 0) {
            contenedor.innerHTML = "<p class='msg_vacio'>No tienes amigos agregados.</p>";
            return;
        }

        amigos.forEach(amigo => {
            // Verifica que el amigo exista
            if (!amigo) return; 
            
            const card = document.createElement("div");
            card.className = "tarjeta_amigo";
            card.innerHTML = `
                <div class="info_amigo" onclick="window.location.href='profile.html?username=${amigo.username}'">
                    <img src="${amigo.profile_photo || 'default-avatar.png'}" alt="Foto">
                    <h3>${amigo.name || 'Sin nombre'}</h3>
                    <p>@${amigo.username}</p>
                </div>
                <button class="btn_eliminar" onclick="eliminarAmigo(${amigo.user_id}, event)">Eliminar</button>
            `;
            contenedor.appendChild(card);
        });
    } catch (e) {
        console.error("Error:", e);
    }
}

async function eliminarAmigo(friendId, event) {
    event.stopPropagation(); // Evita que se abra el perfil al hacer clic en eliminar
    if (!confirm("¿Seguro que quieres eliminar a este amigo?")) return;

    try {
        const res = await fetch(`${API_URL}/friends/remove`, {
            method: "POST",
            headers: { 
                "Authorization": `Bearer ${TOKEN}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ sender_id: friendId })
        });

        if (res.ok) {
            cargarAmigos(); 
        } else {
            alert("No se pudo eliminar.");
        }
    } catch (e) { console.error(e); }
}

document.addEventListener("DOMContentLoaded", cargarAmigos);