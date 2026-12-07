import { z } from 'zod';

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
        DB_PORT: z.coerce
            .number()
            .int()
            .min(1)
            .max(65535),
        DB_USERNAME: z.string().min(1),
        DB_PASSWORD: z.string().min(1),
        DB_NAME: z.string().min(1),

        DB_SSL: z
            .enum(['true', 'false'])
            .default('false'),

        JWT_ACCESS_SECRET:
            z.string().min(32),

        JWT_ACCESS_TTL_SECONDS:
            z.coerce.number().int().positive(),

        JWT_REFRESH_TTL_SECONDS:
            z.coerce.number().int().positive(),
    })
    .loose();
