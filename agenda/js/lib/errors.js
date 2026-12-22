// Every error of the server has a code. Here each code gets a clear text for the person.

export class ApiError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

const ERROR_TEXTS = {
  HOUR_TAKEN: "Esa hora acaba de ocuparse. Elige otra de las que siguen libres.",
  INVALID_HOUR: "Esa hora ya no se puede reservar. Elige otra.",
  INVALID_APPOINTMENT: "Revisa tus datos: falta algo o está mal escrito.",
  TOO_MANY_REQUESTS: "Hiciste muchos intentos seguidos. Espera un rato e intenta otra vez.",
  APPOINTMENT_NOT_FOUND: "Esa cita ya no existe.",
  WRONG_LOGIN: "El correo o la contraseña no son correctos.",
  SESSION_ENDED: "Tu sesión terminó. Entra otra vez.",
  NOT_ALLOWED: "Tu cuenta no tiene permiso para ver la agenda.",
  NO_CONNECTION: "No hay conexión. Revisa tu internet e intenta otra vez.",
};

export function getErrorText(error) {
  return ERROR_TEXTS[error.code] ?? "Algo falló. Intenta otra vez en un momento.";
}
