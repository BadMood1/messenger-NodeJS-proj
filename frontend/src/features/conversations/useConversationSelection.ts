import { useCallback, useEffect, useState } from "react";
import type { Conversation } from "./conversations.types";

const STORAGE_PREFIX = "flux:selected-conversation:";
type ConversationSelection = { userId: string | null; conversationId: string | null };
type UseConversationSelectionOptions = {
    userId: string | null;
    conversations: Conversation[];
    isListReady: boolean;
};

// Получает id текущего аккаунта.
// Читает последний выбранный чат этой вкладки, учитывая недоступность sessionStorage.
// Возвращает выбор пользователя; при отсутствии сохранённого id оставляет список чатов.
const readConversationSelection = (userId: string | null): ConversationSelection => {
    try {
        return {
            userId,
            conversationId: userId ? sessionStorage.getItem(`${STORAGE_PREFIX}${userId}`) || null : null,
        };
    } catch {
        return { userId, conversationId: null };
    }
};

// Получает аккаунт, загруженные диалоги и признак успешной загрузки списка.
// Восстанавливает выбор после F5, проверяет доступность чата и сохраняет новые выборы.
// Возвращает доступный id и стабильный обработчик выбора или закрытия чата.
export const useConversationSelection = ({
    userId,
    conversations,
    isListReady,
}: UseConversationSelectionOptions) => {
    // получаем прошлый selection
    const [selection, setSelection] = useState(() => readConversationSelection(userId));
    const isAvailable = conversations.some((conversation) => conversation.id === selection.conversationId);

    // Аккаунт сменился: вместо прошлого selection читаем сохранённый выбор текущего пользователя.
    if (selection.userId !== userId) setSelection(readConversationSelection(userId));
    // список готов; какой-то чат выбран и этого чата в списке нет - стираем выбор (могли удалить чат)
    else if (isListReady && selection.conversationId && !isAvailable) {
        // Ошибка или незаконченный GET не стирает выбор; успешный список без этого id — стирает.
        setSelection({ userId, conversationId: null });
    }

    // Записываем выбор в sessionStorage
    useEffect(() => {
        // Без пользователя или пока selection относится к другому аккаунту ничего не записываем.
        if (!userId || selection.userId !== userId) return;
        try {
            // У каждого аккаунта свой ключ, например flux:selected-conversation:alice.
            const key = `${STORAGE_PREFIX}${userId}`;
            // Сохраняем выбранный id; после закрытия чата удаляем запись, чтобы F5 его не открыл.
            if (selection.conversationId) sessionStorage.setItem(key, selection.conversationId);
            else sessionStorage.removeItem(key);
        } catch {
            // Без storage выбор продолжает работать в памяти до перезагрузки страницы.
        }
    }, [userId, selection]); // Повторяем сохранение при смене аккаунта или выбранного чата.

    // Получает id выбранного диалога либо null при Back/Escape.
    // Обновляет выбор текущего аккаунта; effect сохраняет его только в этой вкладке.
    // Запускает обычное открытие истории после появления выбранного чата в списке.
    const selectConversation = useCallback(
        (conversationId: string | null) => {
            // React запомнит новый выбор; после рендера effect выше обновит sessionStorage.
            setSelection({ userId, conversationId });
        },
        [userId], // Ссылка на обработчик сохраняется, пока аккаунт не изменился.
    );

    return {
        // Отдаём id только для текущего аккаунта и только если чат есть в загруженном списке.
        selectedConversationId: selection.userId === userId && isAvailable ? selection.conversationId : null,
        selectConversation,
    };
};
