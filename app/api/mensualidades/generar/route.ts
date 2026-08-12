import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../../lib/auth";

const ROLES_PERMITIDOS = [
  "ADMIN",
  "COBRADOR",
];

async function validarAcceso() {
  const usuario =
    await obtenerUsuarioActual();

  if (!usuario) {
    return {
      permitido: false as const,

      respuesta:
        NextResponse.json(
          {
            error:
              "Debes iniciar sesión para continuar",
          },
          {
            status: 401,
          }
        ),
    };
  }

  if (
    !ROLES_PERMITIDOS.includes(
      usuario.rol
    )
  ) {
    return {
      permitido: false as const,

      respuesta:
        NextResponse.json(
          {
            error:
              "No tienes permisos para generar mensualidades",
          },
          {
            status: 403,
          }
        ),
    };
  }

  return {
    permitido: true as const,
    usuario,
  };
}

export async function POST(
  request: Request
) {
  try {
    /*
     * VALIDAR SESIÓN
     */
    const acceso =
      await validarAcceso();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    /*
     * LEER DATOS
     */
    const datos =
      await request.json();

    const periodo =
      String(
        datos.periodo || ""
      ).trim();

    /*
     * VALIDAR PERIODO
     */
    if (!periodo) {
      return NextResponse.json(
        {
          error:
            "El periodo es obligatorio",
        },
        {
          status: 400,
        }
      );
    }

    const coincidencia =
      periodo.match(
        /^(\d{4})-(0[1-9]|1[0-2])$/
      );

    if (!coincidencia) {
      return NextResponse.json(
        {
          error:
            "El periodo debe tener formato YYYY-MM",
        },
        {
          status: 400,
        }
      );
    }

    const anio =
      Number(
        coincidencia[1]
      );

    const mes =
      Number(
        coincidencia[2]
      );

    if (
      !Number.isInteger(
        anio
      ) ||
      !Number.isInteger(
        mes
      ) ||
      mes < 1 ||
      mes > 12
    ) {
      return NextResponse.json(
        {
          error:
            "Periodo inválido",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * BUSCAR CLIENTES ACTIVOS
     */
    const clientes =
      await prisma.cliente.findMany({
        where: {
          estado: "Activo",
        },

        orderBy: {
          nombre: "asc",
        },
      });

    if (
      clientes.length === 0
    ) {
      return NextResponse.json(
        {
          ok: true,

          mensaje:
            "No hay clientes activos para generar mensualidades",

          periodo,

          clientesActivos: 0,

          creadas: 0,

          omitidas: 0,

          detalles: [],
        },
        {
          status: 200,
        }
      );
    }

    let creadas = 0;
    let omitidas = 0;

    const detalles: {
      clienteId: number;
      nombre: string;
      estado:
        | "Creada"
        | "Omitida";
      motivo?: string;
    }[] = [];

    /*
     * ÚLTIMO DÍA DEL MES
     */
    const ultimoDiaDelMes =
      new Date(
        anio,
        mes,
        0
      ).getDate();

    /*
     * RECORRER CLIENTES
     */
    for (
      const cliente of clientes
    ) {
      /*
       * VALIDAR MONTO
       */
      const monto =
        Number(
          cliente.mensualidad
        );

      if (
        !Number.isFinite(
          monto
        ) ||
        monto <= 0
      ) {
        omitidas++;

        detalles.push({
          clienteId:
            cliente.id,

          nombre:
            cliente.nombre,

          estado:
            "Omitida",

          motivo:
            "El cliente no tiene una mensualidad válida",
        });

        continue;
      }

      /*
       * VALIDAR DÍA DE CORTE
       */
      const diaCorte =
        Number(
          cliente.diaCorte
        );

      if (
        !Number.isInteger(
          diaCorte
        ) ||
        diaCorte < 1 ||
        diaCorte > 31
      ) {
        omitidas++;

        detalles.push({
          clienteId:
            cliente.id,

          nombre:
            cliente.nombre,

          estado:
            "Omitida",

          motivo:
            "El día de corte del cliente no es válido",
        });

        continue;
      }

      /*
       * EVITAR DUPLICADOS
       */
      const existente =
        await prisma.mensualidad.findFirst({
          where: {
            clienteId:
              cliente.id,

            periodo,
          },
        });

      if (existente) {
        omitidas++;

        detalles.push({
          clienteId:
            cliente.id,

          nombre:
            cliente.nombre,

          estado:
            "Omitida",

          motivo:
            "Ya existe una mensualidad para este periodo",
        });

        continue;
      }

      /*
       * AJUSTAR DÍA DE VENCIMIENTO
       *
       * Ejemplo:
       * si corte = 31 y febrero
       * tiene 28 días,
       * usamos día 28.
       */
      const diaVencimiento =
        Math.min(
          Math.max(
            diaCorte,
            1
          ),

          ultimoDiaDelMes
        );

      const fechaVencimiento =
        new Date(
          anio,
          mes - 1,
          diaVencimiento,
          12,
          0,
          0
        );

      if (
        Number.isNaN(
          fechaVencimiento.getTime()
        )
      ) {
        omitidas++;

        detalles.push({
          clienteId:
            cliente.id,

          nombre:
            cliente.nombre,

          estado:
            "Omitida",

          motivo:
            "No se pudo calcular la fecha de vencimiento",
        });

        continue;
      }

      /*
       * CREAR MENSUALIDAD
       */
      await prisma.mensualidad.create({
        data: {
          clienteId:
            cliente.id,

          periodo,

          monto,

          fechaVencimiento,

          estado:
            "Pendiente",
        },
      });

      creadas++;

      detalles.push({
        clienteId:
          cliente.id,

        nombre:
          cliente.nombre,

        estado:
          "Creada",
      });
    }

    /*
     * RESPUESTA FINAL
     */
    return NextResponse.json(
      {
        ok: true,

        mensaje:
          "Proceso de generación completado",

        periodo,

        clientesActivos:
          clientes.length,

        creadas,

        omitidas,

        detalles,
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error(
      "ERROR GENERANDO MENSUALIDADES:",
      error
    );

    const mensaje =
      error instanceof Error
        ? error.message
        : "Error desconocido";

    return NextResponse.json(
      {
        ok: false,

        error:
          "No se pudieron generar las mensualidades",

        detalle:
          mensaje,
      },
      {
        status: 500,
      }
    );
  }
}