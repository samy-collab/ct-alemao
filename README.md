# CT Alemão

App para registrar treinos, refeições, fotos de evolução, cronograma e calendário.
React + Vite no frontend, Node.js + Express no backend, PostgreSQL no Docker.

## Rodar pela primeira vez

Pré-requisitos: **Node 20+**, **Docker** e **openssl**.

```bash
git clone https://github.com/samy-collab/ct-alemao.git
cd ct-alemao
./scripts/setup-env.sh     # cria os arquivos .env com senhas aleatórias
docker compose up -d       # sobe o banco (Postgres)
```

Depois, abra dois terminais:

**Terminal 1 — API**
```bash
cd ct-alemao/backend
npm install
npm run dev
```

**Terminal 2 — site**
```bash
cd ct-alemao/frontend
npm install
npm run dev
```

Abra **http://localhost:5173** e crie sua conta.
Use `localhost`, não `127.0.0.1`, senão o login falha.

## Nas próximas vezes

```bash
docker compose up -d                  # na raiz do projeto
cd backend  && npm run dev            # terminal 1
cd frontend && npm run dev            # terminal 2
```

## Produção (uma porta só)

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
