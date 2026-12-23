import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, createParamDecorator } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { createHash } from 'crypto';
export const hashToken=(token:string)=>createHash('sha256').update(token).digest('hex');
@Injectable() export class AuthGuard implements CanActivate {
 constructor(private db:PrismaService){}
 async canActivate(context:ExecutionContext){ const req=context.switchToHttp().getRequest(); const token=req.cookies?.session; if(!token) throw new UnauthorizedException(); const session=await this.db.session.findUnique({where:{tokenHash:hashToken(token)},include:{user:true}}); if(!session || session.expiresAt<=new Date()) throw new UnauthorizedException(); req.user=session.user; return true; }
}
export const CurrentUser=createParamDecorator((_,ctx:ExecutionContext)=>ctx.switchToHttp().getRequest().user);
