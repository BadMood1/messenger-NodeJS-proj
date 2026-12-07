import { createContext } from "react";

import type { AuthenticatedRequest } from "./authenticated-request";
import type { User } from "./auth.api";
import type { UserProfileUpdate } from "../users/users.types";

export type AuthContextValue = {
    user: User | null;
    accessToken: string | null;
    loading: boolean;
    login: (identifier: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    isLoggingOut: boolean;
    authenticatedRequest: AuthenticatedRequest;
    getAccessToken: () => string | null;
    resolveAccessTokenAfter401: (rejectedToken: string) => Promise<string | null>;
    updateUser: (user: UserProfileUpdate) => void;
    refreshUser: () => Promise<void>;
};

// Сам Context выносим отдельно, чтобы AuthProvider.tsx
// экспортировал только React-компонент
export const AuthContext = createContext<AuthContextValue | null>(null);
