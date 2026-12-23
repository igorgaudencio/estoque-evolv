-- MVP has exactly one administrator; remove this index in a future multi-user migration.
CREATE UNIQUE INDEX "User_single_admin_idx" ON "User" ((true));
ALTER TABLE "Product" ADD CONSTRAINT "Product_name_nonempty" CHECK (length(btrim("name")) > 0);
ALTER TABLE "Sale" ADD CONSTRAINT "Sale_buyer_nonempty" CHECK (length(btrim("buyer")) > 0);
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "Movement_reason_nonempty" CHECK (length(btrim("reason")) > 0);
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "Movement_quantity_matches_delta" CHECK ("quantity" = abs("delta"));
ALTER TABLE "InventoryMovement" ADD CONSTRAINT "Movement_direction" CHECK (
  ("type" = 'ENTRY' AND "delta" > 0) OR
  ("type" IN ('EXIT', 'SALE') AND "delta" < 0) OR "type" = 'ADJUSTMENT'
);
ALTER TABLE "SaleItem" ADD CONSTRAINT "SaleItem_subtotal_correct" CHECK ("subtotal" = "unitPrice" * "quantity");
