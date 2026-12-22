// Every error of the server has a code. Here each code gets a clear text for the person.

export class ApiError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

const ERROR_TEXTS = {
  SHOP_CLOSED: "El local acaba de cerrar. Intenta en el próximo horario de atención.",
  PRODUCT_NOT_AVAILABLE: "Uno de los productos se agotó. Actualizamos el menú para que elijas otro.",
  TOO_MANY_REQUESTS: "Enviaste muchos pedidos seguidos. Espera unos minutos.",
  INVALID_ORDER: "Revisa tus datos: falta algo o está mal escrito.",
  INVALID_ITEMS: "Tu pedido tiene un producto que ya no existe. Vuelve a armarlo.",
  INVALID_PRODUCT: "Revisa el nombre, la categoría y el precio del producto.",
  TOO_MANY_PRODUCTS: "Llegaste al límite de 150 productos.",
  WRONG_LOGIN: "El correo o la contraseña no son correctos.",
  SESSION_ENDED: "Tu sesión terminó. Entra otra vez.",
  NOT_ALLOWED: "Tu cuenta no tiene permiso para este local.",
  NO_CONNECTION: "No hay conexión. Revisa tu internet e intenta otra vez.",
};

export function getErrorText(error) {
  return ERROR_TEXTS[error.code] ?? "Algo falló. Intenta otra vez en un momento.";
}
