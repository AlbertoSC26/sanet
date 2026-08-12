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

async function obtenerId(
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  const params =
    await context.params;

  return Number(
    params.id
  );
}

/*
 * VER UN ITEM
 */
export async function GET(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  try {
    void request;

    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const id =
      await obtenerId(
        context
      );

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "Registro de inventario no válido",
        },
        {
          status: 400,
        }
      );
    }

    const item =
      await prisma.inventarioItem.findUnique({
        where: {
          id,
        },

        include: {
          movimientos: {
            orderBy: {
              creadoEn:
                "desc",
            },
          },

          asignaciones: {
            orderBy: {
              fechaAsignacion:
                "desc",
            },

            include: {
              cliente: {
                select: {
                  id: true,
                  nombre: true,
                  telefono: true,
                  estado: true,
                },
              },
            },
          },
        },
      });

    if (!item) {
      return NextResponse.json(
        {
          error:
            "Equipo no encontrado",
        },
        {
          status: 404,
        }
      );
    }

    return NextResponse.json(
      item
    );
  } catch (error) {
    console.error(
      "ERROR GET ITEM INVENTARIO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo obtener el equipo",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * EDITAR DATOS DEL ITEM
 */
export async function PUT(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  try {
    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const id =
      await obtenerId(
        context
      );

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "Registro no válido",
        },
        {
          status: 400,
        }
      );
    }

    const existente =
      await prisma.inventarioItem.findUnique({
        where: {
          id,
        },
      });

    if (!existente) {
      return NextResponse.json(
        {
          error:
            "Equipo no encontrado",
        },
        {
          status: 404,
        }
      );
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
            "El tipo es obligatorio",
        },
        {
          status: 400,
        }
      );
    }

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

    /*
     * VALIDAR SERIE DUPLICADA
     */
    if (numeroSerie) {
      const duplicado =
        await prisma.inventarioItem.findFirst({
          where: {
            numeroSerie,

            NOT: {
              id,
            },
          },
        });

      if (duplicado) {
        return NextResponse.json(
          {
            error:
              "Ya existe otro equipo con ese número de serie",
          },
          {
            status: 409,
          }
        );
      }
    }

    /*
     * VALIDAR MAC DUPLICADA
     */
    if (mac) {
      const duplicado =
        await prisma.inventarioItem.findFirst({
          where: {
            mac,

            NOT: {
              id,
            },
          },
        });

      if (duplicado) {
        return NextResponse.json(
          {
            error:
              "Ya existe otro equipo con esa dirección MAC",
          },
          {
            status: 409,
          }
        );
      }
    }

    const item =
      await prisma.inventarioItem.update({
        where: {
          id,
        },

        data: {
          nombre,

          tipo,

          marca:
            datos.marca
              ? String(
                  datos.marca
                ).trim()
              : null,

          modelo:
            datos.modelo
              ? String(
                  datos.modelo
                ).trim()
              : null,

          numeroSerie,

          mac,

          ubicacion:
            datos.ubicacion
              ? String(
                  datos.ubicacion
                ).trim()
              : null,

          notas:
            datos.notas
              ? String(
                  datos.notas
                ).trim()
              : null,
        },
      });

    return NextResponse.json({
      ok: true,

      mensaje:
        "Equipo actualizado correctamente",

      item,
    });
  } catch (error) {
    console.error(
      "ERROR PUT INVENTARIO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo actualizar el equipo",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * REGISTRAR ENTRADA O SALIDA
 */
export async function POST(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  try {
    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const id =
      await obtenerId(
        context
      );

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "Registro no válido",
        },
        {
          status: 400,
        }
      );
    }

    const datos =
      await request.json();

    const tipo =
      String(
        datos.tipo || ""
      )
        .trim()
        .toUpperCase();

    const cantidad =
      Number(
        datos.cantidad
      );

    const motivo =
      datos.motivo
        ? String(
            datos.motivo
          ).trim()
        : null;

    if (
      tipo !== "ENTRADA" &&
      tipo !== "SALIDA"
    ) {
      return NextResponse.json(
        {
          error:
            "El movimiento debe ser ENTRADA o SALIDA",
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
     * TRANSACCIÓN CON
     * BLOQUEO DE FILA
     */
    const resultado =
      await prisma.$transaction(
        async (tx) => {
          /*
           * BLOQUEAR ESTE REGISTRO
           * DE INVENTARIO.
           *
           * Ninguna otra salida o
           * entrada concurrente podrá
           * modificarlo hasta que
           * terminemos.
           */
          const bloqueo =
            await tx.$queryRaw<
              Array<{
                id: number;
              }>
            >`
              SELECT id
              FROM inventario_items
              WHERE id = ${id}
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
                id,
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
           * VALIDAR SALIDA
           * CON STOCK REAL ACTUAL
           */
          if (
            tipo === "SALIDA" &&
            cantidad >
              item.cantidad
          ) {
            return {
              ok: false as const,
              status: 400,

              error:
                `No hay suficiente stock. Disponible: ${item.cantidad}`,
            };
          }

          const nuevaCantidad =
            tipo === "ENTRADA"
              ? item.cantidad +
                cantidad
              : item.cantidad -
                cantidad;

          const nuevoEstado =
            nuevaCantidad > 0
              ? "Disponible"
              : "Sin stock";

          /*
           * REGISTRAR HISTORIAL
           */
          const movimiento =
            await tx.inventarioMovimiento.create({
              data: {
                inventarioId:
                  id,

                tipo,

                cantidad,

                motivo,

                usuarioId:
                  acceso.usuario.id,
              },
            });

          /*
           * ACTUALIZAR STOCK
           */
          const actualizado =
            await tx.inventarioItem.update({
              where: {
                id,
              },

              data: {
                cantidad:
                  nuevaCantidad,

                estado:
                  nuevoEstado,
              },
            });

          return {
            ok: true as const,

            movimiento,

            item:
              actualizado,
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
          tipo === "ENTRADA"
            ? "Entrada registrada correctamente"
            : "Salida registrada correctamente",

        movimiento:
          resultado.movimiento,

        item:
          resultado.item,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "ERROR MOVIMIENTO INVENTARIO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo registrar el movimiento",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * ELIMINAR ITEM
 */
export async function DELETE(
  request: Request,
  context: {
    params: Promise<{
      id: string;
    }>;
  }
) {
  try {
    void request;

    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const id =
      await obtenerId(
        context
      );

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "Registro no válido",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * HACER TAMBIÉN LA
     * ELIMINACIÓN TRANSACCIONAL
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
              WHERE id = ${id}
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

          const item =
            await tx.inventarioItem.findUnique({
              where: {
                id,
              },

              include: {
                asignaciones: {
                  select: {
                    id: true,
                    estado: true,
                  },
                },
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
           * CONSERVAR HISTORIAL
           */
          if (
            item.asignaciones
              .length > 0
          ) {
            return {
              ok: false as const,
              status: 409,

              error:
                "Este equipo tiene historial de asignaciones y no puede eliminarse. Puedes dejarlo sin stock o editar sus datos.",
            };
          }

          await tx.inventarioItem.delete({
            where: {
              id,
            },
          });

          return {
            ok: true as const,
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

    return NextResponse.json({
      ok: true,

      mensaje:
        "Equipo eliminado del inventario",
    });
  } catch (error) {
    console.error(
      "ERROR DELETE INVENTARIO:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo eliminar el equipo",
      },
      {
        status: 500,
      }
    );
  }
}