import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

// Compila los módulos reales a un directorio temporal sin modificar producción.
const temporal = await mkdtemp(path.resolve('.tests-'));
const archivos = [
  'Shared/http.ts',
  'Features/Auth/services/AuthAPI.ts',
  'Features/Usuarios/Services/UsuariosAPI.ts'
];

for (const archivo of archivos) {
  // Node ejecuta estas pruebas fuera de Vite, por lo que no dispone de import.meta.env.
  const fuente = (await readFile(path.join('src', archivo), 'utf8'))
    .replaceAll('import.meta.env', '({})');

  let js = ts.transpileModule(fuente, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2023,
      module: ts.ModuleKind.ESNext
    }
  }).outputText;

  // Agrega la extensión a las importaciones relativas para que Node encuentre los módulos.
  js = js.replace(/(from\s+["'])(\.[^"']+)(["'])/g, '$1$2.mjs$3');

  const destino = path.join(temporal, archivo.replace(/\.ts$/, '.mjs'));
  await mkdir(path.dirname(destino), { recursive: true });
  await writeFile(destino, js);
}

after(() => rm(temporal, { recursive: true, force: true }));

const { http, obtenerMensaje } = await import(
  pathToFileURL(path.join(temporal, 'Shared/http.mjs'))
);

const { UsuariosAPI } = await import(
  pathToFileURL(path.join(temporal, 'Features/Usuarios/Services/UsuariosAPI.mjs'))
);

const { AuthAPI } = await import(
  pathToFileURL(path.join(temporal, 'Features/Auth/services/AuthAPI.mjs'))
);

const usuario = {
  idUsuario: 10,
  idRol: 1,
  nombre: 'Prueba',
  apellido1: 'Uno',
  apellido2: 'Dos',
  correo: 'prueba@example.com',
  fechaNac: '2000-01-01',
  genero: 'Otro',
  telefono: '88880000',
  direccion: 'Pruebas',
  fechaCreacion: '2026-11-16',
  nombreRol: 'Administrador',
  contrasena: 'NoDebeLlegarALaVista'
};

// Sustituye el transporte de Axios para inspeccionar la solicitud y simular la respuesta.
function responder(data, inspeccionar = () => {}) {
  http.defaults.adapter = async config => {
    inspeccionar(config);

    return {
      data,
      status: 200,
      statusText: 'OK',
      config,
      headers: {}
    };
  };
}

test('lista real mapeada: no conserva contraseñas devueltas por la API', async () => {
  responder({ ok: true, valorRetorno: [usuario] }, c => {
    assert.equal(c.url, '/Usuarios');
    assert.equal(c.method, 'get');
  });

  const lista = await UsuariosAPI.Listar();

  assert.equal(lista.length, 1);
  assert.equal(lista[0].idUsuario, 10);
  assert.equal('contrasena' in lista[0], false);
});

test('consulta por ID utiliza POST y el cuerpo requerido', async () => {
  http.defaults.adapter = async config => {
    if (config.method === 'post') {
      assert.equal(config.url, '/Usuarios/ObtenerUsuarioPorId');
      assert.deepEqual(JSON.parse(config.data), { idUsuario: 10 });
    }

    // El POST devuelve el detalle y el GET devuelve la lista de usuarios activos.
    return {
      data: {
        ok: true,
        valorRetorno: config.method === 'get' ? [usuario] : usuario
      },
      status: 200,
      statusText: 'OK',
      config,
      headers: {}
    };
  };

  assert.equal((await UsuariosAPI.ObtenerPorId(10)).idUsuario, 10);
});

test('crear envía rol numérico y contraseña sin cambiar sus espacios', async () => {
  const nuevo = { ...usuario, contrasena: ' clave con espacios ' };
  delete nuevo.idUsuario;

  responder({ ok: true, mensaje: 'Creado', valorRetorno: null }, c => {
    assert.equal(c.method, 'post');

    const d = JSON.parse(c.data);
    assert.equal(typeof d.idRol, 'number');
    assert.equal(d.contrasena, nuevo.contrasena);
  });

  assert.equal(await UsuariosAPI.Crear(nuevo), 'Creado');
});

test('actualizar envía ID, campos y contraseña con PUT', async () => {
  responder({ ok: true, mensaje: 'Actualizado' }, c => {
    assert.equal(c.method, 'put');

    const d = JSON.parse(c.data);
    assert.equal(d.idUsuario, 10);
    assert.equal(d.contrasena, usuario.contrasena);
  });

  assert.equal(await UsuariosAPI.Actualizar(10, usuario), 'Actualizado');
});

test('eliminar envía el ID en cuerpo DELETE, no en la URL', async () => {
  responder({ ok: true, mensaje: 'Eliminado' }, c => {
    assert.equal(c.url, '/usuarios');
    assert.equal(c.method, 'delete');
    assert.deepEqual(JSON.parse(c.data), { IdUsuario: 10 });
  });

  assert.equal(await UsuariosAPI.Eliminar(10), 'Eliminado');
});

test('HTTP 200 con ok false conserva el mensaje de la API', async () => {
  // HTTP 200 confirma que hubo respuesta. El campo ok indica si la operación tuvo éxito.
  responder({ ok: false, mensaje: 'Rol no existe' });

  await assert.rejects(UsuariosAPI.Crear(usuario), /Rol no existe/);
  await assert.rejects(UsuariosAPI.Actualizar(10, usuario), /Rol no existe/);
  await assert.rejects(UsuariosAPI.Eliminar(10), /Rol no existe/);
  await assert.rejects(UsuariosAPI.Listar(), /Rol no existe/);
  await assert.rejects(UsuariosAPI.ObtenerPorId(10), /Rol no existe/);
});

test('HTML, listas inválidas y detalles incorrectos no se aceptan como éxito', async () => {
  responder('<html>Error</html>');
  await assert.rejects(UsuariosAPI.Listar(), /respuesta inesperada/);

  responder({ ok: true, valorRetorno: {} });
  await assert.rejects(UsuariosAPI.Listar(), /lista/);

  responder({ ok: true, valorRetorno: null });
  await assert.rejects(UsuariosAPI.ObtenerPorId(10), /No se encontró/);

  responder({ ok: true, valorRetorno: { ...usuario, idUsuario: 11 } });
  await assert.rejects(UsuariosAPI.ObtenerPorId(10), /distinto al solicitado/);
});

test('login válido solo devuelve datos de sesión, sin contraseña', async () => {
  http.defaults.adapter = async config => {
    if (config.method === 'post') {
      assert.equal(config.url, '/InicioSesion');
      assert.deepEqual(JSON.parse(config.data), {
        Correo: 'prueba@example.com',
        Contrasena: 'clave'
      });
    }

    // Tras validar las credenciales, el servicio consulta la lista de usuarios activos.
    return {
      data: {
        ok: true,
        valorRetorno: config.method === 'get'
          ? [usuario]
          : { ...usuario, nombreCompleto: 'Prueba Uno' }
      },
      status: 200,
      statusText: 'OK',
      config,
      headers: {}
    };
  };

  assert.deepEqual(await AuthAPI.IniciarSesion('prueba@example.com', 'clave'), {
    idUsuario: 10,
    correo: usuario.correo,
    nombreCompleto: 'Prueba Uno'
  });
});

test('login rechaza credenciales incorrectas y respuestas incompletas', async () => {
  responder({ ok: false, mensaje: 'Credenciales incorrectas' });
  await assert.rejects(
    AuthAPI.IniciarSesion('x', 'x'),
    /Credenciales incorrectas/
  );

  responder({ ok: true, valorRetorno: { idUsuario: 0 } });
  await assert.rejects(AuthAPI.IniciarSesion('x', 'x'), /datos del usuario/);
});

test('errores de conexión, timeout y HTTP tienen mensajes útiles', () => {
  assert.match(obtenerMensaje({ isAxiosError: true }), /contactar con la API/);

  assert.match(
    obtenerMensaje({ isAxiosError: true, code: 'ECONNABORTED' }),
    /tardó demasiado/
  );

  assert.match(
    obtenerMensaje({ isAxiosError: true, response: { status: 503, data: {} } }),
    /503/
  );

  assert.equal(
    obtenerMensaje({
      isAxiosError: true,
      response: { status: 400, data: { mensaje: 'Campo requerido' } }
    }),
    'Campo requerido'
  );
});

test('frontend rechaza login y consulta de usuarios ausentes de la lista activa', async () => {
  // El POST devuelve al usuario, pero el GET confirma que no figura en la lista activa.
  http.defaults.adapter = async config => ({
    data: {
      ok: true,
      valorRetorno: config.method === 'get' ? [] : usuario
    },
    status: 200,
    statusText: 'OK',
    config,
    headers: {}
  });

  await assert.rejects(
    AuthAPI.IniciarSesion('prueba@example.com', 'clave'),
    /inactiva/
  );

  await assert.rejects(UsuariosAPI.ObtenerPorId(10), /no está activo/);
});
