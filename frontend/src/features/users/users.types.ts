import type { UserFriendshipStatus } from "../friends/friends.types";

export type UserProfilePreview = {
    id: string;
    name: string;
    username: string;
    image: string | null;
    updatedAt?: string;
};

export type UserSearchResult = UserProfilePreview & { friendshipStatus: UserFriendshipStatus };
export type UserProfileUpdate = UserProfilePreview & { updatedAt: string };
export type ProfileInput = Pick<UserProfilePreview, "name" | "username">;
