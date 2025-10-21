import { IdiomEntry, IdiomStatus } from "@/types/idiom";
import { appConfig } from "@/lib/config";

type ApiError = {
  message: string;
};

const handleResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const errorBody = (await response.json().catch(() => ({ message: "Request failed" }))) as ApiError;
    throw new Error(errorBody.message);
  }
  return (await response.json()) as T;
};

type ListOptions = {
  status?: IdiomStatus;
  search?: string;
};

type UpdatePayload = {
  phrase?: string;
  emojis?: string[];
  status?: IdiomStatus;
};

export const idiomClient = {
  async list(options?: ListOptions): Promise<IdiomEntry[]> {
    const url = new URL("/api/idioms", appConfig.apiBaseUrl);
    if (options?.status) {
      url.searchParams.set("status", options.status);
    }
    if (options?.search) {
      url.searchParams.set("search", options.search);
    }
    const response = await fetch(url.toString(), { cache: "no-store" });
    return handleResponse<IdiomEntry[]>(response);
  },

  async create(payload: { phrase: string; emojis: string[] }): Promise<IdiomEntry> {
    const response = await fetch(`${appConfig.apiBaseUrl}/api/idioms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return handleResponse<IdiomEntry>(response);
  },

  async update(id: string, payload: UpdatePayload): Promise<IdiomEntry> {
    const response = await fetch(`${appConfig.apiBaseUrl}/api/idioms/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return handleResponse<IdiomEntry>(response);
  },

  async updateStatus(id: string, status: IdiomStatus): Promise<IdiomEntry> {
    return idiomClient.update(id, { status });
  },

  async remove(id: string): Promise<void> {
    const response = await fetch(`${appConfig.apiBaseUrl}/api/idioms/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const errorBody = (await response.json().catch(() => ({ message: "Request failed" }))) as ApiError;
      throw new Error(errorBody.message);
    }
    // No need to handle 204 status, as it indicates successful deletion with no content.
  },
};
