import { LoaderCircle } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { ProfileEditing } from "../../../features/users/useUpdateProfile";
import type { UserProfilePreview } from "../../../features/users/users.types";

type OwnProfileEditorProps = {
    user: UserProfilePreview;
    editing: ProfileEditing;
    onFinish: () => void;
};

// Получает свой профиль, состояние сохранения со страницы и возврат к просмотру.
// Показывает форму имени и username с прежними значениями и доступным повтором после ошибки.
// Возвращает поля, ошибку и кнопки Cancel/Save в текущем окне профиля.
export const OwnProfileEditor = ({ user, editing, onFinish }: OwnProfileEditorProps) => {
    const [name, setName] = useState(user.name);
    const [username, setUsername] = useState(user.username);
    const inputRef = useRef<HTMLInputElement>(null);
    const fieldId = useId();
    useEffect(() => { inputRef.current?.focus(); }, []);

    // Получает отправку формы кнопкой Save или Enter.
    // Передаёт поля общему сохранению и после успеха возвращает просмотр профиля.
    // При ошибке сохраняет введённый текст и показывает ответ рядом с формой.
    const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (await editing.saveProfile({ name, username }, user)) onFinish();
    };

    return (
        <form onSubmit={(event) => void submitProfile(event)} className="space-y-4" aria-label="Edit profile" aria-busy={editing.isSaving}>
            <div className="grid gap-2">
                <label htmlFor={`${fieldId}-name`} className="text-sm font-medium">Name</label>
                <input ref={inputRef} id={`${fieldId}-name`} name="name" value={name} onChange={(event) => setName(event.target.value)}
                    required minLength={1} autoComplete="name" disabled={editing.isSaving} className="flux-input" />
                <p className="text-xs text-slate-500 dark:text-slate-400">At least 1 character. Names can repeat.</p>
            </div>
            <div className="grid gap-2">
                <label htmlFor={`${fieldId}-username`} className="text-sm font-medium">Username</label>
                <input id={`${fieldId}-username`} name="username" value={username} onChange={(event) => setUsername(event.target.value)}
                    required minLength={3} maxLength={32} autoComplete="username" autoCapitalize="none" spellCheck={false}
                    disabled={editing.isSaving} className="flux-input" aria-describedby={`${fieldId}-username-help`} />
                <p id={`${fieldId}-username-help`} className="text-xs text-slate-500 dark:text-slate-400">3–32 characters. Your username must be unique.</p>
            </div>
            {editing.error && <p role="alert" className="text-sm text-rose-600 dark:text-rose-300">{editing.error}</p>}
            <div className="flex gap-2">
                <button type="button" onClick={onFinish} className="flux-friend-request-action min-h-11 flex-1">Cancel</button>
                <button type="submit" disabled={editing.isSaving} className="flux-friend-request-action flux-friend-request-accept min-h-11 flex-1">
                    {editing.isSaving && <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                    {editing.isSaving ? "Saving…" : "Save"}
                </button>
            </div>
        </form>
    );
};
