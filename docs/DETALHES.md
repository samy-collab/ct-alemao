# 🏋️ CT Alemão

Sistema completo para registrar **treinos** (musculação, corrida, futebol e mais 14 modalidades), **refeições**,
**fotos de evolução**, **cronograma semanal com alerta do dia** e **calendário** (inclusive o *dia do lixo* 🍔),
com cálculo de calorias, metabolismo, macros, IMC, 1RM, pace e hidratação.

- **Frontend:** React 19 + Vite + React Router + lucide-react (sem framework CSS, design system próprio)
- **Backend:** Node.js + Express 5 + Zod + PostgreSQL (`pg`)
- **Banco:** PostgreSQL 16 em Docker

## Como rodar

Pré-requisitos: Node 20+, Docker.

```bash
./scripts/setup-env.sh          # gera .env e backend/.env com segredos aleatórios (não sobrescreve)
docker compose up -d            # Postgres em 127.0.0.1:5433
cd backend  && npm install && npm run dev    # API em http://127.0.0.1:4000 (migrações rodam no boot)
cd frontend && npm install && npm run dev    # App em http://localhost:5173
```

Abra **http://localhost:5173** e crie sua conta.

> Use `localhost` (não `127.0.0.1`) no navegador: a API só aceita a origem configurada em `CORS_ORIGIN`.

### Produção

```bash
cd frontend && npm run build
cd backend && NODE_ENV=production npm start   # serve a API e o app (frontend/dist) na mesma porta
```

Em produção os cookies são `Secure`; publique atrás de HTTPS (ex.: Nginx/Caddy).

### Qualidade

```bash
cd backend  && npm test && npm run lint   # 23 testes (unitários + integração com Postgres real)
cd frontend && npm run lint && npm run build
```

## Arquitetura em camadas

```
backend/src
├── config/env.js            # validação das variáveis de ambiente (falha no boot se inválidas)
├── db/                      # pool, transações, migrações SQL versionadas
├── middlewares/             # auth, CSRF, validação Zod, rate-limit, upload, erros
├── utils/                   # cálculos (MET, Mifflin-St Jeor), datas, tokens, EXIF
└── modules/<domínio>/
    ├── *.routes.js          # HTTP: rotas + validação
    ├── *.controller.js      # adapta req/res
    ├── *.service.js         # regras de negócio
    ├── *.repository.js      # SQL parametrizado (sempre filtrado por user_id)
    └── *.schemas.js         # contratos de entrada (Zod)

frontend/src
├── api/                     # http.js (CSRF + refresh automático) e services por domínio
├── context/                 # Auth, Toast, Activities
├── hooks/                   # useAsync, useTodaySchedule (alerta do dia + notificação)
├── components/              # Logo, Layout, UI kit, Fotos
├── pages/                   # telas
└── styles/global.css        # design system
```

Domínios: `auth`, `users`, `workouts`, `photos`, `schedules`, `meals`, `foods`, `calendar`, `stats`.

## Segurança

| Ameaça | Medida |
|---|---|
| Senhas vazadas | bcrypt custo 12; política forte (8+, maiúscula, minúscula, número, símbolo; máx. 72 bytes) |
| Força bruta | rate-limit por IP nas rotas de auth + bloqueio da conta por 15 min após 5 erros |
| Enumeração de e-mails | mensagem genérica e tempo constante (hash fictício quando o e-mail não existe) |
| Roubo de sessão / XSS | tokens só em cookies `HttpOnly` + `SameSite=Strict` (+ `Secure` em produção); access token de 15 min |
| Refresh token roubado | rotação a cada uso, armazenado como HMAC; reuso derruba toda a família de sessões |
| CSRF | double-submit token (`X-CSRF-Token`) + verificação de `Origin` |
| SQL injection | 100% queries parametrizadas; curingas do `LIKE` escapados |
| IDOR | toda consulta filtra por `user_id` do token (testado com dois usuários) |
| Upload malicioso | limite 5 MB, tipo verificado pelos *magic bytes*, nome UUID gerado no servidor, fora da pasta pública, servido só ao dono com `nosniff` + CSP; EXIF/GPS removido de JPEG |
| Headers | Helmet (CSP, HSTS, frame-ancestors none…), `Cache-Control: no-store` na API, `x-powered-by` desligado |
| Vazamento de erros | handler central: nunca devolve stack/SQL ao cliente |
| Troca de senha | encerra todas as sessões abertas |
| Banco | Postgres exposto só em `127.0.0.1`; segredos gerados aleatoriamente, fora do código |

## Cálculos

- **Calorias do treino:** MET × peso (kg) × horas (Compendium of Physical Activities), por intensidade; corrida e caminhada usam a velocidade quando há distância. Valor de smartwatch pode ser informado manualmente.
- **TMB:** Mifflin-St Jeor · **Gasto diário:** TMB × fator de atividade · **Meta:** −500 (perder) / +300 (ganhar)
- **Macros sugeridos:** proteína 1,8–2,0 g/kg, gordura 0,9 g/kg, restante em carboidrato
- **Refeição:** kcal = 4·P + 4·C + 9·G quando não informada; tabela com 43 alimentos comuns (por 100 g)
- **Saldo do dia:** consumido − (TMB + treino)
- Calculadoras: IMC, 1RM (Epley/Brzycki), pace/projeção de provas, hidratação, gasto por atividade
