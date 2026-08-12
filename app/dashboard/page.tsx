"use client";

import Link from "next/link";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Users,
  CircleCheck,
  TriangleAlert,
  TrendingUp,
  Search,
  UserPlus,
  LoaderCircle,
  WalletCards,
  CircleDollarSign,
  Clock,
  ArrowRight,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";

type Usuario = {
  id: number;
  nombre: string;
  usuario: string;
  rol: string;
};

type Cliente = {
  id: number;
  nombre: string;
  telefono: string;
  plan: string;
  mensualidad: number;
  estado: string;
  creadoEn: string;
};

type PagoMensualidad = {
  id: number;
  monto: number;
  fechaPago: string;
};

type Mensualidad = {
  id: number;
  clienteId: number;
  periodo: string;
  monto: number;
  fechaVencimiento: string;
  estado: string;
  totalPagado: number;
  saldoPendiente: number;

  cliente: Cliente;

  pagos: PagoMensualidad[];
};

type Pago = {
  id: number;
  monto: number;
  metodo: string;
  referencia: string | null;
  fechaPago: string;

  mensualidad: {
    id: number;
    periodo: string;

    cliente: {
      id: number;
      nombre: string;
      telefono: string;
      plan: string;
    };
  };
};

export default function DashboardPage() {
  const [clientes, setClientes] =
    useState<Cliente[]>([]);

  const [
    mensualidades,
    setMensualidades,
  ] = useState<Mensualidad[]>([]);

  const [pagos, setPagos] =
    useState<Pago[]>([]);

  const [
    usuarioActual,
    setUsuarioActual,
  ] = useState<Usuario | null>(null);

  const [busqueda, setBusqueda] =
    useState("");

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    cargarDashboard();
  }, []);

  async function cargarDashboard() {
    try {
      setCargando(true);
      setError("");

      const [
        respuestaClientes,
        respuestaMensualidades,
        respuestaPagos,
        respuestaUsuario,
      ] = await Promise.all([
        fetch("/api/clientes", {
          cache: "no-store",
        }),

        fetch("/api/mensualidades", {
          cache: "no-store",
        }),

        fetch("/api/pagos", {
          cache: "no-store",
        }),

        fetch("/api/auth/me", {
          cache: "no-store",
        }),
      ]);

      if (
        !respuestaClientes.ok ||
        !respuestaMensualidades.ok ||
        !respuestaPagos.ok ||
        !respuestaUsuario.ok
      ) {
        throw new Error(
          "No se pudo cargar la información del dashboard"
        );
      }

      const datosClientes =
        await respuestaClientes.json();

      const datosMensualidades =
        await respuestaMensualidades.json();

      const datosPagos =
        await respuestaPagos.json();

      const datosUsuario =
        await respuestaUsuario.json();

      setClientes(datosClientes);

      setMensualidades(
        datosMensualidades
      );

      setPagos(datosPagos);

      setUsuarioActual(
        datosUsuario.usuario ?? null
      );
    } catch (error) {
      console.error(
        "ERROR DASHBOARD:",
        error
      );

      setError(
        "No se pudo cargar el resumen de SANET."
      );
    } finally {
      setCargando(false);
    }
  }

  const hoy = new Date();

  const periodoActual =
    useMemo(() => {
      const fecha = new Date();

      const anio =
        fecha.getFullYear();

      const mes = String(
        fecha.getMonth() + 1
      ).padStart(2, "0");

      return `${anio}-${mes}`;
    }, []);

  const saludo =
    useMemo(() => {
      const hora =
        new Date().getHours();

      if (hora < 12) {
        return "Buenos días";
      }

      if (hora < 19) {
        return "Buenas tardes";
      }

      return "Buenas noches";
    }, []);

  const primerNombre =
    usuarioActual?.nombre
      ?.trim()
      .split(" ")[0] || "";

  /*
   * CLIENTES
   */

  const totalClientes =
    clientes.length;

  const clientesActivos =
    clientes.filter(
      (cliente) =>
        cliente.estado
          .toLowerCase() ===
        "activo"
    ).length;

  const clientesSuspendidos =
    clientes.filter(
      (cliente) =>
        cliente.estado
          .toLowerCase() ===
        "suspendido"
    ).length;

  const porcentajeActivos =
    totalClientes > 0
      ? Math.round(
          (clientesActivos /
            totalClientes) *
            100
        )
      : 0;

  /*
   * ADEUDO GENERAL
   */

  const adeudoPendiente =
    mensualidades.reduce(
      (total, mensualidad) =>
        total +
        Number(
          mensualidad.saldoPendiente ||
            0
        ),
      0
    );

  const clientesConAdeudo =
    new Set(
      mensualidades
        .filter(
          (mensualidad) =>
            Number(
              mensualidad.saldoPendiente
            ) > 0
        )
        .map(
          (mensualidad) =>
            mensualidad.clienteId
        )
    ).size;

  /*
   * PAGOS RECIBIDOS ESTE MES
   */

  const pagosEsteMes =
    pagos.filter((pago) => {
      const fecha =
        new Date(pago.fechaPago);

      return (
        fecha.getFullYear() ===
          hoy.getFullYear() &&
        fecha.getMonth() ===
          hoy.getMonth()
      );
    });

  const cobradoEsteMes =
    pagosEsteMes.reduce(
      (total, pago) =>
        total +
        Number(pago.monto),
      0
    );

  /*
   * MENSUALIDADES DEL MES
   */

  const mensualidadesMes =
    mensualidades.filter(
      (mensualidad) =>
        mensualidad.periodo ===
        periodoActual
    );

  const totalFacturadoMes =
    mensualidadesMes.reduce(
      (total, mensualidad) =>
        total +
        Number(mensualidad.monto),
      0
    );

  const totalPagadoCargosMes =
    mensualidadesMes.reduce(
      (total, mensualidad) =>
        total +
        Number(
          mensualidad.totalPagado ||
            0
        ),
      0
    );

  const saldoPendienteMes =
    mensualidadesMes.reduce(
      (total, mensualidad) =>
        total +
        Number(
          mensualidad.saldoPendiente ||
            0
        ),
      0
    );

  const mensualidadesPagadas =
    mensualidadesMes.filter(
      (mensualidad) =>
        Number(
          mensualidad.saldoPendiente
        ) <= 0
    );

  const mensualidadesVencidas =
    mensualidadesMes.filter(
      (mensualidad) =>
        Number(
          mensualidad.saldoPendiente
        ) > 0 &&
        new Date(
          mensualidad.fechaVencimiento
        ) < hoy
    );

  const mensualidadesPendientes =
    mensualidadesMes.filter(
      (mensualidad) =>
        Number(
          mensualidad.saldoPendiente
        ) > 0 &&
        new Date(
          mensualidad.fechaVencimiento
        ) >= hoy
    );

  const montoPagadoMes =
    mensualidadesPagadas.reduce(
      (total, mensualidad) =>
        total +
        Number(mensualidad.monto),
      0
    );

  const montoPendienteMes =
    mensualidadesPendientes.reduce(
      (total, mensualidad) =>
        total +
        Number(
          mensualidad.saldoPendiente
        ),
      0
    );

  const montoVencidoMes =
    mensualidadesVencidas.reduce(
      (total, mensualidad) =>
        total +
        Number(
          mensualidad.saldoPendiente
        ),
      0
    );

  const porcentajeCobrado =
    totalFacturadoMes > 0
      ? Math.min(
          100,
          Math.round(
            (totalPagadoCargosMes /
              totalFacturadoMes) *
              100
          )
        )
      : 0;

  /*
   * CLIENTES RECIENTES
   */

  const clientesFiltrados =
    clientes
      .filter((cliente) => {
        const texto =
          busqueda
            .toLowerCase()
            .trim();

        return (
          cliente.nombre
            .toLowerCase()
            .includes(texto) ||
          cliente.telefono
            .toLowerCase()
            .includes(texto) ||
          cliente.plan
            .toLowerCase()
            .includes(texto) ||
          cliente.estado
            .toLowerCase()
            .includes(texto)
        );
      })
      .slice(0, 8);

  if (cargando) {
    return (
      <main className="min-h-screen bg-slate-100 text-slate-900">
        <div className="flex min-h-screen">
          <Sidebar />

          <section className="min-w-0 flex-1">
            <Header
              titulo="Dashboard"
              descripcion="Resumen general de SANET"
            />

            <div className="flex min-h-[70vh] items-center justify-center">
              <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-5 shadow-sm">
                <LoaderCircle
                  size={24}
                  className="animate-spin text-blue-600"
                />

                <span className="font-semibold text-slate-500">
                  Cargando información
                  de SANET...
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar />

        <section className="min-w-0 flex-1">
          <Header
            titulo="Dashboard"
            descripcion="Resumen general de SANET"
          />

          <div className="p-5 lg:p-8">
            {/* ERROR */}
            {error && (
              <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-5">
                <p className="font-bold text-red-700">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={
                    cargarDashboard
                  }
                  className="mt-3 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white"
                >
                  Intentar nuevamente
                </button>
              </div>
            )}

            {/* BIENVENIDA */}
            <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-2xl font-black tracking-tight">
                  {saludo}
                  {primerNombre
                    ? `, ${primerNombre}`
                    : ""}{" "}
                  👋
                </h2>

                <p className="mt-1 text-slate-500">
                  Aquí tienes el estado
                  actual de SANET.
                </p>

                {usuarioActual && (
                  <p className="mt-2 text-xs font-semibold text-slate-400">
                    Sesión iniciada como{" "}
                    {usuarioActual.rol ===
                    "ADMIN"
                      ? "Administrador"
                      : "Cobrador"}
                  </p>
                )}
              </div>

              <Link
                href="/clientes/nuevo"
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                <UserPlus size={19} />
                Nuevo cliente
              </Link>
            </div>

            {/* TARJETAS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Tarjeta
                titulo="Clientes"
                valor={String(
                  totalClientes
                )}
                detalle={`${clientesActivos} activos actualmente`}
                icono={
                  <Users size={22} />
                }
                estilo="bg-blue-50 text-blue-600"
              />

              <Tarjeta
                titulo="Clientes activos"
                valor={String(
                  clientesActivos
                )}
                detalle={`${porcentajeActivos}% del total`}
                icono={
                  <CircleCheck
                    size={22}
                  />
                }
                estilo="bg-green-50 text-green-600"
              />

              <Tarjeta
                titulo="Adeudo pendiente"
                valor={formatearDinero(
                  adeudoPendiente
                )}
                detalle={`${clientesConAdeudo} clientes con saldo`}
                icono={
                  <TriangleAlert
                    size={22}
                  />
                }
                estilo="bg-orange-50 text-orange-600"
              />

              <Tarjeta
                titulo="Cobrado este mes"
                valor={formatearDinero(
                  cobradoEsteMes
                )}
                detalle={`${pagosEsteMes.length} pagos recibidos`}
                icono={
                  <TrendingUp
                    size={22}
                  />
                }
                estilo="bg-purple-50 text-purple-600"
              />
            </div>

            {/* COBRANZA + ALERTAS */}
            <div className="mt-6 grid gap-6 xl:grid-cols-3">
              {/* COBRANZA */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-lg font-black">
                      Cobranza del mes
                    </h3>

                    <p className="text-sm text-slate-500">
                      Estado actual de las
                      mensualidades de{" "}
                      {formatearPeriodo(
                        periodoActual
                      )}
                    </p>
                  </div>

                  <span className="w-fit rounded-lg bg-green-50 px-3 py-1 text-sm font-bold text-green-700">
                    {porcentajeCobrado}%
                    cobrado
                  </span>
                </div>

                <div className="mt-8">
                  <div className="mb-2 flex flex-col justify-between gap-1 text-sm sm:flex-row">
                    <span className="font-semibold text-slate-600">
                      {formatearDinero(
                        totalPagadoCargosMes
                      )}{" "}
                      cobrados
                    </span>

                    <span className="text-slate-500">
                      Facturado{" "}
                      {formatearDinero(
                        totalFacturadoMes
                      )}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-500"
                      style={{
                        width: `${porcentajeCobrado}%`,
                      }}
                    />
                  </div>

                  <div className="mt-3 flex justify-between text-xs text-slate-500">
                    <span>
                      Saldo pendiente:{" "}
                      {formatearDinero(
                        saldoPendienteMes
                      )}
                    </span>

                    <span>
                      {
                        mensualidadesMes.length
                      }{" "}
                      mensualidades
                    </span>
                  </div>
                </div>

                <div className="mt-8 grid gap-4 sm:grid-cols-3">
                  <MiniDato
                    titulo="Pagadas"
                    valor={String(
                      mensualidadesPagadas.length
                    )}
                    detalle={formatearDinero(
                      montoPagadoMes
                    )}
                    estilo="text-green-700"
                  />

                  <MiniDato
                    titulo="Pendientes"
                    valor={String(
                      mensualidadesPendientes.length
                    )}
                    detalle={formatearDinero(
                      montoPendienteMes
                    )}
                    estilo="text-orange-700"
                  />

                  <MiniDato
                    titulo="Vencidas"
                    valor={String(
                      mensualidadesVencidas.length
                    )}
                    detalle={formatearDinero(
                      montoVencidoMes
                    )}
                    estilo="text-red-700"
                  />
                </div>

                <Link
                  href="/cobranza"
                  className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-blue-600 transition hover:text-blue-700"
                >
                  Ir a Cobranza

                  <ArrowRight
                    size={16}
                  />
                </Link>
              </div>

              {/* ALERTAS */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-lg font-black">
                  Alertas
                </h3>

                <p className="text-sm text-slate-500">
                  Situaciones que requieren
                  atención
                </p>

                <div className="mt-5 space-y-3">
                  <Alerta
                    titulo={`${mensualidadesPendientes.length} mensualidades pendientes`}
                    texto={`${formatearDinero(
                      montoPendienteMes
                    )} por cobrar este mes`}
                    tipo="pendiente"
                  />

                  <Alerta
                    titulo={`${mensualidadesVencidas.length} mensualidades vencidas`}
                    texto={`${formatearDinero(
                      montoVencidoMes
                    )} actualmente vencidos`}
                    tipo="vencido"
                  />

                  <Alerta
                    titulo={`${clientesSuspendidos} clientes suspendidos`}
                    texto="Clientes con servicio marcado como suspendido"
                    tipo="suspendido"
                  />
                </div>
              </div>
            </div>

            {/* PAGOS + CLIENTES */}
            <div className="mt-6 grid gap-6 xl:grid-cols-3">
              {/* PAGOS RECIENTES */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-black">
                      Pagos recientes
                    </h3>

                    <p className="text-sm text-slate-500">
                      Últimos movimientos
                    </p>
                  </div>

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600">
                    <CircleDollarSign
                      size={20}
                    />
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  {pagos.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 p-5 text-center">
                      <WalletCards
                        size={28}
                        className="mx-auto text-slate-300"
                      />

                      <p className="mt-2 text-sm font-semibold text-slate-500">
                        No hay pagos
                        registrados.
                      </p>
                    </div>
                  ) : (
                    pagos
                      .slice(0, 5)
                      .map((pago) => (
                        <Link
                          href={`/recibos/${pago.id}`}
                          key={pago.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold">
                              {
                                pago
                                  .mensualidad
                                  .cliente
                                  .nombre
                              }
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {formatearFecha(
                                pago.fechaPago
                              )}{" "}
                              · {pago.metodo}
                            </p>
                          </div>

                          <p className="whitespace-nowrap font-black text-green-700">
                            {formatearDinero(
                              pago.monto
                            )}
                          </p>
                        </Link>
                      ))
                  )}
                </div>

                <Link
                  href="/pagos"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-blue-600"
                >
                  Ver todos los pagos

                  <ArrowRight
                    size={16}
                  />
                </Link>
              </div>

              {/* CLIENTES RECIENTES */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-6 md:flex-row md:items-center">
                  <div>
                    <h3 className="text-lg font-black">
                      Clientes recientes
                    </h3>

                    <p className="text-sm text-slate-500">
                      Últimos clientes
                      registrados
                    </p>
                  </div>

                  <div className="flex items-center rounded-xl border border-slate-200 px-3">
                    <Search
                      size={18}
                      className="text-slate-400"
                    />

                    <input
                      value={busqueda}
                      onChange={(e) =>
                        setBusqueda(
                          e.target.value
                        )
                      }
                      placeholder="Buscar cliente..."
                      className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
                    />
                  </div>
                </div>

                {clientesFiltrados.length ===
                0 ? (
                  <div className="px-6 py-14 text-center">
                    <Users
                      size={38}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-3 font-bold">
                      No encontramos clientes
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-6 py-4">
                            Cliente
                          </th>

                          <th className="px-6 py-4">
                            Plan
                          </th>

                          <th className="px-6 py-4">
                            Mensualidad
                          </th>

                          <th className="px-6 py-4">
                            Estado
                          </th>

                          <th className="px-6 py-4"></th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {clientesFiltrados.map(
                          (cliente) => (
                            <tr
                              key={
                                cliente.id
                              }
                              className="transition hover:bg-slate-50"
                            >
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                                    {cliente.nombre
                                      .charAt(0)
                                      .toUpperCase()}
                                  </div>

                                  <div>
                                    <p className="font-bold">
                                      {
                                        cliente.nombre
                                      }
                                    </p>

                                    <p className="mt-1 text-xs text-slate-500">
                                      {
                                        cliente.telefono
                                      }
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="px-6 py-4 text-sm text-slate-600">
                                {
                                  cliente.plan
                                }
                              </td>

                              <td className="px-6 py-4 font-bold">
                                {formatearDinero(
                                  Number(
                                    cliente.mensualidad
                                  )
                                )}
                              </td>

                              <td className="px-6 py-4">
                                <Estado
                                  estado={
                                    cliente.estado
                                  }
                                />
                              </td>

                              <td className="px-6 py-4">
                                <Link
                                  href={`/clientes/${cliente.id}`}
                                  className="inline-flex items-center gap-1 text-sm font-bold text-blue-600 transition hover:text-blue-700"
                                >
                                  Ver

                                  <ArrowRight
                                    size={
                                      15
                                    }
                                  />
                                </Link>
                              </td>
                            </tr>
                          )
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="border-t border-slate-100 p-4 text-center">
                  <Link
                    href="/clientes"
                    className="inline-flex items-center gap-2 text-sm font-bold text-blue-600"
                  >
                    Ver todos los clientes

                    <ArrowRight
                      size={16}
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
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
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-500">
            {titulo}
          </p>

          <p className="mt-2 text-3xl font-black tracking-tight">
            {valor}
          </p>

          <p className="mt-2 text-xs text-slate-500">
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

function MiniDato({
  titulo,
  valor,
  detalle,
  estilo,
}: {
  titulo: string;
  valor: string;
  detalle: string;
  estilo: string;
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-sm text-slate-500">
        {titulo}
      </p>

      <p
        className={`mt-1 text-xl font-black ${estilo}`}
      >
        {valor}
      </p>

      <p className="mt-1 text-xs text-slate-500">
        {detalle}
      </p>
    </div>
  );
}

function Alerta({
  titulo,
  texto,
  tipo,
}: {
  titulo: string;
  texto: string;
  tipo:
    | "pendiente"
    | "vencido"
    | "suspendido";
}) {
  const estilo =
    tipo === "vencido"
      ? "bg-red-50 text-red-600"
      : tipo === "suspendido"
        ? "bg-slate-100 text-slate-600"
        : "bg-orange-50 text-orange-600";

  const Icono =
    tipo === "vencido"
      ? TriangleAlert
      : tipo === "suspendido"
        ? Users
        : Clock;

  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
      <div className="flex gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${estilo}`}
        >
          <Icono size={17} />
        </div>

        <div>
          <p className="text-sm font-bold">
            {titulo}
          </p>

          <p className="mt-1 text-xs text-slate-500">
            {texto}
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
  const estadoNormalizado =
    estado.toLowerCase();

  const estilo =
    estadoNormalizado === "activo"
      ? "bg-green-50 text-green-700"
      : estadoNormalizado ===
          "suspendido"
        ? "bg-red-50 text-red-700"
        : "bg-orange-50 text-orange-700";

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${estilo}`}
    >
      {estado}
    </span>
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

function formatearFecha(
  fecha: string
) {
  return new Date(
    fecha
  ).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatearPeriodo(
  periodo: string
) {
  const [anio, mes] =
    periodo.split("-");

  if (!anio || !mes) {
    return periodo;
  }

  const fecha = new Date(
    Number(anio),
    Number(mes) - 1,
    1
  );

  const texto =
    fecha.toLocaleDateString(
      "es-MX",
      {
        month: "long",
        year: "numeric",
      }
    );

  return (
    texto.charAt(0).toUpperCase() +
    texto.slice(1)
  );
}