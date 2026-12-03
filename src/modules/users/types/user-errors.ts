export const USER_ERRORS = {
    USER_NOT_FOUND: {
        code: 'USER_NOT_FOUND',
        message: 'User was not found',
    },

    SETTINGS_NOT_FOUND: {
        code: 'SETTINGS_NOT_FOUND',
        message: 'User settings were not found',
    },

    LOGIN_ALREADY_USED: {
        code: 'LOGIN_ALREADY_USED',
        message: 'Login is already used',
    },
} as const;
