import { createContext } from "react";
import type { UserProfilePreview, UserProfileUpdate } from "./users.types";

export const UserProfilesContext = createContext<ReadonlyMap<string, UserProfileUpdate>>(new Map());

// Получает socket-изменения и профили из уже загруженных REST-списков и авторизации.
// Для каждого id выбирает наиболее свежую дату, не меняя исходную карту.
// Возвращает общие актуальные профили, включая изменения, полученные после reconnect.
export const collectUserProfiles = (updates: ReadonlyMap<string, UserProfileUpdate>, users: (UserProfilePreview | null)[]) => {
    const profiles = new Map(updates);
    let hasChanges = false;
    for (const user of users) {
        if (!user?.updatedAt) continue;
        const existing = profiles.get(user.id);
        if (!existing || Date.parse(user.updatedAt) > Date.parse(existing.updatedAt)) {
            profiles.set(user.id, { id: user.id, name: user.name, username: user.username, image: user.image, updatedAt: user.updatedAt });
            hasChanges = true;
        }
    }
    return hasChanges ? profiles : updates;
};

// Получает загруженные данные пользователя и последнее известное изменение его профиля.
// Сравнивает даты, сохраняя свежую версию и дополнительные поля исходного объекта.
// Возвращает актуальный профиль; старый GET или socket не затирает более новое имя.
export const resolveUserProfile = <T extends { id: string; name: string; username: string; updatedAt?: string }>(
    user: T, updates: ReadonlyMap<string, UserProfileUpdate>,
): T => {
    const update = updates.get(user.id);
    if (!update || (user.updatedAt && Date.parse(user.updatedAt) > Date.parse(update.updatedAt))) return user;
    return { ...user, ...update };
};
