import { Check, Copy, LoaderCircle, MessageCircleMore, Pencil, Phone, Video, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "../../../features/auth/useAuth";
import type { Conversation } from "../../../features/conversations/conversations.types";
import { useOpenDirectConversation } from "../../../features/conversations/useOpenDirectConversation";
import type { ProfileFriendship } from "../../../features/friends/useProfileFriendship";
import type { UserPresence } from "../../../features/realtime/useConversationPresence";
import { formatLastSeen } from "../../../features/realtime/format-last-seen";
import type { UserProfilePreview } from "../../../features/users/users.types";
import { getInitials } from "../../../lib/get-initials";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "../../ui/dialog";
import { ProfileFriendshipButton } from "./ProfileFriendshipButton";
import { OwnProfileEditor } from "./OwnProfileEditor";
import { ProfileSettingsMenu } from "./ProfileSettingsMenu";
import type { ProfileEditing } from "../../../features/users/useUpdateProfile";
import { focusChatComposerInput } from "../chat/useChatComposerFocus";

type UserProfileDialogProps = {
    user: UserProfilePreview | null;
    isOpen: boolean;
    shouldRestoreChatFocus: boolean;
    isOwnProfile: boolean;
    isConversationOpen: boolean;
    friendship: ProfileFriendship;
    conversations: Conversation[];
    presence?: Pick<UserPresence, "isOnline" | "lastSeenAt">;
    onOpenChange: (isOpen: boolean) => void;
    onConversationReady: (conversation: Conversation) => void;
    onRemoveFriend: (userId: string) => Promise<void>;
    editing: ProfileEditing;
};

// Получает пользователя, текущие отношения, диалоги и состояние окна.
// Показывает профиль, открывает переписку и вызывает общие действия друзей и заявок.
// Возвращает общую модалку с сохранением содержимого во время закрытия.
export const UserProfileDialog = ({
    user,
    isOpen,
    shouldRestoreChatFocus,
    isOwnProfile,
    isConversationOpen,
    friendship,
    conversations,
    presence,
    onOpenChange,
    onConversationReady,
    onRemoveFriend,
    editing,
}: UserProfileDialogProps) => {
    const { authenticatedRequest } = useAuth();
    const [isEditing, setIsEditing] = useState(false);
    // при копировании username
    const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
    const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const returnFocusRef = useRef<HTMLElement | null>(null);
    const returnFocusFallbackRef = useRef<HTMLElement | null>(null);
    const conversationOpenedRef = useRef(false);
    useEffect(() => () => clearTimeout(feedbackTimerRef.current), []);

    // Получает готовый DIRECT из существующего хука открытия чатов.
    // Передаёт диалог странице и закрывает профиль после успешного выбора.
    // Сохраняет фокус нового экрана чата при закрытии модалки.
    const openReadyConversation = (conversation: Conversation) => {
        conversationOpenedRef.current = true;
        onConversationReady(conversation);
        onOpenChange(false);
    };
    const {
        openingUserId,
        openingError,
        openConversationForUser,
        resetConversationOpening,
        cancelOpeningConversation,
    } = useOpenDirectConversation({
        isEnabled: isOpen,
        conversations,
        authenticatedRequest,
        onConversationReady: openReadyConversation,
    });
    useEffect(() => {
        if (isOpen) resetConversationOpening();
        return cancelOpeningConversation;
    }, [isOpen, resetConversationOpening, cancelOpeningConversation]);

    // Получает нажатие на username текущего профиля.
    // Копирует полный @username и на короткое время показывает результат операции.
    // Обновляет сообщение об успехе или ошибке копирования.
    const copyUsername = async () => {
        if (!user) return;
        clearTimeout(feedbackTimerRef.current);
        try {
            await navigator.clipboard.writeText(`@${user.username}`);
            setCopyFeedback("Username copied");
        } catch {
            setCopyFeedback("Couldn't copy username");
        }
        feedbackTimerRef.current = setTimeout(() => setCopyFeedback(null), 1600);
    };

    if (!user) return null;

    const displayName = user.name || user.username;
    const actionsDisabled = friendship.isPending || openingUserId !== null;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open) setIsEditing(false); onOpenChange(open); }}>
            <DialogContent
                className="gap-0 p-0"
                onEscapeKeyDown={(event) => {
                    if (isEditing) { event.preventDefault(); setIsEditing(false); titleRef.current?.focus(); }
                }}
                onOpenAutoFocus={(event) => {
                    event.preventDefault();
                    conversationOpenedRef.current = false;
                    returnFocusRef.current =
                        document.activeElement instanceof HTMLElement ? document.activeElement : null;
                    returnFocusFallbackRef.current =
                        returnFocusRef.current
                            ?.closest("section")
                            ?.querySelector<HTMLElement>("[tabindex='-1']") ?? null;
                    titleRef.current?.focus();
                }}
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    // Ждём закрытия Radix Dialog: до этого его focus trap не выпускает фокус в чат.
                    if (shouldRestoreChatFocus && focusChatComposerInput(document.querySelector<HTMLInputElement>(
                        '.flux-panel-view-chat[data-active="true"] .flux-composer-input',
                    ))) return;
                    if (conversationOpenedRef.current) return;
                    // После Accept/Decline/Cancel исходная карточка исчезает — фокусируем заголовок списка.
                    const target = returnFocusRef.current?.isConnected
                        ? returnFocusRef.current
                        : returnFocusFallbackRef.current;
                    target?.focus();
                }}
            >
                <div className="min-h-0 overflow-y-auto overscroll-contain">
                    <div className="relative flex h-28 shrink-0 items-start justify-end border-b border-blue-100/60 bg-linear-to-br from-blue-100/80 via-sky-50 to-cyan-50/70 p-3 dark:border-white/5 dark:from-blue-500/15 dark:via-sky-500/8 dark:to-cyan-400/6">
                        <DialogClose asChild>
                            <button
                                type="button"
                                className="flux-icon-button shrink-0 cursor-pointer"
                                aria-label="Close profile"
                            >
                                <X size={19} aria-hidden="true" />
                            </button>
                        </DialogClose>
                    </div>

                    <div className="relative -mt-12 px-5 pb-5 sm:px-6 sm:pb-6">
                        <div
                            className="flux-chat-avatar mx-auto size-24 overflow-hidden text-3xl ring-4 ring-white dark:ring-[#102238]"
                            aria-hidden="true"
                        >
                            {user.image ? (
                                <img src={user.image} alt="" className="size-full object-cover" />
                            ) : (
                                getInitials(displayName)
                            )}
                        </div>
                        <DialogTitle
                            ref={titleRef}
                            tabIndex={-1}
                            className="mt-4 text-center text-xl wrap-anywhere outline-none"
                        >
                            {displayName}
                        </DialogTitle>
                        <DialogDescription className="sr-only">
                            {isOwnProfile ? "Your profile" : "User profile"}
                        </DialogDescription>

                        <div className="mt-1 flex min-w-0 justify-center">
                            <button
                                type="button"
                                onClick={() => void copyUsername()}
                                className="flex min-h-8 min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-lg px-1 text-sm text-slate-500 transition-colors duration-150 hover:bg-blue-50 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-400 motion-reduce:transition-none dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-cyan-300"
                                aria-label={`Copy username @${user.username}`}
                                title={`@${user.username}`}
                            >
                                <span className="truncate">@{user.username}</span>
                                {copyFeedback === "Username copied" ? (
                                    <Check
                                        size={12}
                                        className="shrink-0 text-blue-500 dark:text-cyan-300"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <Copy size={12} className="shrink-0" aria-hidden="true" />
                                )}
                            </button>
                        </div>
                        <div
                            className="flex min-h-5 items-center justify-center gap-1.5 text-xs text-slate-400 dark:text-slate-500"
                            role="status"
                        >
                            {copyFeedback ||
                                (presence && (
                                    <>
                                        {presence.isOnline && (
                                            <span
                                                className="size-1.5 rounded-full bg-blue-400 dark:bg-cyan-300"
                                                aria-hidden="true"
                                            />
                                        )}
                                        <span>
                                            {presence.isOnline
                                                ? "Online"
                                                : formatLastSeen(presence.lastSeenAt)}
                                        </span>
                                    </>
                                ))}
                        </div>

                        <div className="mt-5 border-t border-blue-100/70 pt-5 dark:border-white/7">
                            {isOwnProfile && isEditing ? (
                                <OwnProfileEditor user={user} editing={editing} onFinish={() => { setIsEditing(false); titleRef.current?.focus(); }} />
                            ) : isOwnProfile ? (
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => { editing.clearError(); setIsEditing(true); }}
                                        className="flux-friend-request-action min-h-11 min-w-0 w-full"
                                    >
                                        <Pencil size={16} aria-hidden="true" /> Edit profile
                                    </button>
                                    <ProfileSettingsMenu />
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <div className="flex gap-2">
                                        {!isConversationOpen && (
                                            <button
                                                type="button"
                                                disabled={actionsDisabled}
                                                aria-busy={openingUserId !== null}
                                                onClick={() => void openConversationForUser(user.id)}
                                                className="flux-friend-request-action flux-friend-request-accept min-h-11 min-w-0 flex-1 max-sm:flex-col max-sm:gap-1 max-sm:px-2 max-sm:py-2"
                                            >
                                                {openingUserId !== null ? (
                                                    <LoaderCircle
                                                        size={16}
                                                        className="animate-spin motion-reduce:animate-none"
                                                        aria-hidden="true"
                                                    />
                                                ) : (
                                                    <MessageCircleMore size={16} aria-hidden="true" />
                                                )}{" "}
                                                Message
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            disabled
                                            aria-label="Audio call"
                                            className="flux-friend-request-action min-h-11 min-w-0 flex-1 max-sm:flex-col max-sm:gap-1 max-sm:px-2 max-sm:py-2"
                                        >
                                            <Phone size={16} aria-hidden="true" /> Call
                                        </button>
                                        <button
                                            type="button"
                                            disabled
                                            aria-label="Video call"
                                            className="flux-friend-request-action min-h-11 min-w-0 flex-1 max-sm:flex-col max-sm:gap-1 max-sm:px-2 max-sm:py-2"
                                        >
                                            <Video size={16} aria-hidden="true" /> Video
                                        </button>
                                    </div>
                                    <ProfileFriendshipButton
                                        user={user}
                                        friendship={friendship}
                                        disabled={actionsDisabled}
                                        onRemoveFriend={onRemoveFriend}
                                    />
                                    {(openingError || friendship.error) && (
                                        <p
                                            role="alert"
                                            className="text-center text-xs text-rose-600 dark:text-rose-300"
                                        >
                                            {openingError?.message ?? friendship.error}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
