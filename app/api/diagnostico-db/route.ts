import { NextResponse } from "next/server";
import mariadb from "mariadb";

export async function GET(
  request: Request
) {
  const tokenEsperado =
    process.env.DIAGNOSTICO_TOKEN;

  const tokenRecibido =
    request.headers.get(
      "x-diagnostic-token"
    );

  if (
    !tokenEsperado ||
    tokenRecibido !==
      tokenEsperado
  ) {
    return NextResponse.json(
      {
        error:
          "No autorizado",
      },
      {
        status: 401,
      }
    );
  }

  let conexion:
    mariadb.Connection | null =
    null;

  try {
    const host =
      process.env.DATABASE_HOST;

    const port =
      Number(
        process.env
          .DATABASE_PORT ||
          3306
      );

    const user =
      process.env.DATABASE_USER;

    const password =
      process.env
        .DATABASE_PASSWORD;

    const database =
      process.env
        .DATABASE_NAME;

    /*
     * Comprobamos únicamente
     * que existan las variables.
     *
     * NO devolvemos contraseñas.
     */
    if (
      !host ||
      !user ||
      !password ||
      !database
    ) {
      return NextResponse.json(
        {
          ok: false,

          etapa:
            "variables",

          variables: {
            host:
              Boolean(host),

            port:
              Boolean(port),

            user:
              Boolean(user),

            password:
              Boolean(
                password
              ),

            database:
              Boolean(
                database
              ),
          },
        },
        {
          status: 500,
        }
      );
    }

    /*
     * CONEXIÓN DIRECTA
     *
     * Sin Prisma.
     */
    conexion =
      await mariadb.createConnection({
        host,
        port,
        user,
        password,
        database,

        connectTimeout:
          10000,

        socketTimeout:
          10000,
      });

    const resultado =
      await conexion.query(
        "SELECT 1 AS prueba"
      );

    return NextResponse.json({
      ok: true,

      mensaje:
        "Conexión MySQL correcta",

      host,

      port,

      database,

      prueba:
        Number(
          resultado?.[0]
            ?.prueba ?? 0
        ),
    });
  } catch (error) {
    console.error(
      "DIAGNOSTICO MYSQL:",
      error
    );

    const e =
      error as {
        code?: string;
        errno?: number;
        sqlState?: string;
        message?: string;
      };

    return NextResponse.json(
      {
        ok: false,

        etapa:
          "conexion",

        /*
         * Estos datos sirven
         * para diagnóstico.
         *
         * Nunca devolvemos
         * password ni URL.
         */
        codigo:
          e.code || null,

        errno:
          e.errno || null,

        sqlState:
          e.sqlState || null,

        mensaje:
          e.message ||
          "Error desconocido",

        host:
          process.env
            .DATABASE_HOST ||
          null,

        port:
          Number(
            process.env
              .DATABASE_PORT ||
              3306
          ),
      },
      {
        status: 500,
      }
    );
  } finally {
    if (conexion) {
      await conexion.end();
    }
  }
}