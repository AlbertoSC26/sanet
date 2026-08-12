"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  ArrowLeft,
  LoaderCircle,
  Printer,
  ReceiptText,
} from "lucide-react";

import { useParams } from "next/navigation";
import Link from "next/link";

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
      direccion: string;
      plan: string;
    };
  };
};

export default function ReciboPage() {
  const params = useParams();

  const id = Number(params.id);

  const [pago, setPago] =
    useState<Pago | null>(null);

  const [cargando, setCargando] =
    useState(true);

  const [error, setError] =
    useState("");

  useEffect(() => {
    if (id) {
      cargarPago();
    }
  }, [id]);

  async function cargarPago() {
    try {
      setCargando(true);
      setError("");

      const respuesta =
        await fetch(`/api/pagos/${id}`, {
          cache: "no-store",
        });

      if (!respuesta.ok) {
        throw new Error(
          "No se pudo cargar el recibo"
        );
      }

      const datos =
        await respuesta.json();

      setPago(datos);
    } catch (error) {
      console.error(
        "ERROR CARGANDO RECIBO:",
        error
      );

      setError(
        "No se pudo cargar el recibo."
      );
    } finally {
      setCargando(false);
    }
  }

  function imprimirRecibo() {
    window.print();
  }

  if (cargando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-5 shadow-sm">
          <LoaderCircle
            className="animate-spin text-blue-600"
          />

          <span className="font-semibold text-slate-600">
            Cargando recibo...
          </span>
        </div>
      </main>
    );
  }

  if (error || !pago) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <ReceiptText
            size={42}
            className="mx-auto text-slate-300"
          />

          <p className="mt-4 font-black text-slate-800">
            No se pudo abrir el recibo
          </p>

          <p className="mt-2 text-sm text-slate-500">
            {error}
          </p>

          <Link
            href="/pagos"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white"
          >
            <ArrowLeft size={18} />
            Volver a pagos
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-5 print:bg-white print:p-0">
      {/* BOTONES */}
      <div className="mx-auto mb-5 flex max-w-3xl items-center justify-between print:hidden">
        <Link
          href="/pagos"
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-bold text-slate-700 shadow-sm"
        >
          <ArrowLeft size={18} />
          Volver
        </Link>

        <button
          type="button"
          onClick={imprimirRecibo}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 font-bold text-white shadow-sm transition hover:bg-blue-700"
        >
          <Printer size={18} />
          Imprimir / PDF
        </button>
      </div>

      {/* RECIBO */}
      <section className="mx-auto max-w-3xl overflow-hidden rounded-3xl bg-white shadow-xl print:max-w-none print:rounded-none print:shadow-none">
        {/* CABECERA */}
        <div className="border-b border-slate-200 px-8 py-8 md:px-12">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white">
                  <ReceiptText size={25} />
                </div>

                <div>
                  <h1 className="text-3xl font-black tracking-tight text-slate-900">
                    SANET
                  </h1>

                  <p className="text-sm font-semibold text-slate-500">
                    Servicio de Internet
                  </p>
                </div>
              </div>
            </div>

            <div className="text-left md:text-right">
              <p className="text-sm font-bold uppercase tracking-widest text-slate-400">
                Recibo de pago
              </p>

              <p className="mt-2 text-xl font-black text-slate-900">
                {formatearFolio(
                  pago.id
                )}
              </p>
            </div>
          </div>
        </div>

        {/* INFORMACIÓN */}
        <div className="px-8 py-8 md:px-12">
          <div className="grid gap-6 md:grid-cols-2">
            <Bloque
              titulo="Cliente"
              valor={
                pago.mensualidad.cliente
                  .nombre
              }
            />

            <Bloque
              titulo="Teléfono"
              valor={
                pago.mensualidad.cliente
                  .telefono
              }
            />

            <Bloque
              titulo="Periodo"
              valor={formatearPeriodo(
                pago.mensualidad.periodo
              )}
            />

            <Bloque
              titulo="Fecha de pago"
              valor={formatearFecha(
                pago.fechaPago
              )}
            />

            <Bloque
              titulo="Plan"
              valor={
                pago.mensualidad.cliente
                  .plan
              }
            />

            <Bloque
              titulo="Método de pago"
              valor={pago.metodo}
            />
          </div>

          {pago.referencia && (
            <div className="mt-6 rounded-2xl bg-slate-50 p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Referencia
              </p>

              <p className="mt-2 font-bold text-slate-800">
                {pago.referencia}
              </p>
            </div>
          )}

          {/* TOTAL */}
          <div className="mt-8 rounded-2xl border border-green-200 bg-green-50 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-green-700">
                  Total pagado
                </p>

                <p className="mt-1 text-xs text-green-600">
                  Pago recibido correctamente
                </p>
              </div>

              <p className="text-3xl font-black text-green-700">
                {formatearDinero(
                  Number(pago.monto)
                )}
              </p>
            </div>
          </div>

          {pago.notas && (
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Notas
              </p>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {pago.notas}
              </p>
            </div>
          )}

          {/* PIE */}
          <div className="mt-10 border-t border-slate-200 pt-6 text-center">
            <p className="font-bold text-slate-700">
              Gracias por su pago.
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Este documento sirve como
              comprobante del pago registrado
              en SANET.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

function Bloque({
  titulo,
  valor,
}: {
  titulo: string;
  valor: string;
}) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
        {titulo}
      </p>

      <p className="mt-2 font-bold text-slate-800">
        {valor || "—"}
      </p>
    </div>
  );
}

function formatearFolio(id: number) {
  return `SANET-${String(id).padStart(
    6,
    "0"
  )}`;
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
    month: "long",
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