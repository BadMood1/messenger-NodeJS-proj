import type { User } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { publishToUser } from "./socket.js";

// Получает сохранённого пользователя после изменения имени или username.
// Находит друзей, участников заявок и чатов; отправляет им и своим вкладкам публичный профиль.
// Обновляет известные профили через общий socket; ошибка доставки не отменяет сохранение.
export const publishUserUpdated = async (user: Pick<User, "id" | "name" | "username" | "image" | "updatedAt">) => {
    try {
        const [friendships, members] = await Promise.all([
            prisma.friendship.findMany({
                where: { OR: [{ senderId: user.id }, { receiverId: user.id }] },
                select: { senderId: true, receiverId: true },
            }),
            prisma.conversationMember.findMany({
                where: { conversation: { members: { some: { userId: user.id } } } },
                select: { userId: true },
            }),
        ]);
        const recipients = new Set([user.id, ...members.map((member) => member.userId)]);
        for (const friendship of friendships) {
            recipients.add(friendship.senderId);
            recipients.add(friendship.receiverId);
        }
        for (const userId of recipients) publishToUser(userId, "user:updated", user);
    } catch {
        console.error("[socket] Failed to publish user:updated");
    }
};
