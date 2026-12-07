import { API_URL } from "../../lib/config";
import type { UserProfilePreview } from "../users/users.types";
import type { AuthenticatedRequest } from "./authenticated-request";
import { createApiRequestError } from "../../lib/api-request-error";
import { runRequestAttempt } from "../../lib/request-retry";

export type User = UserProfilePreview & {
    email: string;
};

// Получает защищённый request текущей авторизации.
// Перечитывает свои данные после reconnect через существующий GET /auth/me.
// Возвращает пользователя без дополнительного запроса при открытии профиля.
export const getMeWithAuthRequest = async (authenticatedRequest: AuthenticatedRequest): Promise<User> =>
    runRequestAttempt(async (signal) => {
        const response = await authenticatedRequest(`${API_URL}/auth/me`, { signal });
        if (!response.ok) throw await createApiRequestError(response, "Failed to refresh your profile");
        return ((await response.json()) as { user: User }).user;
    });

type LoginResponse = {
    user: User;
    accessToken: string;
};

// Получает выход из текущей сессии, без аргументов.
// (!) Передаёт refresh cookie существующему endpoint и ограничивает время ожидания.
// Завершает Promise после удаления сессии; ошибку оставляет для повторной попытки в меню.
export const logoutRequest = async (): Promise<void> =>
    runRequestAttempt(async (signal) => {
        const response = await fetch(`${API_URL}/auth/logout`, {
            method: "POST",
            credentials: "include", // отправляем refreshToken cookie, чтобы сервер удалил сессию
            signal,
        });
        if (!response.ok) throw await createApiRequestError(response, "Failed to log out. Please try again.");
    });

//
export const loginRequest = async (identifier: string, password: string) => {
    const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",

        headers: {
            "Content-Type": "application/json",
        },

        // Нужен, чтобы браузер сохранил refreshToken cookie
        credentials: "include",

        body: JSON.stringify({
            identifier,
            password,
        }),
    });

    if (!response.ok) {
        throw new Error("Invalid credentials");
    }

    return response.json() as Promise<LoginResponse>;
};

// Получаем новый accessToken через refreshToken cookie, если он есть
export const refreshRequest = async () => {
    // Body не нужен — refreshToken браузер отправит через cookie
    const response = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        credentials: "include",
    });

    if (!response.ok) {
        return null;
    }

    return response.json() as Promise<{
        accessToken: string;
    }>;
};

export const getMeRequest = async (accessToken: string) => {
    const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
            Authorization: `Bearer ${accessToken}`,
        },
    });

    if (!response.ok) {
        throw new Error("Unauthorized");
    }

    return response.json() as Promise<{
        user: User;
    }>;
};
