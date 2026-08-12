import { NextResponse } from "next/server";
import { obtenerUsuarioActual } from "../../../../lib/auth";

export async function GET() {
  try {
    const usuario =
      await obtenerUsuarioActual();

    if (!usuario) {
      return NextResponse.json(
        {
          autenticado: false,
        },
        {
          status: 401,
        }
      );
    }

    return NextResponse.json({
      autenticado: true,
      usuario,
    });
  } catch (error) {
    console.error(
      "ERROR AUTH ME:",
      error
    );

    return NextResponse.json(
      {
        autenticado: false,
      },
      {
        status: 500,
      }
    );
  }
}