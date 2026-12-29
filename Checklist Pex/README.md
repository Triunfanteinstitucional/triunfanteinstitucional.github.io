# Checklist PEX

Código do app de checklist PEX: https://checklist-pex.drivetriunfante-locomotiva.com.br

```
backend/    API NestJS + Prisma (PostgreSQL)
  prisma/   schema.prisma + seeds
  scripts/  seeds e correções pontuais já rodadas (histórico)
frontend/   React + Vite
```

Não estão aqui: o `.env` com as senhas, o banco de dados, as imagens das indústrias (`public/`), `node_modules` e `dist`.

## Backend

Crie `backend/.env` com:

```
DATABASE_URL="postgresql://USUARIO:SENHA@HOST:5432/checklist_db?schema=public&sslmode=disable"
JWT_SECRET=
PORT=3666
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REFRESH_TOKEN=
GOOGLE_DRIVE_FOLDER_ID=
```

Depois rode:

```bash
cd backend
npm install
npx prisma generate
npm run build
npm run start:prod
```

## Frontend

```bash
cd frontend
npm install
npm run dev     # em desenvolvimento, /api aponta para http://localhost:3666
npm run build   # gera dist/; em produção, index.html e assets/ vão para public/ no servidor
```
