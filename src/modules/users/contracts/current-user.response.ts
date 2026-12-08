import type { Schemes, Themes } from '../types/index.js';
import type { UserRole, UserStatus } from '../entities/user.entity.js';

export type SettingsResponse = {
    theme: Themes;
    scheme: Schemes;
};

export type CurrentUserResponse = {
    id: string;
    login: string;
    status: UserStatus;
    settings: SettingsResponse;
    role: UserRole;
    createdAt: string;
};

export type LoginResponse = {
    user: CurrentUserResponse;
    accessToken: string;
    refreshToken: string;
};

export type LogoutResponse = { loggedOut: true };
