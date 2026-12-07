import { publicUserProfileSelect } from "./user-profile-select.js";
import { prisma } from "../lib/prisma.js";
import { Prisma } from "../generated/prisma/client.js";
import { AppError } from "../errors/app-error.js";
import { publishUserUpdated } from "../realtime/socket-users.js";
import type { UpdateProfileInput } from "../validators/user.schema.js";

// Получает id из авторизации и проверенные имя и username.
// Проверяет занятость username у других пользователей, сохраняет профиль и публикует изменение.
// Возвращает своего пользователя без passwordHash; конфликт уникальности превращает в 409.
export const updateOwnProfile = async (userId: string, data: UpdateProfileInput) => {
    const currentUser = await prisma.user.findUnique({ where: { id: userId }, omit: { passwordHash: true } });
    if (!currentUser) throw new AppError(401, "Unauthorized");
    if (currentUser.name === data.name && currentUser.username === data.username) return currentUser;
    if (currentUser.username !== data.username) {
        const otherUser = await prisma.user.findFirst({
            where: { username: data.username, id: { not: userId } }, select: { id: true },
        });
        if (otherUser) throw new AppError(409, "Username is already taken");
    }
    let user;
    try {
        user = await prisma.user.update({ where: { id: userId }, data, omit: { passwordHash: true } });
    } catch (error) {
        // UNIQUE в БД защищает и от двух одновременных попыток занять один username.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002")
            throw new AppError(409, "Username is already taken");
        throw error;
    }
    await publishUserUpdated({ id: user.id, name: user.name, username: user.username, image: user.image, updatedAt: user.updatedAt });
    return user;
};

// Получает поисковый текст и id текущего пользователя.
// Ищет по имени или username без учёта регистра, исключая текущий аккаунт.
// Возвращает до 20 публичных профилей со статусом дружбы.
export const searchUsers = async (query: string, currentUserId: string) => {
    const users = await prisma.user.findMany({
        where: {
            id: {
                not: currentUserId,
            },

            // Пробелы внутри запроса сохраняем: «alice 3» должно находить имя «Alice 3».
            OR: [
                { username: { contains: query, mode: "insensitive" } },
                { name: { contains: query, mode: "insensitive" } },
            ],
        },

        select: {
            ...publicUserProfileSelect,

            // Этот пользователь отправлял заявку мне ?
            sentFriendships: {
                where: {
                    receiverId: currentUserId,
                },
                select: {
                    status: true,
                },
            },

            // Я отправлял заявку этому пользователю ?
            receivedFriendships: {
                where: {
                    senderId: currentUserId,
                },
                select: {
                    status: true,
                },
            },
        },

        take: 20,
    });

    return users.map((user) => {
        // Связь, где найденный пользователь отправлял заявку текущему пользователю.
        // Берём [0], т.к. это массив, а взяли одну нужную
        const sentByUser = user.sentFriendships[0];

        // Связь, где текущий пользователь отправлял заявку найденному пользователю.
        const sentByMe = user.receivedFriendships[0];

        // По умолчанию между пользователями никаких отношений нет.
        let friendshipStatus: "NONE" | "PENDING_SENT" | "PENDING_RECEIVED" | "FRIENDS" = "NONE";

        // Если в любом направлении Friendship уже ACCEPTED,
        // значит пользователи друзья.
        if (sentByUser?.status === "ACCEPTED" || sentByMe?.status === "ACCEPTED") {
            friendshipStatus = "FRIENDS";
        }

        // Если заявку отправил текущий пользователь,
        // на фронте можно показать "Заявка отправлена".
        else if (sentByMe?.status === "PENDING") {
            friendshipStatus = "PENDING_SENT";
        }

        // Если заявку отправил найденный пользователь,
        // на фронте можно показать "Принять заявку".
        else if (sentByUser?.status === "PENDING") {
            friendshipStatus = "PENDING_RECEIVED";
        }

        // Убираем sentFriendships и receivedFriendships (не нужны на front'е)
        const { sentFriendships, receivedFriendships, ...publicUser } = user;

        return {
            ...publicUser,
            friendshipStatus,
        };
    });
};
