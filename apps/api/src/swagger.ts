import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const SWAGGER_PATH = 'api/docs';

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Request Management API')
    .setDescription(
      [
        'Backend API of the Request Management System (training demo).',
        '',
        '1. Call **POST /api/auth/login** with a demo account (e.g. `user@example.com`).',
        '2. Click **Authorize** and paste the `accessToken`.',
        '',
        'Errors always use the same JSON shape: `statusCode`, `error`, `message`, optional `errors` (per field), `path`, `requestId`, `timestamp`.',
      ].join('\n'),
    )
    .setVersion('1.0.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' })
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(SWAGGER_PATH, app, document, {
    jsonDocumentUrl: `${SWAGGER_PATH}-json`,
    customSiteTitle: 'Request Management API',
    swaggerOptions: { persistAuthorization: true },
  });
}
