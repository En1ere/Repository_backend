import { z } from 'zod';
import { Schemes, Themes } from '../types/index.js';

export const userIdParamSchema = z.uuid();

export const updateSettingsInputSchema = z.strictObject({
    theme: z.enum(Themes).optional(),
    scheme: z.enum(Schemes).optional(),
}).refine(
    ({
        theme,
        scheme,
    }) => theme !== undefined || scheme !== undefined,
    { message: 'At least one setting is required' },
);

export type UpdateSettingsInput = z.infer<typeof updateSettingsInputSchema>;
export type UserIdParam = z.infer<typeof userIdParamSchema>;
