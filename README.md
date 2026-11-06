# ServiGest Ecuador - Frontend

Interfaz React (Vite) orientada a roles: administrador, coordinador, técnico y cliente.

## Requisitos
- Node.js LTS y npm
- Backend corriendo (ver repo servigest-backend)

## Instalación local
```bash
git clone <URL_DEL_REPO_FRONTEND>
cd servigest-frontend
npm install
cp .env.example .env      # en Windows CMD: copy .env.example .env
npm run dev
```
La app queda en `http://localhost:5173`.

## Estructura sugerida
```
src/
  api/          # cliente HTTP (axios) y llamadas a la API
  components/   # componentes reutilizables
  context/      # AuthContext
  hooks/        # hooks personalizados
  pages/        # una carpeta por vista
  routes/       # rutas y rutas protegidas por rol
  utils/
```
