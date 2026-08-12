"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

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
} from "lucide-react";

import Sidebar from "../../../components/Sidebar";
import Header from "../../../components/Header";

type Plan = {
  id: number;
  nombre: string;
  velocidad: number;
  precio: number;
  descripcion: string | null;
  activo: boolean;
};

export default function NuevoClientePage() {
  const [guardando, setGuardando] = useState(false);

  const [planes, setPlanes] = useState<Plan[]>([]);
  const [cargandoPlanes, setCargandoPlanes] = useState(true);

  const [planSeleccionado, setPlanSeleccionado] =
    useState<Plan | null>(null);

  const [mensualidad, setMensualidad] = useState("");

  /*
   * CARGAR PLANES REALES DESDE MYSQL
   */
  useEffect(() => {
    async function cargarPlanes() {
      try {
        setCargandoPlanes(true);

        const respuesta = await fetch("/api/planes", {
          cache: "no-store",
        });

        if (!respuesta.ok) {
          throw new Error(
            "No se pudieron cargar los planes"
          );
        }

        const datos = await respuesta.json();

        const planesActivos = datos.filter(
          (plan: Plan) => plan.activo
        );

        setPlanes(planesActivos);
      } catch (error) {
        console.error(
          "ERROR CARGANDO PLANES:",
          error
        );
      } finally {
        setCargandoPlanes(false);
      }
    }

    cargarPlanes();
  }, []);

  /*
   * CUANDO SE SELECCIONA UN PLAN
   */
  function cambiarPlan(
    event: React.ChangeEvent<HTMLSelectElement>
  ) {
    const idPlan = Number(event.target.value);

    const encontrado = planes.find(
      (plan) => plan.id === idPlan
    );

    if (!encontrado) {
      setPlanSeleccionado(null);
      setMensualidad("");
      return;
    }

    setPlanSeleccionado(encontrado);
    setMensualidad(String(encontrado.precio));
  }

  /*
   * GUARDAR CLIENTE
   */
  async function guardarCliente(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setGuardando(true);

    try {
      const formulario = event.currentTarget;

      const formData = new FormData(formulario);

      const datos =
        Object.fromEntries(formData.entries());

      const respuesta = await fetch(
        "/api/clientes",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify(datos),
        }
      );

      const texto = await respuesta.text();

      console.log(
        "RESPUESTA API:",
        texto
      );

      if (!texto) {
        throw new Error(
          "La API no devolvió respuesta. Revisa la terminal de VS Code."
        );
      }

      let resultado;

      try {
        resultado = JSON.parse(texto);
      } catch {
        throw new Error(
          "La API devolvió una respuesta inválida. Revisa la terminal de VS Code."
        );
      }

      if (!respuesta.ok) {
        throw new Error(
          resultado.detalle ||
            resultado.error ||
            "No se pudo registrar el cliente"
        );
      }

      alert(
        "Cliente registrado correctamente."
      );

      formulario.reset();

      setMensualidad("");
      setPlanSeleccionado(null);

      window.location.href =
        "/clientes";
    } catch (error) {
      console.error(
        "ERROR GUARDANDO CLIENTE:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "Ocurrió un error al registrar el cliente"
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
            titulo="Nuevo cliente"
            descripcion="Registra un nuevo suscriptor de SANET"
          />

          <div className="p-5 lg:p-8">
            <div className="mx-auto max-w-6xl">
              {/* REGRESAR */}
              <Link
                href="/clientes"
                className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-slate-500 transition hover:text-blue-600"
              >
                <ArrowLeft size={17} />

                Regresar a clientes
              </Link>

              {/* TITULO */}
              <div className="mb-7">
                <h2 className="text-2xl font-black tracking-tight">
                  Registrar cliente
                </h2>

                <p className="mt-1 text-slate-500">
                  Captura la información
                  personal, comercial y técnica
                  del servicio.
                </p>
              </div>

              <form
                onSubmit={guardarCliente}
              >
                <div className="grid gap-6 xl:grid-cols-3">
                  {/* COLUMNA PRINCIPAL */}
                  <div className="space-y-6 xl:col-span-2">
                    {/* DATOS PERSONALES */}
                    <Seccion
                      titulo="Datos del cliente"
                      descripcion="Información principal del suscriptor"
                      icono={
                        <UserRound size={20} />
                      }
                    >
                      <div className="grid gap-5 md:grid-cols-2">
                        <Campo
                          etiqueta="Nombre completo"
                          nombre="nombre"
                          placeholder="Ej. Juan Pérez Sánchez"
                          requerido
                        />

                        <Campo
                          etiqueta="Teléfono"
                          nombre="telefono"
                          type="tel"
                          placeholder="238 000 0000"
                          icono={
                            <Phone size={18} />
                          }
                          requerido
                        />

                        <Campo
                          etiqueta="WhatsApp"
                          nombre="whatsapp"
                          type="tel"
                          placeholder="238 000 0000"
                          icono={
                            <Phone size={18} />
                          }
                        />

                        <Campo
                          etiqueta="Correo electrónico"
                          nombre="correo"
                          type="email"
                          placeholder="cliente@correo.com"
                        />
                      </div>
                    </Seccion>

                    {/* DIRECCIÓN */}
                    <Seccion
                      titulo="Ubicación"
                      descripcion="Domicilio donde se proporciona el servicio"
                      icono={
                        <MapPin size={20} />
                      }
                    >
                      <div className="grid gap-5 md:grid-cols-2">
                        <div className="md:col-span-2">
                          <Campo
                            etiqueta="Dirección"
                            nombre="direccion"
                            placeholder="Calle, número, colonia"
                            icono={
                              <MapPin
                                size={18}
                              />
                            }
                            requerido
                          />
                        </div>

                        <Campo
                          etiqueta="Localidad"
                          nombre="localidad"
                          placeholder="Ej. Centro"
                        />

                        <Campo
                          etiqueta="Referencia"
                          nombre="referencia"
                          placeholder="Ej. Frente a la iglesia"
                        />
                      </div>
                    </Seccion>

                    {/* SERVICIO */}
                    <Seccion
                      titulo="Servicio contratado"
                      descripcion="Plan, mensualidad y fechas de cobro"
                      icono={
                        <Wifi size={20} />
                      }
                    >
                      <div className="grid gap-5 md:grid-cols-2">
                        {/* PLAN */}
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
                            defaultValue=""
                            onChange={
                              cambiarPlan
                            }
                            disabled={
                              cargandoPlanes
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-100"
                          >
                            <option
                              value=""
                              disabled
                            >
                              {cargandoPlanes
                                ? "Cargando planes..."
                                : "Selecciona un plan"}
                            </option>

                            {planes.map(
                              (plan) => (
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

                          {!cargandoPlanes &&
                            planes.length ===
                              0 && (
                              <p className="mt-2 text-xs font-semibold text-red-500">
                                No hay planes
                                activos.
                              </p>
                            )}
                        </div>

                        {/* MENSUALIDAD AUTOMÁTICA */}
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
                            placeholder="Selecciona un plan"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 font-bold text-slate-700 outline-none"
                          />

                          <p className="mt-2 text-xs text-slate-400">
                            El precio se asigna
                            automáticamente según
                            el plan.
                          </p>
                        </div>

                        {/* DÍA DE CORTE */}
                        <Campo
                          etiqueta="Día de corte"
                          nombre="diaCorte"
                          type="number"
                          placeholder="10"
                          requerido
                        />

                        {/* FECHA INSTALACIÓN */}
                        <Campo
                          etiqueta="Fecha de instalación"
                          nombre="fechaInstalacion"
                          type="date"
                          icono={
                            <CalendarDays
                              size={18}
                            />
                          }
                        />

                        {/* ESTADO */}
                        <div>
                          <label className="mb-2 block text-sm font-bold text-slate-700">
                            Estado inicial
                          </label>

                          <select
                            name="estado"
                            defaultValue="Activo"
                            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                          >
                            <option value="Activo">
                              Activo
                            </option>

                            <option value="Pendiente">
                              Instalación pendiente
                            </option>

                            <option value="Suspendido">
                              Suspendido
                            </option>
                          </select>
                        </div>
                      </div>

                      {/* INFORMACIÓN DEL PLAN */}
                      {planSeleccionado && (
                        <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4">
                          <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                              <Wifi
                                size={20}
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
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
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
                      descripcion="Información de red asociada al cliente"
                      icono={
                        <Network size={20} />
                      }
                    >
                      <div className="grid gap-5 md:grid-cols-2">
                        <Campo
                          etiqueta="Dirección IP"
                          nombre="ip"
                          placeholder="192.168.10.20"
                          icono={
                            <Network size={18} />
                          }
                        />

                        <Campo
                          etiqueta="Dirección MAC"
                          nombre="mac"
                          placeholder="AA:BB:CC:DD:EE:FF"
                          icono={
                            <Router size={18} />
                          }
                        />

                        <Campo
                          etiqueta="Usuario PPPoE"
                          nombre="pppoeUsuario"
                          placeholder="juan.perez"
                        />

                        <Campo
                          etiqueta="Contraseña PPPoE"
                          nombre="pppoePassword"
                          type="password"
                          placeholder="Contraseña"
                          icono={
                            <KeyRound size={18} />
                          }
                        />

                        <Campo
                          etiqueta="Equipo instalado"
                          nombre="equipo"
                          placeholder="Ej. ONU Huawei / CPE"
                          icono={
                            <Router size={18} />
                          }
                        />

                        <Campo
                          etiqueta="Número de serie"
                          nombre="serie"
                          placeholder="S/N del equipo"
                        />
                      </div>
                    </Seccion>

                    {/* NOTAS */}
                    <Seccion
                      titulo="Notas"
                      descripcion="Información adicional del cliente"
                      icono={
                        <StickyNote size={20} />
                      }
                    >
                      <textarea
                        name="notas"
                        rows={4}
                        placeholder="Observaciones, referencias, detalles de instalación..."
                        className="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                      />
                    </Seccion>
                  </div>

                  {/* PANEL DERECHO */}
                  <div>
                    <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <h3 className="text-lg font-black">
                        Registro de cliente
                      </h3>

                      <p className="mt-1 text-sm leading-6 text-slate-500">
                        Verifica que la
                        información sea correcta
                        antes de guardar.
                      </p>

                      <div className="my-6 border-t border-slate-100" />

                      <div className="space-y-4 text-sm">
                        <Resumen
                          titulo="Estado"
                          valor="Nuevo registro"
                        />

                        <Resumen
                          titulo="Empresa"
                          valor="SANET"
                        />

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
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  }
                                )}`
                              : "$0.00"
                          }
                        />
                      </div>

                      <div className="mt-7 space-y-3">
                        <button
                          type="submit"
                          disabled={
                            guardando ||
                            cargandoPlanes ||
                            planes.length === 0
                          }
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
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
                            : "Guardar cliente"}
                        </button>

                        <Link
                          href="/clientes"
                          className="flex w-full items-center justify-center rounded-xl border border-slate-200 px-5 py-3.5 font-bold text-slate-600 transition hover:bg-slate-50"
                        >
                          Cancelar
                        </Link>
                      </div>

                      <p className="mt-5 text-center text-xs leading-5 text-slate-400">
                        El cliente será guardado
                        directamente en la base de
                        datos de SANET.
                      </p>
                    </div>
                  </div>
                </div>
              </form>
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
  icono: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 border-b border-slate-100 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          {icono}
        </div>

        <div>
          <h3 className="font-black">
            {titulo}
          </h3>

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
  placeholder,
  type = "text",
  requerido = false,
  icono,
}: {
  etiqueta: string;
  nombre: string;
  placeholder?: string;
  type?: string;
  requerido?: boolean;
  icono?: React.ReactNode;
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
          placeholder={placeholder}
          required={requerido}
          className="w-full bg-transparent px-2 py-3.5 outline-none"
        />
      </div>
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

      <span className="max-w-[180px] text-right font-bold text-slate-900">
        {valor}
      </span>
    </div>
  );
}