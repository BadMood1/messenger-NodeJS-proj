import type { ComponentProps } from "react";
import { cn } from "../../../lib/utils";
import { DropdownMenuTrigger } from "../../ui/dropdown-menu";

// Получает содержимое кнопки меню, ref и стандартные обработчики button.
// Сохраняет неподвижную опору Radix и одинаковое оформление кнопок в профиле.
// Возвращает trigger; на touch сжимается только его видимая часть.
export const ProfileMenuTrigger = ({ children, className, ...props }: ComponentProps<"button">) => (
    <DropdownMenuTrigger asChild>
        <button
            type="button"
            {...props}
            className={cn(
                "group min-w-0 w-full rounded-xl scale-100! focus-visible:outline-2 focus-visible:outline-blue-400 dark:focus-visible:outline-cyan-400",
                className,
            )}
        >
            {/* Кнопка остаётся неподвижной опорой меню; на touch сжимается только её видимая часть. */}
            <span className="flux-friend-request-action min-h-11 w-full transition-[scale,background-color,color] duration-120 group-disabled:opacity-50 motion-safe:pointer-coarse:group-data-[pressed=true]:scale-97 motion-reduce:transition-none">
                {children}
            </span>
        </button>
    </DropdownMenuTrigger>
);
