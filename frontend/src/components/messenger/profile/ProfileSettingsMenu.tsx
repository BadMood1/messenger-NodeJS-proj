import { ArrowLeft, ChevronRight, LogOut, Monitor, Moon, Palette, Settings, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "../../../features/auth/useAuth";
import { useTheme, type ThemePreference } from "../../../features/theme/useTheme";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "../../ui/dropdown-menu";
import { ProfileMenuTrigger } from "./ProfileMenuTrigger";

const themeOptions: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
    { value: "light", label: "Light", Icon: Sun },
    { value: "dark", label: "Dark", Icon: Moon },
    { value: "system", label: "System", Icon: Monitor },
];

// Получает настройки темы и выход из общих провайдеров, без props.
// Показывает одинаковое меню своего профиля на ПК и мобильных и сохраняет ошибку выхода.
// Возвращает Settings с выбором темы и завершением текущей сессии.
export const ProfileSettingsMenu = () => {
    const { theme, setTheme } = useTheme();
    const { logout, isLoggingOut } = useAuth();
    const [logoutError, setLogoutError] = useState<string | null>(null);
    const [isThemeOpen, setIsThemeOpen] = useState(false);
    const themeItemRef = useRef<HTMLDivElement>(null);
    const backItemRef = useRef<HTMLDivElement>(null);
    const selectedTheme = themeOptions.find((option) => option.value === theme);

    // При смене уровня фокус переходит в его первый пункт, не теряясь на удалённом элементе.
    useEffect(() => {
        (isThemeOpen ? backItemRef : themeItemRef).current?.focus();
    }, [isThemeOpen]);

    // Получает выбор Log out в открытом меню.
    // Дожидается общего logout; при ошибке оставляет меню с доступной повторной попыткой.
    // После успеха AuthProvider сам завершает авторизацию на всех вкладках текущего браузера.
    const logOut = async () => {
        setLogoutError(null);
        try { await logout(); }
        catch (error) { setLogoutError(error instanceof Error ? error.message : "Failed to log out. Please try again."); }
    };

    return (
        <DropdownMenu modal={false} onOpenChange={(open) => {
            if (open) setLogoutError(null);
            setIsThemeOpen(false);
        }}>
            <ProfileMenuTrigger disabled={isLoggingOut} aria-busy={isLoggingOut}>
                <Settings size={16} aria-hidden="true" /> Settings
            </ProfileMenuTrigger>
            <DropdownMenuContent side="top" align="end" collisionPadding={8} className="flux-popover-motion w-48 data-[state=closed]:animate-none"
                onEscapeKeyDown={(event) => {
                    if (isThemeOpen) { event.preventDefault(); setIsThemeOpen(false); }
                }}
                onKeyDown={(event) => {
                    if (isThemeOpen && event.key === "ArrowLeft") { event.preventDefault(); setIsThemeOpen(false); }
                }}>
                {isThemeOpen ? (
                    <>
                        <DropdownMenuItem ref={backItemRef} className="min-h-11" aria-label="Back to settings"
                            onSelect={(event) => { event.preventDefault(); setIsThemeOpen(false); }}>
                            <ArrowLeft aria-hidden="true" /> Theme
                        </DropdownMenuItem>
                        <div role="separator" className="my-1 h-px bg-blue-100/80 dark:bg-white/8" />
                        <DropdownMenuRadioGroup value={theme} aria-label="Theme" onValueChange={(value) => {
                            if (value === "light" || value === "dark" || value === "system") setTheme(value);
                        }}>
                            {themeOptions.map(({ value, label, Icon }) => (
                                <DropdownMenuRadioItem key={value} value={value} disabled={isLoggingOut} className="min-h-11">
                                    <Icon aria-hidden="true" /> {label}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </>
                ) : (
                    <>
                        <DropdownMenuItem ref={themeItemRef} disabled={isLoggingOut} className="min-h-11"
                            onSelect={(event) => { event.preventDefault(); setIsThemeOpen(true); }}
                            onKeyDown={(event) => {
                                if (event.key === "ArrowRight") { event.preventDefault(); setIsThemeOpen(true); }
                            }}>
                            <Palette aria-hidden="true" /> Theme
                            <span className="ml-auto text-xs text-slate-400 dark:text-slate-500">{selectedTheme?.label}</span>
                            <ChevronRight aria-hidden="true" />
                        </DropdownMenuItem>
                        <div role="separator" className="my-1 h-px bg-blue-100/80 dark:bg-white/8" />
                        <DropdownMenuItem disabled={isLoggingOut} className="min-h-11 text-rose-600 focus:bg-rose-50 dark:text-rose-300 dark:focus:bg-rose-400/10"
                            onSelect={(event) => { event.preventDefault(); void logOut(); }}>
                            <LogOut aria-hidden="true" /> {isLoggingOut ? "Logging out…" : "Log out"}
                        </DropdownMenuItem>
                        {logoutError && <p role="alert" className="max-w-full px-2.5 py-2 text-xs wrap-anywhere text-rose-600 dark:text-rose-300">{logoutError}</p>}
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};
