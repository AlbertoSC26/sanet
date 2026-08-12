"use client";

import {
  FormEvent,
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  Boxes,
  Plus,
  Search,
  PackageCheck,
  PackageX,
  ArrowDownToLine,
  ArrowUpFromLine,
  Pencil,
  Trash2,
  LoaderCircle,
  X,
  Router,
  UserPlus,
  UserRound,
  ClipboardList,
  Users,
  CalendarDays,
  ExternalLink,
} from "lucide-react";

import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import ProteccionRuta from "../../components/ProteccionRuta";

type Movimiento = {
  id: number;
  tipo: string;
  cantidad: number;
  motivo: string | null;
  creadoEn: string;
};

type ItemInventario = {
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
  creadoEn: string;
  actualizadoEn: string;
  movimientos?: Movimiento[];
};

type Cliente = {
  id: number;
  nombre: string;
  telefono: string;
  estado: string;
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

  inventario: ItemInventario;

  cliente: {
    id: number;
    nombre: string;
    telefono: string;
    estado: string;
  };
};

type Vista =
  | "INVENTARIO"
  | "ASIGNACIONES";

export default function InventarioPage() {
  return (
    <ProteccionRuta roles={["ADMIN"]}>
      <InventarioContenido />
    </ProteccionRuta>
  );
}

function InventarioContenido() {
  const [
    items,
    setItems,
  ] = useState<ItemInventario[]>([]);

  const [
    clientes,
    setClientes,
  ] = useState<Cliente[]>([]);

  const [
    asignaciones,
    setAsignaciones,
  ] = useState<Asignacion[]>([]);

  const [
    vista,
    setVista,
  ] = useState<Vista>(
    "INVENTARIO"
  );

  const [
    cargando,
    setCargando,
  ] = useState(true);

  const [
    guardando,
    setGuardando,
  ] = useState(false);

  const [
    busqueda,
    setBusqueda,
  ] = useState("");

  const [
    mostrarNuevo,
    setMostrarNuevo,
  ] = useState(false);

  const [
    itemEditar,
    setItemEditar,
  ] =
    useState<ItemInventario | null>(
      null
    );

  const [
    movimiento,
    setMovimiento,
  ] = useState<{
    item: ItemInventario;
    tipo:
      | "ENTRADA"
      | "SALIDA";
  } | null>(null);

  const [
    itemAsignar,
    setItemAsignar,
  ] =
    useState<ItemInventario | null>(
      null
    );

  useEffect(() => {
    cargarDatos();
  }, []);

  /*
   * CARGAR INVENTARIO,
   * CLIENTES Y ASIGNACIONES
   */
  async function cargarDatos() {
    try {
      setCargando(true);

      const [
        respuestaInventario,
        respuestaClientes,
        respuestaAsignaciones,
      ] = await Promise.all([
        fetch(
          "/api/inventario",
          {
            cache: "no-store",
          }
        ),

        fetch(
          "/api/clientes",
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

      const datosInventario =
        await respuestaInventario.json();

      const datosClientes =
        await respuestaClientes.json();

      const datosAsignaciones =
        await respuestaAsignaciones.json();

      if (
        !respuestaInventario.ok
      ) {
        throw new Error(
          datosInventario.error ||
            "No se pudo cargar el inventario"
        );
      }

      if (
        !respuestaClientes.ok
      ) {
        throw new Error(
          datosClientes.error ||
            "No se pudieron cargar los clientes"
        );
      }

      if (
        !respuestaAsignaciones.ok
      ) {
        throw new Error(
          datosAsignaciones.error ||
            "No se pudieron cargar las asignaciones"
        );
      }

      setItems(
        datosInventario
      );

      setClientes(
        datosClientes
      );

      setAsignaciones(
        datosAsignaciones
      );
    } catch (error) {
      console.error(
        "ERROR CARGANDO INVENTARIO:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "No se pudieron cargar los datos"
      );
    } finally {
      setCargando(false);
    }
  }

  /*
   * CREAR EQUIPO
   */
  async function crearItem(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    try {
      setGuardando(true);

      const formulario =
        event.currentTarget;

      const datos =
        Object.fromEntries(
          new FormData(
            formulario
          ).entries()
        );

      const respuesta =
        await fetch(
          "/api/inventario",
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
          resultado.detalle ||
            resultado.error ||
            "No se pudo crear el equipo"
        );
      }

      formulario.reset();

      setMostrarNuevo(
        false
      );

      await cargarDatos();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo crear el equipo"
      );
    } finally {
      setGuardando(false);
    }
  }

  /*
   * EDITAR EQUIPO
   */
  async function editarItem(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!itemEditar) {
      return;
    }

    try {
      setGuardando(true);

      const datos =
        Object.fromEntries(
          new FormData(
            event.currentTarget
          ).entries()
        );

      const respuesta =
        await fetch(
          `/api/inventario/${itemEditar.id}`,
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
          resultado.detalle ||
            resultado.error ||
            "No se pudo actualizar"
        );
      }

      setItemEditar(
        null
      );

      await cargarDatos();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar"
      );
    } finally {
      setGuardando(false);
    }
  }

  /*
   * ENTRADA / SALIDA MANUAL
   */
  async function registrarMovimiento(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!movimiento) {
      return;
    }

    try {
      setGuardando(true);

      const datos =
        Object.fromEntries(
          new FormData(
            event.currentTarget
          ).entries()
        );

      const respuesta =
        await fetch(
          `/api/inventario/${movimiento.item.id}`,
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              ...datos,

              tipo:
                movimiento.tipo,
            }),
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.detalle ||
            resultado.error ||
            "No se pudo registrar el movimiento"
        );
      }

      setMovimiento(
        null
      );

      await cargarDatos();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el movimiento"
      );
    } finally {
      setGuardando(false);
    }
  }

  /*
   * ASIGNAR EQUIPO
   */
  async function asignarEquipo(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!itemAsignar) {
      return;
    }

    try {
      setGuardando(true);

      const formulario =
        event.currentTarget;

      const formData =
        new FormData(
          formulario
        );

      const clienteId =
        Number(
          formData.get(
            "clienteId"
          )
        );

      const cantidad =
        Number(
          formData.get(
            "cantidad"
          )
        );

      const notas =
        String(
          formData.get(
            "notas"
          ) || ""
        ).trim();

      if (
        !Number.isInteger(
          clienteId
        ) ||
        clienteId <= 0
      ) {
        throw new Error(
          "Selecciona un cliente"
        );
      }

      if (
        !Number.isInteger(
          cantidad
        ) ||
        cantidad <= 0
      ) {
        throw new Error(
          "La cantidad debe ser mayor a cero"
        );
      }

      if (
        cantidad >
        itemAsignar.cantidad
      ) {
        throw new Error(
          `Solo hay ${itemAsignar.cantidad} unidades disponibles`
        );
      }

      const respuesta =
        await fetch(
          "/api/inventario/asignar",
          {
            method: "POST",

            headers: {
              "Content-Type":
                "application/json",
            },

            body: JSON.stringify({
              inventarioId:
                itemAsignar.id,

              clienteId,

              cantidad,

              notas:
                notas || null,
            }),
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.detalle ||
            resultado.error ||
            "No se pudo asignar el equipo"
        );
      }

      alert(
        "Equipo asignado correctamente."
      );

      setItemAsignar(
        null
      );

      await cargarDatos();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo asignar el equipo"
      );
    } finally {
      setGuardando(false);
    }
  }

  /*
   * ELIMINAR ITEM
   */
  async function eliminarItem(
    item: ItemInventario
  ) {
    const asignacionesActivas =
      asignaciones.filter(
        (asignacion) =>
          asignacion.inventarioId ===
            item.id &&
          asignacion.estado ===
            "INSTALADO"
      );

    if (
      asignacionesActivas.length >
      0
    ) {
      alert(
        "Este equipo tiene asignaciones activas. Retira primero los equipos instalados antes de eliminarlo."
      );

      return;
    }

    const confirmar =
      window.confirm(
        `¿Eliminar "${item.nombre}" del inventario?\n\nTambién se eliminará su historial de movimientos.`
      );

    if (!confirmar) {
      return;
    }

    try {
      const respuesta =
        await fetch(
          `/api/inventario/${item.id}`,
          {
            method:
              "DELETE",
          }
        );

      const resultado =
        await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          resultado.detalle ||
            resultado.error ||
            "No se pudo eliminar"
        );
      }

      await cargarDatos();
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar"
      );
    }
  }

  /*
   * FILTRAR INVENTARIO
   */
  const itemsFiltrados =
    items.filter((item) => {
      const texto =
        busqueda
          .trim()
          .toLowerCase();

      const contenido = [
        item.nombre,
        item.tipo,
        item.marca,
        item.modelo,
        item.numeroSerie,
        item.mac,
        item.ubicacion,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return contenido.includes(
        texto
      );
    });

  /*
   * FILTRAR ASIGNACIONES
   */
  const asignacionesActivas =
    asignaciones.filter(
      (asignacion) =>
        asignacion.estado ===
        "INSTALADO"
    );

  const asignacionesFiltradas =
    asignacionesActivas.filter(
      (asignacion) => {
        const texto =
          busqueda
            .trim()
            .toLowerCase();

        const contenido = [
          asignacion.cliente
            .nombre,
          asignacion.cliente
            .telefono,

          asignacion.inventario
            .nombre,
          asignacion.inventario
            .tipo,
          asignacion.inventario
            .marca,
          asignacion.inventario
            .modelo,
          asignacion.inventario
            .numeroSerie,
          asignacion.inventario
            .mac,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return contenido.includes(
          texto
        );
      }
    );

  /*
   * CLIENTES ACTIVOS
   */
  const clientesActivos =
    clientes.filter(
      (cliente) =>
        cliente.estado ===
        "Activo"
    );

  /*
   * ESTADÍSTICAS
   */
  const totalUnidades =
    items.reduce(
      (
        total,
        item
      ) =>
        total +
        Number(
          item.cantidad
        ),
      0
    );

  const disponibles =
    items.filter(
      (item) =>
        item.cantidad > 0
    ).length;

  const sinStock =
    items.filter(
      (item) =>
        item.cantidad <= 0
    ).length;

  const unidadesInstaladas =
    asignacionesActivas.reduce(
      (
        total,
        asignacion
      ) =>
        total +
        Number(
          asignacion.cantidad
        ),
      0
    );

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <div className="flex min-h-screen">
        <Sidebar />

        <section className="min-w-0 flex-1">
          <Header
            titulo="Inventario"
            descripcion="Equipos, materiales y asignaciones de SANET"
          />

          <div className="p-5 lg:p-8">
            <div className="mx-auto max-w-7xl">
              {/* ENCABEZADO */}
              <div className="mb-7 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <h1 className="text-2xl font-black">
                    Inventario
                  </h1>

                  <p className="mt-1 text-slate-500">
                    Control de equipos,
                    existencias y
                    asignaciones a
                    clientes.
                  </p>
                </div>

                {vista ===
                  "INVENTARIO" && (
                  <button
                    type="button"
                    onClick={() =>
                      setMostrarNuevo(
                        true
                      )
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
                  >
                    <Plus
                      size={19}
                    />

                    Nuevo equipo
                  </button>
                )}
              </div>

              {/* ESTADÍSTICAS */}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Tarjeta
                  titulo="Registros"
                  valor={
                    items.length
                  }
                  texto="Productos y equipos"
                  icono={
                    <Boxes
                      size={22}
                    />
                  }
                />

                <Tarjeta
                  titulo="Stock"
                  valor={
                    totalUnidades
                  }
                  texto="Unidades disponibles"
                  icono={
                    <Router
                      size={22}
                    />
                  }
                />

                <Tarjeta
                  titulo="Instaladas"
                  valor={
                    unidadesInstaladas
                  }
                  texto="Unidades con clientes"
                  icono={
                    <Users
                      size={22}
                    />
                  }
                />

                <Tarjeta
                  titulo="Sin stock"
                  valor={
                    sinStock
                  }
                  texto={`${disponibles} registros con existencia`}
                  icono={
                    <PackageX
                      size={22}
                    />
                  }
                />
              </div>

              {/* PESTAÑAS */}
              <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setVista(
                      "INVENTARIO"
                    );

                    setBusqueda("");
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-black transition ${
                    vista ===
                    "INVENTARIO"
                      ? "bg-blue-600 text-white shadow"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Boxes
                    size={18}
                  />

                  Inventario
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setVista(
                      "ASIGNACIONES"
                    );

                    setBusqueda("");
                  }}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-black transition ${
                    vista ===
                    "ASIGNACIONES"
                      ? "bg-purple-600 text-white shadow"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <ClipboardList
                    size={18}
                  />

                  Equipos asignados

                  {asignacionesActivas.length >
                    0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        vista ===
                        "ASIGNACIONES"
                          ? "bg-white/20 text-white"
                          : "bg-purple-100 text-purple-700"
                      }`}
                    >
                      {
                        asignacionesActivas.length
                      }
                    </span>
                  )}
                </button>
              </div>

              {/* INVENTARIO */}
              {vista ===
                "INVENTARIO" && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">
                    <div>
                      <h2 className="font-black">
                        Equipos
                        registrados
                      </h2>

                      <p className="text-sm text-slate-500">
                        {
                          itemsFiltrados.length
                        }{" "}
                        registros
                      </p>
                    </div>

                    <Buscador
                      value={
                        busqueda
                      }
                      onChange={
                        setBusqueda
                      }
                      placeholder="Buscar equipo, serie, MAC..."
                    />
                  </div>

                  {cargando ? (
                    <Cargando />
                  ) : itemsFiltrados.length ===
                    0 ? (
                    <Vacio
                      icono={
                        <Boxes
                          size={
                            44
                          }
                        />
                      }
                      titulo="No hay equipos"
                      texto="Agrega el primer registro de inventario."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-5 py-4">
                              Equipo
                            </th>

                            <th className="px-5 py-4">
                              Serie / MAC
                            </th>

                            <th className="px-5 py-4">
                              Stock
                            </th>

                            <th className="px-5 py-4">
                              Ubicación
                            </th>

                            <th className="px-5 py-4">
                              Acciones
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {itemsFiltrados.map(
                            (
                              item
                            ) => (
                              <tr
                                key={
                                  item.id
                                }
                                className="hover:bg-slate-50"
                              >
                                <td className="px-5 py-4">
                                  <p className="font-black">
                                    {
                                      item.nombre
                                    }
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {
                                      item.tipo
                                    }

                                    {item.marca
                                      ? ` · ${item.marca}`
                                      : ""}

                                    {item.modelo
                                      ? ` ${item.modelo}`
                                      : ""}
                                  </p>
                                </td>

                                <td className="px-5 py-4 text-sm">
                                  <p>
                                    {item.numeroSerie ||
                                      "Sin serie"}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {item.mac ||
                                      "Sin MAC"}
                                  </p>
                                </td>

                                <td className="px-5 py-4">
                                  <span
                                    className={`rounded-full px-3 py-1 text-xs font-black ${
                                      item.cantidad >
                                      0
                                        ? "bg-green-50 text-green-700"
                                        : "bg-red-50 text-red-700"
                                    }`}
                                  >
                                    {
                                      item.cantidad
                                    }{" "}
                                    unidades
                                  </span>
                                </td>

                                <td className="px-5 py-4 text-sm text-slate-600">
                                  {item.ubicacion ||
                                    "No registrada"}
                                </td>

                                <td className="px-5 py-4">
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      disabled={
                                        item.cantidad <=
                                        0
                                      }
                                      onClick={() =>
                                        setItemAsignar(
                                          item
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg bg-purple-50 px-3 py-2 text-xs font-bold text-purple-700 transition hover:bg-purple-100 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                      <UserPlus
                                        size={
                                          14
                                        }
                                      />

                                      Asignar
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setMovimiento(
                                          {
                                            item,

                                            tipo: "ENTRADA",
                                          }
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-3 py-2 text-xs font-bold text-green-700 hover:bg-green-100"
                                    >
                                      <ArrowDownToLine
                                        size={
                                          14
                                        }
                                      />

                                      Entrada
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setMovimiento(
                                          {
                                            item,

                                            tipo: "SALIDA",
                                          }
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700 hover:bg-orange-100"
                                    >
                                      <ArrowUpFromLine
                                        size={
                                          14
                                        }
                                      />

                                      Salida
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setItemEditar(
                                          item
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                                    >
                                      <Pencil
                                        size={
                                          14
                                        }
                                      />

                                      Editar
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        eliminarItem(
                                          item
                                        )
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                                    >
                                      <Trash2
                                        size={
                                          14
                                        }
                                      />

                                      Eliminar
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
              )}

              {/* ASIGNACIONES */}
              {vista ===
                "ASIGNACIONES" && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">
                    <div>
                      <h2 className="font-black">
                        Equipos asignados
                      </h2>

                      <p className="text-sm text-slate-500">
                        {
                          asignacionesFiltradas.length
                        }{" "}
                        asignaciones activas
                      </p>
                    </div>

                    <Buscador
                      value={
                        busqueda
                      }
                      onChange={
                        setBusqueda
                      }
                      placeholder="Buscar cliente, equipo, serie..."
                    />
                  </div>

                  {cargando ? (
                    <Cargando />
                  ) : asignacionesFiltradas.length ===
                    0 ? (
                    <Vacio
                      icono={
                        <UserRound
                          size={
                            44
                          }
                        />
                      }
                      titulo="No hay equipos asignados"
                      texto="Los equipos instalados a clientes aparecerán aquí."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-5 py-4">
                              Cliente
                            </th>

                            <th className="px-5 py-4">
                              Equipo
                            </th>

                            <th className="px-5 py-4">
                              Serie / MAC
                            </th>

                            <th className="px-5 py-4">
                              Cantidad
                            </th>

                            <th className="px-5 py-4">
                              Asignado
                            </th>

                            <th className="px-5 py-4">
                              Estado
                            </th>

                            <th className="px-5 py-4">
                              Ver
                            </th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {asignacionesFiltradas.map(
                            (
                              asignacion
                            ) => (
                              <tr
                                key={
                                  asignacion.id
                                }
                                className="hover:bg-slate-50"
                              >
                                <td className="px-5 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 font-black text-blue-700">
                                      {asignacion.cliente.nombre
                                        .charAt(
                                          0
                                        )
                                        .toUpperCase()}
                                    </div>

                                    <div>
                                      <p className="font-bold">
                                        {
                                          asignacion
                                            .cliente
                                            .nombre
                                        }
                                      </p>

                                      <p className="mt-1 text-xs text-slate-500">
                                        {
                                          asignacion
                                            .cliente
                                            .telefono
                                        }
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                <td className="px-5 py-4">
                                  <p className="font-bold">
                                    {
                                      asignacion
                                        .inventario
                                        .nombre
                                    }
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {
                                      asignacion
                                        .inventario
                                        .tipo
                                    }

                                    {asignacion
                                      .inventario
                                      .marca
                                      ? ` · ${asignacion.inventario.marca}`
                                      : ""}

                                    {asignacion
                                      .inventario
                                      .modelo
                                      ? ` ${asignacion.inventario.modelo}`
                                      : ""}
                                  </p>
                                </td>

                                <td className="px-5 py-4 text-sm">
                                  <p>
                                    {asignacion
                                      .inventario
                                      .numeroSerie ||
                                      "Sin serie"}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {asignacion
                                      .inventario
                                      .mac ||
                                      "Sin MAC"}
                                  </p>
                                </td>

                                <td className="px-5 py-4 font-black">
                                  {
                                    asignacion.cantidad
                                  }
                                </td>

                                <td className="px-5 py-4 text-sm text-slate-600">
                                  <div className="flex items-center gap-2">
                                    <CalendarDays
                                      size={
                                        15
                                      }
                                      className="text-slate-400"
                                    />

                                    {formatearFecha(
                                      asignacion.fechaAsignacion
                                    )}
                                  </div>
                                </td>

                                <td className="px-5 py-4">
                                  <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                                    Instalado
                                  </span>
                                </td>

                                <td className="px-5 py-4">
                                  <Link
                                    href={`/clientes/${asignacion.cliente.id}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                                  >
                                    <ExternalLink
                                      size={
                                        14
                                      }
                                    />

                                    Cliente
                                  </Link>
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* NUEVO EQUIPO */}
      {mostrarNuevo && (
        <Modal
          titulo="Nuevo equipo"
          cerrar={() =>
            setMostrarNuevo(
              false
            )
          }
        >
          <FormularioItem
            onSubmit={
              crearItem
            }
            guardando={
              guardando
            }
            boton="Agregar al inventario"
          />
        </Modal>
      )}

      {/* EDITAR EQUIPO */}
      {itemEditar && (
        <Modal
          titulo="Editar equipo"
          cerrar={() =>
            setItemEditar(
              null
            )
          }
        >
          <FormularioItem
            item={
              itemEditar
            }
            onSubmit={
              editarItem
            }
            guardando={
              guardando
            }
            boton="Guardar cambios"
          />
        </Modal>
      )}

      {/* MOVIMIENTO */}
      {movimiento && (
        <Modal
          titulo={
            movimiento.tipo ===
            "ENTRADA"
              ? "Registrar entrada"
              : "Registrar salida"
          }
          cerrar={() =>
            setMovimiento(
              null
            )
          }
        >
          <form
            onSubmit={
              registrarMovimiento
            }
            className="space-y-5"
          >
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="font-black">
                {
                  movimiento.item
                    .nombre
                }
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Stock actual:{" "}
                {
                  movimiento.item
                    .cantidad
                }
              </p>
            </div>

            <Campo
              titulo="Cantidad"
              name="cantidad"
              type="number"
              placeholder="1"
              requerido
            />

            <Campo
              titulo="Motivo"
              name="motivo"
              placeholder={
                movimiento.tipo ===
                "ENTRADA"
                  ? "Ej. Compra de equipos"
                  : "Ej. Equipo dañado"
              }
            />

            <button
              type="submit"
              disabled={
                guardando
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {guardando && (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              )}

              {guardando
                ? "Guardando..."
                : "Registrar movimiento"}
            </button>
          </form>
        </Modal>
      )}

      {/* ASIGNAR */}
      {itemAsignar && (
        <Modal
          titulo="Asignar equipo a cliente"
          cerrar={() =>
            setItemAsignar(
              null
            )
          }
        >
          <form
            onSubmit={
              asignarEquipo
            }
            className="space-y-5"
          >
            <div className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-purple-600">
                  <Router
                    size={21}
                  />
                </div>

                <div>
                  <p className="font-black">
                    {
                      itemAsignar.nombre
                    }
                  </p>

                  <p className="mt-1 text-sm text-slate-600">
                    {
                      itemAsignar.tipo
                    }

                    {itemAsignar.marca
                      ? ` · ${itemAsignar.marca}`
                      : ""}

                    {itemAsignar.modelo
                      ? ` ${itemAsignar.modelo}`
                      : ""}
                  </p>

                  <p className="mt-2 text-sm font-bold text-purple-700">
                    Stock disponible:{" "}
                    {
                      itemAsignar.cantidad
                    }
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold">
                Cliente *
              </label>

              <div className="relative">
                <UserRound
                  size={18}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <select
                  name="clienteId"
                  required
                  defaultValue=""
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                >
                  <option
                    value=""
                    disabled
                  >
                    Selecciona un cliente
                  </option>

                  {clientesActivos.map(
                    (
                      cliente
                    ) => (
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
                        -{" "}
                        {
                          cliente.telefono
                        }
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <Campo
              titulo="Cantidad"
              name="cantidad"
              type="number"
              defaultValue="1"
              placeholder="1"
              requerido
              max={
                itemAsignar.cantidad
              }
            />

            <div>
              <label className="mb-2 block text-sm font-bold">
                Notas
              </label>

              <textarea
                name="notas"
                rows={3}
                placeholder="Ej. Instalado en domicilio del cliente"
                className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-800">
                Al asignar el
                equipo se descontará
                automáticamente del
                stock.
              </p>
            </div>

            <button
              type="submit"
              disabled={
                guardando ||
                clientesActivos.length ===
                  0
              }
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3.5 font-bold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {guardando ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <UserPlus
                  size={18}
                />
              )}

              {guardando
                ? "Asignando..."
                : "Asignar a cliente"}
            </button>
          </form>
        </Modal>
      )}
    </main>
  );
}

/*
 * FORMULARIO EQUIPO
 */
function FormularioItem({
  item,
  onSubmit,
  guardando,
  boton,
}: {
  item?: ItemInventario;

  onSubmit: (
    event: FormEvent<HTMLFormElement>
  ) => void;

  guardando: boolean;

  boton: string;
}) {
  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Campo
          titulo="Nombre"
          name="nombre"
          defaultValue={
            item?.nombre
          }
          placeholder="Ej. Router Mercusys"
          requerido
        />

        <Campo
          titulo="Tipo"
          name="tipo"
          defaultValue={
            item?.tipo
          }
          placeholder="Ej. Router, ONT, Antena"
          requerido
        />

        <Campo
          titulo="Marca"
          name="marca"
          defaultValue={
            item?.marca
          }
          placeholder="Ej. TP-Link"
        />

        <Campo
          titulo="Modelo"
          name="modelo"
          defaultValue={
            item?.modelo
          }
          placeholder="Ej. Archer C6"
        />

        <Campo
          titulo="Número de serie"
          name="numeroSerie"
          defaultValue={
            item?.numeroSerie
          }
          placeholder="Serie del equipo"
        />

        <Campo
          titulo="MAC"
          name="mac"
          defaultValue={
            item?.mac
          }
          placeholder="AA:BB:CC:DD:EE:FF"
        />

        {!item && (
          <Campo
            titulo="Cantidad inicial"
            name="cantidad"
            type="number"
            defaultValue="1"
            placeholder="1"
            requerido
          />
        )}

        <Campo
          titulo="Ubicación"
          name="ubicacion"
          defaultValue={
            item?.ubicacion
          }
          placeholder="Ej. Bodega principal"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-bold">
          Notas
        </label>

        <textarea
          name="notas"
          rows={3}
          defaultValue={
            item?.notas ||
            ""
          }
          placeholder="Información adicional..."
          className="w-full resize-none rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
        />
      </div>

      <button
        type="submit"
        disabled={guardando}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {guardando && (
          <LoaderCircle
            size={18}
            className="animate-spin"
          />
        )}

        {guardando
          ? "Guardando..."
          : boton}
      </button>
    </form>
  );
}

/*
 * CAMPO
 */
function Campo({
  titulo,
  name,
  placeholder,
  defaultValue,
  type = "text",
  requerido = false,
  max,
}: {
  titulo: string;
  name: string;
  placeholder?: string;
  defaultValue?:
    | string
    | number
    | null;
  type?: string;
  requerido?: boolean;
  max?: number;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-bold">
        {titulo}
      </label>

      <input
        name={name}
        type={type}
        min={
          type === "number"
            ? "1"
            : undefined
        }
        max={
          type === "number"
            ? max
            : undefined
        }
        required={requerido}
        placeholder={
          placeholder
        }
        defaultValue={
          defaultValue ??
          ""
        }
        className="w-full rounded-xl border border-slate-200 px-4 py-3.5 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
      />
    </div>
  );
}

/*
 * BUSCADOR
 */
function Buscador({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (
    value: string
  ) => void;
  placeholder: string;
}) {
  return (
    <div className="flex items-center rounded-xl border border-slate-200 px-3 md:w-80">
      <Search
        size={18}
        className="text-slate-400"
      />

      <input
        value={value}
        onChange={(e) =>
          onChange(
            e.target.value
          )
        }
        placeholder={
          placeholder
        }
        className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
      />
    </div>
  );
}

/*
 * CARGANDO
 */
function Cargando() {
  return (
    <div className="flex items-center justify-center gap-3 py-20">
      <LoaderCircle
        size={24}
        className="animate-spin text-blue-600"
      />

      <span className="font-semibold text-slate-500">
        Cargando...
      </span>
    </div>
  );
}

/*
 * VACÍO
 */
function Vacio({
  icono,
  titulo,
  texto,
}: {
  icono: React.ReactNode;
  titulo: string;
  texto: string;
}) {
  return (
    <div className="px-6 py-16 text-center">
      <div className="mx-auto flex justify-center text-slate-300">
        {icono}
      </div>

      <p className="mt-4 font-black">
        {titulo}
      </p>

      <p className="mt-1 text-sm text-slate-500">
        {texto}
      </p>
    </div>
  );
}

/*
 * MODAL
 */
function Modal({
  titulo,
  cerrar,
  children,
}: {
  titulo: string;
  cerrar: () => void;
  children:
    React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-black">
            {titulo}
          </h2>

          <button
            type="button"
            onClick={cerrar}
            className="flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-slate-100"
            aria-label="Cerrar"
          >
            <X size={19} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

/*
 * TARJETA
 */
function Tarjeta({
  titulo,
  valor,
  texto,
  icono,
}: {
  titulo: string;
  valor: number;
  texto: string;
  icono:
    React.ReactNode;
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
            {texto}
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          {icono}
        </div>
      </div>
    </div>
  );
}

/*
 * FECHA
 */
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
      month: "short",
      year: "numeric",
    }
  );
}