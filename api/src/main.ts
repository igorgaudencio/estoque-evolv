import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { AppModule } from './app.module';
import { ErrorsFilter } from './common/errors.filter';
import { NestExpressApplication } from '@nestjs/platform-express';
async function bootstrap(){
  const origin=process.env.FRONTEND_ORIGIN||'http://localhost:3001';
  const url=new URL(origin);
  if(origin!==url.origin)throw new Error('FRONTEND_ORIGIN deve conter apenas a origem, sem caminho.');
  if(process.env.NODE_ENV==='production'&&url.protocol!=='https:')throw new Error('FRONTEND_ORIGIN exige HTTPS em produção.');
  const app=await NestFactory.create<NestExpressApplication>(AppModule,{logger:['error','warn','log'],bodyParser:false});
  app.setGlobalPrefix('api');app.getHttpAdapter().getInstance().set('trust proxy',1);
  app.use(helmet());app.use(cookieParser());
  // Limites antes do parsing e do Argon2 reduzem consumo não autenticado.
  app.use('/api',rateLimit({windowMs:60*1000,limit:300,standardHeaders:'draft-7',legacyHeaders:false}));
  app.use('/api/auth/login',rateLimit({windowMs:15*60*1000,limit:30,keyGenerator:()=> 'single-admin',standardHeaders:'draft-7',legacyHeaders:false,message:{message:'Muitas tentativas. Aguarde 15 minutos.'}}));
  app.use('/api/auth/login',rateLimit({windowMs:15*60*1000,limit:5,standardHeaders:'draft-7',legacyHeaders:false,message:{message:'Muitas tentativas. Aguarde 15 minutos.'}}));
  app.enableCors({origin,credentials:true});
  app.useGlobalPipes(new ValidationPipe({whitelist:true,forbidNonWhitelisted:true,transform:true}));
  app.useGlobalFilters(new ErrorsFilter());
  app.use((req:any,res:any,next:any)=>{
    res.setHeader('Cache-Control','no-store');
    if(['POST','PATCH','PUT','DELETE'].includes(req.method)&&req.headers.origin!==origin)return res.status(403).json({message:'Origem inválida'});
    next();
  });
  // O aplicativo recebe apenas JSON; não aceita corpos comprimidos.
  app.useBodyParser('json',{limit:'64kb',inflate:false});
  await app.listen(Number(process.env.PORT)||3000,'0.0.0.0');
}
bootstrap();
