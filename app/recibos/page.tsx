"use client";

import Link from "next/link";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Search,
  ReceiptText,
  LoaderCircle,
  Eye,
  Printer,
  CircleDollarSign,
  CalendarDays,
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

export default function RecibosPage() {
  const [pagos, setPagos] =
    useState<Pago[]>([]);

  const [busqueda, setBusqueda] =
    useState("");

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    cargarRecibos();
  }, []);

  async function cargarRecibos() {
    try {
      setCargando(true);
      setError("");

      const respuesta =
        await fetch("/api/pagos", {
          cache: "no-store",
        });

      if (!respuesta.ok) {
        throw new Error(
          "No se pudieron cargar los recibos"
        );
      }

      const datos =
        await respuesta.json();

      setPagos(datos);
    } catch (error) {
      console.error(
        "ERROR CARGANDO RECIBOS:",
        error
      );

      setError(
        "No se pudieron cargar los recibos."
      );
    } finally {
      setCargando(false);
    }
  }

  const recibosFiltrados =
    pagos.filter((pago) => {
      const texto =
        busqueda
          .toLowerCase()
          .trim();

      const folio =
        formatearFolio(
          pago.id
        ).toLowerCase();

      return (
        pago.mensualidad.cliente.nombre
          .toLowerCase()
          .includes(texto) ||
        pago.mensualidad.cliente.telefono
          .toLowerCase()
          .includes(texto) ||
        pago.mensualidad.periodo
          .toLowerCase()
          .includes(texto) ||
        pago.metodo
          .toLowerCase()
          .includes(texto) ||
        folio.includes(texto)
      );
    });

  const totalRecibos =
    pagos.length;

  const totalEmitido =
    useMemo(() => {
      return pagos.reduce(
        (total, pago) =>
          total +
          Number(pago.monto),
        0
      );
    }, [pagos]);

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar />

        <section className="min-w-0 flex-1">
          <Header
            titulo="Recibos"
            descripcion="Comprobantes de pago emitidos por SANET"
          />

          <div className="p-5 lg:p-8">
            <div className="mx-auto max-w-7xl">
              {/* ENCABEZADO */}
              <div className="mb-7">
                <h2 className="text-2xl font-black tracking-tight">
                  Recibos de pago
                </h2>

                <p className="mt-1 text-slate-500">
                  Consulta, imprime y guarda
                  los comprobantes de pago
                  de tus clientes.
                </p>
              </div>

              {/* TARJETAS */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-500">
                        Recibos emitidos
                      </p>

                      <p className="mt-2 text-3xl font-black">
                        {totalRecibos}
                      </p>
                    </div>

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <ReceiptText
                        size={24}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-500">
                        Total comprobado
                      </p>

                      <p className="mt-2 text-3xl font-black">
                        {formatearDinero(
                          totalEmitido
                        )}
                      </p>
                    </div>

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600">
                      <CircleDollarSign
                        size={24}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* TABLA */}
              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">
                  <div>
                    <h3 className="font-black">
                      Historial de recibos
                    </h3>

                    <p className="text-sm text-slate-500">
                      {
                        recibosFiltrados.length
                      }{" "}
                      recibos encontrados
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
                      placeholder="Cliente, folio, periodo..."
                      className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
                    />
                  </div>
                </div>

                {cargando && (
                  <div className="flex items-center justify-center gap-3 py-20">
                    <LoaderCircle
                      className="animate-spin text-blue-600"
                    />

                    <span className="font-semibold text-slate-500">
                      Cargando recibos...
                    </span>
                  </div>
                )}

                {!cargando &&
                  error && (
                    <div className="px-6 py-16 text-center">
                      <p className="font-bold text-red-600">
                        {error}
                      </p>

                      <button
                        type="button"
                        onClick={
                          cargarRecibos
                        }
                        className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 font-bold text-white"
                      >
                        Intentar nuevamente
                      </button>
                    </div>
                  )}

                {!cargando &&
                  !error &&
                  recibosFiltrados.length >
                    0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-6 py-4">
                              Folio
                            </th>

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
                              Total
                            </th>

                            <th className="px-6 py-4">
                              Acciones
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {recibosFiltrados.map(
                            (pago) => (
                              <tr
                                key={
                                  pago.id
                                }
                                className="transition hover:bg-slate-50"
                              >
                                <td className="px-6 py-4">
                                  <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700">
                                    {formatearFolio(
                                      pago.id
                                    )}
                                  </span>
                                </td>

                                <td className="px-6 py-4">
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
                                </td>

                                <td className="px-6 py-4">
                                  {formatearPeriodo(
                                    pago
                                      .mensualidad
                                      .periodo
                                  )}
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
                                  <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                                    {
                                      pago.metodo
                                    }
                                  </span>
                                </td>

                                <td className="px-6 py-4 text-lg font-black text-green-700">
                                  {formatearDinero(
                                    Number(
                                      pago.monto
                                    )
                                  )}
                                </td>

                                <td className="px-6 py-4">
                                  <div className="flex gap-2">
                                    <Link
                                      href={`/recibos/${pago.id}`}
                                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                                    >
                                      <Eye
                                        size={
                                          15
                                        }
                                      />

                                      Ver
                                    </Link>

                                    <Link
                                      href={`/recibos/${pago.id}`}
                                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
                                    >
                                      <Printer
                                        size={
                                          15
                                        }
                                      />

                                      Imprimir
                                    </Link>
                                  </div>
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}

                {!cargando &&
                  !error &&
                  recibosFiltrados.length ===
                    0 && (
                    <div className="px-6 py-16 text-center">
                      <ReceiptText
                        size={44}
                        className="mx-auto text-slate-300"
                      />

                      <p className="mt-4 font-bold">
                        {busqueda
                          ? "No encontramos recibos"
                          : "Todavía no hay recibos"}
                      </p>

                      <p className="mt-1 text-sm text-slate-500">
                        Los recibos se generan
                        automáticamente al
                        registrar pagos.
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

function formatearFolio(
  id: number
) {
  return `SANET-${String(
    id
  ).padStart(6, "0")}`;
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
        month: "long",
        year: "numeric",
      }
    );

  return (
    texto.charAt(0).toUpperCase() +
    texto.slice(1)
  );
}