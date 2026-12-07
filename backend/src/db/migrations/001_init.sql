CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE users (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             VARCHAR(80)  NOT NULL,
  email            CITEXT       NOT NULL UNIQUE,
  password_hash    TEXT         NOT NULL,
  birth_date       DATE         NOT NULL,
  sex              VARCHAR(1)   CHECK (sex IN ('M','F')),
  weight_kg        NUMERIC(5,1) CHECK (weight_kg BETWEEN 20 AND 400),
  height_cm        NUMERIC(5,1) CHECK (height_cm BETWEEN 80 AND 260),
  activity_level   VARCHAR(12)  NOT NULL DEFAULT 'moderado'
                   CHECK (activity_level IN ('sedentario','leve','moderado','intenso','atleta')),
  goal             VARCHAR(10)  NOT NULL DEFAULT 'manter' CHECK (goal IN ('perder','manter','ganhar')),
  failed_logins    INT          NOT NULL DEFAULT 0,
  locked_until     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id   UUID NOT NULL,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  user_agent  VARCHAR(255),
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_user ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_family ON refresh_tokens(family_id);

CREATE TABLE workouts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity      VARCHAR(20)  NOT NULL,
  title         VARCHAR(100) NOT NULL,
  date          DATE         NOT NULL,
  start_time    TIME,
  duration_min  INT          NOT NULL CHECK (duration_min BETWEEN 1 AND 1440),
  intensity     VARCHAR(10)  NOT NULL DEFAULT 'moderada' CHECK (intensity IN ('leve','moderada','intensa')),
  distance_km   NUMERIC(6,2) CHECK (distance_km >= 0),
  calories      INT          NOT NULL DEFAULT 0 CHECK (calories >= 0),
  avg_heart_rate INT         CHECK (avg_heart_rate BETWEEN 30 AND 250),
  feeling       SMALLINT     CHECK (feeling BETWEEN 1 AND 5),
  notes         VARCHAR(2000),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_workouts_user_date ON workouts(user_id, date DESC);

CREATE TABLE workout_exercises (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id  UUID NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  position    SMALLINT NOT NULL DEFAULT 0,
  name        VARCHAR(80) NOT NULL,
  sets        SMALLINT CHECK (sets BETWEEN 0 AND 100),
  reps        SMALLINT CHECK (reps BETWEEN 0 AND 1000),
  weight_kg   NUMERIC(6,2) CHECK (weight_kg BETWEEN 0 AND 1000)
);
CREATE INDEX idx_exercises_workout ON workout_exercises(workout_id);

CREATE TABLE photos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workout_id  UUID REFERENCES workouts(id) ON DELETE SET NULL,
  stored_name VARCHAR(80)  NOT NULL UNIQUE,
  mime_type   VARCHAR(30)  NOT NULL,
  size_bytes  INT          NOT NULL,
  caption     VARCHAR(200),
  taken_on    DATE         NOT NULL DEFAULT CURRENT_DATE,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_photos_user ON photos(user_id, taken_on DESC);

CREATE TABLE schedules (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weekday      SMALLINT    NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  activity     VARCHAR(20) NOT NULL,
  title        VARCHAR(100) NOT NULL,
  time         TIME,
  duration_min INT CHECK (duration_min BETWEEN 1 AND 1440),
  notes        VARCHAR(500),
  active       BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_schedules_user ON schedules(user_id, weekday);

CREATE TABLE meals (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date        DATE NOT NULL,
  meal_type   VARCHAR(12) NOT NULL CHECK (meal_type IN ('cafe','lanche_manha','almoco','lanche','jantar','ceia')),
  time        TIME,
  description VARCHAR(200) NOT NULL,
  calories    INT NOT NULL DEFAULT 0 CHECK (calories BETWEEN 0 AND 20000),
  protein_g   NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (protein_g >= 0),
  carbs_g     NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (carbs_g >= 0),
  fat_g       NUMERIC(6,1) NOT NULL DEFAULT 0 CHECK (fat_g >= 0),
  is_cheat    BOOLEAN NOT NULL DEFAULT false,
  notes       VARCHAR(500),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_meals_user_date ON meals(user_id, date);

CREATE TABLE day_marks (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  kind       VARCHAR(10) NOT NULL CHECK (kind IN ('lixo','descanso')),
  note       VARCHAR(200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, date, kind)
);

CREATE TABLE water_logs (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date    DATE NOT NULL,
  ml      INT  NOT NULL DEFAULT 0 CHECK (ml BETWEEN 0 AND 20000),
  PRIMARY KEY (user_id, date)
);

CREATE TABLE foods (
  id        SERIAL PRIMARY KEY,
  name      VARCHAR(80) NOT NULL UNIQUE,
  kcal      NUMERIC(6,1) NOT NULL,
  protein_g NUMERIC(5,1) NOT NULL,
  carbs_g   NUMERIC(5,1) NOT NULL,
  fat_g     NUMERIC(5,1) NOT NULL
);

-- Valores aproximados por 100 g (referência: tabelas nutricionais brasileiras usuais).
INSERT INTO foods (name, kcal, protein_g, carbs_g, fat_g) VALUES
 ('Arroz branco cozido',128,2.5,28.1,0.2),('Arroz integral cozido',124,2.6,25.8,1.0),
 ('Feijão carioca cozido',76,4.8,13.6,0.5),('Feijão preto cozido',77,4.5,14.0,0.5),
 ('Peito de frango grelhado',159,32.0,0.0,2.5),('Carne bovina (patinho) grelhada',219,35.9,0.0,7.3),
 ('Carne moída refogada',212,26.7,0.0,10.9),('Tilápia grelhada',128,26.2,0.0,2.7),
 ('Salmão grelhado',229,23.9,0.0,14.0),('Ovo cozido',146,13.3,0.6,9.5),
 ('Clara de ovo',52,11.0,0.7,0.2),('Batata-doce cozida',77,0.6,18.4,0.1),
 ('Batata inglesa cozida',52,1.2,11.9,0.0),('Mandioca cozida',125,0.6,30.1,0.3),
 ('Macarrão cozido',158,5.8,30.9,0.9),('Pão francês',300,8.0,58.6,3.1),
 ('Pão integral',253,9.4,49.9,3.7),('Tapioca (goma)',240,0.0,60.0,0.0),
 ('Aveia em flocos',394,13.9,66.6,8.5),('Banana prata',98,1.3,26.0,0.1),
 ('Maçã',56,0.3,15.2,0.0),('Mamão papaia',40,0.5,10.4,0.1),('Morango',30,0.9,6.8,0.3),
 ('Abacate',96,1.2,6.0,8.4),('Leite integral',61,3.2,4.7,3.3),('Leite desnatado',35,3.4,4.9,0.2),
 ('Iogurte natural',51,4.1,1.9,3.0),('Queijo minas frescal',264,17.4,3.2,20.2),
 ('Whey protein (pó)',400,80.0,8.0,6.0),('Pasta de amendoim',588,25.0,20.0,50.0),
 ('Azeite de oliva',884,0.0,0.0,100.0),('Brócolis cozido',25,2.1,4.4,0.5),
 ('Alface',11,1.3,1.7,0.2),('Tomate',15,1.1,3.1,0.2),('Cenoura crua',34,1.3,7.7,0.2),
 ('Pizza de mussarela',280,12.0,33.0,11.0),('Hambúrguer artesanal',295,17.0,24.0,14.0),
 ('Batata frita',267,3.4,35.6,12.0),('Refrigerante cola',42,0.0,10.6,0.0),
 ('Cerveja pilsen',41,0.3,3.3,0.0),('Chocolate ao leite',540,7.2,59.6,30.3),
 ('Sorvete de creme',201,3.5,24.0,10.0),('Açaí na tigela (com xarope)',247,1.5,40.0,8.0);
