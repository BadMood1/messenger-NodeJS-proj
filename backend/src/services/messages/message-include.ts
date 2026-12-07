import { publicUserProfileSelect } from "../user-profile-select.js";
// Preview содержит только один уровень: replyTo исходного сообщения не загружаем.
export const messageInclude = {
    sender: {
        select: publicUserProfileSelect,
    },
    replyTo: {
        select: {
            id: true,
            content: true,
            updatedAt: true, // Дата оригинала позволяет frontend сравнить свежесть цитаты без загрузки самого сообщения.
            sender: { select: publicUserProfileSelect },
        },
    },
} as const;
