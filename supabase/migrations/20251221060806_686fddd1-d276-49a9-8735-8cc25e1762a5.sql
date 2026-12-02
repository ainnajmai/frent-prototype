-- Add cancellation_fee to transaction_type enum
ALTER TYPE public.transaction_type ADD VALUE IF NOT EXISTS 'cancellation_fee';