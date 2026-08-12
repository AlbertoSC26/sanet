import {
  NextRequest,
  NextResponse,
} from "next/server";

const COOKIE_NAME =
  "sanet_session";

/*
 * RUTAS QUE REQUIEREN
 * INICIO DE SESIÓN
 */
const rutasProtegidas = [
  "/dashboard",
  "/clientes",
  "/planes",
  "/cobranza",
  "/pagos",
  "/recibos",
  "/inventario",
  "/configuracion",
];

function esRutaProtegida(
  pathname: string
) {
  return rutasProtegidas.some(
    (ruta) =>
      pathname === ruta ||
      pathname.startsWith(
        `${ruta}/`
      )
  );
}

export function proxy(
  request: NextRequest
) {
  const pathname =
    request.nextUrl.pathname;

  const token =
    request.cookies.get(
      COOKIE_NAME
    )?.value;

  /*
   * SI INTENTA ENTRAR A UNA
   * RUTA PROTEGIDA SIN COOKIE
   */
  if (
    esRutaProtegida(
      pathname
    ) &&
    !token
  ) {
    const url =
      request.nextUrl.clone();

    url.pathname = "/";

    return NextResponse.redirect(
      url
    );
  }

  /*
   * SI YA TIENE SESIÓN Y
   * ENTRA AL LOGIN
   */
  if (
    pathname === "/" &&
    token
  ) {
    const url =
      request.nextUrl.clone();

    url.pathname =
      "/dashboard";

    return NextResponse.redirect(
      url
    );
  }

  return NextResponse.next();
}

/*
 * EVITAMOS QUE PROXY CORRA
 * SOBRE ARCHIVOS INTERNOS
 * DE NEXT, IMÁGENES, ETC.
 */
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};