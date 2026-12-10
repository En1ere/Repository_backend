export const USER_ERRORS = {
    USER_NOT_FOUND: {
        code: 'USER_NOT_FOUND',
        message: 'User was not found',
    },

    SETTINGS_INVARIANT_VIOLATION: {
        code: 'SETTINGS_INVARIANT_VIOLATION',
        message: 'User settings are missing',
    },

    LOGIN_ALREADY_USED: {
        code: 'LOGIN_ALREADY_USED',
        message: 'Login is already used',
    },

    USER_ACCESS_FORBIDDEN: {
        code: 'USER_ACCESS_FORBIDDEN',
        message: 'You cannot access this user',
    },

    USERS_ACCESS_FORBIDDEN: {
        code: 'USERS_ACCESS_FORBIDDEN',
        message: 'You cannot access users',
    },
} as const;
