import { useCallback, useState } from "react";
import type { UserProfilePreview, UserProfileUpdate } from "./users.types";
import { collectUserProfiles } from "./user-profiles";

// Получает обработчик своей авторизации и профили из уже загруженных REST-списков.
// Объединяет REST и socket по id и дате; хранит одну версию для всех представлений.
// (!) Возвращает КАРТУ профилей и стабильный обработчик сохранения и событий.
export const useUserProfileUpdates = (
    updateOwnUser: (user: UserProfileUpdate) => void,
    knownProfiles: (UserProfilePreview | null)[],
) => {
    const [state, setState] = useState(() => ({
        knownProfiles,
        profiles: collectUserProfiles(new Map(), knownProfiles),
    }));
    // Новая версия списков учитывается до показа дочернего UI. Старый GET не меняет свежие поля.
    // Если изменились только сообщения или unread, сама карта остаётся прежней — поиск не повторяется.
    if (state.knownProfiles !== knownProfiles) {
        setState({ knownProfiles, profiles: collectUserProfiles(state.profiles, knownProfiles) });
    }

    // Получает публичный профиль после сохранения или user:updated.
    // Обновляет свои данные авторизации и сохраняет последнюю версию для всех представлений.
    // Меняет карту профилей; повтор того же события не вызывает обновление.
    const handleUserUpdated = useCallback(
        (profile: UserProfileUpdate) => {
            updateOwnUser(profile);
            setState((previous) => {
                const existing = previous.profiles.get(profile.id);
                if (existing && Date.parse(existing.updatedAt) > Date.parse(profile.updatedAt))
                    return previous;
                if (
                    existing?.updatedAt === profile.updatedAt &&
                    existing.name === profile.name &&
                    existing.username === profile.username &&
                    existing.image === profile.image
                )
                    return previous;
                return { ...previous, profiles: new Map(previous.profiles).set(profile.id, profile) };
            });
        },
        [updateOwnUser],
    );

    return { profileUpdates: state.profiles, handleUserUpdated };
};
