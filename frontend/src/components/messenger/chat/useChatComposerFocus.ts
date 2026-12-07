import { useCallback, useEffect, useLayoutEffect, type RefObject } from "react";

// Получает существующий input текущего чата или null.
// Проверяет видимость чата и открытые меню/модалки, затем фокусирует поле без прокрутки.
// Возвращает true, если фокус удалось поставить; скрытый чат и другой диалог не затрагивает.
export const focusChatComposerInput = (input: HTMLInputElement | null) => {
    // не трогаем выключ./неактив. input.; getClientRects() проверяет видимость в DOM
    if (!input || input.disabled || input.closest("[inert]") || !input.getClientRects().length) return false;
    // модалки исключ.
    if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return false;
    input.focus({ preventScroll: true });
    return document.activeElement === input;
};

type UseChatComposerFocusOptions = {
    inputRef: RefObject<HTMLInputElement | null>;
    conversationId: string | null;
    isActive: boolean;
};

// Получает ref composer, выбранный чат и активность раздела Chats.
// Фокусирует поле при появлении чата и возврате в окно, сохраняя фокус чужих полей и модалок.
// Возвращает общий обработчик фокуса для отправки и закрытия подтверждения удаления.
export const useChatComposerFocus = ({ inputRef, conversationId, isActive }: UseChatComposerFocusOptions) => {
    const focusInput = useCallback(() => focusChatComposerInput(inputRef.current), [inputRef]);

    useLayoutEffect(() => {
        if (isActive && conversationId) focusInput();
    }, [isActive, conversationId, focusInput]);

    useEffect(() => {
        if (!isActive || !conversationId) return;
        // Получает возврат пользователя в окно браузера.
        // Сохраняет фокус поиска и других полей; при обычном возврате предлагает ввод в текущем чате.
        // Выделенный для копирования текст и открытые меню остаются доступными.
        const restoreWindowFocus = () => {
            const active = document.activeElement;
            // ничего не делаем если чужой input
            if (
                active instanceof HTMLElement &&
                active !== inputRef.current && // не наш input сообщения
                active.matches("input, textarea, select, [contenteditable]") // является input и т.д.
            )
                return;
            // не мешаем если пользователь какой-то текст выделил
            if (window.getSelection()?.toString()) return;
            focusInput();
        };
        window.addEventListener("focus", restoreWindowFocus);
        return () => window.removeEventListener("focus", restoreWindowFocus);
    }, [isActive, conversationId, inputRef, focusInput]);

    return { focusInput };
};
