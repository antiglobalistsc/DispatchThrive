-- Check current prospect count
SELECT COUNT(*) as current_prospects FROM prospects;

-- Add index on dot_number for better performance if needed
CREATE INDEX IF NOT EXISTS idx_prospects_dot_number ON prospects(dot_number);

-- Check a sample of existing prospects
SELECT company_name, dot_number, city, state FROM prospects LIMIT 5;