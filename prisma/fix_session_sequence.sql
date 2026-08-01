-- Adjust the sessionNumber sequence to start at 1000
-- The sequence name may vary depending on Prisma's internal naming
DO $$
DECLARE
  seq_name TEXT;
BEGIN
  -- Find the sequence attached to sessions.sessionNumber
  SELECT pg_get_serial_sequence('sessions', 'sessionNumber') INTO seq_name;
  
  IF seq_name IS NOT NULL THEN
    EXECUTE format('ALTER SEQUENCE %s RESTART WITH 1000', seq_name);
    RAISE NOTICE 'Sequence % restarted at 1000', seq_name;
  ELSE
    -- Try common name patterns
    IF EXISTS (SELECT 1 FROM pg_sequences WHERE sequencename = 'sessions_sessionNumber_seq') THEN
      ALTER SEQUENCE "sessions_sessionNumber_seq" RESTART WITH 1000;
    ELSIF EXISTS (SELECT 1 FROM pg_sequences WHERE sequencename = 'sessions_sessionNumber_seq'::text) THEN
      ALTER SEQUENCE "sessions_sessionNumber_seq" RESTART WITH 1000;
    ELSE
      RAISE NOTICE 'Could not find session number sequence - will be handled in seed';
    END IF;
  END IF;
END $$;
