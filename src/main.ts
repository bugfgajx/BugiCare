import 'reflect-metadata';
import 'dotenv/config';
import {NestFactory} from '@nestjs/core';
import {ValidationPipe} from '@nestjs/common';
import {SwaggerModule,DocumentBuilder} from '@nestjs/swagger';
import helmet from 'helmet';
import {AppModule} from './app.module';
import {ApiErrorFilter} from './common/filters/api-error.filter';
import {jwtSecret} from './config/environment';
import {httpsOptions} from './config/https';
import {corsOptions} from './config/cors';
async function bootstrap() {
 jwtSecret();
 const app=await NestFactory.create(AppModule,{httpsOptions:httpsOptions()});
 app.enableCors(corsOptions());
 app.use(helmet());app.setGlobalPrefix('api/v1');
 app.useGlobalPipes(new ValidationPipe({transform:true,whitelist:true,forbidNonWhitelisted:true}));
 app.useGlobalFilters(new ApiErrorFilter());app.enableShutdownHooks();
 const config=new DocumentBuilder().setTitle('BugiCare API').setDescription('ITEC 116 backend prototype; see docs/API.md for request fields and permissions.').setVersion('1.0').addBearerAuth().build();
 SwaggerModule.setup('api/v1/docs',app,SwaggerModule.createDocument(app,config),{jsonDocumentUrl:'api/v1/openapi.json'});
 await app.listen(Number(process.env.PORT || 3000),'127.0.0.1');
}
bootstrap().catch(e=>{console.error(e.message);process.exitCode=1;});
