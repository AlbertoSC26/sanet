import crypto from "crypto";
import { cookies } from "next/headers";

import { prisma } from "./prisma";

const COOKIE_NAME =
  "sanet_session";

const DURACION_SESION_DIAS =
  7;

export function generarTokenSesion() {
  return crypto
    .randomBytes(32)
    .toString("hex");
}

export function hashToken(
  token: string
) {
  return crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");
}

/*
 * ELIMINAR SESIONES VENCIDAS
 *
 * Podemos pasar un usuarioId
 * para limpiar solamente las
 * sesiones de ese usuario.
 */
export async function limpiarSesionesVencidas(
  usuarioId?: number
) {
  try {
    await prisma.sesion.deleteMany({
      where: {
        expiraEn: {
          lt: new Date(),
        },

        ...(usuarioId
          ? {
              usuarioId,
            }
          : {}),
      },
    });
  } catch (error) {
    /*
     * La limpieza no debe impedir
     * un inicio de sesión.
     */
    console.error(
      "ERROR LIMPIANDO SESIONES VENCIDAS:",
      error
    );
  }
}

/*
 * CREAR SESIÓN
 */
export async function crearSesion(
  usuarioId: number
) {
  /*
   * Antes de crear una sesión nueva
   * eliminamos las vencidas de ese
   * usuario.
   */
  await limpiarSesionesVencidas(
    usuarioId
  );

  const token =
    generarTokenSesion();

  const tokenHash =
    hashToken(token);

  const expiraEn =
    new Date();

  expiraEn.setDate(
    expiraEn.getDate() +
      DURACION_SESION_DIAS
  );

  await prisma.sesion.create({
    data: {
      tokenHash,
      usuarioId,
      expiraEn,
    },
  });

  const cookieStore =
    await cookies();

  cookieStore.set(
    COOKIE_NAME,
    token,
    {
      httpOnly: true,

      sameSite:
        "lax",

      secure:
        process.env.NODE_ENV ===
        "production",

      path: "/",

      expires:
        expiraEn,

      priority:
        "high",
    }
  );
}

/*
 * OBTENER USUARIO DE
 * LA SESIÓN ACTUAL
 */
export async function obtenerUsuarioActual() {
  const cookieStore =
    await cookies();

  const token =
    cookieStore.get(
      COOKIE_NAME
    )?.value;

  if (!token) {
    return null;
  }

  const tokenHash =
    hashToken(token);

  const sesion =
    await prisma.sesion.findUnique({
      where: {
        tokenHash,
      },

      include: {
        usuario: true,
      },
    });

  if (!sesion) {
    return null;
  }

  /*
   * SESIÓN VENCIDA
   */
  if (
    sesion.expiraEn <
    new Date()
  ) {
    await prisma.sesion.deleteMany({
      where: {
        id:
          sesion.id,
      },
    });

    cookieStore.delete(
      COOKIE_NAME
    );

    return null;
  }

  /*
   * USUARIO DESACTIVADO
   *
   * Además eliminamos esa sesión.
   */
  if (
    !sesion.usuario.activo
  ) {
    await prisma.sesion.deleteMany({
      where: {
        id:
          sesion.id,
      },
    });

    cookieStore.delete(
      COOKIE_NAME
    );

    return null;
  }

  return {
    id:
      sesion.usuario.id,

    nombre:
      sesion.usuario.nombre,

    usuario:
      sesion.usuario.usuario,

    rol:
      sesion.usuario.rol,
  };
}

/*
 * CERRAR SESIÓN
 */
export async function cerrarSesion() {
  const cookieStore =
    await cookies();

  const token =
    cookieStore.get(
      COOKIE_NAME
    )?.value;

  if (token) {
    const tokenHash =
      hashToken(token);

    await prisma.sesion.deleteMany({
      where: {
        tokenHash,
      },
    });
  }

  cookieStore.delete(
    COOKIE_NAME
  );
}