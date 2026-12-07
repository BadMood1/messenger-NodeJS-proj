import { API_URL } from "../../lib/config";
import { createApiRequestError } from "../../lib/api-request-error";
import { runRequestAttempt } from "../../lib/request-retry";
import type { AuthenticatedRequest } from "../auth/authenticated-request";
import type { ProfileInput, UserProfileUpdate, UserSearchResult } from "./users.types";

// Получает имя, username, защищённый request и signal владельца сохранения.
// Отправляет единственный PATCH своего профиля и проверяет ответ backend.
// Возвращает публичные обновлённые поля с датой; ошибки передаёт форме.
export const updateOwnProfile = async (input: ProfileInput, authenticatedRequest: AuthenticatedRequest, signal: AbortSignal): Promise<UserProfileUpdate> =>
    runRequestAttempt(async (requestSignal) => {
        const response = await authenticatedRequest(`${API_URL}/users/me`, {
            method: "PATCH", signal: requestSignal,
            headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
        });
        if (!response.ok) throw await createApiRequestError(response, "Failed to save profile");
        const { user } = await response.json() as { user: UserProfileUpdate };
        return { id: user.id, name: user.name, username: user.username, image: user.image, updatedAt: user.updatedAt };
    }, { signal });

type SearchUsersResponse = {
    users: UserSearchResult[];
};

// Получает имя или username, функцию защищённых запросов и signal отмены.
// Выполняет GET /users/search?q=... с общим timeout и обработкой HTTP-ошибок.
// Возвращает до 20 найденных пользователей из фактического ответа backend.
export const searchUsers = async (
    query: string,
    authenticatedRequest: AuthenticatedRequest,
    { signal }: { signal?: AbortSignal } = {},
): Promise<UserSearchResult[]> => {
    const params = new URLSearchParams({ q: query });
    return runRequestAttempt(
        async (requestSignal) => {
            const response = await authenticatedRequest(`${API_URL}/users/search?${params}`, {
                signal: requestSignal,
            });
            if (!response.ok) throw await createApiRequestError(response, "Failed to search users");
            const data = (await response.json()) as SearchUsersResponse;
            return data.users;
        },
        { signal },
    );
};
