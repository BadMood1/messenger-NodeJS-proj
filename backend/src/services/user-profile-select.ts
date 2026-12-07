// Один набор публичных полей для списков, сообщений и событий изменения профиля.
export const publicUserProfileSelect = {
    id: true, name: true, username: true, image: true, updatedAt: true,
} as const;
