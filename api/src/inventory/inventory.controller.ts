import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../common/security';
import { MovementQuery } from '../common/list.dto';
import { MovementDto } from './inventory.dto';
import { InventoryService } from './inventory.service';
@Controller('inventory') @UseGuards(AuthGuard)
export class InventoryController {
  constructor(private inventory: InventoryService) {}
  @Get('movements') list(@Query() query:MovementQuery) { return this.inventory.list(query.productId,query.offset); }
  @Post('movements') create(@Body() dto:MovementDto,@CurrentUser() user:{id:string}) { return this.inventory.create(dto,user.id); }
}
