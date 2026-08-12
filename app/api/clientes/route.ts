import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../lib/auth";
import { cifrarPasswordPPPoE } from "../../../lib/pppoe-crypto";

/*
 * ROLES PERMITIDOS EN CLIENTES
 *
 * ADMIN:
 * - Ver clientes
 * - Crear clientes
 *
 * COBRADOR:
 * - Ver clientes
 * - Crear clientes
 */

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
 * OBTENER CLIENTES
 */
export async function GET() {
  try {
    const acceso =
      await validarAcceso();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const clientes =
      await prisma.cliente.findMany({
        orderBy: {
          creadoEn: "desc",
        },
      });

    /*
     * IMPORTANTE:
     * Nunca enviamos pppoePassword
     * en la lista de clientes.
     */
    const resultado =
      clientes.map(
        (cliente) => {
          const {
            pppoePassword,
            ...clienteSeguro
          } = cliente;

          void pppoePassword;

          return {
            ...clienteSeguro,

            mensualidad:
              Number(
                cliente.mensualidad
              ),

            /*
             * Solo sirve para que la
             * interfaz sepa si existe
             * una contraseña configurada.
             */
            tienePppoePassword:
              Boolean(
                cliente.pppoePassword
              ),
          };
        }
      );

    return NextResponse.json(
      resultado
    );
  } catch (error) {
    console.error(
      "ERROR GET CLIENTES:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudieron obtener los clientes",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * CREAR CLIENTE
 */
export async function POST(
  request: Request
) {
  try {
    const acceso =
      await validarAcceso();

    if (!acceso.permitido) {
      return acceso.respuesta;
    }

    const datos =
      await request.json();

    /*
     * VALIDAR CAMPOS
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
     * ID DEL PLAN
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
     * DÍA DE CORTE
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
     * FECHA DE INSTALACIÓN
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
     * ESTADOS PERMITIDOS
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
     * Se cifra antes de enviarla
     * a MySQL.
     */
    let pppoePasswordCifrada:
      | string
      | null = null;

    if (
      datos.pppoePassword
    ) {
      const password =
        String(
          datos.pppoePassword
        ).trim();

      if (password) {
        pppoePasswordCifrada =
          cifrarPasswordPPPoE(
            password
          );
      }
    }

    /*
     * CREAR CLIENTE
     */
    const cliente =
      await prisma.cliente.create({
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
           * PLAN REAL DESDE MYSQL
           */
          plan:
            `${plan.nombre} - ${plan.velocidad} Mbps`,

          /*
           * PRECIO REAL DEL PLAN
           */
          mensualidad:
            Number(
              plan.precio
            ),

          diaCorte,

          fechaInstalacion,

          estado,

          /*
           * INFORMACIÓN TÉCNICA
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
           * AQUÍ YA SE GUARDA
           * CIFRADA.
           */
          pppoePassword:
            pppoePasswordCifrada,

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
     * NO DEVOLVER LA CONTRASEÑA
     * CIFRADA AL NAVEGADOR.
     */
    const {
      pppoePassword,
      ...clienteSeguro
    } = cliente;

    return NextResponse.json(
      {
        ok: true,

        mensaje:
          "Cliente registrado correctamente",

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
        },
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    /*
     * El error completo queda
     * solamente en la terminal.
     */
    console.error(
      "ERROR POST CLIENTE:",
      error
    );

    return NextResponse.json(
      {
        ok: false,

        error:
          "No se pudo registrar el cliente",
      },
      {
        status: 500,
      }
    );
  }
}