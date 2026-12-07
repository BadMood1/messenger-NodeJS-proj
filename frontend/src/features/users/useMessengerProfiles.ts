import { useMemo } from "react";

import type { Conversation } from "../conversations/conversations.types";
import type { FriendshipLists } from "../friends/useFriendshipLists";
import type { ClientMessage } from "../messages/messages.types";
import type { UserProfilePreview, UserProfileUpdate } from "./users.types";
import { resolveUserProfile } from "./user-profiles";
import { useUserProfileUpdates } from "./useUserProfileUpdates";

type UseMessengerProfilesOptions = {
    user: UserProfilePreview | null;
    loadedConversations: Conversation[];
    loadedFriendshipLists: FriendshipLists;
    loadedMessages: ClientMessage[];
    selectedProfile: UserProfilePreview | null;
    updateOwnUser: (user: UserProfileUpdate) => void;
};

// Получает своего пользователя, загруженные чаты, списки Friends, сообщения и выбранный профиль.
// Собирает известные профили и подставляет свежие поля из единой карты в данные интерфейса.
// Возвращает подготовленные данные, карту для Context и общий обработчик PATCH/socket.
export const useMessengerProfiles = ({
    user,
    loadedConversations,
    loadedFriendshipLists,
    loadedMessages,
    selectedProfile,
    updateOwnUser,
}: UseMessengerProfilesOptions) => {
    const { friendsState, incomingRequests, outgoingRequests } = loadedFriendshipLists;
    const knownFriends = friendsState.hasLoaded ? friendsState.friends : null;
    const knownIncoming = incomingRequests.hasLoaded ? incomingRequests.requests : null;
    const knownOutgoing = outgoingRequests.hasLoaded ? outgoingRequests.requests : null;

    const knownProfiles = useMemo(
        () => [
            user,
            ...loadedConversations.map((conversation) => conversation.user),
            ...(knownFriends ?? []),
            ...(knownIncoming ?? []).map((request) => request.user),
            ...(knownOutgoing ?? []).map((request) => request.user),
        ],
        [user, loadedConversations, knownFriends, knownIncoming, knownOutgoing],
    );
    // Одна свежая версия пользователя для профиля, списков, шапки чата и поиска.
    const { profileUpdates: profiles, handleUserUpdated } = useUserProfileUpdates(updateOwnUser, knownProfiles);

    const conversations = useMemo(
        () => loadedConversations.map((conversation) => ({
            ...conversation,
            user: conversation.user ? resolveUserProfile(conversation.user, profiles) : null,
        })),
        [loadedConversations, profiles],
    );
    const friendshipLists = {
        ...loadedFriendshipLists,
        friendsState: {
            ...friendsState,
            friends: friendsState.friends.map((friend) => resolveUserProfile(friend, profiles)),
        },
        incomingRequests: {
            ...incomingRequests,
            requests: incomingRequests.requests.map((request) => ({
                ...request,
                user: resolveUserProfile(request.user, profiles),
            })),
        },
        outgoingRequests: {
            ...outgoingRequests,
            requests: outgoingRequests.requests.map((request) => ({
                ...request,
                user: resolveUserProfile(request.user, profiles),
            })),
        },
    };
    const messages = useMemo(
        () => loadedMessages.map((message) => ({
            ...message,
            sender: resolveUserProfile(message.sender, profiles),
            replyTo: message.replyTo
                ? { ...message.replyTo, sender: resolveUserProfile(message.replyTo.sender, profiles) }
                : null,
        })),
        [loadedMessages, profiles],
    );
    const profileUser = selectedProfile ? resolveUserProfile(selectedProfile, profiles) : null;

    return { profiles, handleUserUpdated, conversations, friendshipLists, messages, profileUser };
};
