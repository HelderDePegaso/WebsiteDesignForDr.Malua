-- Run this file separately, with autocommit enabled, after 002_remove_plus_from_phone_numbers.sql.
-- It removes one leading Angola country prefix (244) from stored phone/contact numbers.
CREATE OR REPLACE PROCEDURE public.manual_remove_angola_prefix_244_from_phone_numbers()
LANGUAGE plpgsql
AS $$
BEGIN
  IF EXISTS (
    SELECT normalized_phone
    FROM (
      SELECT CASE
        WHEN "phone" LIKE '244%' THEN substring("phone" FROM 4)
        ELSE "phone"
      END AS normalized_phone
      FROM "users"
      WHERE "phone" IS NOT NULL
    ) AS phones
    GROUP BY normalized_phone
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Removing prefix 244 would create duplicate values in users.phone. Resolve those account duplicates first.';
  END IF;

  UPDATE "users"
  SET "phone" = substring("phone" FROM 4)
  WHERE "phone" LIKE '244%';

  UPDATE "patient_profiles"
  SET "phone" = substring("phone" FROM 4)
  WHERE "phone" LIKE '244%';

  UPDATE "patient_profiles"
  SET "emergencyContactPhone" = substring("emergencyContactPhone" FROM 4)
  WHERE "emergencyContactPhone" LIKE '244%';

  UPDATE "quick_calls"
  SET "expectedPhone" = substring("expectedPhone" FROM 4)
  WHERE "expectedPhone" LIKE '244%';

  UPDATE "call_invites"
  SET "expectedPhone" = substring("expectedPhone" FROM 4)
  WHERE "expectedPhone" LIKE '244%';
END;
$$;

CALL public.manual_remove_angola_prefix_244_from_phone_numbers();
