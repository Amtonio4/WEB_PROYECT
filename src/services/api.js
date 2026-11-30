const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;
const APP_TOKEN = process.env.EXPO_PUBLIC_API_APP_TOKEN;

export class ApiError extends Error {
  constructor(message, status, code, errors) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export async function apiRequest(path, { method = "GET", token, params, body } = {}) {
  if (!API_BASE_URL) {
    throw new Error("Falta configurar EXPO_PUBLIC_API_URL.");
  }
  if (!APP_TOKEN) {
    throw new Error("Falta configurar EXPO_PUBLIC_API_APP_TOKEN.");
  }

  const query = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const queryString = query.toString();
  const url = `${API_BASE_URL.replace(/\/+$/, "")}${path}${queryString ? `?${queryString}` : ""}`;
  const headers = {
    Accept: "application/json",
    "x-api-token": APP_TOKEN,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (_error) {
    throw new ApiError("No se pudo conectar con el servidor.", 0, "NETWORK_ERROR");
  }

  const responseText = await response.text();
  let data = null;
  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch (_error) {
      throw new ApiError("El servidor devolvió una respuesta inválida.", response.status, "INVALID_RESPONSE");
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `La solicitud falló (${response.status}).`,
      response.status,
      data?.code,
      data?.errors,
    );
  }

  return data;
}

export function getApiErrorMessage(error) {
  if (error?.status === 401) {
    return "La sesión expiró o las credenciales no son válidas.";
  }
  if (error?.status === 403) {
    return "Tu cuenta no tiene permiso para realizar esta acción.";
  }
  if (Array.isArray(error?.errors) && error.errors.length > 0) {
    return error.errors.map(({ campo, mensaje }) => `${campo}: ${mensaje}`).join("\n");
  }
  return error?.message || "Ocurrió un error inesperado.";
}
