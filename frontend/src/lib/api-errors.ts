/** Error thrown for any non-2xx API response. `data` is the parsed DRF error body. */
export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, data: unknown, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

/** Any DRF error shape (string, list, nested object) -> flat list of messages. */
export function collectMessages(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(collectMessages);
  if (value && typeof value === "object") return Object.values(value).flatMap(collectMessages);
  return [];
}

export function messageFromData(data: unknown, fallback: string): string {
  if (data && typeof data === "object" && "detail" in data && typeof data.detail === "string") {
    return data.detail;
  }
  const messages = collectMessages(data);
  return messages.length ? messages.join(" ") : fallback;
}

/** One readable message for any thrown value (API error or network failure). */
export function errorMessage(err: unknown): string {
  return err instanceof ApiError ? err.message : "Cannot reach the server. Is the backend running?";
}

/** All messages, e.g. several out-of-stock lines in one order. */
export function errorList(err: unknown): string[] {
  if (!(err instanceof ApiError)) return [errorMessage(err)];
  const messages = collectMessages(err.data);
  return messages.length ? messages : [err.message];
}

/** DRF field errors -> { field: "message" }. Non-field errors are returned under `form`. */
export function fieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError) || !err.data || typeof err.data !== "object" || Array.isArray(err.data)) {
    return { form: errorMessage(err) };
  }
  const result: Record<string, string> = {};
  for (const [field, value] of Object.entries(err.data)) {
    const key = field === "detail" || field === "non_field_errors" ? "form" : field;
    result[key] = collectMessages(value).join(" ");
  }
  return result;
}
