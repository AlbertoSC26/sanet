"use client";

import {
  FormEvent,
  ReactNode,
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  useParams,
  useRouter,
} from "next/navigation";

import {
  ArrowLeft,
  Save,
  UserRound,
  Phone,
  MapPin,
  Wifi,
  CalendarDays,
  Network,
  Router,
  KeyRound,
  StickyNote,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";

import Sidebar from "../../../../components/Sidebar";
import Header from "../../../../components/Header";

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
};

type Plan = {
  id: number;
  nombre: string;
  velocidad: number;
  precio: number;
  descripcion: string | null;
  activo: boolean;
};

export default function EditarClientePage() {
  const params = useParams();
  const router = useRouter();

  const id = params.id as string;

  const [cliente, setCliente] =
    useState<Cliente | null>(null);

  const [planes, setPlanes] =
    useState<Plan[]>([]);

  const [planSeleccionado, setPlanSeleccionado] =
    useState<Plan | null>(null);

  const [mensualidad, setMensualidad] =
    useState("");

  const [cargando, setCargando] =
    useState(true);

  const [guardando, setGuardando] =
    useState(false);

  const [error, setError] =
    useState("");

  /*
   * CARGAR CLIENTE Y PLANES
   */
  useEffect(() => {
    async function cargarDatos() {
      try {
        setCargando(true);
        setError("");

        const [
          respuestaCliente,
          respuestaPlanes,
        ] = await Promise.all([
          fetch(`/api/clientes/${id}`, {
            cache: "no-store",
          }),

          fetch("/api/planes", {
            cache: "no-store",
          }),
        ]);

        const resultadoCliente =
          await respuestaCliente.json();

        const resultadoPlanes =
          await respuestaPlanes.json();

        if (!respuestaCliente.ok) {
          throw new Error(
            resultadoCliente.error ||
              "No se pudo cargar el cliente"
          );
        }

        if (!respuestaPlanes.ok) {
          throw new Error(
            resultadoPlanes.error ||
              "No se pudieron cargar los planes"
          );
        }

        const planesActivos: Plan[] =
          resultadoPlanes.filter(
            (plan: Plan) => plan.activo
          );

        setCliente(resultadoCliente);
        setPlanes(planesActivos);

        setMensualidad(
          String(
            resultadoCliente.mensualidad
          )
        );

        /*
         * BUSCAR QUÉ PLAN TIENE ACTUALMENTE.
         *
         * Los clientes anteriores guardaban:
         * "Hogar - 50 Mbps"
         */
        const planActual =
          planesActivos.find((plan) => {
            const nombreCompleto =
              `${plan.nombre} - ${plan.velocidad} Mbps`;

            return (
              nombreCompleto ===
              resultadoCliente.plan
            );
          });

        /*
         * Si el cliente es antiguo y su plan
         * estaba guardado solamente como "50"
         * intentamos encontrarlo por velocidad.
         */
        const planPorVelocidad =
          planesActivos.find((plan) => {
            const numeros =
              String(
                resultadoCliente.plan
              ).match(/\d+/);

            if (!numeros) {
              return false;
            }

            return (
              Number(numeros[0]) ===
              plan.velocidad
            );
          });

        setPlanSeleccionado(
          planActual ||
            planPorVelocidad ||
            null
        );
      } catch (error) {
        console.error(
          "ERROR CARGANDO DATOS:",
          error
        );

        setError(
          error instanceof Error
            ? error.message
            : "No se pudo cargar el cliente"
        );
      } finally {
        setCargando(false);
      }
    }

    if (id) {
      cargarDatos();
    }
  }, [id]);

  /*
   * CAMBIAR PLAN
   */
  function cambiarPlan(
    event: React.ChangeEvent<HTMLSelectElement>
  ) {
    const planId =
      Number(event.target.value);

    const encontrado =
      planes.find(
        (plan) =>
          plan.id === planId
      );

    if (!encontrado) {
      setPlanSeleccionado(null);
      return;
    }

    setPlanSeleccionado(encontrado);

    setMensualidad(
      String(encontrado.precio)
    );
  }

  /*
   * GUARDAR CAMBIOS
   */
  async function guardarCambios(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!cliente) {
      return;
    }

    if (!planSeleccionado) {
      alert(
        "Selecciona un plan válido."
      );

      return;
    }

    try {
      setGuardando(true);

      const formulario =
        event.currentTarget;

      const formData =
        new FormData(formulario);

      const datos =
        Object.fromEntries(
          formData.entries()
        );

      const respuesta =
        await fetch(
          `/api/clientes/${cliente.id}`,
          {
            method: "PUT",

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
            "No se pudo actualizar el cliente"
        );
      }

      alert(
        "Cliente actualizado correctamente."
      );

      router.push(
        `/clientes/${cliente.id}`
      );

      router.refresh();
    } catch (error) {
      console.error(
        "ERROR ACTUALIZANDO:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el cliente"
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar />

        <section className="min-w-0 flex-1">
          <Header
            titulo="Editar cliente"
            descripcion="Actualiza la información del suscriptor"
          />

          <div className="p-5 lg:p-8">
            <div className="mx-auto max-w-6xl">
              <Link
                href={`/clientes/${id}`}
                className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-blue-600"
              >
                <ArrowLeft
                  size={17}
                />

                Regresar al expediente
              </Link>

              {/* CARGANDO */}
              {cargando && (
                <div className="flex min-h-[400px] items-center justify-center">
                  <div className="text-center">
                    <LoaderCircle
                      size={36}
                      className="mx-auto animate-spin text-blue-600"
                    />

                    <p className="mt-4 font-semibold text-slate-500">
                      Cargando cliente...
                    </p>
                  </div>
                </div>
              )}

              {/* ERROR */}
              {!cargando &&
                error && (
                  <div className="rounded-2xl border border-red-100 bg-white p-10 text-center shadow-sm">
                    <TriangleAlert
                      size={40}
                      className="mx-auto text-red-500"
                    />

                    <p className="mt-4 font-black">
                      No se pudo cargar
                      el cliente
                    </p>

                    <p className="mt-2 text-sm text-slate-500">
                      {error}
                    </p>
                  </div>
                )}

              {/* FORMULARIO */}
              {!cargando &&
                !error &&
                cliente && (
                  <>
                    <div className="mb-7">
                      <h1 className="text-2xl font-black tracking-tight">
                        Editar{" "}
                        {cliente.nombre}
                      </h1>

                      <p className="mt-1 text-slate-500">
                        Cliente #
                        {cliente.id}
                      </p>
                    </div>

                    <form
                      onSubmit={
                        guardarCambios
                      }
                    >
                      <div className="grid gap-6 xl:grid-cols-3">
                        {/* COLUMNA PRINCIPAL */}
                        <div className="space-y-6 xl:col-span-2">
                          {/* DATOS DEL CLIENTE */}
                          <Seccion
                            titulo="Datos del cliente"
                            descripcion="Información principal del suscriptor"
                            icono={
                              <UserRound
                                size={20}
                              />
                            }
                          >
                            <div className="grid gap-5 md:grid-cols-2">
                              <Campo
                                etiqueta="Nombre completo"
                                nombre="nombre"
                                valor={
                                  cliente.nombre
                                }
                                requerido
                              />

                              <Campo
                                etiqueta="Teléfono"
                                nombre="telefono"
                                valor={
                                  cliente.telefono
                                }
                                type="tel"
                                icono={
                                  <Phone
                                    size={18}
                                  />
                                }
                                requerido
                              />

                              <Campo
                                etiqueta="WhatsApp"
                                nombre="whatsapp"
                                valor={
                                  cliente.whatsapp ||
                                  ""
                                }
                                type="tel"
                                icono={
                                  <Phone
                                    size={18}
                                  />
                                }
                              />

                              <Campo
                                etiqueta="Correo electrónico"
                                nombre="correo"
                                valor={
                                  cliente.correo ||
                                  ""
                                }
                                type="email"
                              />
                            </div>
                          </Seccion>

                          {/* UBICACIÓN */}
                          <Seccion
                            titulo="Ubicación"
                            descripcion="Domicilio donde se proporciona el servicio"
                            icono={
                              <MapPin
                                size={20}
                              />
                            }
                          >
                            <div className="grid gap-5 md:grid-cols-2">
                              <div className="md:col-span-2">
                                <Campo
                                  etiqueta="Dirección"
                                  nombre="direccion"
                                  valor={
                                    cliente.direccion
                                  }
                                  icono={
                                    <MapPin
                                      size={
                                        18
                                      }
                                    />
                                  }
                                  requerido
                                />
                              </div>

                              <Campo
                                etiqueta="Localidad"
                                nombre="localidad"
                                valor={
                                  cliente.localidad ||
                                  ""
                                }
                              />

                              <Campo
                                etiqueta="Referencia"
                                nombre="referencia"
                                valor={
                                  cliente.referencia ||
                                  ""
                                }
                              />
                            </div>
                          </Seccion>

                          {/* SERVICIO */}
                          <Seccion
                            titulo="Servicio contratado"
                            descripcion="Plan, mensualidad y estado del servicio"
                            icono={
                              <Wifi
                                size={20}
                              />
                            }
                          >
                            <div className="grid gap-5 md:grid-cols-2">
                              {/* PLAN REAL */}
                              <div>
                                <label className="mb-2 block text-sm font-bold text-slate-700">
                                  Plan

                                  <span className="ml-1 text-red-500">
                                    *
                                  </span>
                                </label>

                                <select
                                  name="plan"
                                  required
                                  value={
                                    planSeleccionado
                                      ? String(
                                          planSeleccionado.id
                                        )
                                      : ""
                                  }
                                  onChange={
                                    cambiarPlan
                                  }
                                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                                >
                                  <option
                                    value=""
                                    disabled
                                  >
                                    Selecciona
                                    un plan
                                  </option>

                                  {planes.map(
                                    (
                                      plan
                                    ) => (
                                      <option
                                        key={
                                          plan.id
                                        }
                                        value={
                                          plan.id
                                        }
                                      >
                                        {
                                          plan.nombre
                                        }{" "}
                                        —{" "}
                                        {
                                          plan.velocidad
                                        }{" "}
                                        Mbps — $
                                        {Number(
                                          plan.precio
                                        ).toLocaleString(
                                          "es-MX"
                                        )}
                                      </option>
                                    )
                                  )}
                                </select>
                              </div>

                              {/* MENSUALIDAD */}
                              <div>
                                <label className="mb-2 block text-sm font-bold text-slate-700">
                                  Mensualidad
                                </label>

                                <input
                                  name="mensualidad"
                                  type="number"
                                  value={
                                    mensualidad
                                  }
                                  readOnly
                                  required
                                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-bold text-slate-700 outline-none"
                                />

                                <p className="mt-2 text-xs text-slate-400">
                                  Se actualiza
                                  automáticamente
                                  según el plan.
                                </p>
                              </div>

                              {/* CORTE */}
                              <Campo
                                etiqueta="Día de corte"
                                nombre="diaCorte"
                                valor={String(
                                  cliente.diaCorte
                                )}
                                type="number"
                                requerido
                              />

                              {/* INSTALACIÓN */}
                              <Campo
                                etiqueta="Fecha de instalación"
                                nombre="fechaInstalacion"
                                valor={formatearFechaInput(
                                  cliente.fechaInstalacion
                                )}
                                type="date"
                                icono={
                                  <CalendarDays
                                    size={
                                      18
                                    }
                                  />
                                }
                              />

                              {/* ESTADO */}
                              <div>
                                <label className="mb-2 block text-sm font-bold text-slate-700">
                                  Estado
                                </label>

                                <select
                                  name="estado"
                                  defaultValue={
                                    cliente.estado
                                  }
                                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                                >
                                  <option value="Activo">
                                    Activo
                                  </option>

                                  <option value="Adeudo">
                                    Adeudo
                                  </option>

                                  <option value="Suspendido">
                                    Suspendido
                                  </option>

                                  <option value="Pendiente">
                                    Instalación
                                    pendiente
                                  </option>
                                </select>
                              </div>
                            </div>

                            {/* TARJETA DEL PLAN */}
                            {planSeleccionado && (
                              <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4">
                                <div className="flex items-start gap-3">
                                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                                    <Wifi
                                      size={
                                        20
                                      }
                                    />
                                  </div>

                                  <div>
                                    <p className="font-black text-blue-950">
                                      {
                                        planSeleccionado.nombre
                                      }
                                    </p>

                                    <p className="mt-1 text-sm text-blue-700">
                                      {
                                        planSeleccionado.velocidad
                                      }{" "}
                                      Mbps · $
                                      {Number(
                                        planSeleccionado.precio
                                      ).toLocaleString(
                                        "es-MX",
                                        {
                                          minimumFractionDigits:
                                            2,
                                          maximumFractionDigits:
                                            2,
                                        }
                                      )}{" "}
                                      mensuales
                                    </p>

                                    {planSeleccionado.descripcion && (
                                      <p className="mt-2 text-xs leading-5 text-blue-600">
                                        {
                                          planSeleccionado.descripcion
                                        }
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </Seccion>

                          {/* DATOS TÉCNICOS */}
                          <Seccion
                            titulo="Datos técnicos"
                            descripcion="Configuración de red y equipo instalado"
                            icono={
                              <Network
                                size={20}
                              />
                            }
                          >
                            <div className="grid gap-5 md:grid-cols-2">
                              <Campo
                                etiqueta="Dirección IP"
                                nombre="ip"
                                valor={
                                  cliente.ip ||
                                  ""
                                }
                                icono={
                                  <Network
                                    size={
                                      18
                                    }
                                  />
                                }
                              />

                              <Campo
                                etiqueta="Dirección MAC"
                                nombre="mac"
                                valor={
                                  cliente.mac ||
                                  ""
                                }
                                icono={
                                  <Router
                                    size={
                                      18
                                    }
                                  />
                                }
                              />

                              <Campo
                                etiqueta="Usuario PPPoE"
                                nombre="pppoeUsuario"
                                valor={
                                  cliente.pppoeUsuario ||
                                  ""
                                }
                              />

                              <Campo
                                etiqueta="Contraseña PPPoE"
                                nombre="pppoePassword"
                                valor=""
                                type="password"
                                placeholder={
                                  cliente.tienePppoePassword
                                    ? "••••••••"
                                    : "Escribe una contraseña"
                                }
                                ayuda={
                                  cliente.tienePppoePassword
                                    ? "Ya existe una contraseña guardada. Déjala vacía para conservarla."
                                    : "Si defines una contraseña, se guardará cifrada."
                                }
                                autoComplete="new-password"
                                icono={
                                  <KeyRound
                                    size={
                                      18
                                    }
                                  />
                                }
                              />

                              <Campo
                                etiqueta="Equipo instalado"
                                nombre="equipo"
                                valor={
                                  cliente.equipo ||
                                  ""
                                }
                                icono={
                                  <Router
                                    size={
                                      18
                                    }
                                  />
                                }
                              />

                              <Campo
                                etiqueta="Número de serie"
                                nombre="serie"
                                valor={
                                  cliente.serie ||
                                  ""
                                }
                              />
                            </div>
                          </Seccion>

                          {/* NOTAS */}
                          <Seccion
                            titulo="Notas"
                            descripcion="Observaciones adicionales"
                            icono={
                              <StickyNote
                                size={20}
                              />
                            }
                          >
                            <textarea
                              name="notas"
                              rows={5}
                              defaultValue={
                                cliente.notas ||
                                ""
                              }
                              placeholder="Observaciones del cliente..."
                              className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                            />
                          </Seccion>
                        </div>

                        {/* PANEL DERECHO */}
                        <div>
                          <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-100 text-xl font-black uppercase text-blue-700">
                              {cliente.nombre.charAt(
                                0
                              )}
                            </div>

                            <h3 className="mt-4 text-lg font-black">
                              {
                                cliente.nombre
                              }
                            </h3>

                            <p className="mt-1 text-sm text-slate-500">
                              Cliente #
                              {cliente.id}
                            </p>

                            <div className="my-6 border-t border-slate-100" />

                            <div className="space-y-4 text-sm">
                              <Resumen
                                titulo="Plan"
                                valor={
                                  planSeleccionado
                                    ? `${planSeleccionado.nombre} · ${planSeleccionado.velocidad} Mbps`
                                    : "Sin seleccionar"
                                }
                              />

                              <Resumen
                                titulo="Mensualidad"
                                valor={
                                  planSeleccionado
                                    ? `$${Number(
                                        planSeleccionado.precio
                                      ).toLocaleString(
                                        "es-MX",
                                        {
                                          minimumFractionDigits:
                                            2,
                                          maximumFractionDigits:
                                            2,
                                        }
                                      )}`
                                    : `$${Number(
                                        cliente.mensualidad
                                      ).toLocaleString(
                                        "es-MX",
                                        {
                                          minimumFractionDigits:
                                            2,
                                          maximumFractionDigits:
                                            2,
                                        }
                                      )}`
                                }
                              />

                              <Resumen
                                titulo="Empresa"
                                valor="SANET"
                              />
                            </div>

                            <p className="mt-6 text-sm leading-6 text-slate-500">
                              Los cambios se
                              guardarán
                              directamente en la
                              base de datos de
                              SANET.
                            </p>

                            <button
                              type="submit"
                              disabled={
                                guardando ||
                                !planSeleccionado
                              }
                              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {guardando ? (
                                <LoaderCircle
                                  size={19}
                                  className="animate-spin"
                                />
                              ) : (
                                <Save
                                  size={19}
                                />
                              )}

                              {guardando
                                ? "Guardando..."
                                : "Guardar cambios"}
                            </button>

                            <Link
                              href={`/clientes/${cliente.id}`}
                              className="mt-3 flex w-full items-center justify-center rounded-xl border border-slate-200 px-5 py-3.5 font-bold text-slate-600 transition hover:bg-slate-50"
                            >
                              Cancelar
                            </Link>
                          </div>
                        </div>
                      </div>
                    </form>
                  </>
                )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function Seccion({
  titulo,
  descripcion,
  icono,
  children,
}: {
  titulo: string;
  descripcion: string;
  icono: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          {icono}
        </div>

        <div>
          <h2 className="font-black">
            {titulo}
          </h2>

          <p className="text-sm text-slate-500">
            {descripcion}
          </p>
        </div>
      </div>

      <div className="p-5">
        {children}
      </div>
    </section>
  );
}

function Campo({
  etiqueta,
  nombre,
  valor,
  type = "text",
  requerido = false,
  icono,
  placeholder,
  ayuda,
  autoComplete,
}: {
  etiqueta: string;
  nombre: string;
  valor: string;
  type?: string;
  requerido?: boolean;
  icono?: ReactNode;
  placeholder?: string;
  ayuda?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-bold text-slate-700">
        {etiqueta}

        {requerido && (
          <span className="ml-1 text-red-500">
            *
          </span>
        )}
      </label>

      <div className="flex items-center rounded-xl border border-slate-200 bg-white px-4 transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
        {icono && (
          <span className="shrink-0 text-slate-400">
            {icono}
          </span>
        )}

        <input
          name={nombre}
          type={type}
          defaultValue={valor}
          required={requerido}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full bg-transparent px-2 py-3.5 outline-none"
        />
      </div>

      {ayuda && (
        <p className="mt-2 text-xs leading-5 text-slate-500">
          {ayuda}
        </p>
      )}
    </div>
  );
}

function Resumen({
  titulo,
  valor,
}: {
  titulo: string;
  valor: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-slate-500">
        {titulo}
      </span>

      <span className="max-w-[190px] text-right font-bold text-slate-900">
        {valor}
      </span>
    </div>
  );
}

function formatearFechaInput(
  fecha: string | null
) {
  if (!fecha) {
    return "";
  }

  return fecha.substring(0, 10);
}