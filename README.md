# FrontEnd-UISIL — Proyecto 2

Aplicación React + TypeScript + Vite que consume la API.UISIL publicada en Somee. Conserva la estructura por funcionalidades del proyecto original y su diseño UISIL con Bootstrap.

## Enlaces y acceso de prueba

- Aplicación: 

- API: https://proyectoapiservicios.somee.com/

- URL base de servicios: https://proyectoapiservicios.somee.com/api

- Correo: renlopez@example.com
- contraseña: abcd1234

- #"correo": "NelsonCastillo.prueba@example.com"
- #"contrasena": "manzana123"


La cuentas contienen datos ficticios y se crearon para evaluar este proyecto. Usar otro registro ficticio para probar edición y eliminación.

## Instalación local

Requiere Node.js 22.12 o posterior (recomendado Node.js 24) y npm.

```bash
npm ci
```

Opcional: copiar `.env.example` a `.env` y ajustar `VITE_API_URL`. El valor predeterminado ya apunta a la API publicada por HTTPS e incluye `/api`.

```bash
npm run dev
```

Abrir la dirección que muestre Vite. En Windows, para copiar la configuración:

```powershell
Copy-Item .env.example .env
```

Compilación de producción y vista local:

```bash
npm run build
npm run preview
```

Las variables `VITE_*` quedan incluidas en la compilación: nunca colocar contraseñas de SQL ni secretos del servidor en ellas. Después de cambiar la URL hay que volver a compilar. No hace falta instalar SQL Server para ejecutar este frontend: todas las operaciones usan la API en línea.

## Funciones y contrato de API

| Función | Método | Ruta | Cuerpo principal |
| --- | --- | --- | --- |
| Validar credenciales | POST | `/api/InicioSesion` | `Correo`, `Contrasena` |
| Listar | GET | `/api/Usuarios` | Sin cuerpo |
| Consultar por ID | POST | `/api/Usuarios/ObtenerUsuarioPorId` | `idUsuario` |
| Crear | POST | `/api/Usuarios` | Datos del formulario |
| Actualizar | PUT | `/api/Usuarios` | Datos del formulario + `idUsuario` |
| Eliminar | DELETE | `/api/Usuarios` | `idUsuario` en el cuerpo JSON |

La API utiliza el sobre `{ ok, mensaje, valorRetorno }`. El frontend comprueba `ok` incluso si el HTTP es 200, muestra el mensaje de la API y trata errores HTTP, errores de red, timeout y respuestas inesperadas.

El formulario incluye nombre, ambos apellidos, correo, contraseña, fecha de nacimiento, género, teléfono, identificador del rol y dirección. Valida campos obligatorios sin aceptar solo espacios, formato de correo, límites de longitud, fecha no futura y rol entero positivo. `idRol` se envía como número. Los roles mostrados como ayuda proceden de la lista de la API; no existe un endpoint de roles en los controladores entregados. El rol 1 (Administrador) fue verificado en el servidor.

Al editar se solicitan todos los datos, incluida la contraseña que tendrá la cuenta: la API actual requiere ese parámetro. No se recupera ni se muestra una contraseña existente; tampoco se alteran los espacios de una contraseña escrita.

Cada escritura exitosa vuelve a consultar la lista a la API. Si la escritura fue aceptada pero falla la consulta posterior, se mantiene el mensaje de éxito junto al error de actualización de lista. Las escrituras no se reintentan automáticamente para evitar duplicaciones.

## Navegación

1. Iniciar sesión con las credenciales de prueba.
2. Entrar en **Usuarios** desde el menú o desde **Gestionar usuarios** en el inicio.
3. Consultar el listado, buscar un ID o seleccionar **Ver**.
4. Usar **Nuevo usuario** para agregar un registro ficticio.
5. Seleccionar **Editar**; completar la contraseña requerida y guardar.
6. Seleccionar **Eliminar**. **Cancelar** cierra el diálogo sin enviar DELETE; **Confirmar eliminación** realiza la operación.
7. Cerrar sesión. La recarga de la misma pestaña conserva los datos mínimos de sesión en `sessionStorage`, sin guardar contraseña.


## Estructura

- `src/Shared/http.ts`: cliente Axios, URL y tratamiento compartido de respuestas.
- `src/Features/Auth`: servicio de credenciales, sesión y formulario de ingreso.
- `src/Features/Usuarios/Services`: contrato y solicitudes a la API.
- `src/Features/Usuarios/Hooks`: carga y escrituras con estados de operación.
- `src/Features/Usuarios/Components`: formulario reutilizado al crear y editar.
- `src/Features/Usuarios/Pages`: búsqueda, ficha, listado y confirmación de eliminación.
- `src/Features/Dashboard`: panel, perfil y navegación.
- `tests/contratos.test.mjs`: pruebas del código real de servicios con transporte controlado.
- `VERIFICACION.md`: resultados y límites de la comprobación.

## Pruebas del código

```bash
npm test
npm run build
```
- Desarrollo API RESTful. El contrato se confirmó con los controladores y DTO, y con solicitudes reales al servidor.
- El servidor respondió por HTTPS y aceptó una preflight CORS para PUT con contenido JSON desde otro origen.
- `npm test`: 11 pruebas de contrato superadas, 0 fallidas.
- `npm run build`: TypeScript y compilación Vite completados sin errores.
- Login real con credenciales incorrectas: rechazado por la API.
- Cuenta de demostración creada y login real correcto.
- Registro ficticio adicional creado, encontrado en la lista y consultado por ID.
- Actualización real de nombre y teléfono aceptada; una consulta posterior confirmó ambos valores guardados.
- Login real del registro de prueba antes de eliminarlo: correcto.
- DELETE real del registro de prueba: aceptado. Una consulta nueva de la lista confirmó su ausencia.
- Las lecturas posteriores comprueban persistencia a través de la API. No hubo acceso SQL directo a la base de datos de Somee.
- No se editaron ni eliminaron los dos registros preexistentes. La cuenta demo permanece; los dos registros temporales quedaron inactivos por eliminación lógica.

Las pruebas de contrato no modifican la base de datos. Comprueban los métodos y cuerpos HTTP, respuestas de error, datos incompletos y exclusión de cuentas inactivas. No equivalen por sí solas a una evaluación en un navegador de la aplicación publicada.

## Comportamiento observado en la API publicada

La eliminación es lógica. Se comprobó que el registro desaparece de `GET /api/Usuarios`; sin embargo, la API en línea aún devuelve sus datos por ID y acepta sus credenciales. Para mantener la interfaz coherente con la lista activa, el frontend coteja el ID con un GET actualizado de usuarios después del login y de la consulta por ID; rechaza una cuenta ausente. Estas consultas adicionales también se hacen a la API publicada.

Este control del frontend no corrige el servidor ni protege sus endpoints. La API entregada no emite tokens ni exige autenticación en los endpoints de usuarios. Para corregir el servidor se debe revisar el filtro de registros activos en `spIniciarSesion` y `ObtenerInformacionUsuariosPorId`, con las definiciones reales de esos procedimientos. No se modificaron procedimientos, credenciales SQL ni el despliegue de Somee.

## Publicación en otro alojamiento

Ejecutar `npm ci` y `npm run build`, y publicar el contenido de `dist`. El proyecto utiliza `HashRouter`, por lo que las rutas de la aplicación no requieren reglas de reescritura del servidor. La API debe permitir el origen del frontend mediante CORS y ser accesible por HTTPS. `.openai/hosting.json` corresponde únicamente al alojamiento usado para esta entrega y no se necesita para otro proveedor.

## Recorrido breve para evaluar la URL pública

1. Ingresar con los datos de prueba y la contraseña indicada en README.
2. Abrir Usuarios y comprobar que se carga la lista desde Somee.
3. Consultar el ID de la cuenta de demostración y un ID inexistente; verificar el detalle y el mensaje de error.
4. Crear un registro ficticio con un correo distinto y rol 1. Confirmar el éxito y que aparece en la lista.
5. Recargar la página y volver a consultar ese ID para confirmar persistencia.
6. Editar el registro; ingresar la contraseña de esa cuenta, cambiar un dato y guardar. Consultarlo otra vez.
7. Abrir Eliminar y pulsar Cancelar; verificar que el registro permanece.
8. Volver a abrir Eliminar, confirmar y comprobar que ya no aparece en la lista. La API utiliza eliminación lógica.
9. Cerrar sesión. Intentar entrar con la cuenta eliminada; el frontend debe rechazarla por ausencia en la lista activa.
10. Probar los campos vacíos, un correo inválido, una fecha futura y rol 0: el formulario no debe enviar la operación.
11. Con la conexión interrumpida, intentar consultar y comprobar el mensaje de conexión. Antes de repetir una escritura cuyo resultado quedó desconocido, consultar la lista.