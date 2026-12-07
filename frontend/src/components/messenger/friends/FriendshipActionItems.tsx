import { Check, UserMinus, X } from "lucide-react";

import type { UserFriendshipStatus } from "../../../features/friends/friends.types";
import type { ContextMenuItem } from "../../ui/context-menu";

type FriendshipActionItemsProps = {
    Item: typeof ContextMenuItem;
    status: Exclude<UserFriendshipStatus, "NONE">;
    disabled?: boolean;
    onAccept?: () => void;
    onRemove: () => void;
};

// Получает компонент пункта Radix, статус отношений и обработчики действий.
// Собирает одинаковые пункты для контекстных меню списков и dropdown в профиле.
// Возвращает Remove friend, Accept/Decline либо серый Cancel request.
export const FriendshipActionItems = ({ Item, status, disabled, onAccept, onRemove }: FriendshipActionItemsProps) => {
    if (status === "FRIENDS") {
        return (
            <Item disabled={disabled} onSelect={onRemove} className="text-rose-600 focus:bg-rose-50 dark:text-rose-300 dark:focus:bg-rose-400/10">
                <UserMinus aria-hidden="true" /> Remove friend
            </Item>
        );
    }

    const isIncoming = status === "PENDING_RECEIVED";
    return (
        <>
            {isIncoming && (
                <Item disabled={disabled} onSelect={onAccept} className="text-blue-600 focus:bg-blue-50 dark:text-cyan-300 dark:focus:bg-blue-400/12">
                    <Check aria-hidden="true" /> Accept
                </Item>
            )}
            <Item disabled={disabled} onSelect={onRemove} className={isIncoming
                ? "text-rose-600 focus:bg-rose-50 dark:text-rose-300 dark:focus:bg-rose-400/10"
                : "text-slate-600 dark:text-slate-300"}>
                <X aria-hidden="true" /> {isIncoming ? "Decline" : "Cancel request"}
            </Item>
        </>
    );
};
