document.getElementById('formulario_registro').addEventListener('submit', async function (e) {
    e.preventDefault();

    // 1. Obtener valores y limpiar espacios
    const nombre = document.getElementById("name").value.trim();
    const apellido = document.getElementById("last_name").value.trim();
    const username = document.getElementById("username").value.trim();
    const correo = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const password_confirmation = document.getElementById("password_confirmation").value;
    const telefono = document.getElementById("phone").value.trim();
    const generoSeleccionado = document.querySelector('input[name="gender"]:checked');

    // 2. VALIDACIONES DE SEGURIDAD
    if (!/^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/.test(nombre)) {
        alert("El nombre solo puede contener letras.");
        return;
    }

    if (apellido !== "" && !/^[A-Za-zÁÉÍÓÚáéíóúÑñ\s]+$/.test(apellido)) {
        alert("El apellido solo puede contener letras.");
        return;
    }

    if (!/^[a-zA-Z0-9_]{4,}$/.test(username)) {
        alert("El usuario debe tener al menos 4 caracteres y no contener espacios.");
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        alert("Ingrese un correo electrónico válido.");
        return;
    }

    if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
        alert("La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula y un número.");
        return;
    }

    if (password !== password_confirmation) {
        alert("Las contraseñas no coinciden.");
        return;
    }

    if (!/^[0-9]{8}$/.test(telefono)) {
        alert("El celular debe tener exactamente 8 dígitos.");
        return;
    }

    if (!generoSeleccionado) {
        alert('Por favor, selecciona un género.');
        return;
    }

    // 3. PREPARAR OBJETO SI TODAS LAS VALIDACIONES PASAN
    const datos_formulario = {
        username: username,
        name: nombre,
        last_name: apellido,
        email: correo,
        password: password,
        password_confirmation: password_confirmation,
        phone: telefono,
        gender: generoSeleccionado.value
    };

    // 4. PETICIÓN A LA API
    try {
        const response = await fetch('http://127.0.0.1:8000/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(datos_formulario)
        });

        const data = await response.json();

        if (!response.ok) {
            if (data.errors) {
                const primerError = Object.values(data.errors)[0][0];
                alert('Error de validación: ' + primerError);
            } else {
                alert('Error al registrar: ' + (data.message || 'Datos inválidos'));
            }
            return;
        }

        alert(data.message || '¡Usuario registrado correctamente!');
        localStorage.setItem('access_token', data.access_token);
        window.location.href = 'index.html';

    } catch (error) {
        console.error('Error en la conexión:', error);
        alert('Error de red. Verifica que Laravel esté corriendo en 8000.');
    }
});

document.getElementById('boton_volver').addEventListener('click', function () {
    window.location.href = 'index.html';
});