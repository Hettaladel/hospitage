-- Add missing columns to existing candidatures table
ALTER TABLE candidatures 
ADD COLUMN cv_path VARCHAR(255) AFTER message_motivation,
ADD COLUMN documents_supplementaires TEXT AFTER cv_path,
ADD COLUMN message_reponse TEXT AFTER date_reponse;
