"use client";

import {
  FormEvent,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Search,
  CircleDollarSign,
  WalletCards,
  TriangleAlert,
  CircleCheck,
  Clock,
  Plus,
  LoaderCircle,
  X,
  ReceiptText,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";

type Cliente = {
  id: number;
  nombre: string;
  telefono: string;
  plan: string;
  mensualidad: number;
  diaCorte: number;
  estado: string;
};

type Pago = {
  id: number;
  monto: number;
  metodo: string;
  referencia: string | null;
  fechaPago: string;
};

type Mensualidad = {
  id: number;
  clienteId: number;
  periodo: string;
  monto: number;
  fechaVencimiento: string;
  estado: string;

  cliente: Cliente;

  pagos: Pago[];

  totalPagado: number;
  saldoPendiente: number;
};

export default function CobranzaPage() {
  const [clientes, setClientes] =
    useState<Cliente[]>([]);

  const [
    mensualidades,
    setMensualidades,
  ] = useState<Mensualidad[]>([]);


  const [
  generandoMensualidades,
  setGenerandoMensualidades,
] = useState(false);


  const [busqueda, setBusqueda] =
    useState("");

  const [cargando, setCargando] =
    useState(true);

  const [
    creandoMensualidad,
    setCreandoMensualidad,
  ] = useState(false);

  const [
    mensualidadPago,
    setMensualidadPago,
  ] = useState<Mensualidad | null>(
    null
  );

  const [registrandoPago, setRegistrandoPago] =
    useState(false);

  useEffect(() => {
    cargarDatos();
  }, []);

  async function cargarDatos() {
    try {
      setCargando(true);

      const [
        respuestaClientes,
        respuestaMensualidades,
      ] = await Promise.all([
        fetch("/api/clientes", {
          cache: "no-store",
        }),

        fetch("/api/mensualidades", {
          cache: "no-store",
        }),
      ]);

      if (
        !respuestaClientes.ok ||
        !respuestaMensualidades.ok
      ) {
        throw new Error(
          "No se pudo cargar la información"
        );
      }

      const datosClientes =
        await respuestaClientes.json();

      const datosMensualidades =
        await respuestaMensualidades.json();

      setClientes(datosClientes);
      setMensualidades(
        datosMensualidades
      );
    } catch (error) {
      console.error(
        "ERROR CARGANDO COBRANZA:",
        error
      );

      alert(
        "No se pudo cargar la información de cobranza."
      );
    } finally {
      setCargando(false);
    }
  }



async function generarMensualidadesMes() {
  try {
    setGenerandoMensualidades(true);

    const respuesta = await fetch(
      "/api/mensualidades/generar",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          periodo: periodoActual,
        }),
      }
    );

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        resultado.error ||
          "No se pudieron generar las mensualidades"
      );
    }

    alert(
      `Proceso completado.\n\nCreadas: ${resultado.creadas}\nOmitidas: ${resultado.omitidas}`
    );

    await cargarDatos();
  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : "No se pudieron generar las mensualidades"
    );
  } finally {
    setGenerandoMensualidades(false);
  }
}





  async function crearMensualidad(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    try {
      setCreandoMensualidad(true);

      const formulario =
        event.currentTarget;

      const formData =
        new FormData(formulario);

      const datos =
        Object.fromEntries(
          formData.entries()
        );

      const respuesta = await fetch(
        "/api/mensualidades",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify(datos),
        }
      );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.error ||
            "No se pudo crear la mensualidad"
        );
      }

      alert(
        "Mensualidad creada correctamente."
      );

      formulario.reset();

      await cargarDatos();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo crear la mensualidad"
      );
    } finally {
      setCreandoMensualidad(false);
    }
  }

  async function registrarPago(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!mensualidadPago) {
      return;
    }

    try {
      setRegistrandoPago(true);

      const formulario =
        event.currentTarget;

      const formData =
        new FormData(formulario);

      const datos =
        Object.fromEntries(
          formData.entries()
        );

      const respuesta = await fetch(
        "/api/pagos",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            ...datos,

            mensualidadId:
              mensualidadPago.id,
          }),
        }
      );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.error ||
            "No se pudo registrar el pago"
        );
      }

      alert(
        "Pago registrado correctamente."
      );

      setMensualidadPago(null);

      await cargarDatos();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el pago"
      );
    } finally {
      setRegistrandoPago(false);
    }
  }

  const mensualidadesFiltradas =
    mensualidades.filter(
      (mensualidad) => {
        const texto =
          busqueda
            .toLowerCase()
            .trim();

        return (
          mensualidad.cliente.nombre
            .toLowerCase()
            .includes(texto) ||
          mensualidad.cliente.telefono
            .toLowerCase()
            .includes(texto) ||
          mensualidad.periodo
            .toLowerCase()
            .includes(texto) ||
          mensualidad.estado
            .toLowerCase()
            .includes(texto)
        );
      }
    );

  const totalPorCobrar =
    mensualidades.reduce(
      (total, mensualidad) =>
        total +
        Number(
          mensualidad.saldoPendiente
        ),
      0
    );

  const totalCobrado =
    mensualidades.reduce(
      (total, mensualidad) =>
        total +
        Number(
          mensualidad.totalPagado
        ),
      0
    );

  const pagadas =
    mensualidades.filter(
      (mensualidad) =>
        mensualidad.saldoPendiente <=
        0
    ).length;

  const vencidas =
    mensualidades.filter(
      (mensualidad) =>
        mensualidad.saldoPendiente >
          0 &&
        new Date(
          mensualidad.fechaVencimiento
        ) < new Date()
    ).length;

  const periodoActual =
    useMemo(() => {
      const hoy = new Date();

      const año =
        hoy.getFullYear();

      const mes = String(
        hoy.getMonth() + 1
      ).padStart(2, "0");

      return `${año}-${mes}`;
    }, []);

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar />

        <section className="min-w-0 flex-1">
          <Header
            titulo="Cobranza"
            descripcion="Mensualidades, adeudos y pagos de SANET"
          />

          <div className="p-5 lg:p-8">
            {/* ENCABEZADO */}
            <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-center">
  <div>
    <h2 className="text-2xl font-black">
      Control de cobranza
    </h2>

    <p className="mt-1 text-slate-500">
      Administra mensualidades, adeudos y pagos de tus clientes.
    </p>
  </div>

  <button
    type="button"
    onClick={generarMensualidadesMes}
    disabled={generandoMensualidades}
    className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {generandoMensualidades ? (
      <LoaderCircle
        size={19}
        className="animate-spin"
      />
    ) : (
      <Plus size={19} />
    )}

    {generandoMensualidades
      ? "Generando..."
      : "Generar mensualidades del mes"}
  </button>
</div>

            {/* TARJETAS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Tarjeta
                titulo="Por cobrar"
                valor={formatearDinero(
                  totalPorCobrar
                )}
                icono={
                  <WalletCards
                    size={22}
                  />
                }
                estilo="bg-orange-50 text-orange-600"
              />

              <Tarjeta
                titulo="Cobrado"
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
                titulo="Pagadas"
                valor={String(pagadas)}
                icono={
                  <CircleCheck
                    size={22}
                  />
                }
                estilo="bg-blue-50 text-blue-600"
              />

              <Tarjeta
                titulo="Vencidas"
                valor={String(vencidas)}
                icono={
                  <TriangleAlert
                    size={22}
                  />
                }
                estilo="bg-red-50 text-red-600"
              />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-3">
              {/* CREAR MENSUALIDAD */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Plus size={22} />
                </div>

                <h3 className="mt-4 text-lg font-black">
                  Generar mensualidad
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Crea el cargo mensual de
                  un cliente.
                </p>

                <form
                  onSubmit={
                    crearMensualidad
                  }
                  className="mt-6 space-y-5"
                >
                  <div>
                    <label className="mb-2 block text-sm font-bold">
                      Cliente
                    </label>

                    <select
                      name="clienteId"
                      required
                      defaultValue=""
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    >
                      <option
                        value=""
                        disabled
                      >
                        Selecciona un
                        cliente
                      </option>

                      {clientes.map(
                        (cliente) => (
                          <option
                            key={
                              cliente.id
                            }
                            value={
                              cliente.id
                            }
                          >
                            {
                              cliente.nombre
                            }{" "}
                            —{" "}
                            {formatearDinero(
                              Number(
                                cliente.mensualidad
                              )
                            )}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold">
                      Periodo
                    </label>

                    <input
                      name="periodo"
                      type="month"
                      required
                      defaultValue={
                        periodoActual
                      }
                      className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-bold">
                      Fecha de vencimiento
                    </label>

                    <input
                      name="fechaVencimiento"
                      type="date"
                      required
                      className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={
                      creandoMensualidad
                    }
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    {creandoMensualidad ? (
                      <LoaderCircle
                        size={19}
                        className="animate-spin"
                      />
                    ) : (
                      <Plus size={19} />
                    )}

                    {creandoMensualidad
                      ? "Generando..."
                      : "Generar mensualidad"}
                  </button>
                </form>
              </div>

              {/* LISTADO */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">
                  <div>
                    <h3 className="font-black">
                      Mensualidades
                    </h3>

                    <p className="text-sm text-slate-500">
                      {
                        mensualidadesFiltradas.length
                      }{" "}
                      registros
                    </p>
                  </div>

                  <div className="flex items-center rounded-xl border border-slate-200 px-3 md:w-72">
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
                      placeholder="Buscar..."
                      className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
                    />
                  </div>
                </div>

                {cargando ? (
                  <div className="flex items-center justify-center gap-3 py-20">
                    <LoaderCircle
                      className="animate-spin text-blue-600"
                    />

                    <span className="text-sm font-semibold text-slate-500">
                      Cargando cobranza...
                    </span>
                  </div>
                ) : mensualidadesFiltradas.length ===
                  0 ? (
                  <div className="px-6 py-16 text-center">
                    <ReceiptText
                      size={42}
                      className="mx-auto text-slate-300"
                    />

                    <p className="mt-4 font-bold">
                      No hay mensualidades
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      Genera la primera
                      mensualidad desde el
                      formulario.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-5 py-4">
                            Cliente
                          </th>

                          <th className="px-5 py-4">
                            Periodo
                          </th>

                          <th className="px-5 py-4">
                            Monto
                          </th>

                          <th className="px-5 py-4">
                            Saldo
                          </th>

                          <th className="px-5 py-4">
                            Estado
                          </th>

                          <th className="px-5 py-4"></th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100">
                        {mensualidadesFiltradas.map(
                          (
                            mensualidad
                          ) => (
                            <tr
                              key={
                                mensualidad.id
                              }
                              className="hover:bg-slate-50"
                            >
                              <td className="px-5 py-4">
                                <p className="font-bold">
                                  {
                                    mensualidad
                                      .cliente
                                      .nombre
                                  }
                                </p>

                                <p className="text-xs text-slate-500">
                                  {
                                    mensualidad
                                      .cliente
                                      .telefono
                                  }
                                </p>
                              </td>

                              <td className="px-5 py-4 text-sm">
                                {formatearPeriodo(
                                  mensualidad.periodo
                                )}
                              </td>

                              <td className="px-5 py-4 font-bold">
                                {formatearDinero(
                                  mensualidad.monto
                                )}
                              </td>

                              <td className="px-5 py-4 font-black">
                                {formatearDinero(
                                  mensualidad.saldoPendiente
                                )}
                              </td>

                              <td className="px-5 py-4">
                                <EstadoMensualidad
                                  mensualidad={
                                    mensualidad
                                  }
                                />
                              </td>

                              <td className="px-5 py-4">
                                {mensualidad.saldoPendiente >
                                  0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setMensualidadPago(
                                        mensualidad
                                      )
                                    }
                                    className="rounded-lg bg-green-50 px-3 py-2 text-xs font-bold text-green-700 transition hover:bg-green-100"
                                  >
                                    Registrar
                                    pago
                                  </button>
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
            </div>
          </div>
        </section>
      </div>

      {/* MODAL DE PAGO */}
      {mensualidadPago && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-xl font-black">
                  Registrar pago
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {
                    mensualidadPago
                      .cliente.nombre
                  }
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  setMensualidadPago(
                    null
                  )
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5 rounded-xl bg-slate-50 p-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">
                  Periodo
                </span>

                <strong>
                  {formatearPeriodo(
                    mensualidadPago.periodo
                  )}
                </strong>
              </div>

              <div className="mt-3 flex justify-between text-sm">
                <span className="text-slate-500">
                  Saldo pendiente
                </span>

                <strong className="text-lg">
                  {formatearDinero(
                    mensualidadPago.saldoPendiente
                  )}
                </strong>
              </div>
            </div>

            <form
              onSubmit={
                registrarPago
              }
              className="mt-6 space-y-5"
            >
              <div>
                <label className="mb-2 block text-sm font-bold">
                  Monto a pagar
                </label>

                <input
                  name="monto"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={
                    mensualidadPago.saldoPendiente
                  }
                  defaultValue={
                    mensualidadPago.saldoPendiente
                  }
                  required
                  className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold">
                  Método de pago
                </label>

                <select
                  name="metodo"
                  defaultValue="Efectivo"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3.5 outline-none"
                >
                  <option value="Efectivo">
                    Efectivo
                  </option>

                  <option value="Transferencia">
                    Transferencia
                  </option>

                  <option value="Deposito">
                    Depósito
                  </option>

                  <option value="Tarjeta">
                    Tarjeta
                  </option>

                  <option value="Otro">
                    Otro
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold">
                  Referencia
                </label>

                <input
                  name="referencia"
                  placeholder="Opcional"
                  className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-bold">
                  Notas
                </label>

                <textarea
                  name="notas"
                  rows={3}
                  placeholder="Opcional"
                  className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={
                  registrandoPago
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3.5 font-bold text-white transition hover:bg-green-700 disabled:opacity-50"
              >
                {registrandoPago ? (
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />
                ) : (
                  <CircleDollarSign
                    size={19}
                  />
                )}

                {registrandoPago
                  ? "Registrando..."
                  : "Registrar pago"}
              </button>
            </form>
          </div>
        </div>
      )}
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

function EstadoMensualidad({
  mensualidad,
}: {
  mensualidad: Mensualidad;
}) {
  if (
    mensualidad.saldoPendiente <=
    0
  ) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
        <CircleCheck size={13} />
        Pagado
      </span>
    );
  }

  const vencida =
    new Date(
      mensualidad.fechaVencimiento
    ) < new Date();

  if (vencida) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
        <TriangleAlert
          size={13}
        />
        Vencido
      </span>
    );
  }

  if (
    mensualidad.totalPagado > 0
  ) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
        <Clock size={13} />
        Parcial
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
      <Clock size={13} />
      Pendiente
    </span>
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