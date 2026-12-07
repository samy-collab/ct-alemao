-- why: lets an edit keep a smartwatch-measured value instead of silently re-estimating it.
ALTER TABLE workouts ADD COLUMN calories_manual BOOLEAN NOT NULL DEFAULT false;
