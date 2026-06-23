import { AxiosError } from "axios";

type ApiErrorResponse = {
  message?: string | string[];
};

export function getApiErrorMessage(
  error: unknown,
  fallback: string,
) {
  if (
    error instanceof AxiosError &&
    error.response?.data
  ) {
    const data = error.response
      .data as ApiErrorResponse;

    if (Array.isArray(data.message)) {
      return data.message.join(", ");
    }

    if (data.message) {
      return data.message;
    }
  }

  return fallback;
}
