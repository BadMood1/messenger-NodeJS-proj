import type { AuthenticatedRequest } from "../auth/authenticated-request";
import type { UserProfilePreview } from "../users/users.types";
import type { FriendRequestAction, UserFriendshipStatus } from "./friends.types";
import type { FriendshipLists } from "./useFriendshipLists";
import { useSendFriendRequest } from "./useSendFriendRequest";

type UseProfileFriendshipOptions = {
    user: UserProfilePreview | null;
    friendshipLists: FriendshipLists;
    authenticatedRequest: AuthenticatedRequest;
};

// Получает пользователя профиля, общие списки отношений и защищённый request.
// Определяет статус и связывает кнопки профиля с существующими действиями друзей и заявок.
// Возвращает актуальные отношения, ожидание, ошибку и обработчики отправки и обработки заявки.
export const useProfileFriendship = ({ user, friendshipLists, authenticatedRequest }: UseProfileFriendshipOptions) => {
    const { friendsState, incomingRequests, outgoingRequests } = friendshipLists;
    const incomingRequest = incomingRequests.requests.find((request) => request.user.id === user?.id);
    const outgoingRequest = outgoingRequests.requests.find((request) => request.user.id === user?.id);
    const request = incomingRequest ?? outgoingRequest;
    const requestList = incomingRequest ? incomingRequests : outgoingRequests;

    // Дожидаемся полных списков, чтобы неизвестные отношения не отображались как NONE.
    let status: UserFriendshipStatus | undefined;
    if (user && friendsState.hasLoaded && incomingRequests.hasLoaded && outgoingRequests.hasLoaded) {
        status = "NONE";
        if (friendsState.friends.some((friend) => friend.id === user.id)) status = "FRIENDS";
        else if (incomingRequest) status = "PENDING_RECEIVED";
        else if (outgoingRequest) status = "PENDING_SENT";
    }

    // Хук принадлежит MessengerPage: закрытие или смена профиля сохраняет начатую отправку.
    const sending = useSendFriendRequest({
        authenticatedRequest,
        onRequestSent: friendshipLists.handleOutgoingRequestSent,
        onFriendshipConflict: friendshipLists.syncFriendshipLists,
        hasConfirmedOutgoingRequestSince: friendshipLists.hasConfirmedOutgoingRequestSince,
    });
    const isPending = sending.sendingUserId !== null || incomingRequests.pendingAction !== null || outgoingRequests.pendingAction !== null;
    const requestError = request && requestList.actionError?.requestId === request.id ? requestList.actionError.message : null;
    const sendError = sending.sendError && sending.sendError.userId === user?.id ? sending.sendError.message : null;

    // Получает нажатие Add friend в текущем профиле.
    // Проверяет статус и отправляет заявку через общий хук поиска и профилей.
    // Обновляет Outgoing и статус профиля через существующий обработчик результата POST.
    const sendRequest = () => {
        if (!user || status !== "NONE" || isPending) return;
        return sending.sendFriendRequestToUser({ ...user, friendshipStatus: "NONE" });
    };

    // Получает Accept, Decline или Cancel для заявки выбранного пользователя.
    // Передаёт её id, направление и действие общему владельцу списков Friends.
    // Обновляет профиль и списки; ошибку и ожидание хранит существующий request-хук.
    const performRequestAction = (action: FriendRequestAction) => {
        if (!request || isPending || (action === "accept" && !incomingRequest)) return;
        sending.clearSendError();
        return friendshipLists.performFriendRequestAction(incomingRequest ? "incoming" : "outgoing", request, action);
    };

    return { status, requestId: request?.id, isPending, error: requestError ?? sendError, sendRequest, performRequestAction };
};

export type ProfileFriendship = ReturnType<typeof useProfileFriendship>;
