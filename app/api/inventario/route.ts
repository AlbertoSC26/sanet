import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../lib/auth";

async function validarAdmin() {
  const usuario =
    await obtenerUsuarioActual();

  if (!usuario) {
    return {
      permitido: false as const,
      respuesta: NextResponse.json(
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

  if (usuario.rol !== "ADMIN") {
    return {
      permitido: false as const,
      respuesta: NextResponse.json(
        {
          error:
            "No tienes permisos para administrar inventario",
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

/*
 * LISTAR INVENTARIO
 */
export async function GET() {
  try {
    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const items =
      await prisma.inventarioItem.findMany({
        orderBy: [
          {
            nombre: "asc",
          },
          {
            creadoEn: "desc",
          },
        ],

        include: {
          movimientos: {
            orderBy: {
              creadoEn: "desc",
            },

            take: 5,
          },
        },
      });

    return NextResponse.json(
      items
    );
  } catch (error) {
    console.error(
      "ERROR GET INVENTARIO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo obtener el inventario",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * CREAR EQUIPO / PRODUCTO
 */
export async function POST(
  request: Request
) {
  try {
    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const datos =
      await request.json();

    const nombre =
      String(
        datos.nombre || ""
      ).trim();

    const tipo =
      String(
        datos.tipo || ""
      ).trim();

    const marca =
      datos.marca
        ? String(
            datos.marca
          ).trim()
        : null;

    const modelo =
      datos.modelo
        ? String(
            datos.modelo
          ).trim()
        : null;

    const numeroSerie =
      datos.numeroSerie
        ? String(
            datos.numeroSerie
          ).trim()
        : null;

    const mac =
      datos.mac
        ? String(
            datos.mac
          )
            .trim()
            .toUpperCase()
        : null;

    const ubicacion =
      datos.ubicacion
        ? String(
            datos.ubicacion
          ).trim()
        : null;

    const notas =
      datos.notas
        ? String(
            datos.notas
          ).trim()
        : null;

    const cantidad =
      Number(
        datos.cantidad ?? 1
      );

    /*
     * VALIDACIONES
     */
    if (!nombre) {
      return NextResponse.json(
        {
          error:
            "El nombre es obligatorio",
        },
        {
          status: 400,
        }
      );
    }

    if (!tipo) {
      return NextResponse.json(
        {
          error:
            "El tipo de equipo es obligatorio",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !Number.isInteger(
        cantidad
      ) ||
      cantidad < 0
    ) {
      return NextResponse.json(
        {
          error:
            "La cantidad debe ser un número entero igual o mayor a cero",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * EVITAR SERIES DUPLICADAS
     */
    if (numeroSerie) {
      const existente =
        await prisma.inventarioItem.findFirst({
          where: {
            numeroSerie,
          },
        });

      if (existente) {
        return NextResponse.json(
          {
            error:
              "Ya existe un equipo con ese número de serie",
          },
          {
            status: 409,
          }
        );
      }
    }

    /*
     * EVITAR MAC DUPLICADA
     */
    if (mac) {
      const existente =
        await prisma.inventarioItem.findFirst({
          where: {
            mac,
          },
        });

      if (existente) {
        return NextResponse.json(
          {
            error:
              "Ya existe un equipo con esa dirección MAC",
          },
          {
            status: 409,
          }
        );
      }
    }

    const estado =
      cantidad > 0
        ? "Disponible"
        : "Sin stock";

    /*
     * CREAR ITEM + MOVIMIENTO INICIAL
     */
    const item =
      await prisma.$transaction(
        async (tx) => {
          const nuevo =
            await tx.inventarioItem.create({
              data: {
                nombre,
                tipo,
                marca,
                modelo,
                numeroSerie,
                mac,
                cantidad,
                estado,
                ubicacion,
                notas,
              },
            });

          if (cantidad > 0) {
            await tx.inventarioMovimiento.create({
              data: {
                inventarioId:
                  nuevo.id,

                tipo:
                  "ENTRADA",

                cantidad,

                motivo:
                  "Stock inicial",

                usuarioId:
                  acceso.usuario.id,
              },
            });
          }

          return nuevo;
        }
      );

    return NextResponse.json(
      {
        ok: true,

        mensaje:
          "Equipo agregado al inventario",

        item,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    /*
     * El error completo solamente
     * queda registrado en el servidor.
     */
    console.error(
      "ERROR POST INVENTARIO:",
      error
    );

    /*
     * NO enviar error.message,
     * Prisma, SQL, host, tablas, etc.
     */
    return NextResponse.json(
      {
        error:
          "No se pudo crear el registro de inventario",
      },
      {
        status: 500,
      }
    );
  }
}
