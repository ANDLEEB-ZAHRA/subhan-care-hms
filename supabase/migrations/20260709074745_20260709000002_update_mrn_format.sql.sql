/*
# Update MRN generation to SC-PAT-00001 format

## Changes
- Replace generate_mrn() function to produce SC-PAT-00001 format
- Extracts the numeric portion from existing MRNs
- Increments and zero-pads to 5 digits
*/

CREATE OR REPLACE FUNCTION generate_mrn() RETURNS text AS $$
DECLARE
  seq_num integer;
  max_num integer;
BEGIN
  -- Find the highest numeric portion from any existing MRN format
  SELECT COALESCE(MAX(
    CAST(
      NULLIF(
        REGEXP_REPLACE(
          REGEXP_REPLACE(mrn, '[^0-9]', '', 'g'),
          '^0+', ''
        ),
        ''
      ) AS integer
    )
  ), 0) + 1
  INTO seq_num
  FROM patients
  WHERE mrn IS NOT NULL;

  RETURN 'SC-PAT-' || LPAD(seq_num::text, 5, '0');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;