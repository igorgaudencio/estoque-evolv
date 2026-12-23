import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { stockTransaction } from '../common/transaction';
import { MovementDto } from './inventory.dto';
import { MAX_QUANTITY } from '../common/validation';
@Injectable()
export class InventoryService {
  constructor(private db: PrismaService) {}
  list(productId?: string,offset=0) {
    return this.db.inventoryMovement.findMany({ where:productId?{productId}:{}, include:{product:{select:{name:true}}}, orderBy:[{createdAt:'desc'},{id:'desc'}], skip:offset, take:300 });
  }
  create(dto: MovementDto, actorId: string) {
    if (dto.type !== 'ADJUSTMENT' && dto.quantity === 0) throw new BadRequestException('Quantidade deve ser positiva');
    return stockTransaction(this.db, async tx => {
      const product = await tx.product.findUniqueOrThrow({where:{id:dto.productId}});
      if(dto.type==='ADJUSTMENT'&&dto.expectedQuantity!==product.quantity)throw new ConflictException('Saldo alterado. Atualize a tela e confira o estoque novamente.');
      const delta = dto.type === 'ENTRY' ? dto.quantity : dto.type === 'EXIT' ? -dto.quantity : dto.quantity-product.quantity;
      // Valida o saldo resultante, não apenas a quantidade de cada entrada.
      if(product.quantity+delta>MAX_QUANTITY)throw new BadRequestException('Saldo excede o limite de estoque');
      if (delta === 0) throw new BadRequestException('Ajuste sem alteração');
      const updated = await tx.product.updateMany({where:{id:product.id,quantity:{gte:Math.max(0,-delta)}},data:{quantity:{increment:delta}}});
      if (!updated.count) throw new ConflictException('Estoque insuficiente');
      const movement = await tx.inventoryMovement.create({data:{productId:product.id,type:dto.type,quantity:Math.abs(delta),delta,reason:dto.reason,actorId}});
      await tx.auditLog.create({data:{actorId,action:dto.type,entity:'Product',entityId:product.id,details:{movementId:movement.id,delta,before:product.quantity,after:product.quantity+delta,reason:dto.reason}}});
      return movement;
    });
  }
}
