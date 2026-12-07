import type { Request, Response } from "express";
import { searchUsers, updateOwnProfile } from "../services/user.service.js";
import { updateProfileSchema } from "../validators/user.schema.js";

// Получает PATCH с именем и username; id берёт только из авторизации.
// Проверяет тело запроса и передаёт изменение сервису пользователей.
// Возвращает сохранённого пользователя для обновления своего интерфейса.
export const updateMe = async (req: Request, res: Response) => {
    const data = updateProfileSchema.parse(req.body);
    const user = await updateOwnProfile(res.locals.userId, data);
    return res.status(200).json({ user });
};

export const search = async (req: Request, res: Response) => {
    const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

    if (!query) {
        return res.status(200).json({
            users: [],
        });
    }

    const users = await searchUsers(query, res.locals.userId);

    return res.status(200).json({
        users,
    });
};
