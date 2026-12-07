import { NestFactory } from '@nestjs/core';
import { AppModule } from './modules/app/app.module.js';
import {setupSwagger} from "./config/swagger.js";
import {BadRequestException, StandardSchemaValidationPipe} from "@nestjs/common";
import {COMMON_ERRORS} from "./modules/app/types/common-errors.js";

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    app.useGlobalPipes(
        new StandardSchemaValidationPipe({
            exceptionFactory: (issues) => new BadRequestException({
                  ...COMMON_ERRORS.VALIDATION_ERROR,
                  details: issues.map((issue) => ({
                      path: issue.path?.map((part) => typeof part === 'object' ? part.key : part).join('.'),
                      message: issue.message,
                  })),
            }),
        }),
    );

    app.setGlobalPrefix('api');
    setupSwagger(app);

    await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
