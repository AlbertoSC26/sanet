"use client";

import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  TriangleAlert,
  Clock,
  CircleCheck,
  LoaderCircle,
} from "lucide-react";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

interface HeaderProps {
  titulo: string;
  descripcion?: string;
}

type Usuario = {
  id: number;
  nombre: string;
  usuario: string;
  rol: string;
};

type Mensualidad = {
  id: number;
  saldoPendiente: number;
  fechaVencimiento: string;
  periodo: string;

  cliente: {
    nombre: string;
  };
};

export default function Header({
  titulo,
  descripcion,
}: HeaderProps) {
  const router = useRouter();

  const [usuario, setUsuario] =
    useState<Usuario | null>(null);

  const [
    mensualidades,
    setMensualidades,
  ] = useState<Mensualidad[]>([]);

  const [
    cargandoUsuario,
    setCargandoUsuario,
  ] = useState(true);

  const [
    mostrarNotificaciones,
    setMostrarNotificaciones,
  ] = useState(false);

  const [
    mostrarUsuario,
    setMostrarUsuario,
  ] = useState(false);

  const contenedorNotificaciones =
    useRef<HTMLDivElement>(null);

  const contenedorUsuario =
    useRef<HTMLDivElement>(null);

  useEffect(() => {
    cargarUsuario();
    cargarNotificaciones();
  }, []);

  useEffect(() => {
    function cerrarMenus(
      event: MouseEvent
    ) {
      const objetivo =
        event.target as Node;

      if (
        contenedorNotificaciones.current &&
        !contenedorNotificaciones.current.contains(
          objetivo
        )
      ) {
        setMostrarNotificaciones(
          false
        );
      }

      if (
        contenedorUsuario.current &&
        !contenedorUsuario.current.contains(
          objetivo
        )
      ) {
        setMostrarUsuario(false);
      }
    }

    document.addEventListener(
      "mousedown",
      cerrarMenus
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        cerrarMenus
      );
    };
  }, []);

  async function cargarUsuario() {
    try {
      const respuesta =
        await fetch(
          "/api/auth/me",
          {
            cache: "no-store",
          }
        );

      if (!respuesta.ok) {
        router.push("/");
        return;
      }

      const datos =
        await respuesta.json();

      setUsuario(datos.usuario);
    } catch (error) {
      console.error(
        "ERROR CARGANDO USUARIO:",
        error
      );
    } finally {
      setCargandoUsuario(false);
    }
  }

  async function cargarNotificaciones() {
    try {
      const respuesta =
        await fetch(
          "/api/mensualidades",
          {
            cache: "no-store",
          }
        );

      if (!respuesta.ok) {
        return;
      }

      const datos =
        await respuesta.json();

      setMensualidades(datos);
    } catch (error) {
      console.error(
        "ERROR CARGANDO NOTIFICACIONES:",
        error
      );
    }
  }

  async function cerrarSesion() {
    try {
      await fetch(
        "/api/auth/logout",
        {
          method: "POST",
        }
      );
    } catch (error) {
      console.error(
        "ERROR CERRANDO SESIÓN:",
        error
      );
    } finally {
      router.push("/");
      router.refresh();
    }
  }

  /*
   * ABRIR / CERRAR SIDEBAR MÓVIL
   *
   * Header y Sidebar son componentes
   * separados, así que usamos un
   * evento del navegador para
   * comunicarlos.
   */
  function alternarSidebarMovil() {
    window.dispatchEvent(
      new CustomEvent(
        "sanet:toggle-sidebar"
      )
    );

    setMostrarUsuario(false);

    setMostrarNotificaciones(
      false
    );
  }

  const ahora = new Date();

  const vencidas =
    mensualidades.filter(
      (mensualidad) =>
        Number(
          mensualidad.saldoPendiente
        ) > 0 &&
        new Date(
          mensualidad.fechaVencimiento
        ) < ahora
    );

  const pendientes =
    mensualidades.filter(
      (mensualidad) =>
        Number(
          mensualidad.saldoPendiente
        ) > 0 &&
        new Date(
          mensualidad.fechaVencimiento
        ) >= ahora
    );

  const totalNotificaciones =
    vencidas.length +
    pendientes.length;

  const nombreRol =
    usuario?.rol === "ADMIN"
      ? "Administrador"
      : "Cobrador";

  const inicial =
    usuario?.nombre
      ?.trim()
      .charAt(0)
      .toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur md:px-6 lg:px-8">
      {/* IZQUIERDA */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={
            alternarSidebarMovil
          }
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 transition hover:bg-slate-50 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-xl font-black text-slate-950">
            {titulo}
          </h1>

          {descripcion && (
            <p className="hidden truncate text-sm text-slate-500 sm:block">
              {descripcion}
            </p>
          )}
        </div>
      </div>

      {/* DERECHA */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* CAMPANITA */}
        <div
          ref={
            contenedorNotificaciones
          }
          className="relative"
        >
          <button
            type="button"
            onClick={() => {
              setMostrarNotificaciones(
                !mostrarNotificaciones
              );

              setMostrarUsuario(false);
            }}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white transition hover:bg-slate-50"
            aria-label="Notificaciones"
          >
            <Bell size={19} />

            {totalNotificaciones >
              0 && (
              <>
                <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white" />

                <span className="absolute -right-2 -top-2 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white">
                  {totalNotificaciones >
                  99
                    ? "99+"
                    : totalNotificaciones}
                </span>
              </>
            )}
          </button>

          {mostrarNotificaciones && (
            <div className="absolute right-0 top-14 w-[340px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="border-b border-slate-100 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-black">
                      Notificaciones
                    </p>

                    <p className="text-xs text-slate-500">
                      Estado de cobranza
                    </p>
                  </div>

                  {totalNotificaciones >
                    0 && (
                    <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600">
                      {
                        totalNotificaciones
                      }
                    </span>
                  )}
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto p-2">
                {totalNotificaciones ===
                0 ? (
                  <div className="px-4 py-8 text-center">
                    <CircleCheck
                      size={34}
                      className="mx-auto text-green-500"
                    />

                    <p className="mt-3 font-bold">
                      Todo al día
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      No tienes avisos de
                      cobranza.
                    </p>
                  </div>
                ) : (
                  <>
                    {vencidas
                      .slice(0, 5)
                      .map(
                        (
                          mensualidad
                        ) => (
                          <button
                            key={`v-${mensualidad.id}`}
                            type="button"
                            onClick={() => {
                              setMostrarNotificaciones(
                                false
                              );

                              router.push(
                                "/cobranza"
                              );
                            }}
                            className="flex w-full gap-3 rounded-xl p-3 text-left transition hover:bg-red-50"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600">
                              <TriangleAlert
                                size={17}
                              />
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold">
                                {
                                  mensualidad
                                    .cliente
                                    .nombre
                                }
                              </p>

                              <p className="mt-0.5 text-xs text-red-600">
                                Mensualidad
                                vencida ·{" "}
                                {formatearDinero(
                                  mensualidad.saldoPendiente
                                )}
                              </p>
                            </div>
                          </button>
                        )
                      )}

                    {pendientes
                      .slice(0, 5)
                      .map(
                        (
                          mensualidad
                        ) => (
                          <button
                            key={`p-${mensualidad.id}`}
                            type="button"
                            onClick={() => {
                              setMostrarNotificaciones(
                                false
                              );

                              router.push(
                                "/cobranza"
                              );
                            }}
                            className="flex w-full gap-3 rounded-xl p-3 text-left transition hover:bg-orange-50"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
                              <Clock
                                size={17}
                              />
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-bold">
                                {
                                  mensualidad
                                    .cliente
                                    .nombre
                                }
                              </p>

                              <p className="mt-0.5 text-xs text-slate-500">
                                Pendiente ·{" "}
                                {formatearDinero(
                                  mensualidad.saldoPendiente
                                )}
                              </p>
                            </div>
                          </button>
                        )
                      )}
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMostrarNotificaciones(
                    false
                  );

                  router.push(
                    "/cobranza"
                  );
                }}
                className="w-full border-t border-slate-100 px-4 py-3 text-sm font-bold text-blue-600 transition hover:bg-slate-50"
              >
                Ver cobranza
              </button>
            </div>
          )}
        </div>

        {/* USUARIO */}
        <div
          ref={contenedorUsuario}
          className="relative"
        >
          <button
            type="button"
            onClick={() => {
              setMostrarUsuario(
                !mostrarUsuario
              );

              setMostrarNotificaciones(
                false
              );
            }}
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-2.5 py-2 transition hover:bg-slate-50 sm:px-3"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 font-black text-blue-700">
              {cargandoUsuario ? (
                <LoaderCircle
                  size={16}
                  className="animate-spin"
                />
              ) : (
                inicial
              )}
            </div>

            <div className="hidden text-left sm:block">
              <p className="max-w-36 truncate text-sm font-bold text-slate-900">
                {usuario?.nombre ||
                  "Cargando..."}
              </p>

              <p className="text-xs text-slate-500">
                {usuario
                  ? nombreRol
                  : "Usuario"}
              </p>
            </div>

            <ChevronDown
              size={16}
              className="hidden text-slate-400 sm:block"
            />
          </button>

          {mostrarUsuario && (
            <div className="absolute right-0 top-14 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="border-b border-slate-100 p-4">
                <p className="font-black">
                  {usuario?.nombre}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  @
                  {usuario?.usuario}
                </p>

                <span className="mt-3 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  {nombreRol}
                </span>
              </div>

              {usuario?.rol ===
                "ADMIN" && (
                <button
                  type="button"
                  onClick={() => {
                    setMostrarUsuario(
                      false
                    );

                    router.push(
                      "/configuracion"
                    );
                  }}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold transition hover:bg-slate-50"
                >
                  <Settings
                    size={17}
                  />

                  Configuración
                </button>
              )}

              <button
                type="button"
                onClick={cerrarSesion}
                className="flex w-full items-center gap-3 border-t border-slate-100 px-4 py-3 text-left text-sm font-bold text-red-600 transition hover:bg-red-50"
              >
                <LogOut size={17} />
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function formatearDinero(
  cantidad: number
) {
  return Number(
    cantidad || 0
  ).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });
}