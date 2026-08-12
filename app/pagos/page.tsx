"use client";

import Link from "next/link";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Search,
  CircleDollarSign,
  Banknote,
  Landmark,
  CreditCard,
  LoaderCircle,
  ReceiptText,
  CalendarDays,
  Eye,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";

type Pago = {
  id: number;
  monto: number;
  metodo: string;
  referencia: string | null;
  fechaPago: string;
  notas: string | null;

  mensualidad: {
    id: number;
    periodo: string;
    monto: number;

    cliente: {
      id: number;
      nombre: string;
      telefono: string;
      plan: string;
    };
  };
};

export default function PagosPage() {
  const [pagos, setPagos] =
    useState<Pago[]>([]);

  const [busqueda, setBusqueda] =
    useState("");

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    cargarPagos();
  }, []);

  async function cargarPagos() {
    try {
      setCargando(true);
      setError("");

      const respuesta =
        await fetch("/api/pagos", {
          cache: "no-store",
        });

      if (!respuesta.ok) {
        throw new Error(
          "No se pudieron cargar los pagos"
        );
      }

      const datos =
        await respuesta.json();

      setPagos(datos);
    } catch (error) {
      console.error(
        "ERROR CARGANDO PAGOS:",
        error
      );

      setError(
        "No se pudieron cargar los pagos."
      );
    } finally {
      setCargando(false);
    }
  }

  const pagosFiltrados =
    pagos.filter((pago) => {
      const texto =
        busqueda
          .toLowerCase()
          .trim();

      return (
        pago.mensualidad.cliente.nombre
          .toLowerCase()
          .includes(texto) ||
        pago.mensualidad.cliente.telefono
          .toLowerCase()
          .includes(texto) ||
        pago.metodo
          .toLowerCase()
          .includes(texto) ||
        pago.mensualidad.periodo
          .toLowerCase()
          .includes(texto) ||
        (pago.referencia || "")
          .toLowerCase()
          .includes(texto)
      );
    });

  const totalCobrado =
    useMemo(() => {
      return pagos.reduce(
        (total, pago) =>
          total +
          Number(pago.monto),
        0
      );
    }, [pagos]);

  const pagosEfectivo =
    pagos.filter(
      (pago) =>
        pago.metodo === "Efectivo"
    ).length;

  const pagosTransferencia =
    pagos.filter(
      (pago) =>
        pago.metodo ===
        "Transferencia"
    ).length;

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar />

        <section className="min-w-0 flex-1">
          <Header
            titulo="Pagos"
            descripcion="Historial de pagos recibidos en SANET"
          />

          <div className="p-5 lg:p-8">
            <div className="mx-auto max-w-7xl">
              {/* ENCABEZADO */}
              <div className="mb-7">
                <h2 className="text-2xl font-black tracking-tight">
                  Pagos recibidos
                </h2>

                <p className="mt-1 text-slate-500">
                  Consulta todos los pagos
                  registrados en el sistema.
                </p>
              </div>

              {/* TARJETAS */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Tarjeta
                  titulo="Total cobrado"
                  valor={formatearDinero(
                    totalCobrado
                  )}
                  icono={
                    <CircleDollarSign
                      size={22}
                    />
                  }
                  estilo="bg-green-50 text-green-600"
                />

                <Tarjeta
                  titulo="Pagos registrados"
                  valor={String(
                    pagos.length
                  )}
                  icono={
                    <ReceiptText
                      size={22}
                    />
                  }
                  estilo="bg-blue-50 text-blue-600"
                />

                <Tarjeta
                  titulo="Efectivo"
                  valor={String(
                    pagosEfectivo
                  )}
                  icono={
                    <Banknote
                      size={22}
                    />
                  }
                  estilo="bg-orange-50 text-orange-600"
                />

                <Tarjeta
                  titulo="Transferencias"
                  valor={String(
                    pagosTransferencia
                  )}
                  icono={
                    <Landmark
                      size={22}
                    />
                  }
                  estilo="bg-purple-50 text-purple-600"
                />
              </div>

              {/* TABLA */}
              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">
                  <div>
                    <h3 className="font-black">
                      Historial de pagos
                    </h3>

                    <p className="text-sm text-slate-500">
                      {
                        pagosFiltrados.length
                      }{" "}
                      registros encontrados
                    </p>
                  </div>

                  <div className="flex items-center rounded-xl border border-slate-200 px-3 md:w-80">
                    <Search
                      size={18}
                      className="text-slate-400"
                    />

                    <input
                      type="text"
                      value={busqueda}
                      onChange={(e) =>
                        setBusqueda(
                          e.target.value
                        )
                      }
                      placeholder="Buscar pago..."
                      className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
                    />
                  </div>
                </div>

                {/* CARGANDO */}
                {cargando && (
                  <div className="flex items-center justify-center gap-3 py-20">
                    <LoaderCircle
                      size={25}
                      className="animate-spin text-blue-600"
                    />

                    <span className="font-semibold text-slate-500">
                      Cargando pagos...
                    </span>
                  </div>
                )}

                {/* ERROR */}
                {!cargando &&
                  error && (
                    <div className="px-6 py-16 text-center">
                      <p className="font-bold text-red-600">
                        {error}
                      </p>

                      <button
                        type="button"
                        onClick={
                          cargarPagos
                        }
                        className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 font-bold text-white"
                      >
                        Intentar nuevamente
                      </button>
                    </div>
                  )}

                {/* TABLA */}
                {!cargando &&
                  !error &&
                  pagosFiltrados.length >
                    0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-6 py-4">
                              Cliente
                            </th>

                            <th className="px-6 py-4">
                              Periodo
                            </th>

                            <th className="px-6 py-4">
                              Fecha
                            </th>

                            <th className="px-6 py-4">
                              Método
                            </th>

                            <th className="px-6 py-4">
                              Referencia
                            </th>

                            <th className="px-6 py-4">
                              Monto
                            </th>

                            <th className="px-6 py-4">
                              Recibo
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {pagosFiltrados.map(
                            (pago) => (
                              <tr
                                key={
                                  pago.id
                                }
                                className="transition hover:bg-slate-50"
                              >
                                <td className="px-6 py-4">
                                  <div>
                                    <p className="font-bold">
                                      {
                                        pago
                                          .mensualidad
                                          .cliente
                                          .nombre
                                      }
                                    </p>

                                    <p className="mt-1 text-xs text-slate-500">
                                      {
                                        pago
                                          .mensualidad
                                          .cliente
                                          .telefono
                                      }
                                    </p>
                                  </div>
                                </td>

                                <td className="px-6 py-4">
                                  <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                                    {formatearPeriodo(
                                      pago
                                        .mensualidad
                                        .periodo
                                    )}
                                  </span>
                                </td>

                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-2 text-sm text-slate-600">
                                    <CalendarDays
                                      size={
                                        16
                                      }
                                    />

                                    {formatearFecha(
                                      pago.fechaPago
                                    )}
                                  </div>
                                </td>

                                <td className="px-6 py-4">
                                  <MetodoPago
                                    metodo={
                                      pago.metodo
                                    }
                                  />
                                </td>

                                <td className="px-6 py-4 text-sm text-slate-500">
                                  {pago.referencia ||
                                    "—"}
                                </td>

                                <td className="px-6 py-4 text-lg font-black text-green-700">
                                  {formatearDinero(
                                    Number(
                                      pago.monto
                                    )
                                  )}
                                </td>

                                <td className="px-6 py-4">
                                  <Link
                                    href={`/recibos/${pago.id}`}
                                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                                  >
                                    <Eye
                                      size={15}
                                    />
                                    Ver recibo
                                  </Link>
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}

                {/* VACÍO */}
                {!cargando &&
                  !error &&
                  pagosFiltrados.length ===
                    0 && (
                    <div className="px-6 py-16 text-center">
                      <ReceiptText
                        size={42}
                        className="mx-auto text-slate-300"
                      />

                      <p className="mt-4 font-bold text-slate-700">
                        {busqueda
                          ? "No encontramos pagos"
                          : "Todavía no hay pagos registrados"}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Los pagos registrados
                        desde Cobranza aparecerán
                        aquí.
                      </p>
                    </div>
                  )}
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
  icono,
  estilo,
}: {
  titulo: string;
  valor: string;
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

          <p className="mt-2 text-2xl font-black">
            {valor}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${estilo}`}
        >
          {icono}
        </div>
      </div>
    </div>
  );
}

function MetodoPago({
  metodo,
}: {
  metodo: string;
}) {
  const Icono =
    metodo === "Efectivo"
      ? Banknote
      : metodo ===
          "Transferencia"
        ? Landmark
        : CreditCard;

  return (
    <div className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
      <Icono size={15} />
      {metodo}
    </div>
  );
}

function formatearDinero(
  cantidad: number
) {
  return Number(
    cantidad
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
        month: "short",
        year: "numeric",
      }
    );

  return (
    texto.charAt(0).toUpperCase() +
    texto.slice(1)
  );
}