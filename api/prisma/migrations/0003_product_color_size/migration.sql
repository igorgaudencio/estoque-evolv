-- Produtos antigos continuam válidos até que suas características sejam preenchidas.
ALTER TABLE "Product" ADD COLUMN "color" VARCHAR(60) NOT NULL DEFAULT '',
                      ADD COLUMN "size" VARCHAR(30) NOT NULL DEFAULT '';
CREATE INDEX "Product_color_size_idx" ON "Product"("color", "size");
CREATE INDEX "Product_size_idx" ON "Product"("size");
