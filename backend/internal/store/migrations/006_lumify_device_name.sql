-- Lumify rebrand: new companions default to the Lumify name. Existing rows keep
-- the name their owner chose or received.
ALTER TABLE devices ALTER COLUMN name SET DEFAULT 'My Lumify';
