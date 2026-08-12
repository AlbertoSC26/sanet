import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../../lib/auth";
import { cifrarPasswordPPPoE } from "../../../../lib/pppoe-crypto";

type Contexto = {
  params: Promise<{
    id: string;
  }>;
};

/*
 * PERMISOS DE CLIENTES
 *
 * ADMIN:
 * - Ver cliente
 * - Editar cliente
 * - Eliminar cliente
 *
 * COBRADOR:
 * - Ver cliente
 * - Editar cliente
 * - NO eliminar cliente
 */

const ROLES_CLIENTES = [
  "ADMIN",
  "COBRADOR",
];

/*
 * VALIDAR SESIÓN Y ACCESO
 */
async function validarAccesoClientes() {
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
    !ROLES_CLIENTES.includes(
      usuario.rol
    )
  ) {
    return {
      permitido: false as const,

      respuesta:
        NextResponse.json(
          {
            error:
              "No tienes permisos para acceder a clientes",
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
 * VALIDAR SOLO ADMIN
 */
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
              "Solo un administrador puede eliminar clientes",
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
 * OBTENER ID
 */
async function obtenerClienteId(
  context: Contexto
) {
  const { id } =
    await context.params;

  return Number(id);
}

/*
 * OBTENER UN CLIENTE
 */
export async function GET(
  request: Request,
  context: Contexto
) {
  try {
    void request;

    const acceso =
      await validarAccesoClientes();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const clienteId =
      await obtenerClienteId(
        context
      );

    if (
      !Number.isInteger(
        clienteId
      ) ||
      clienteId <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "ID de cliente inválido",
        },
        {
          status: 400,
        }
      );
    }

    const cliente =
      await prisma.cliente.findUnique({
        where: {
          id: clienteId,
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
     * NUNCA ENVIAR EL CIFRADO
     * AL NAVEGADOR.
     */
    const {
      pppoePassword,
      ...clienteSeguro
    } = cliente;

    return NextResponse.json({
      ...clienteSeguro,

      mensualidad:
        Number(
          cliente.mensualidad
        ),

      /*
       * El frontend solamente sabe
       * si existe una contraseña.
       */
      tienePppoePassword:
        Boolean(
          pppoePassword
        ),

      /*
       * Lo dejamos como null por
       * compatibilidad con tus tipos
       * y formularios actuales.
       */
      pppoePassword:
        null,
    });
  } catch (error) {
    console.error(
      "ERROR OBTENIENDO CLIENTE:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo obtener el cliente",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * ACTUALIZAR CLIENTE
 */
export async function PUT(
  request: Request,
  context: Contexto
) {
  try {
    const acceso =
      await validarAccesoClientes();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const clienteId =
      await obtenerClienteId(
        context
      );

    if (
      !Number.isInteger(
        clienteId
      ) ||
      clienteId <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "ID de cliente inválido",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * BUSCAR CLIENTE ACTUAL.
     *
     * Lo necesitamos también para
     * conservar su contraseña PPPoE
     * si el formulario se deja vacío.
     */
    const clienteExistente =
      await prisma.cliente.findUnique({
        where: {
          id: clienteId,
        },
      });

    if (!clienteExistente) {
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

    const datos =
      await request.json();

    /*
     * CAMPOS OBLIGATORIOS
     */
    if (
      !datos.nombre ||
      !datos.telefono ||
      !datos.direccion ||
      !datos.plan ||
      !datos.diaCorte
    ) {
      return NextResponse.json(
        {
          error:
            "Faltan campos obligatorios",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * VALIDAR PLAN
     */
    const planId =
      Number(
        datos.plan
      );

    if (
      !Number.isInteger(
        planId
      ) ||
      planId <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "El plan seleccionado no es válido",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * BUSCAR PLAN REAL
     */
    const plan =
      await prisma.plan.findUnique({
        where: {
          id: planId,
        },
      });

    if (
      !plan ||
      !plan.activo
    ) {
      return NextResponse.json(
        {
          error:
            "El plan seleccionado no existe o está inactivo",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * VALIDAR DÍA DE CORTE
     */
    const diaCorte =
      Number(
        datos.diaCorte
      );

    if (
      !Number.isInteger(
        diaCorte
      ) ||
      diaCorte < 1 ||
      diaCorte > 31
    ) {
      return NextResponse.json(
        {
          error:
            "El día de corte debe estar entre 1 y 31",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * VALIDAR FECHA DE INSTALACIÓN
     */
    let fechaInstalacion:
      | Date
      | null = null;

    if (
      datos.fechaInstalacion
    ) {
      const fecha =
        new Date(
          `${datos.fechaInstalacion}T12:00:00`
        );

      if (
        Number.isNaN(
          fecha.getTime()
        )
      ) {
        return NextResponse.json(
          {
            error:
              "La fecha de instalación no es válida",
          },
          {
            status: 400,
          }
        );
      }

      fechaInstalacion =
        fecha;
    }

    /*
     * VALIDAR ESTADO
     */
    const estadosPermitidos =
      [
        "Activo",
        "Suspendido",
      ];

    const estado =
      datos.estado
        ? String(
            datos.estado
          ).trim()
        : "Activo";

    if (
      !estadosPermitidos.includes(
        estado
      )
    ) {
      return NextResponse.json(
        {
          error:
            "El estado seleccionado no es válido",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * CONTRASEÑA PPPOE
     *
     * Regla:
     *
     * - Si viene una contraseña nueva:
     *   se cifra y se reemplaza.
     *
     * - Si viene vacía:
     *   conservamos la contraseña
     *   que ya existe.
     */
    let pppoePasswordFinal =
      clienteExistente.pppoePassword;

    if (
      typeof datos.pppoePassword ===
      "string"
    ) {
      const nuevaPassword =
        datos.pppoePassword.trim();

      if (nuevaPassword) {
        pppoePasswordFinal =
          cifrarPasswordPPPoE(
            nuevaPassword
          );
      }
    }

    /*
     * ACTUALIZAR CLIENTE
     */
    const cliente =
      await prisma.cliente.update({
        where: {
          id: clienteId,
        },

        data: {
          nombre:
            String(
              datos.nombre
            ).trim(),

          telefono:
            String(
              datos.telefono
            ).trim(),

          whatsapp:
            datos.whatsapp
              ? String(
                  datos.whatsapp
                ).trim()
              : null,

          correo:
            datos.correo
              ? String(
                  datos.correo
                )
                  .trim()
                  .toLowerCase()
              : null,

          direccion:
            String(
              datos.direccion
            ).trim(),

          localidad:
            datos.localidad
              ? String(
                  datos.localidad
                ).trim()
              : null,

          referencia:
            datos.referencia
              ? String(
                  datos.referencia
                ).trim()
              : null,

          /*
           * PLAN REAL
           */
          plan:
            `${plan.nombre} - ${plan.velocidad} Mbps`,

          /*
           * PRECIO REAL
           */
          mensualidad:
            Number(
              plan.precio
            ),

          diaCorte,

          fechaInstalacion,

          estado,

          /*
           * DATOS TÉCNICOS
           */
          ip:
            datos.ip
              ? String(
                  datos.ip
                ).trim()
              : null,

          mac:
            datos.mac
              ? String(
                  datos.mac
                )
                  .trim()
                  .toUpperCase()
              : null,

          pppoeUsuario:
            datos.pppoeUsuario
              ? String(
                  datos.pppoeUsuario
                ).trim()
              : null,

          /*
           * CIFRADA O CONSERVADA
           */
          pppoePassword:
            pppoePasswordFinal,

          equipo:
            datos.equipo
              ? String(
                  datos.equipo
                ).trim()
              : null,

          serie:
            datos.serie
              ? String(
                  datos.serie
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

    /*
     * NUNCA DEVOLVER LA CONTRASEÑA
     * CIFRADA AL FRONTEND.
     */
    const {
      pppoePassword,
      ...clienteSeguro
    } = cliente;

    return NextResponse.json({
      ok: true,

      mensaje:
        "Cliente actualizado correctamente",

      cliente: {
        ...clienteSeguro,

        mensualidad:
          Number(
            cliente.mensualidad
          ),

        tienePppoePassword:
          Boolean(
            pppoePassword
          ),

        pppoePassword:
          null,
      },
    });
  } catch (error) {
    /*
     * ERROR REAL SOLO EN SERVIDOR.
     */
    console.error(
      "ERROR ACTUALIZANDO CLIENTE:",
      error
    );

    return NextResponse.json(
      {
        ok: false,

        error:
          "No se pudo actualizar el cliente",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * ELIMINAR CLIENTE
 *
 * SOLO ADMIN
 */
export async function DELETE(
  request: Request,
  context: Contexto
) {
  try {
    void request;

    const acceso =
      await validarAdmin();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const clienteId =
      await obtenerClienteId(
        context
      );

    if (
      !Number.isInteger(
        clienteId
      ) ||
      clienteId <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "ID de cliente inválido",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * VERIFICAR CLIENTE +
     * HISTORIAL CONTABLE +
     * HISTORIAL DE INVENTARIO.
     *
     * IMPORTANTE:
     *
     * El schema actual usa Cascade
     * en varias relaciones.
     *
     * Por seguridad NO eliminamos
     * clientes que ya tengan historial
     * de mensualidades, pagos o equipos.
     *
     * En esos casos se debe suspender
     * al cliente para conservar toda
     * la información histórica.
     */
    const cliente =
      await prisma.cliente.findUnique({
        where: {
          id: clienteId,
        },

        select: {
          id: true,
          nombre: true,

          mensualidades: {
            take: 1,

            select: {
              id: true,

              pagos: {
                take: 1,

                select: {
                  id: true,
                },
              },
            },
          },

          asignacionesInventario: {
            take: 1,

            select: {
              id: true,
              estado: true,
            },
          },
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

    const tieneMensualidades =
      cliente.mensualidades.length >
      0;

    const tienePagos =
      cliente.mensualidades.some(
        (mensualidad) =>
          mensualidad.pagos.length >
          0
      );

    const tieneHistorialInventario =
      cliente
        .asignacionesInventario
        .length > 0;

    if (
      tieneMensualidades ||
      tienePagos ||
      tieneHistorialInventario
    ) {
      return NextResponse.json(
        {
          error:
            "Este cliente tiene historial de cobranza, pagos o equipos asignados y no puede eliminarse. Puedes suspenderlo para conservar su historial.",
        },
        {
          status: 409,
        }
      );
    }

    /*
     * ELIMINAR
     */
    await prisma.cliente.delete({
      where: {
        id: clienteId,
      },
    });

    return NextResponse.json({
      ok: true,

      mensaje:
        "Cliente eliminado correctamente",
    });
  } catch (error) {
    console.error(
      "ERROR ELIMINANDO CLIENTE:",
      error
    );

    return NextResponse.json(
      {
        ok: false,

        error:
          "No se pudo eliminar el cliente",
      },
      {
        status: 500,
      }
    );
  }
}