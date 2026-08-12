import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { obtenerUsuarioActual } from "../../../../../lib/auth";
import { descifrarPasswordPPPoE } from "../../../../../lib/pppoe-crypto";

type Contexto = {
  params: Promise<{
    id: string;
  }>;
};

/*
 * SOLO ADMIN PUEDE
 * CONSULTAR CONTRASEÑAS PPPOE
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
              "Solo un administrador puede consultar la contraseña PPPoE",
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
 * REVELAR CONTRASEÑA PPPOE
 *
 * GET /api/clientes/:id/pppoe
 */
export async function GET(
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

    const { id } =
      await context.params;

    const clienteId =
      Number(id);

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

        select: {
          id: true,
          nombre: true,
          pppoeUsuario: true,
          pppoePassword: true,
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

    if (
      !cliente.pppoePassword
    ) {
      return NextResponse.json(
        {
          error:
            "Este cliente no tiene una contraseña PPPoE registrada",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * DESCIFRAR SOLO EN EL SERVIDOR.
     *
     * La clave PPPOE_ENCRYPTION_KEY
     * nunca sale al navegador.
     */
    const password =
      descifrarPasswordPPPoE(
        cliente.pppoePassword
      );

    const respuesta =
      NextResponse.json({
        ok: true,

        clienteId:
          cliente.id,

        nombre:
          cliente.nombre,

        usuario:
          cliente.pppoeUsuario,

        password,
      });

    /*
     * EVITAR CACHEAR CREDENCIALES
     */
    respuesta.headers.set(
      "Cache-Control",
      "no-store, no-cache, must-revalidate"
    );

    respuesta.headers.set(
      "Pragma",
      "no-cache"
    );

    return respuesta;
  } catch (error) {
    /*
     * ERROR REAL SOLO EN SERVIDOR
     */
    console.error(
      "ERROR CONSULTANDO PPPOE:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo consultar la contraseña PPPoE",
      },
      {
        status: 500,
      }
    );
  }
}