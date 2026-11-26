-- Migration: Add year requirement field to stages table
-- Date: 2025-12-12
-- Description: Adds annee_requise column to support year-based stage filtering

USE stages_medecine;

-- Add annee_requise column to stages table
ALTER TABLE stages
ADD COLUMN annee_requise INT NULL COMMENT 'Année d\'études requise pour ce stage (1-6 pour médecine)';

-- Optional: Add index for better query performance when filtering by year
CREATE INDEX idx_stages_annee_requise ON stages(annee_requise);
