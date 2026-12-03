export const COMMON_ERRORS = {
    HTTP_ERROR: {
        code: 'HTTP_ERROR',
        message: 'Request failed',
    },

    VALIDATION_ERROR: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
    },

    INTERNAL_ERROR: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
    },
} as const;
