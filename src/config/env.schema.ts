import { z } from 'zod';

const originSchema = z.url().refine(
    (value) => {
        const url = new URL(value);
        return (
            (url.protocol === 'http:' || url.protocol === 'https:')
            && url.origin === value
        );
    },
    'CORS origin must use HTTP(S) and must not contain path or trailing slash',
);

const jwtAccessSecretSchema = z
    .string()
    .min(32)
    .refine(
        (value) => value !== 'replace-with-at-least-32-random-bytes',
        'JWT_ACCESS_SECRET must be replaced with a random secret',
    );

const jwtRefreshRotationSecretSchema = z
    .string()
    .min(32)
    .refine(
        (value) => value !== 'replace-with-another-32-random-bytes',
        'JWT_REFRESH_ROTATION_SECRET must be replaced with a random secret',
    );

const BODY_LIMIT_PATTERN = /^(\d+)(b|kb|mb)$/i;
const MAX_BODY_SIZE_BYTES = 10 * 1024 * 1024;

const bodyLimitSchema = z
    .string()
    .regex(BODY_LIMIT_PATTERN)
    .refine((value) => {
        const match = BODY_LIMIT_PATTERN.exec(value);
        if (!match) {
            return false;
        }

        const amount = Number(match[1]);
        const unit = match[2].toLowerCase();
        const multiplier = unit === 'mb'
            ? 1024 * 1024
            : unit === 'kb'
                ? 1024
                : 1;

        return amount > 0 && amount * multiplier <= MAX_BODY_SIZE_BYTES;
    }, 'HTTP_BODY_LIMIT must be greater than 0 and no larger than 10mb');

export const envSchema = z
    .object({
        NODE_ENV: z
            .enum([
                'development',
                'test',
                'production',
            ])
            .default('development'),

        PORT: z.coerce
            .number()
            .int()
            .min(1)
            .max(65535)
            .default(3000),

        DB_HOST: z.string().min(1),
        DB_PORT: z.coerce.number().int().min(1).max(65535),
        DB_USERNAME: z.string().min(1),
        DB_PASSWORD: z.string().min(1),
        DB_NAME: z.string().min(1),
        DB_SSL: z.enum(['true', 'false']).default('false'),

        JWT_ACCESS_SECRET: jwtAccessSecretSchema,
        JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive(),
        JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive(),
        JWT_REFRESH_ROTATION_SECRET: jwtRefreshRotationSecretSchema,
        JWT_REFRESH_RETRY_GRACE_SECONDS: z.coerce
            .number()
            .int()
            .min(1)
            .max(60)
            .default(10),

        CORS_ORIGINS: z
            .string()
            .min(1)
            .transform((value) =>
                value
                    .split(',')
                    .map((origin) => origin.trim())
                    .filter(Boolean))
            .pipe(z.array(originSchema).min(1)),

        HTTP_BODY_LIMIT: bodyLimitSchema.default('32kb'),
    })
    .loose();
