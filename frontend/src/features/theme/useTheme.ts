import { createContext, useContext } from "react";

export type ThemePreference = "light" | "dark" | "system";
export const THEME_STORAGE_KEY = "flux-theme";
export const ThemeContext = createContext<{
    theme: ThemePreference;
    setTheme: (theme: ThemePreference) => void;
} | null>(null);

// Получает вызов из компонента внутри ThemeProvider, без аргументов.
// Читает выбранную тему и общий обработчик её изменения.
// Возвращает настройки темы; отсутствие провайдера считает ошибкой подключения.
export const useTheme = () => {
    const theme = useContext(ThemeContext);
    if (!theme) throw new Error("useTheme must be used within ThemeProvider");
    return theme;
};
