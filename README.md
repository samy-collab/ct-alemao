# CT Alemão

App para registrar treinos, refeições, fotos de evolução, cronograma e calendário.
React + Vite no frontend, Node.js + Express no backend, PostgreSQL no Docker.

## Como rodar

Pré-requisitos: **Node 20+**, **Docker** e **openssl**.

## 1. Primeira vez

```bash
git clone https://github.com/samy-collab/ct-alemao.git
cd ct-alemao
./scripts/setup-env.sh     # cria .env e backend/.env com senhas aleatórias
docker compose up -d       # sobe o Postgres (127.0.0.1:5433)
```

## 2. Desenvolvimento (dois terminais)

```bash
# Terminal 1 — API em http://127.0.0.1:4000
cd backend && npm install && npm run dev
```

```bash
# Terminal 2 — App em http://localhost:5173
cd frontend && npm install && npm run dev
```

Abra **http://localhost:5173** (use `localhost`, não `127.0.0.1`) e crie sua conta.

## 3. Produção (uma porta só)

```bash
cd frontend && npm install && npm run build && cd ..
cd backend && npm install && NODE_ENV=production npm start
```

Publique atrás de HTTPS: em produção os cookies são `Secure`.

## Testes

```bash
cd backend && npm test     # o Postgres precisa estar rodando
```

## Parar

```bash
docker compose down        # mantém os dados; use "down -v" para apagá-los
```

Para mais detalhes (arquitetura, segurança, cálculos), veja [docs/DETALHES.md](docs/DETALHES.md).
