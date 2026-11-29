import { useEffect, useRef, useState } from "react";
import type { AuthenticatedRequest } from "../auth/authenticated-request";
import type { ProfileInput, UserProfilePreview, UserProfileUpdate } from "./users.types";
import { updateOwnProfile } from "./users.api";

// Получает защищённый request и общий обработчик сохранённого пользователя.
// Сохраняет одну правку за раз и держит запрос на странице при закрытии формы.
// Возвращает сохранение, ожидание и ошибку; при уходе из Messenger отменяет ожидание.
export const useUpdateProfile = (authenticatedRequest: AuthenticatedRequest, onUpdated: (user: UserProfileUpdate) => void) => {
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const controllerRef = useRef<AbortController | null>(null);
    useEffect(() => () => controllerRef.current?.abort(), []);

    // Получает введённые поля и актуальные данные своего профиля.
    // Убирает крайние пробелы, проверяет длину и отправляет PATCH только при изменениях.
    // Возвращает true после сохранения; при ошибке оставляет поля формы для повтора.
    const saveProfile = async (input: ProfileInput, currentUser: UserProfilePreview) => {
        if (controllerRef.current) return false;
        const data = { name: input.name.trim(), username: input.username.trim() };
        setError(null);
        if (!data.name) { setError("Name must contain at least 1 character"); return false; }
        if (data.username.length < 3 || data.username.length > 32) {
            setError("Username must contain 3–32 characters"); return false;
        }
        if (data.name === currentUser.name && data.username === currentUser.username) return true;
        const controller = new AbortController();
        controllerRef.current = controller;
        setIsSaving(true);
        try {
            const user = await updateOwnProfile(data, authenticatedRequest, controller.signal);
            if (controller.signal.aborted) return false;
            onUpdated(user);
            return true;
        } catch (error) {
            if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Failed to save profile");
            return false;
        } finally {
            controllerRef.current = null;
            if (!controller.signal.aborted) setIsSaving(false);
        }
    };

    return { isSaving, error, saveProfile, clearError: () => setError(null) };
};

export type ProfileEditing = ReturnType<typeof useUpdateProfile>;
