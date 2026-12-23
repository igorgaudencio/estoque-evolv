import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
@Injectable()
export class UsersService {
  constructor(private db:PrismaService) {}
  findByEmail(email:string){return this.db.user.findUnique({where:{email:email.trim().toLowerCase()}});}
}
