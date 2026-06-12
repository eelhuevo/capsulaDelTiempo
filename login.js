const API = "http://127.0.0.1:8000/api";

// Mostrar / ocultar password
const btnPassword = document.getElementById('boton_ver_password');

if (btnPassword) {
    btnPassword.addEventListener('click', function () {
        const inputPassword = document.getElementById('password');

        if (!inputPassword) return;

        if (inputPassword.type === 'password') {
            inputPassword.type = 'text';
            this.textContent = '🙈';
        } else {
            inputPassword.type = 'password';
            this.textContent = '👁️';
        }
    });
}

// LOGIN
const formLogin = document.getElementById('formulario_login');

if (formLogin) {
    formLogin.addEventListener('submit', async function (e) {
        e.preventDefault();

        const datos = {
            email: document.getElementById('email').value,
            password: document.getElementById('password').value
        };

        try {
            const response = await fetch(`${API}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(datos)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Error en login');
            }

            localStorage.setItem('access_token', data.access_token);
            localStorage.setItem('username', data.user.username);

            if (data.user.profile_photo) {
                localStorage.setItem("profile_photo", data.user.profile_photo);
            } else {
                // Si el servidor no envía nada, guarda un string vacío
                localStorage.setItem("profile_photo", "");
            }
            
            window.location.href = "dashboard.html";

        } catch (error) {
            console.error(error);
            alert('Correo o contraseña incorrectos');
        }
    });
}

const btnRegistro = document.getElementById('boton_ir_registro');

if (btnRegistro) {
    btnRegistro.addEventListener('click', function () {
        window.location.href = "sign_up.html";
    });
}