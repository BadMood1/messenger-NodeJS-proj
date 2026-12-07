import { Check, Copy, LoaderCircle, MoreHorizontal, UserRound } from "lucide-react";
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";

import type { Friend } from "../../../features/friends/friends.types";
import { FriendUserDetails } from "./FriendUserDetails";
import { FriendshipActionItems } from "./FriendshipActionItems";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "../../ui/context-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../ui/dropdown-menu";

type FriendMenuKind = "context" | "dropdown";
export type OpenFriendMenu = { friendId: string; kind: FriendMenuKind };

type FriendRowProps = {
    friend: Friend;
    isOpening: boolean;
    actionsDisabled: boolean;
    onOpenConversation: (userId: string) => Promise<void>;
    onRemoveFriend: (friend: Friend) => void;
    onOpenProfile: (friend: Friend) => void;
    openMenu: OpenFriendMenu | null;
    setOpenMenu: Dispatch<SetStateAction<OpenFriendMenu | null>>;
};

// Получает компонент пункта Radix и обработчики профиля, копирования и удаления.
// Собирает одинаковые пункты для ПКМ и кнопки троеточия.
// Возвращает меню без дублирования его содержимого в двух местах.
const FriendActionItems = ({ Item, onProfile, onCopy, onRemove }: {
    Item: typeof ContextMenuItem;
    onProfile: () => void;
    onCopy: () => void;
    onRemove: () => void;
}) => (
    <>
        <Item onSelect={onProfile}><UserRound aria-hidden="true" /> Go to Profile</Item>
        <Item onSelect={onCopy}><Copy aria-hidden="true" /> Copy username</Item>
        <div role="separator" className="my-1 h-px bg-blue-100/80 dark:bg-white/8" />
        <FriendshipActionItems Item={Item} status="FRIENDS" onRemove={onRemove} />
    </>
);

// Получает друга, состояние открытия чата и обработчики действий.
// По свободной области открывает DIRECT, по аватару и username — профиль; ПКМ и удержание показывают меню.
// Возвращает строку с одним дополнительным действием и коротким подтверждением копирования.
export const FriendRow = ({ friend, isOpening, actionsDisabled, onOpenConversation, onRemoveFriend, onOpenProfile, openMenu, setOpenMenu }: FriendRowProps) => {
    const isMenuOpen = openMenu?.friendId === friend.id;
    const isContextMenuOpen = isMenuOpen && openMenu.kind === "context";
    const isDropdownMenuOpen = isMenuOpen && openMenu.kind === "dropdown";
    const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
    const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const actionAfterMenuRef = useRef<(() => void) | null>(null);
    const friendButtonRef = useRef<HTMLButtonElement>(null);
    useEffect(() => () => clearTimeout(feedbackTimerRef.current), []);

    // Получает тип меню и изменение видимости от Radix.
    // При открытии заменяет текущее меню для всего списка друзей.
    // Закрывает только своё меню, чтобы поздний обработчик не сбросил уже открытое другое.
    const changeMenuOpen = (kind: FriendMenuKind, isOpen: boolean) => {
        if (isOpen) {
            setOpenMenu({ friendId: friend.id, kind });
            return;
        }
        setOpenMenu((current) => current?.friendId === friend.id && current.kind === kind ? null : current);
    };

    // Получает выбор Copy username из любого меню строки.
    // Копирует @username и на короткое время показывает результат рядом с именем.
    // При отказе clipboard показывает ошибку вместо ложного подтверждения.
    const copyUsername = async () => {
        clearTimeout(feedbackTimerRef.current);
        try {
            await navigator.clipboard.writeText(`@${friend.username}`);
            setCopyFeedback("Copied");
        } catch {
            setCopyFeedback("Couldn't copy");
        }
        feedbackTimerRef.current = setTimeout(() => setCopyFeedback(null), 1600);
    };

    // Получает закрытие dropdown или context menu после выбора действия.
    // Если выбрано удаление или профиль, завершает закрытие меню, затем открывает модалку.
    // Передаёт фокус модалке без конкуренции с восстановлением фокуса Radix menu.
    const finishMenuAction = (event: Event) => {
        if (openMenu) event.preventDefault(); // При переключении фокус уже нужен новому меню.
        if (!actionAfterMenuRef.current) return;
        event.preventDefault();
        const action = actionAfterMenuRef.current;
        actionAfterMenuRef.current = null;
        action();
    };

    const menuActions = {
        onProfile: () => {
            actionAfterMenuRef.current = () => {
                friendButtonRef.current?.focus();
                onOpenProfile(friend);
            };
        },
        onCopy: () => void copyUsername(),
        onRemove: () => { actionAfterMenuRef.current = () => onRemoveFriend(friend); },
    };

    return (
        <ContextMenu modal={false} open={isContextMenuOpen} onOpenChange={(open) => changeMenuOpen("context", open)}>
            <ContextMenuTrigger asChild disabled={actionsDisabled}>
                <li className="flux-friend-row relative gap-3 px-3 py-3.5">
                    <button ref={friendButtonRef} type="button" className="flux-friend-open" disabled={actionsDisabled}
                        aria-label={`Open chat with @${friend.username}`} aria-busy={isOpening}
                        onClick={() => {
                            // Отпускание после touch-удержания не должно открыть ещё и переписку.
                            if (!isMenuOpen) void onOpenConversation(friend.id);
                        }} />
                    <FriendUserDetails user={friend} disabled={actionsDisabled} isMenuOpen={isMenuOpen} onOpenProfile={onOpenProfile} />
                    {isOpening && <LoaderCircle size={16} className="pointer-events-none relative shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                    {copyFeedback && <span className="flux-friend-copy-feedback pointer-events-none relative" role="status">
                        {copyFeedback === "Copied" && <Check size={13} aria-hidden="true" />}{copyFeedback}
                    </span>}
                    <DropdownMenu modal={false} open={isDropdownMenuOpen} onOpenChange={(open) => changeMenuOpen("dropdown", open)}>
                        <DropdownMenuTrigger asChild>
                            <button type="button" className="flux-icon-button flux-friend-more relative size-8 shrink-0" disabled={actionsDisabled}
                                aria-label={`Actions for @${friend.username}`}>
                                <MoreHorizontal size={18} aria-hidden="true" />
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            className="flux-popover-motion data-[state=closed]:animate-none"
                            align="end"
                            onCloseAutoFocus={finishMenuAction}
                        >
                            <FriendActionItems Item={DropdownMenuItem} {...menuActions} />
                        </DropdownMenuContent>
                    </DropdownMenu>
                </li>
            </ContextMenuTrigger>
            <ContextMenuContent
                className="data-[state=closed]:animate-none"
                onCloseAutoFocus={finishMenuAction}
            >
                <FriendActionItems Item={ContextMenuItem} {...menuActions} />
            </ContextMenuContent>
        </ContextMenu>
    );
};
