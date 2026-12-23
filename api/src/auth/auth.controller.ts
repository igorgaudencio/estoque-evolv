import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import { IsEmail, IsString, Length } from 'class-validator';
import { Request, Response } from 'express';
import { AuthGuard, CurrentUser } from '../common/security';
import { Trim } from '../common/validation';
import { AuthService, SESSION_DURATION } from './auth.service';
export class LoginDto {
  @Trim() @IsEmail() @Length(1,254) email!:string;
  @IsString() @Length(1,256) password!:string;
}
@Controller('auth')
export class AuthController {
  constructor(private auth:AuthService) {}
  @Post('login') async login(@Body() dto:LoginDto,@Res({passthrough:true}) response:Response){
    const result=await this.auth.login(dto.email,dto.password);
    response.cookie('session',result.token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',maxAge:SESSION_DURATION,path:'/api'});
    return {email:result.email};
  }
  @Post('logout') @UseGuards(AuthGuard) async logout(@Req() request:Request,@Res({passthrough:true}) response:Response){
    await this.auth.logout(request.cookies.session);response.clearCookie('session',{path:'/api',httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict'});return {ok:true};
  }
  @Get('me') @UseGuards(AuthGuard) me(@CurrentUser() user:{email:string}){return {email:user.email};}
}
