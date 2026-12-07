import { useEffect, useState, type ReactNode } from "react";
import { THEME_STORAGE_KEY, ThemeContext, type ThemePreference } from "./useTheme";

// Получает начальную загрузку или изменение настроек в другой вкладке.
// Читает сохранённый выбор, проверяет значение и обрабатывает недоступность storage.
// Возвращает Light/Dark/System; при отсутствии корректной настройки выбирает System.
const readThemePreference = (): ThemePreference => {
    try {
        const theme = localStorage.getItem(THEME_STORAGE_KEY);
        if (theme === "light" || theme === "dark") return theme;
    } catch {
        // Запрет storage не мешает менять тему в текущей вкладке.
    }
    return "system";
};

// Получает всё приложение, включая экран входа.
// Применяет тему к html, сохраняет выбор и следит за системой и другими вкладками.
// Возвращает общий доступ к настройке темы независимо от авторизации.
export const ThemeProvider = ({ children }: { children: ReactNode }) => {
    const [theme, setTheme] = useState(readThemePreference);

    useEffect(() => {
        const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
        // Получает смену выбранной темы или системного оформления.
        // Вычисляет фактическую тему и применяет её к странице и стандартным контролам.
        // Обновляет класс dark и color-scheme без изменения выбора System.
        const applyTheme = () => {
            const isDark = theme === "dark" || (theme === "system" && systemTheme.matches);
            document.documentElement.classList.toggle("dark", isDark);
            document.documentElement.style.colorScheme = isDark ? "dark" : "light";
        };
        applyTheme();
        try { localStorage.setItem(THEME_STORAGE_KEY, theme); } catch { /* Тема продолжает работать без сохранения. */ }
        systemTheme.addEventListener("change", applyTheme);
        return () => systemTheme.removeEventListener("change", applyTheme);
    }, [theme]);

    useEffect(() => {
        // Получает изменение localStorage из другой вкладки.
        // Перечитывает тему при смене ключа или очистке storage.
        // Синхронизирует выбранный режим между открытыми вкладками.
        const syncTheme = (event: StorageEvent) => {
            if (event.key === THEME_STORAGE_KEY || event.key === null) setTheme(readThemePreference());
        };
        window.addEventListener("storage", syncTheme);
        return () => window.removeEventListener("storage", syncTheme);
    }, []);

    return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
};
