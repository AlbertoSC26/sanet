import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../../lib/auth";

async function validarAdmin() {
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
    usuario.rol !== "ADMIN"
  ) {
    return {
      permitido: false as const,

      respuesta:
        NextResponse.json(
          {
            error:
              "No tienes permisos para asignar equipos",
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
    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const datos =
      await request.json();

    const inventarioId =
      Number(
        datos.inventarioId
      );

    const clienteId =
      Number(
        datos.clienteId
      );

    const cantidad =
      Number(
        datos.cantidad ?? 1
      );

    const notas =
      datos.notas
        ? String(
            datos.notas
          ).trim()
        : null;

    if (
      !Number.isInteger(
        inventarioId
      ) ||
      inventarioId <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "El equipo no es válido",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !Number.isInteger(
        clienteId
      ) ||
      clienteId <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "El cliente no es válido",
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
      cantidad <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "La cantidad debe ser mayor a cero",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * VALIDAR CLIENTE
     *
     * Esto no cambia stock,
     * por eso puede revisarse
     * antes de la transacción.
     */
    const cliente =
      await prisma.cliente.findUnique({
        where: {
          id:
            clienteId,
        },

        select: {
          id: true,
          nombre: true,
        },
      });

    if (!cliente) {
      return NextResponse.json(
        {
          error:
            "Cliente no encontrado",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * TRANSACCIÓN SEGURA
     *
     * Bloqueamos la fila del item
     * para que no pueda asignarse
     * o retirarse stock en paralelo
     * usando un valor viejo.
     */
    const resultado =
      await prisma.$transaction(
        async (tx) => {
          const bloqueo =
            await tx.$queryRaw<
              Array<{
                id: number;
              }>
            >`
              SELECT id
              FROM inventario_items
              WHERE id = ${inventarioId}
              FOR UPDATE
            `;

          if (
            bloqueo.length === 0
          ) {
            return {
              ok: false as const,
              status: 404,
              error:
                "Equipo no encontrado",
            };
          }

          /*
           * LEER STOCK DESPUÉS
           * DE OBTENER EL BLOQUEO
           */
          const item =
            await tx.inventarioItem.findUnique({
              where: {
                id:
                  inventarioId,
              },
            });

          if (!item) {
            return {
              ok: false as const,
              status: 404,
              error:
                "Equipo no encontrado",
            };
          }

          /*
           * VALIDAR STOCK REAL
           */
          if (
            item.cantidad <
            cantidad
          ) {
            return {
              ok: false as const,
              status: 400,

              error:
                `No hay suficiente stock. Disponible: ${item.cantidad}`,
            };
          }

          const nuevaCantidad =
            item.cantidad -
            cantidad;

          const nuevoEstado =
            nuevaCantidad > 0
              ? "Disponible"
              : "Sin stock";

          /*
           * CREAR ASIGNACIÓN
           */
          const asignacion =
            await tx.inventarioAsignacion.create({
              data: {
                inventarioId,
                clienteId,
                cantidad,

                estado:
                  "INSTALADO",

                notas,
              },
            });

          /*
           * ACTUALIZAR STOCK
           */
          const itemActualizado =
            await tx.inventarioItem.update({
              where: {
                id:
                  inventarioId,
              },

              data: {
                cantidad:
                  nuevaCantidad,

                estado:
                  nuevoEstado,
              },
            });

          /*
           * REGISTRAR MOVIMIENTO
           */
          await tx.inventarioMovimiento.create({
            data: {
              inventarioId,

              tipo:
                "SALIDA",

              cantidad,

              motivo:
                `Asignado al cliente ${cliente.nombre}`,

              usuarioId:
                acceso.usuario.id,
            },
          });

          return {
            ok: true as const,

            asignacion,

            stockActual:
              itemActualizado.cantidad,
          };
        }
      );

    if (!resultado.ok) {
      return NextResponse.json(
        {
          error:
            resultado.error,
        },
        {
          status:
            resultado.status,
        }
      );
    }

    return NextResponse.json(
      {
        ok: true,

        mensaje:
          "Equipo asignado correctamente",

        asignacion:
          resultado.asignacion,

        stockActual:
          resultado.stockActual,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "ERROR ASIGNANDO EQUIPO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo asignar el equipo",
      },
      {
        status: 500,
      }
    );
  }
}