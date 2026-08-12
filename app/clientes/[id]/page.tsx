"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  useParams,
  useRouter,
} from "next/navigation";

import Link from "next/link";

import {
  ArrowLeft,
  UserRound,
  Phone,
  MapPin,
  Wifi,
  CalendarDays,
  Network,
  Router,
  KeyRound,
  StickyNote,
  Pencil,
  Trash2,
  LoaderCircle,
  TriangleAlert,
  CircleDollarSign,
  PackageCheck,
  PackageX,
  RotateCcw,
  History,
  Eye,
  EyeOff,
} from "lucide-react";

import Sidebar from "../../../components/Sidebar";
import Header from "../../../components/Header";

type Cliente = {
  id: number;
  nombre: string;
  telefono: string;
  whatsapp: string | null;
  correo: string | null;
  direccion: string;
  localidad: string | null;
  referencia: string | null;
  plan: string;
  mensualidad: number;
  diaCorte: number;
  fechaInstalacion: string | null;
  estado: string;
  ip: string | null;
  mac: string | null;
  pppoeUsuario: string | null;
  pppoePassword: string | null;
  tienePppoePassword?: boolean;
  equipo: string | null;
  serie: string | null;
  notas: string | null;
  creadoEn: string;
  actualizadoEn: string;
};

type Usuario = {
  id: number;
  nombre: string;
  usuario: string;
  rol: "ADMIN" | "COBRADOR";
};

type InventarioItem = {
  id: number;
  nombre: string;
  tipo: string;
  marca: string | null;
  modelo: string | null;
  numeroSerie: string | null;
  mac: string | null;
  cantidad: number;
  estado: string;
  ubicacion: string | null;
  notas: string | null;
};

type Asignacion = {
  id: number;
  inventarioId: number;
  clienteId: number;
  cantidad: number;
  estado: string;
  fechaAsignacion: string;
  fechaRetiro: string | null;
  notas: string | null;
  creadoEn: string;
  actualizadoEn: string;
  inventario: InventarioItem;
  cliente: {
    id: number;
    nombre: string;
    telefono: string;
    estado: string;
  };
};

export default function ClientePage() {
  const params =
    useParams();

  const router =
    useRouter();

  const id =
    params.id as string;

  const [
    cliente,
    setCliente,
  ] = useState<Cliente | null>(
    null
  );

  const [
    usuarioActual,
    setUsuarioActual,
  ] = useState<Usuario | null>(
    null
  );

  const [
    asignaciones,
    setAsignaciones,
  ] = useState<Asignacion[]>(
    []
  );

  const [
    cargando,
    setCargando,
  ] = useState(true);

  const [
    eliminando,
    setEliminando,
  ] = useState(false);

  const [
    retirandoId,
    setRetirandoId,
  ] = useState<number | null>(
    null
  );

  const [
    error,
    setError,
  ] = useState("");

  const [
    passwordPppoeVisible,
    setPasswordPppoeVisible,
  ] = useState<string | null>(
    null
  );

  const [
    cargandoPasswordPppoe,
    setCargandoPasswordPppoe,
  ] = useState(false);

  useEffect(() => {
    cargarDatos();
  }, [id]);

  async function cargarDatos() {
    if (!id) {
      return;
    }

    try {
      setCargando(true);
      setError("");
      setPasswordPppoeVisible(null);

      const [
        respuestaCliente,
        respuestaUsuario,
        respuestaAsignaciones,
      ] = await Promise.all([
        fetch(
          `/api/clientes/${id}`,
          {
            cache: "no-store",
          }
        ),

        fetch(
          "/api/auth/me",
          {
            cache: "no-store",
          }
        ),

        fetch(
          "/api/inventario/asignaciones",
          {
            cache: "no-store",
          }
        ),
      ]);

      if (
        !respuestaUsuario.ok
      ) {
        router.push("/");
        return;
      }

      const datosUsuario =
        await respuestaUsuario.json();

      setUsuarioActual(
        datosUsuario.usuario
      );

      if (
        !respuestaCliente.ok
      ) {
        throw new Error(
          "No se pudo cargar el cliente"
        );
      }

      const datosCliente =
        await respuestaCliente.json();

      setCliente(
        datosCliente
      );

      /*
       * ASIGNACIONES
       */
      if (
        respuestaAsignaciones.ok
      ) {
        const datosAsignaciones =
          await respuestaAsignaciones.json();

        const delCliente =
          datosAsignaciones.filter(
            (
              asignacion: Asignacion
            ) =>
              Number(
                asignacion.clienteId
              ) === Number(id)
          );

        setAsignaciones(
          delCliente
        );
      } else {
        setAsignaciones([]);
      }
    } catch (error) {
      console.error(
        "ERROR EXPEDIENTE:",
        error
      );

      setError(
        "No se pudo cargar el expediente del cliente."
      );
    } finally {
      setCargando(false);
    }
  }

  /*
   * ELIMINAR CLIENTE
   */
  async function eliminarCliente() {
    if (!cliente) {
      return;
    }

    if (
      usuarioActual?.rol !==
      "ADMIN"
    ) {
      alert(
        "Solo un administrador puede eliminar clientes."
      );

      return;
    }

    const confirmar =
      window.confirm(
        `¿Seguro que deseas eliminar a ${cliente.nombre}?\n\nEsta acción no se puede deshacer.`
      );

    if (!confirmar) {
      return;
    }

    try {
      setEliminando(true);

      const respuesta =
        await fetch(
          `/api/clientes/${cliente.id}`,
          {
            method:
              "DELETE",
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.error ||
            "No se pudo eliminar el cliente"
        );
      }

      alert(
        "Cliente eliminado correctamente."
      );

      router.push(
        "/clientes"
      );

      router.refresh();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el cliente"
      );
    } finally {
      setEliminando(false);
    }
  }

  /*
   * VER / OCULTAR CONTRASEÑA PPPOE
   *
   * Solo ADMIN puede consultar
   * el endpoint protegido.
   */
  async function alternarPasswordPppoe() {
    if (!cliente) {
      return;
    }

    if (
      usuarioActual?.rol !==
      "ADMIN"
    ) {
      alert(
        "Solo un administrador puede consultar la contraseña PPPoE."
      );

      return;
    }

    /*
     * Si ya está visible,
     * simplemente la ocultamos.
     */
    if (passwordPppoeVisible) {
      setPasswordPppoeVisible(
        null
      );

      return;
    }

    try {
      setCargandoPasswordPppoe(
        true
      );

      const respuesta =
        await fetch(
          `/api/clientes/${cliente.id}/pppoe`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.error ||
            "No se pudo consultar la contraseña PPPoE"
        );
      }

      setPasswordPppoeVisible(
        String(
          resultado.password || ""
        )
      );
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo consultar la contraseña PPPoE"
      );
    } finally {
      setCargandoPasswordPppoe(
        false
      );
    }
  }

  /*
   * RETIRAR EQUIPO
   */
  async function retirarEquipo(
    asignacion: Asignacion
  ) {
    if (
      usuarioActual?.rol !==
      "ADMIN"
    ) {
      alert(
        "Solo un administrador puede retirar equipos."
      );

      return;
    }

    const nombreEquipo =
      obtenerNombreEquipo(
        asignacion.inventario
      );

    const confirmar =
      window.confirm(
        `¿Retirar "${nombreEquipo}" de este cliente?\n\nEl equipo regresará automáticamente al stock disponible.`
      );

    if (!confirmar) {
      return;
    }

    try {
      setRetirandoId(
        asignacion.id
      );

      const respuesta =
        await fetch(
          `/api/inventario/asignaciones/${asignacion.id}/retirar`,
          {
            method: "POST",
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.detalle ||
            resultado.error ||
            "No se pudo retirar el equipo"
        );
      }

      alert(
        "Equipo retirado correctamente."
      );

      await cargarDatos();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo retirar el equipo"
      );
    } finally {
      setRetirandoId(
        null
      );
    }
  }

  const esAdmin =
    usuarioActual?.rol ===
    "ADMIN";

  const instalados =
    asignaciones.filter(
      (asignacion) =>
        asignacion.estado ===
        "INSTALADO"
    );

  const retirados =
    asignaciones.filter(
      (asignacion) =>
        asignacion.estado ===
        "RETIRADO"
    );

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar />

        <section className="min-w-0 flex-1">
          <Header
            titulo="Expediente del cliente"
            descripcion="Información completa del suscriptor"
          />

          <div className="p-5 lg:p-8">
            <div className="mx-auto max-w-6xl">
              <Link
                href="/clientes"
                className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-blue-600"
              >
                <ArrowLeft
                  size={17}
                />

                Regresar a clientes
              </Link>

              {cargando && (
                <div className="flex min-h-[400px] items-center justify-center">
                  <div className="text-center">
                    <LoaderCircle
                      size={35}
                      className="mx-auto animate-spin text-blue-600"
                    />

                    <p className="mt-4 font-semibold text-slate-500">
                      Cargando expediente...
                    </p>
                  </div>
                </div>
              )}

              {!cargando &&
                error && (
                  <div className="rounded-2xl border border-red-100 bg-white p-10 text-center">
                    <TriangleAlert
                      size={40}
                      className="mx-auto text-red-500"
                    />

                    <p className="mt-4 font-black">
                      No pudimos abrir
                      este cliente
                    </p>

                    <p className="mt-2 text-sm text-slate-500">
                      {error}
                    </p>
                  </div>
                )}

              {!cargando &&
                !error &&
                cliente && (
                  <>
                    {/* CABECERA */}
                    <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
                        <div className="flex items-center gap-4">
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-2xl font-black uppercase text-blue-700">
                            {cliente.nombre
                              .charAt(
                                0
                              )
                              .toUpperCase()}
                          </div>

                          <div>
                            <div className="flex flex-wrap items-center gap-3">
                              <h1 className="text-2xl font-black">
                                {
                                  cliente.nombre
                                }
                              </h1>

                              <Estado
                                estado={
                                  cliente.estado
                                }
                              />
                            </div>

                            <p className="mt-1 text-sm text-slate-500">
                              Cliente #
                              {
                                cliente.id
                              }{" "}
                              · SANET
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/clientes/${cliente.id}/editar`}
                            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold transition hover:bg-slate-50"
                          >
                            <Pencil
                              size={
                                17
                              }
                            />

                            Editar
                          </Link>

                          {esAdmin && (
                            <button
                              type="button"
                              onClick={
                                eliminarCliente
                              }
                              disabled={
                                eliminando
                              }
                              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                            >
                              {eliminando ? (
                                <LoaderCircle
                                  size={
                                    17
                                  }
                                  className="animate-spin"
                                />
                              ) : (
                                <Trash2
                                  size={
                                    17
                                  }
                                />
                              )}

                              {eliminando
                                ? "Eliminando..."
                                : "Eliminar"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* RESUMEN */}
                    <div className="mb-6 grid gap-4 md:grid-cols-3">
                      <Resumen
                        titulo="Plan contratado"
                        valor={formatearPlan(
                          cliente.plan
                        )}
                        icono={
                          <Wifi
                            size={
                              21
                            }
                          />
                        }
                      />

                      <Resumen
                        titulo="Mensualidad"
                        valor={`$${Number(
                          cliente.mensualidad
                        ).toLocaleString(
                          "es-MX",
                          {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }
                        )}`}
                        icono={
                          <CircleDollarSign
                            size={
                              21
                            }
                          />
                        }
                      />

                      <Resumen
                        titulo="Día de corte"
                        valor={`Día ${cliente.diaCorte}`}
                        icono={
                          <CalendarDays
                            size={
                              21
                            }
                          />
                        }
                      />
                    </div>

                    {/* DATOS GENERALES */}
                    <div className="grid gap-6 xl:grid-cols-2">
                      <Seccion
                        titulo="Datos del cliente"
                        icono={
                          <UserRound
                            size={
                              20
                            }
                          />
                        }
                      >
                        <Dato
                          titulo="Nombre"
                          valor={
                            cliente.nombre
                          }
                        />

                        <Dato
                          titulo="Teléfono"
                          valor={
                            cliente.telefono
                          }
                          icono={
                            <Phone
                              size={
                                16
                              }
                            />
                          }
                        />

                        <Dato
                          titulo="WhatsApp"
                          valor={
                            cliente.whatsapp
                          }
                        />

                        <Dato
                          titulo="Correo electrónico"
                          valor={
                            cliente.correo
                          }
                        />
                      </Seccion>

                      <Seccion
                        titulo="Ubicación"
                        icono={
                          <MapPin
                            size={
                              20
                            }
                          />
                        }
                      >
                        <Dato
                          titulo="Dirección"
                          valor={
                            cliente.direccion
                          }
                        />

                        <Dato
                          titulo="Localidad"
                          valor={
                            cliente.localidad
                          }
                        />

                        <Dato
                          titulo="Referencia"
                          valor={
                            cliente.referencia
                          }
                        />
                      </Seccion>

                      <Seccion
                        titulo="Servicio"
                        icono={
                          <Wifi
                            size={
                              20
                            }
                          />
                        }
                      >
                        <Dato
                          titulo="Plan"
                          valor={formatearPlan(
                            cliente.plan
                          )}
                        />

                        <Dato
                          titulo="Mensualidad"
                          valor={`$${Number(
                            cliente.mensualidad
                          ).toLocaleString(
                            "es-MX",
                            {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }
                          )}`}
                        />

                        <Dato
                          titulo="Día de corte"
                          valor={`Día ${cliente.diaCorte}`}
                        />

                        <Dato
                          titulo="Fecha de instalación"
                          valor={formatearFecha(
                            cliente.fechaInstalacion
                          )}
                        />
                      </Seccion>

                      <Seccion
                        titulo="Datos técnicos"
                        icono={
                          <Network
                            size={
                              20
                            }
                          />
                        }
                      >
                        <Dato
                          titulo="Dirección IP"
                          valor={
                            cliente.ip
                          }
                          icono={
                            <Network
                              size={
                                16
                              }
                            />
                          }
                        />

                        <Dato
                          titulo="Dirección MAC"
                          valor={
                            cliente.mac
                          }
                          icono={
                            <Router
                              size={
                                16
                              }
                            />
                          }
                        />

                        <Dato
                          titulo="Usuario PPPoE"
                          valor={
                            cliente.pppoeUsuario
                          }
                        />

                        <div className="flex items-start justify-between gap-5 py-4">
                          <span className="text-sm text-slate-500">
                            Contraseña PPPoE
                          </span>

                          <div className="flex max-w-[70%] flex-col items-end gap-2">
                            <span className="flex items-center gap-2 break-all text-right text-sm font-bold text-slate-800">
                              <span className="text-slate-400">
                                <KeyRound
                                  size={
                                    16
                                  }
                                />
                              </span>

                              {passwordPppoeVisible
                                ? passwordPppoeVisible
                                : cliente.tienePppoePassword
                                  ? "••••••••"
                                  : "No registrada"}
                            </span>

                            {esAdmin &&
                              cliente.tienePppoePassword && (
                                <button
                                  type="button"
                                  onClick={
                                    alternarPasswordPppoe
                                  }
                                  disabled={
                                    cargandoPasswordPppoe
                                  }
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {cargandoPasswordPppoe ? (
                                    <LoaderCircle
                                      size={
                                        14
                                      }
                                      className="animate-spin"
                                    />
                                  ) : passwordPppoeVisible ? (
                                    <EyeOff
                                      size={
                                        14
                                      }
                                    />
                                  ) : (
                                    <Eye
                                      size={
                                        14
                                      }
                                    />
                                  )}

                                  {cargandoPasswordPppoe
                                    ? "Consultando..."
                                    : passwordPppoeVisible
                                      ? "Ocultar"
                                      : "Ver contraseña"}
                                </button>
                              )}
                          </div>
                        </div>

                        <Dato
                          titulo="Equipo registrado anteriormente"
                          valor={
                            cliente.equipo
                          }
                        />

                        <Dato
                          titulo="Serie registrada anteriormente"
                          valor={
                            cliente.serie
                          }
                        />
                      </Seccion>
                    </div>

                    {/* EQUIPOS INSTALADOS */}
                    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 md:flex-row md:items-center">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                            <PackageCheck
                              size={
                                20
                              }
                            />
                          </div>

                          <div>
                            <h2 className="font-black">
                              Equipos instalados
                            </h2>

                            <p className="text-sm text-slate-500">
                              {
                                instalados.length
                              }{" "}
                              asignaciones
                              activas
                            </p>
                          </div>
                        </div>
                      </div>

                      {instalados.length ===
                      0 ? (
                        <div className="px-6 py-12 text-center">
                          <Router
                            size={42}
                            className="mx-auto text-slate-300"
                          />

                          <p className="mt-4 font-bold text-slate-700">
                            Sin equipos
                            instalados
                          </p>

                          <p className="mt-1 text-sm text-slate-500">
                            Puedes asignar
                            equipos desde
                            Inventario.
                          </p>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {instalados.map(
                            (
                              asignacion
                            ) => (
                              <EquipoAsignado
                                key={
                                  asignacion.id
                                }
                                asignacion={
                                  asignacion
                                }
                                esAdmin={
                                  esAdmin
                                }
                                retirando={
                                  retirandoId ===
                                  asignacion.id
                                }
                                retirar={() =>
                                  retirarEquipo(
                                    asignacion
                                  )
                                }
                              />
                            )
                          )}
                        </div>
                      )}
                    </div>

                    {/* HISTORIAL */}
                    <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                      <div className="flex items-center gap-3 border-b border-slate-100 p-5">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                          <History
                            size={
                              20
                            }
                          />
                        </div>

                        <div>
                          <h2 className="font-black">
                            Historial de
                            equipos
                          </h2>

                          <p className="text-sm text-slate-500">
                            Equipos
                            retirados del
                            cliente
                          </p>
                        </div>
                      </div>

                      {retirados.length ===
                      0 ? (
                        <div className="px-6 py-10 text-center">
                          <PackageX
                            size={
                              38
                            }
                            className="mx-auto text-slate-300"
                          />

                          <p className="mt-3 text-sm font-semibold text-slate-500">
                            Todavía no hay
                            equipos
                            retirados.
                          </p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left">
                            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                              <tr>
                                <th className="px-5 py-4">
                                  Equipo
                                </th>

                                <th className="px-5 py-4">
                                  Cantidad
                                </th>

                                <th className="px-5 py-4">
                                  Asignado
                                </th>

                                <th className="px-5 py-4">
                                  Retirado
                                </th>
                              </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                              {retirados.map(
                                (
                                  asignacion
                                ) => (
                                  <tr
                                    key={
                                      asignacion.id
                                    }
                                  >
                                    <td className="px-5 py-4">
                                      <p className="font-bold">
                                        {obtenerNombreEquipo(
                                          asignacion.inventario
                                        )}
                                      </p>

                                      <p className="mt-1 text-xs text-slate-500">
                                        Serie:{" "}
                                        {asignacion
                                          .inventario
                                          .numeroSerie ||
                                          "Sin serie"}
                                      </p>
                                    </td>

                                    <td className="px-5 py-4">
                                      {
                                        asignacion.cantidad
                                      }
                                    </td>

                                    <td className="px-5 py-4 text-sm text-slate-600">
                                      {formatearFechaHora(
                                        asignacion.fechaAsignacion
                                      )}
                                    </td>

                                    <td className="px-5 py-4 text-sm text-slate-600">
                                      {formatearFechaHora(
                                        asignacion.fechaRetiro
                                      )}
                                    </td>
                                  </tr>
                                )
                              )}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* NOTAS */}
                    <div className="mt-6">
                      <Seccion
                        titulo="Notas"
                        icono={
                          <StickyNote
                            size={
                              20
                            }
                          />
                        }
                      >
                        <p className="whitespace-pre-wrap py-4 text-sm leading-7 text-slate-600">
                          {cliente.notas ||
                            "No hay notas registradas para este cliente."}
                        </p>
                      </Seccion>
                    </div>
                  </>
                )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function EquipoAsignado({
  asignacion,
  esAdmin,
  retirando,
  retirar,
}: {
  asignacion: Asignacion;
  esAdmin: boolean;
  retirando: boolean;
  retirar: () => void;
}) {
  const item =
    asignacion.inventario;

  return (
    <div className="p-5">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <Router
              size={22}
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-black">
                {obtenerNombreEquipo(
                  item
                )}
              </p>

              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                Instalado
              </span>
            </div>

            <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
              <p>
                <span className="font-bold text-slate-700">
                  Tipo:
                </span>{" "}
                {item.tipo}
              </p>

              <p>
                <span className="font-bold text-slate-700">
                  Cantidad:
                </span>{" "}
                {
                  asignacion.cantidad
                }
              </p>

              <p>
                <span className="font-bold text-slate-700">
                  Serie:
                </span>{" "}
                {item.numeroSerie ||
                  "No registrada"}
              </p>

              <p>
                <span className="font-bold text-slate-700">
                  MAC:
                </span>{" "}
                {item.mac ||
                  "No registrada"}
              </p>

              <p>
                <span className="font-bold text-slate-700">
                  Asignado:
                </span>{" "}
                {formatearFechaHora(
                  asignacion.fechaAsignacion
                )}
              </p>

              <p>
                <span className="font-bold text-slate-700">
                  Ubicación:
                </span>{" "}
                {item.ubicacion ||
                  "No registrada"}
              </p>
            </div>

            {asignacion.notas && (
              <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                {asignacion.notas}
              </p>
            )}
          </div>
        </div>

        {esAdmin && (
          <button
            type="button"
            onClick={retirar}
            disabled={retirando}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-bold text-orange-700 transition hover:bg-orange-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {retirando ? (
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
            ) : (
              <RotateCcw
                size={17}
              />
            )}

            {retirando
              ? "Retirando..."
              : "Retirar equipo"}
          </button>
        )}
      </div>
    </div>
  );
}

function Seccion({
  titulo,
  icono,
  children,
}: {
  titulo: string;
  icono: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          {icono}
        </div>

        <h2 className="font-black">
          {titulo}
        </h2>
      </div>

      <div className="divide-y divide-slate-100 px-5">
        {children}
      </div>
    </section>
  );
}

function Dato({
  titulo,
  valor,
  icono,
}: {
  titulo: string;
  valor?: string | null;
  icono?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-5 py-4">
      <span className="text-sm text-slate-500">
        {titulo}
      </span>

      <span className="flex items-center gap-2 text-right text-sm font-bold text-slate-800">
        {icono && (
          <span className="text-slate-400">
            {icono}
          </span>
        )}

        {valor ||
          "No registrado"}
      </span>
    </div>
  );
}

function Resumen({
  titulo,
  valor,
  icono,
}: {
  titulo: string;
  valor: string;
  icono: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          {icono}
        </div>

        <div>
          <p className="text-sm text-slate-500">
            {titulo}
          </p>

          <p className="mt-1 text-lg font-black">
            {valor}
          </p>
        </div>
      </div>
    </div>
  );
}

function Estado({
  estado,
}: {
  estado: string;
}) {
  const estilo =
    estado === "Activo"
      ? "bg-green-50 text-green-700"
      : estado ===
          "Adeudo"
        ? "bg-orange-50 text-orange-700"
        : estado ===
            "Suspendido"
          ? "bg-red-50 text-red-700"
          : "bg-slate-100 text-slate-700";

  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-bold ${estilo}`}
    >
      {estado}
    </span>
  );
}

function obtenerNombreEquipo(
  item: InventarioItem
) {
  const partes = [
    item.nombre,
    item.marca,
    item.modelo,
  ].filter(Boolean);

  return partes.join(" ");
}

function formatearPlan(
  plan: string
) {
  if (
    plan
      .toLowerCase()
      .includes("mbps")
  ) {
    return plan;
  }

  return `${plan} Mbps`;
}

function formatearFecha(
  fecha: string | null
) {
  if (!fecha) {
    return "No registrada";
  }

  return new Date(
    fecha
  ).toLocaleDateString(
    "es-MX",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }
  );
}

function formatearFechaHora(
  fecha: string | null
) {
  if (!fecha) {
    return "No registrada";
  }

  return new Date(
    fecha
  ).toLocaleString(
    "es-MX",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );
}