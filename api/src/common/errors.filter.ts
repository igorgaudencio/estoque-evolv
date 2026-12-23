import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';
@Catch()
export class ErrorsFilter implements ExceptionFilter {
  private logger=new Logger('API');
  catch(error:unknown,host:ArgumentsHost){
    let status=500,message:string|string[]='Não foi possível concluir a operação.';
    if(error instanceof HttpException){
      status=error.getStatus();const body=error.getResponse();
      message=typeof body==='string'?body:(body as {message?:string|string[]}).message||message;
    }else if(error instanceof Error && 'type' in error && typeof error.type==='string' && ['entity.parse.failed','entity.too.large','encoding.unsupported'].includes(error.type)){
      // Erros do parser são falhas do cliente; não devolvemos o corpo recebido.
      status=error.type==='entity.too.large'?413:error.type==='encoding.unsupported'?415:400;
      message='Corpo da requisição inválido ou não suportado.';
    }else if(error instanceof Prisma.PrismaClientKnownRequestError){
      if(error.code==='P2025'){status=404;message='Registro não encontrado.';}
      else if(error.code==='P2002'){status=409;message='Registro já existente.';}
      else if(['P2000','P2020','P2004'].includes(error.code)){status=400;message='Valor informado fora dos limites permitidos.';}
      else if(error.code==='P2034'){status=409;message='Operação simultânea. Tente novamente.';}
    }
    if(status===500)this.logger.error(`Falha interna: ${error instanceof Error?error.name:'unknown'}`);
    host.switchToHttp().getResponse<Response>().status(status).json({statusCode:status,message});
  }
}
