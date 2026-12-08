import { z } from 'zod';

const loginSchema = z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(64)
    .regex(/^[a-z0-9][a-z0-9._-]{2,63}$/);

const passwordSchema = z
    .string()
    .min(8)
    .max(128);

const refreshTokenSchema = z
    .string()
    .max(512)
    .regex(
        /^[0-9a-f-]{36}\.[A-Za-z0-9_-]{32,}$/i,
    );

export const registerInputSchema = z.strictObject({
    login: loginSchema,
    password: passwordSchema,
});

export const loginInputSchema = registerInputSchema;

export const refreshTokenInputSchema = z.strictObject({ refreshToken: refreshTokenSchema });

export const changePasswordInputSchema = z.strictObject({
    oldPassword: passwordSchema,
    newPassword: passwordSchema,
}).refine(
    ({
        oldPassword,
        newPassword,
    }) =>
        oldPassword !== newPassword,
    {
        path: ['newPassword'],
        message:
            'New password must differ from old password',
    },
);

export type RegisterInput = z.infer<typeof registerInputSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenInputSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;
