# ServiGest Ecuador - Frontend

Interfaz React (Vite) orientada a roles: administrador, coordinador, técnico y cliente.

## Requisitos
- Node.js LTS y npm
- Backend corriendo (ver repo servigest-backend)

## Instalación local
```bash
git clone https://github.com/josevillamarindio56-code/servigest-frontend.git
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

## Equipo
| Integrante | Rol | Responsabilidad principal |
|---|---|---|
| José Villamar | I1 | BD, migraciones, seeds, autenticación JWT, recuperación de clave, perfiles y roles |
| Joseph Chicaiza | I2 | Solicitudes, estados, historial inalterable, reglas de negocio y plazos |
| Rubén García | I3 | Frontend React (Vite, Router, AuthContext, vistas por rol) |
| Jonathan Vergara | I4 | Catálogos, clientes, sedes, técnicos, asignaciones, notificaciones y dashboard |
