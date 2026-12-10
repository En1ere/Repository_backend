import type { SchemaObject } from '@nestjs/swagger';
import { USER_STATUSES } from '../modules/users/entities/user.entity.js';
import { Schemes, Themes } from '../modules/users/types/index.js';

const PUBLIC_SETTINGS_SCHEMA: SchemaObject = {
    type: 'object',
    required: [
        'theme',
        'scheme',
    ],
    properties: {
        theme: {
            type: 'string',
            enum: Object.values(Themes),
        },
        scheme: {
            type: 'string',
            enum: Object.values(Schemes),
        },
    },
};

const CURRENT_USER_SCHEMA: SchemaObject = {
    type: 'object',
    required: [
        'id',
        'login',
        'status',
        'settings',
        'role',
        'createdAt',
    ],
    properties: {
        id: {
            type: 'string',
            format: 'uuid',
        },
        login: { type: 'string' },
        status: {
            type: 'string',
            enum: [...USER_STATUSES],
        },
        settings: PUBLIC_SETTINGS_SCHEMA,
        role: {
            type: 'string',
            enum: [
                'user',
                'admin',
            ],
        },
        createdAt: {
            type: 'string',
            format: 'date-time',
        },
    },
};

function dataEnvelopeSchema(data: SchemaObject): SchemaObject {
    return {
        type: 'object',
        required: ['data'],
        properties: { data },
    };
}

export const ERROR_RESPONSE_SCHEMA: SchemaObject = {
    type: 'object',
    required: [
        'statusCode',
        'code',
        'message',
    ],
    properties: {
        statusCode: {
            type: 'integer',
            description: 'HTTP response status code',
        },
        code: {
            type: 'string',
            example: 'VALIDATION_ERROR',
        },
        message: {
            type: 'string',
            example: 'Request validation failed',
        },
        details: { description: 'Optional validation or domain error details' },
    },
};

export const CURRENT_USER_RESPONSE_SCHEMA = dataEnvelopeSchema(
    CURRENT_USER_SCHEMA,
);

export const USERS_RESPONSE_SCHEMA = dataEnvelopeSchema({
    type: 'array',
    items: CURRENT_USER_SCHEMA,
});

export const LOGIN_RESPONSE_SCHEMA = dataEnvelopeSchema({
    type: 'object',
    required: [
        'user',
        'accessToken',
        'refreshToken',
    ],
    properties: {
        user: CURRENT_USER_SCHEMA,
        accessToken: { type: 'string' },
        refreshToken: { type: 'string' },
    },
});

export const LOGOUT_RESPONSE_SCHEMA = dataEnvelopeSchema({
    type: 'object',
    required: ['loggedOut'],
    properties: { loggedOut: {
        type: 'boolean',
        example: true,
    } },
});

export const SETTINGS_RESPONSE_SCHEMA = dataEnvelopeSchema({
    type: 'object',
    required: [
        'userId',
        'theme',
        'scheme',
    ],
    properties: {
        userId: {
            type: 'string',
            format: 'uuid',
        },
        theme: {
            type: 'string',
            enum: Object.values(Themes),
        },
        scheme: {
            type: 'string',
            enum: Object.values(Schemes),
        },
    },
});

export const HEALTH_RESPONSE_SCHEMA = dataEnvelopeSchema({
    type: 'object',
    required: ['status'],
    properties: { status: {
        type: 'string',
        enum: ['ok'],
    } },
});
