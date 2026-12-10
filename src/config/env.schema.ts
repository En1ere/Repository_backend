import { z } from 'zod';

const originSchema = z.url().refine(
    (value) => new URL(value).origin === value,
    'CORS origin must not contain path or trailing slash',
);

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

        JWT_ACCESS_SECRET: z.string().min(32),
        JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive(),
        JWT_REFRESH_TTL_SECONDS: z.coerce.number().int().positive(),

        CORS_ORIGINS: z
            .string()
            .min(1)
            .transform((value) =>
                value
                    .split(',')
                    .map((origin) => origin.trim())
                    .filter(Boolean))
            .pipe(z.array(originSchema).min(1)),

        HTTP_BODY_LIMIT: z.string().regex(/^\d+(?:b|kb|mb)$/i).default('32kb'),
    })
    .loose();
