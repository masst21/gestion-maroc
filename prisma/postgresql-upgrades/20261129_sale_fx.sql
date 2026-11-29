BEGIN;
CREATE TABLE "SalePaymentFx" (
 "saleId" TEXT PRIMARY KEY REFERENCES "Sale"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "currency" TEXT NOT NULL CHECK ("currency" ~ '^[A-Z]{3}$' AND "currency" <> 'MAD'),
 "foreignAmount" DECIMAL(18,4) NOT NULL CHECK ("foreignAmount">0),
 "rate" DECIMAL(20,10) NOT NULL CHECK ("rate">0),
 "rateDate" DATE NOT NULL,
 "tenderedMad" DECIMAL(18,2) NOT NULL CHECK ("tenderedMad">=0)
);
COMMIT;
