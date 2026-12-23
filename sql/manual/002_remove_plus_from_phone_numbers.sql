-- Run this file separately, with autocommit enabled.
-- It removes every '+' character from stored phone/contact numbers.
CREATE OR REPLACE PROCEDURE public.manual_remove_plus_from_phone_numbers()
LANGUAGE plpgsql
AS $$
BEGIN
  IF EXISTS (
    SELECT normalized_phone
    FROM (
      SELECT replace("phone", '+', '') AS normalized_phone
      FROM "users"
      WHERE "phone" IS NOT NULL
    ) AS phones
    GROUP BY normalized_phone
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Removing + would create duplicate values in users.phone. Resolve those account duplicates first.';
  END IF;

  UPDATE "users"
  SET "phone" = replace("phone", '+', '')
  WHERE "phone" LIKE '%+%';

  UPDATE "patient_profiles"
  SET "phone" = replace("phone", '+', '')
  WHERE "phone" LIKE '%+%';

  UPDATE "patient_profiles"
  SET "emergencyContactPhone" = replace("emergencyContactPhone", '+', '')
  WHERE "emergencyContactPhone" LIKE '%+%';

  UPDATE "quick_calls"
  SET "expectedPhone" = replace("expectedPhone", '+', '')
  WHERE "expectedPhone" LIKE '%+%';

  UPDATE "call_invites"
  SET "expectedPhone" = replace("expectedPhone", '+', '')
  WHERE "expectedPhone" LIKE '%+%';
END;
$$;

CALL public.manual_remove_plus_from_phone_numbers();
