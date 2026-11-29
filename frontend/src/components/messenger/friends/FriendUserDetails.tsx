import type { Friend } from "../../../features/friends/friends.types";
import { getInitials } from "../../../lib/get-initials";

type FriendUserDetailsProps = {
    user: Friend;
    disabled: boolean;
    isMenuOpen: boolean;
    onOpenProfile: (user: Friend) => void;
};

// Получает публичные данные пользователя, доступность действий и открытие профиля.
// Делает аватар и username отдельными кнопками; имя и отступы пропускают нажатие к кнопке чата.
// Возвращает одинаковую область пользователя для Friends, Incoming и Outgoing.
export const FriendUserDetails = ({ user, disabled, isMenuOpen, onOpenProfile }: FriendUserDetailsProps) => {
    // Получает нажатие на аватар или username, без аргументов.
    // Проверяет открытое меню, чтобы отпускание после удержания не открыло профиль.
    // Передаёт пользователя общему обработчику профиля.
    const openProfile = () => {
        if (!isMenuOpen) onOpenProfile(user);
    };

    return (
        <div className="pointer-events-none flex min-w-0 flex-1 items-center gap-3">
            <button
                type="button"
                disabled={disabled}
                onClick={openProfile}
                aria-label={`Open profile of @${user.username}`}
                className="flux-conversation-avatar pointer-events-auto relative overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:opacity-60 dark:focus-visible:outline-cyan-400"
            >
                {user.image ? (
                    <img src={user.image} alt="" className="size-full object-cover" />
                ) : (
                    getInitials(user.name || user.username)
                )}
            </button>
            <div className="min-w-0 flex-1">
                <p
                    className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100"
                    title={user.name}
                >
                    {user.name || user.username}
                </p>
                <button
                    type="button"
                    disabled={disabled}
                    onClick={openProfile}
                    aria-label={`Open profile of @${user.username}`}
                    className="pointer-events-auto relative mt-0.5 block w-fit max-w-full truncate rounded-sm text-left text-xs text-slate-500 hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-400 disabled:opacity-60 dark:text-slate-400 dark:hover:text-cyan-300 dark:focus-visible:outline-cyan-400"
                >
                    @{user.username}
                </button>
            </div>
        </div>
    );
};
