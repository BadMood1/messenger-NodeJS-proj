import { Check, ChevronDown, Clock3, LoaderCircle, UserPlus, UserRoundPlus } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";

import type { ProfileFriendship } from "../../../features/friends/useProfileFriendship";
import type { UserProfilePreview } from "../../../features/users/users.types";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../ui/dropdown-menu";
import { FriendRemoveDialog } from "../friends/FriendRemoveDialog";
import { FriendshipActionItems } from "../friends/FriendshipActionItems";

type ProfileFriendshipButtonProps = {
    user: UserProfilePreview;
    friendship: ProfileFriendship;
    disabled: boolean;
    onRemoveFriend: (userId: string) => Promise<void>;
};

const friendshipButtons = {
    NONE: { label: "Add friend", Icon: UserPlus },
    PENDING_SENT: { label: "Request sent", Icon: Clock3 },
    PENDING_RECEIVED: { label: "Wants to add you", Icon: UserRoundPlus },
    FRIENDS: { label: "Friends", Icon: Check },
};

// Получает пользователя, текущие отношения и готовые обработчики общих действий.
// Отправляет новую заявку либо открывает меню отношений и подтверждение удаления дружбы.
// Возвращает одну кнопку с общими пунктами меню и существующим FriendRemoveDialog.
export const ProfileFriendshipButton = ({ user, friendship, disabled, onRemoveFriend }: ProfileFriendshipButtonProps) => {
    const [isRemoveDialogOpen, setIsRemoveDialogOpen] = useState(false);
    const [menuAlignOffset, setMenuAlignOffset] = useState<number | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const shouldConfirmRemovalRef = useRef(false);

    // Получает нажатие мышью или пальцем на кнопку отношений.
    // Запоминает смещение нажатия от левого края кнопки для расположения меню под этой точкой.
    // Меняет горизонтальную привязку; отступ от кнопки и края экрана учитывает Radix.
    const rememberMenuPosition = (event: PointerEvent<HTMLButtonElement>) => {
        const buttonBounds = event.currentTarget.getBoundingClientRect();
        setMenuAlignOffset(event.clientX - buttonBounds.left);
    };

    // Получает завершение закрытия dropdown после выбора действия или Escape.
    // Открывает подтверждение удаления после закрытия меню либо возвращает фокус к кнопке отношений.
    // Сохраняет фокус на актуальной кнопке после смены статуса заявки.
    const finishMenuAction = (event: Event) => {
        event.preventDefault();
        if (shouldConfirmRemovalRef.current) {
            shouldConfirmRemovalRef.current = false;
            setIsRemoveDialogOpen(true);
        } else {
            buttonRef.current?.focus();
        }
    };

    const { status } = friendship;
    if (!status) return null;
    const { label, Icon } = friendshipButtons[status];
    const content = <>
        {friendship.isPending
            ? <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
            : <Icon size={16} aria-hidden="true" />} {label}
    </>;

    return (
        <>
            {status === "NONE" ? (
                <button ref={buttonRef} type="button" disabled={disabled} aria-busy={friendship.isPending} onClick={() => void friendship.sendRequest()} className="flux-friend-request-action min-h-11 w-full">
                    {content}
                </button>
            ) : (
                // Новая заявка или смена статуса закрывает старое меню.
                <DropdownMenu key={`${status}:${friendship.requestId ?? ""}`} modal={false}>
                    <DropdownMenuTrigger asChild>
                        <button ref={buttonRef} type="button" disabled={disabled} aria-busy={friendship.isPending}
                            onPointerDown={rememberMenuPosition}
                            onKeyDown={() => setMenuAlignOffset(null)}
                            className="group w-full rounded-xl scale-100! focus-visible:outline-2 focus-visible:outline-blue-400 dark:focus-visible:outline-cyan-400">
                            {/* Кнопка остаётся неподвижной опорой меню; на touch сжимается только её видимая часть. */}
                            <span className="flux-friend-request-action min-h-11 w-full transition-[scale,background-color,color] duration-120 group-disabled:opacity-50 motion-safe:[@media(pointer:coarse)]:group-data-[pressed=true]:scale-97 motion-reduce:transition-none">
                                {content}<ChevronDown size={14} aria-hidden="true" />
                            </span>
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align={menuAlignOffset === null ? "center" : "start"} alignOffset={menuAlignOffset ?? 0} collisionPadding={8}
                        className="flux-popover-motion data-[state=closed]:animate-none" onCloseAutoFocus={finishMenuAction}>
                        <FriendshipActionItems
                            Item={DropdownMenuItem}
                            status={status}
                            disabled={disabled}
                            onAccept={() => void friendship.performRequestAction("accept")}
                            onRemove={() => {
                                if (status === "FRIENDS") shouldConfirmRemovalRef.current = true;
                                else void friendship.performRequestAction("delete");
                            }}
                        />
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
            <FriendRemoveDialog
                friend={user}
                isOpen={isRemoveDialogOpen}
                onOpenChange={setIsRemoveDialogOpen}
                onRemove={onRemoveFriend}
                onRestoreFocus={() => buttonRef.current?.focus()}
            />
        </>
    );
};
