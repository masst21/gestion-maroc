-- Only after creating SupplierProfile. Preserve the original GMSupplierProfile table.
BEGIN;
DO $migration$
BEGIN
 IF to_regclass('public."GMSupplierProfile"') IS NOT NULL THEN
  INSERT INTO "SupplierProfile" ("supplierId","contactName","email","address","city","taxId","tradeRegister","paymentTermDays","notes")
  SELECT s.id, NULLIF(p.details->>'contact',''), NULLIF(p.details->>'email',''), NULLIF(p.details->>'address',''), NULLIF(p.details->>'city',''), NULLIF(p.details->>'ifNumber',''), NULLIF(p.details->>'rc',''),
   CASE WHEN p.details->>'terms' ~ '^[0-9]{1,3},
   CASE WHEN NULLIF(p.details->>'terms','') IS NOT NULL THEN 'Anciennes conditions (à vérifier) / شروط سابقة (للتحقق): ' || (p.details->>'terms') ELSE NULL END
  FROM "GMSupplierProfile" p JOIN "Supplier" s ON s.id=p.id WHERE jsonb_typeof(p.details)='object'
  ON CONFLICT ("supplierId") DO NOTHING;
 END IF;
END $migration$;
COMMIT;
 THEN CASE WHEN (p.details->>'terms')::int BETWEEN 0 AND 365 THEN (p.details->>'terms')::int ELSE 30 END ELSE 30 END,
   CASE WHEN NULLIF(p.details->>'terms','') IS NOT NULL THEN 'Anciennes conditions (à vérifier) / شروط سابقة (للتحقق): ' || p.details->>'terms' ELSE NULL END
  FROM "GMSupplierProfile" p JOIN "Supplier" s ON s.id=p.id WHERE jsonb_typeof(p.details)='object'
  ON CONFLICT ("supplierId") DO NOTHING;
 END IF;
END $migration$;
COMMIT;
