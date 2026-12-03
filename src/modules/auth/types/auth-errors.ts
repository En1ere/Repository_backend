export const AUTH_ERRORS = {
    ACCESS_TOKEN_REQUIRED: {
        code: 'ACCESS_TOKEN_REQUIRED',
        message: 'Access token is required',
    },

    ACCESS_TOKEN_EXPIRED: {
        code: 'ACCESS_TOKEN_EXPIRED',
        message: 'Access token has expired',
    },

    INVALID_ACCESS_TOKEN: {
        code: 'INVALID_ACCESS_TOKEN',
        message: 'Access token is invalid',
    },

    INVALID_CREDENTIALS: {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid credentials',
    },

    INVALID_REFRESH_TOKEN: {
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token is invalid',
    },
} as const;

export type AuthError = (typeof AUTH_ERRORS)[keyof typeof AUTH_ERRORS];
