import { NextResponse } from "next/server";
import { cerrarSesion } from "../../../../lib/auth";

export async function POST() {
  try {
    await cerrarSesion();

    return NextResponse.json({
      ok: true,
    });
  } catch (error) {
    console.error(
      "ERROR LOGOUT:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo cerrar sesión",
      },
      {
        status: 500,
      }
    );
  }
}