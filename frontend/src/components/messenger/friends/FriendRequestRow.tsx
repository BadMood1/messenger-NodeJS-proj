import { Check, LoaderCircle, UserRound, X } from "lucide-react";
import { useRef } from "react";

import type { Friend, FriendRequest, FriendRequestAction } from "../../../features/friends/friends.types";
import { FriendUserDetails } from "./FriendUserDetails";
import { FriendshipActionItems } from "./FriendshipActionItems";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "../../ui/context-menu";

type FriendRequestRowProps = {
    request: FriendRequest;
    isIncoming: boolean;
    actionsDisabled: boolean;
    pendingAction: FriendRequestAction | null;
    actionError: string | null;
    isMenuOpen: boolean;
    onMenuOpenChange: (requestId: string, isOpen: boolean) => void;
    onRequestAction: (request: FriendRequest, action: FriendRequestAction) => Promise<void>;
    onOpenProfile: (user: Friend) => void;
    onOpenConversation: (userId: string) => Promise<void>;
    isOpeningConversation: boolean;
};

const requestDateFormatter = new Intl.DateTimeFormat("en", { month: "short", day: "numeric" });

// Получает заявку, её направление, состояние действий и обработчики меню.
// Показывает карточку с кнопками и открывает те же действия по ПКМ или удержанию.
// Возвращает строку списка с индикатором отправки и ошибкой действия.
export const FriendRequestRow = ({
    request,
    isIncoming,
    actionsDisabled,
    pendingAction,
    actionError,
    isMenuOpen,
    onMenuOpenChange,
    onRequestAction,
    onOpenProfile,
    onOpenConversation,
    isOpeningConversation,
}: FriendRequestRowProps) => {
    const { id, createdAt, user } = request;
    const rowRef = useRef<HTMLLIElement>(null);
    const shouldOpenProfileRef = useRef(false);

    // Получает завершение закрытия контекстного меню от Radix.
    // После выбора профиля фокусирует карточку и открывает общую модалку пользователя.
    // Передаёт модалке фокус без конкуренции с меню и сохраняет точку возврата к карточке.
    const finishMenuAction = (event: Event) => {
        if (isMenuOpen) event.preventDefault();
        if (!shouldOpenProfileRef.current) return;
        event.preventDefault();
        shouldOpenProfileRef.current = false;
        rowRef.current?.focus();
        onOpenProfile(user);
    };

    // Получает действие с видимой кнопки карточки.
    // Игнорирует клик при открытом меню, в том числе при отпускании после удержания.
    // Передаёт обычный клик общему обработчику заявки.
    const runCardAction = (action: FriendRequestAction) => {
        if (!isMenuOpen) void onRequestAction(request, action);
    };

    return (
        <ContextMenu modal={false} open={isMenuOpen} onOpenChange={(isOpen) => onMenuOpenChange(id, isOpen)}>
            <ContextMenuTrigger asChild disabled={actionsDisabled}>
                <li
                    ref={rowRef}
                    tabIndex={-1}
                    className="flux-friend-row relative flex-wrap gap-3 px-3 py-3.5"
                    aria-busy={pendingAction !== null || isOpeningConversation}
                >
                    <button
                        type="button"
                        className="flux-friend-open"
                        disabled={actionsDisabled}
                        aria-label={`Open chat with @${user.username}`}
                        onClick={() => { if (!isMenuOpen) void onOpenConversation(user.id); }}
                    />
                    <FriendUserDetails user={user} disabled={actionsDisabled} isMenuOpen={isMenuOpen} onOpenProfile={onOpenProfile} />
                    {isOpeningConversation && <LoaderCircle size={16} className="pointer-events-none relative shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                    <time
                        dateTime={createdAt}
                        className="pointer-events-none relative shrink-0 whitespace-nowrap text-[11px] text-slate-400 dark:text-slate-500"
                    >
                        {requestDateFormatter.format(new Date(createdAt))}
                    </time>
                    <div
                        className={
                            isIncoming
                                ? "pointer-events-none relative grid w-full shrink-0 grid-cols-2 gap-2 sm:flex sm:w-auto sm:justify-end"
                                : "pointer-events-none relative shrink-0"
                        }
                    >
                        {isIncoming && (
                            <button
                                type="button"
                                className="flux-friend-request-action flux-friend-request-accept pointer-events-auto"
                                disabled={actionsDisabled}
                                aria-label={`Accept request from @${user.username}`}
                                onClick={() => runCardAction("accept")}
                            >
                                {pendingAction === "accept" ? (
                                    <LoaderCircle
                                        size={14}
                                        className="animate-spin motion-reduce:animate-none"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Check size={14} aria-hidden="true" />
                                )}
                                Accept
                            </button>
                        )}
                        <button
                            type="button"
                            className={
                                isIncoming
                                    ? "flux-friend-request-action pointer-events-auto"
                                    : "flux-icon-button pointer-events-auto max-sm:size-11 enabled:cursor-pointer disabled:opacity-50 motion-reduce:transition-none"
                            }
                            disabled={actionsDisabled}
                            aria-label={`${isIncoming ? "Decline request from" : "Cancel request to"} @${user.username}`}
                            onClick={() => runCardAction("delete")}
                        >
                            {pendingAction === "delete" ? (
                                <LoaderCircle
                                    size={14}
                                    className="animate-spin motion-reduce:animate-none"
                                    aria-hidden="true"
                                />
                            ) : (
                                <X size={14} aria-hidden="true" />
                            )}
                            {isIncoming && "Decline"}
                        </button>
                    </div>
                    {actionError !== null && (
                        <p role="alert" className="pointer-events-none relative w-full text-xs text-rose-600 dark:text-rose-300">
                            {actionError}
                        </p>
                    )}
                </li>
            </ContextMenuTrigger>
            <ContextMenuContent className="data-[state=closed]:animate-none" onCloseAutoFocus={finishMenuAction}>
                <ContextMenuItem disabled={actionsDisabled} onSelect={() => { shouldOpenProfileRef.current = true; }}>
                    <UserRound aria-hidden="true" /> Go to Profile
                </ContextMenuItem>
                <div role="separator" className="my-1 h-px bg-blue-100/80 dark:bg-white/8" />
                <FriendshipActionItems
                    Item={ContextMenuItem}
                    status={isIncoming ? "PENDING_RECEIVED" : "PENDING_SENT"}
                    disabled={actionsDisabled}
                    onAccept={() => void onRequestAction(request, "accept")}
                    onRemove={() => void onRequestAction(request, "delete")}
                />
            </ContextMenuContent>
        </ContextMenu>
    );
};
