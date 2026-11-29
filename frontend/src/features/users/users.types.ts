import type { UserFriendshipStatus } from "../friends/friends.types";

export type UserSearchResult = {
    id: string;
    name: string;
    username: string;
    image: string | null;
    friendshipStatus: UserFriendshipStatus;
};

// Публичные данные уже загруженного пользователя для первого UI профиля.
export type UserProfilePreview = Pick<UserSearchResult, "id" | "name" | "username" | "image">;
