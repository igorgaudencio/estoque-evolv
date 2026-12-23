import { Injectable, Logger, OnModuleInit, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { randomBytes } from 'crypto';
import { PrismaService } from '../common/prisma.service';
import { UsersService } from '../users/users.service';
import { hashToken } from '../common/security';
export const SESSION_DURATION=8*60*60*1000;
@Injectable()
export class AuthService implements OnModuleInit {
  private fallbackHash!:string;
  private logger=new Logger('Authentication');
  constructor(private db:PrismaService,private users:UsersService) {}
  async onModuleInit(){this.fallbackHash=await argon2.hash(randomBytes(32),{type:argon2.argon2id});}
  async login(email:string,password:string){
    const user=await this.users.findByEmail(email);
    const valid=await argon2.verify(user?.passwordHash||this.fallbackHash,password);
    if(!user||!valid){this.logger.warn('LOGIN_FAILURE');throw new UnauthorizedException('Credenciais inválidas');}
    const token=randomBytes(32).toString('hex');
    await this.db.$transaction([
      this.db.session.deleteMany({where:{expiresAt:{lte:new Date()}}}),
      this.db.session.create({data:{userId:user.id,tokenHash:hashToken(token),expiresAt:new Date(Date.now()+SESSION_DURATION)}}),
    ]);
    // Logs operacionais nunca incluem senha, cookie ou hash de credencial.
    this.logger.log('LOGIN_SUCCESS');
    return {token,email:user.email};
  }
  logout(token:string){return this.db.session.deleteMany({where:{tokenHash:hashToken(token)}});}
}
