"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import {
  UserPlus,
  Users,
  ShieldCheck,
  WalletCards,
  LoaderCircle,
  CheckCircle2,
  XCircle,
  KeyRound,
  X,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import ProteccionRuta from "../../components/ProteccionRuta";

type Usuario = {
  id: number;
  nombre: string;
  usuario: string;
  rol: string;
  activo: boolean;
  creadoEn: string;
};

/*
 * PÁGINA PROTEGIDA
 *
 * SOLO ADMIN
 */
export default function ConfiguracionPage() {
  return (
    <ProteccionRuta
      roles={["ADMIN"]}
    >
      <ConfiguracionContenido />
    </ProteccionRuta>
  );
}

/*
 * CONTENIDO DE CONFIGURACIÓN
 *
 * Este componente solamente se monta
 * cuando ProteccionRuta confirma que
 * el usuario es ADMIN.
 */
function ConfiguracionContenido() {
  const [
    usuarios,
    setUsuarios,
  ] = useState<Usuario[]>([]);

  const [
    cargando,
    setCargando,
  ] = useState(true);

  const [
    creando,
    setCreando,
  ] = useState(false);

  const [
    mostrarFormulario,
    setMostrarFormulario,
  ] = useState(false);

  const [
    usuarioPassword,
    setUsuarioPassword,
  ] = useState<Usuario | null>(
    null
  );

  const [
    cambiandoPassword,
    setCambiandoPassword,
  ] = useState(false);

  useEffect(() => {
    cargarUsuarios();
  }, []);

  /*
   * CARGAR USUARIOS
   */
  async function cargarUsuarios() {
    try {
      setCargando(true);

      const respuesta =
        await fetch(
          "/api/usuarios",
          {
            cache: "no-store",
          }
        );

      const datos =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          datos.error ||
            "No se pudieron cargar los usuarios"
        );
      }

      setUsuarios(datos);
    } catch (error) {
      console.error(
        "ERROR CARGANDO USUARIOS:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "No se pudieron cargar los usuarios."
      );
    } finally {
      setCargando(false);
    }
  }

  /*
   * CREAR USUARIO
   */
  async function crearUsuario(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    try {
      setCreando(true);

      const formulario =
        event.currentTarget;

      const formData =
        new FormData(
          formulario
        );

      const datos =
        Object.fromEntries(
          formData.entries()
        );

      const respuesta =
        await fetch(
          "/api/usuarios",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify(
              datos
            ),
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.error ||
            "No se pudo crear el usuario"
        );
      }

      alert(
        "Usuario creado correctamente."
      );

      formulario.reset();

      setMostrarFormulario(
        false
      );

      await cargarUsuarios();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo crear el usuario"
      );
    } finally {
      setCreando(false);
    }
  }

  /*
   * ACTIVAR / DESACTIVAR
   */
  async function cambiarEstado(
    usuario: Usuario
  ) {
    const accion =
      usuario.activo
        ? "desactivar"
        : "activar";

    const confirmar =
      window.confirm(
        `¿Deseas ${accion} a ${usuario.nombre}?`
      );

    if (!confirmar) {
      return;
    }

    try {
      const respuesta =
        await fetch(
          `/api/usuarios/${usuario.id}`,
          {
            method: "PUT",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              activo:
                !usuario.activo,
            }),
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.error ||
            "No se pudo actualizar el usuario"
        );
      }

      await cargarUsuarios();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el usuario"
      );
    }
  }

  /*
   * CAMBIAR CONTRASEÑA
   */
  async function cambiarPassword(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!usuarioPassword) {
      return;
    }

    try {
      setCambiandoPassword(
        true
      );

      const formulario =
        event.currentTarget;

      const formData =
        new FormData(
          formulario
        );

      const password =
        String(
          formData.get(
            "password"
          ) || ""
        );

      const confirmarPassword =
        String(
          formData.get(
            "confirmarPassword"
          ) || ""
        );

      if (
        password.length < 8
      ) {
        throw new Error(
          "La contraseña debe tener al menos 8 caracteres"
        );
      }

      if (
        password !==
        confirmarPassword
      ) {
        throw new Error(
          "Las contraseñas no coinciden"
        );
      }

      const respuesta =
        await fetch(
          `/api/usuarios/${usuarioPassword.id}`,
          {
            method: "PUT",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              password,
            }),
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.error ||
            "No se pudo cambiar la contraseña"
        );
      }

      alert(
        "Contraseña actualizada correctamente."
      );

      formulario.reset();

      setUsuarioPassword(
        null
      );
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo cambiar la contraseña"
      );
    } finally {
      setCambiandoPassword(
        false
      );
    }
  }

  /*
   * ESTADÍSTICAS
   */
  const administradores =
    usuarios.filter(
      (usuario) =>
        usuario.rol ===
        "ADMIN"
    ).length;

  const cobradores =
    usuarios.filter(
      (usuario) =>
        usuario.rol ===
        "COBRADOR"
    ).length;

  const usuariosActivos =
    usuarios.filter(
      (usuario) =>
        usuario.activo
    ).length;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar />

        <section className="min-w-0 flex-1">
          <Header
            titulo="Configuración"
            descripcion="Usuarios y permisos de SANET"
          />

          <div className="p-5 lg:p-8">
            {/* ENCABEZADO */}
            <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-2xl font-black">
                  Usuarios del sistema
                </h2>

                <p className="mt-1 text-slate-500">
                  Administra quién puede
                  acceder a SANET y los
                  permisos de cada
                  usuario.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setMostrarFormulario(
                    true
                  )
                }
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                <UserPlus
                  size={19}
                />

                Nuevo usuario
              </button>
            </div>

            {/* ESTADÍSTICAS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Tarjeta
                titulo="Usuarios"
                valor={String(
                  usuarios.length
                )}
                detalle="Registrados"
                icono={
                  <Users
                    size={22}
                  />
                }
                estilo="bg-blue-50 text-blue-600"
              />

              <Tarjeta
                titulo="Activos"
                valor={String(
                  usuariosActivos
                )}
                detalle="Con acceso"
                icono={
                  <CheckCircle2
                    size={22}
                  />
                }
                estilo="bg-green-50 text-green-600"
              />

              <Tarjeta
                titulo="Administradores"
                valor={String(
                  administradores
                )}
                detalle="Acceso total"
                icono={
                  <ShieldCheck
                    size={22}
                  />
                }
                estilo="bg-purple-50 text-purple-600"
              />

              <Tarjeta
                titulo="Cobradores"
                valor={String(
                  cobradores
                )}
                detalle="Acceso operativo"
                icono={
                  <WalletCards
                    size={22}
                  />
                }
                estilo="bg-orange-50 text-orange-600"
              />
            </div>

            {/* PERMISOS */}
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-purple-200 bg-purple-50 p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-purple-600">
                    <ShieldCheck
                      size={21}
                    />
                  </div>

                  <div>
                    <p className="font-black">
                      Administrador
                    </p>

                    <p className="mt-1 text-sm leading-6 text-purple-700">
                      Acceso total a
                      Dashboard, Clientes,
                      Planes, Cobranza,
                      Pagos, Recibos,
                      Inventario y
                      Configuración.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-green-200 bg-green-50 p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-green-600">
                    <WalletCards
                      size={21}
                    />
                  </div>

                  <div>
                    <p className="font-black">
                      Cobrador
                    </p>

                    <p className="mt-1 text-sm leading-6 text-green-700">
                      Acceso a Dashboard,
                      Clientes, Cobranza,
                      Pagos y Recibos. No
                      puede administrar
                      usuarios ni planes.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* TABLA */}
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 p-5">
                <h3 className="font-black">
                  Personal con acceso
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {usuarios.length}{" "}
                  usuarios registrados
                </p>
              </div>

              {cargando ? (
                <div className="flex items-center justify-center gap-3 py-20">
                  <LoaderCircle
                    size={24}
                    className="animate-spin text-blue-600"
                  />

                  <span className="font-semibold text-slate-500">
                    Cargando usuarios...
                  </span>
                </div>
              ) : usuarios.length ===
                0 ? (
                <div className="px-6 py-16 text-center">
                  <Users
                    size={42}
                    className="mx-auto text-slate-300"
                  />

                  <p className="mt-4 font-bold">
                    No hay usuarios
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-6 py-4">
                          Usuario
                        </th>

                        <th className="px-6 py-4">
                          Rol
                        </th>

                        <th className="px-6 py-4">
                          Estado
                        </th>

                        <th className="px-6 py-4">
                          Creado
                        </th>

                        <th className="px-6 py-4">
                          Acciones
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {usuarios.map(
                        (usuario) => (
                          <tr
                            key={
                              usuario.id
                            }
                            className="transition hover:bg-slate-50"
                          >
                            {/* USUARIO */}
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 font-black text-blue-700">
                                  {usuario.nombre
                                    .charAt(
                                      0
                                    )
                                    .toUpperCase()}
                                </div>

                                <div className="min-w-0">
                                  <p className="font-bold">
                                    {
                                      usuario.nombre
                                    }
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    @
                                    {
                                      usuario.usuario
                                    }
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* ROL */}
                            <td className="px-6 py-4">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${
                                  usuario.rol ===
                                  "ADMIN"
                                    ? "bg-purple-50 text-purple-700"
                                    : "bg-green-50 text-green-700"
                                }`}
                              >
                                {usuario.rol ===
                                "ADMIN"
                                  ? "Administrador"
                                  : "Cobrador"}
                              </span>
                            </td>

                            {/* ESTADO */}
                            <td className="px-6 py-4">
                              {usuario.activo ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                                  <CheckCircle2
                                    size={
                                      14
                                    }
                                  />

                                  Activo
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
                                  <XCircle
                                    size={
                                      14
                                    }
                                  />

                                  Desactivado
                                </span>
                              )}
                            </td>

                            {/* FECHA */}
                            <td className="px-6 py-4 text-sm text-slate-500">
                              {formatearFecha(
                                usuario.creadoEn
                              )}
                            </td>

                            {/* ACCIONES */}
                            <td className="px-6 py-4">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setUsuarioPassword(
                                      usuario
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                                >
                                  <KeyRound
                                    size={
                                      14
                                    }
                                  />

                                  Contraseña
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    cambiarEstado(
                                      usuario
                                    )
                                  }
                                  className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                                    usuario.activo
                                      ? "bg-red-50 text-red-700 hover:bg-red-100"
                                      : "bg-green-50 text-green-700 hover:bg-green-100"
                                  }`}
                                >
                                  {usuario.activo
                                    ? "Desactivar"
                                    : "Activar"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* MODAL NUEVO USUARIO */}
      {mostrarFormulario && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-black">
                  Nuevo usuario
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Crea acceso para
                  personal de SANET.
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setMostrarFormulario(
                    false
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={
                crearUsuario
              }
              className="mt-6 space-y-5"
            >
              <Campo
                titulo="Nombre completo"
                name="nombre"
                placeholder="Ej. Carlos Hernández"
              />

              <Campo
                titulo="Usuario"
                name="usuario"
                placeholder="Ej. carlos"
              />

              <div>
                <label className="mb-2 block text-sm font-bold">
                  Rol
                </label>

                <select
                  name="rol"
                  required
                  defaultValue="COBRADOR"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                >
                  <option value="COBRADOR">
                    Cobrador
                  </option>

                  <option value="ADMIN">
                    Administrador
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold">
                  Contraseña
                </label>

                <input
                  type="password"
                  name="password"
                  minLength={8}
                  required
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />

                <p className="mt-2 text-xs text-slate-500">
                  Mínimo 8
                  caracteres.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setMostrarFormulario(
                      false
                    )
                  }
                  className="flex-1 rounded-xl border border-slate-200 px-5 py-3.5 font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={creando}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creando ? (
                    <LoaderCircle
                      size={19}
                      className="animate-spin"
                    />
                  ) : (
                    <UserPlus
                      size={19}
                    />
                  )}

                  {creando
                    ? "Creando..."
                    : "Crear usuario"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CAMBIAR CONTRASEÑA */}
      {usuarioPassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-black">
                  Cambiar contraseña
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {
                    usuarioPassword.nombre
                  }{" "}
                  · @
                  {
                    usuarioPassword.usuario
                  }
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setUsuarioPassword(
                    null
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-slate-100"
                aria-label="Cerrar"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={
                cambiarPassword
              }
              className="mt-6 space-y-5"
            >
              <div>
                <label className="mb-2 block text-sm font-bold">
                  Nueva contraseña
                </label>

                <input
                  type="password"
                  name="password"
                  minLength={8}
                  required
                  autoComplete="new-password"
                  placeholder="Mínimo 8 caracteres"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold">
                  Confirmar
                  contraseña
                </label>

                <input
                  type="password"
                  name="confirmarPassword"
                  minLength={8}
                  required
                  autoComplete="new-password"
                  placeholder="Repite la contraseña"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    setUsuarioPassword(
                      null
                    )
                  }
                  className="flex-1 rounded-xl border border-slate-200 px-5 py-3.5 font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={
                    cambiandoPassword
                  }
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cambiandoPassword ? (
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />
                  ) : (
                    <KeyRound
                      size={18}
                    />
                  )}

                  {cambiandoPassword
                    ? "Guardando..."
                    : "Guardar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function Campo({
  titulo,
  name,
  placeholder,
}: {
  titulo: string;
  name: string;
  placeholder: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-bold">
        {titulo}
      </label>

      <input
        name={name}
        type="text"
        required
        placeholder={
          placeholder
        }
        className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      />
    </div>
  );
}

function Tarjeta({
  titulo,
  valor,
  detalle,
  icono,
  estilo,
}: {
  titulo: string;
  valor: string;
  detalle: string;
  icono: React.ReactNode;
  estilo: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-500">
            {titulo}
          </p>

          <p className="mt-2 text-3xl font-black">
            {valor}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {detalle}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${estilo}`}
        >
          {icono}
        </div>
      </div>
    </div>
  );
}

function formatearFecha(
  fecha: string
) {
  return new Date(
    fecha
  ).toLocaleDateString(
    "es-MX",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}