export const COMMON_ERRORS = {
    HTTP_ERROR: {
        code: 'HTTP_ERROR',
        message: 'Request failed',
    },

    VALIDATION_ERROR: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
    },

    INVALID_JSON: {
        code: 'INVALID_JSON',
        message: 'Request body contains invalid JSON',
    },

    INTERNAL_ERROR: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
    },

    PAYLOAD_TOO_LARGE: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body is too large',
    },

    RATE_LIMIT_EXCEEDED: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests',
    },
} as const;
