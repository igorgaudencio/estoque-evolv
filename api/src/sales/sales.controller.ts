import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../common/security';
import { PageQuery } from '../common/list.dto';
import { SaleDto } from './sales.dto';
import { SalesService } from './sales.service';
@Controller('sales') @UseGuards(AuthGuard)
export class SalesController {
  constructor(private sales:SalesService) {}
  @Get() list(@Query() query:PageQuery) { return this.sales.list(query.offset); }
  @Get(':id') get(@Param('id',ParseUUIDPipe) id:string) { return this.sales.get(id); }
  @Post() create(@Body() dto:SaleDto,@CurrentUser() user:{id:string}) { return this.sales.create(dto,user.id); }
}
