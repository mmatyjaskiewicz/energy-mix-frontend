# Energy Mix - frontend

[Live application](https://energy-mix-frontend-hn7h.onrender.com) | [Backend repository](https://github.com/mmatyjaskiewicz/energy-mix-backend)

The frontend for Energy Mix displays UK electricity generation forecasts, calculates clean charging windows, and lets signed-in users book chargers.

## Tech stack

- Angular 21 and TypeScript
- RxJS and Angular HttpClient
- Chart.js
- Vitest
- Nginx and Docker for the containerized version

## Features

- Dashboard with a three-day energy mix forecast and generation charts
- Recommended charging windows based on clean energy percentages
- User registration, login, and logout
- Session restoration using an HttpOnly JWT cookie
- Charger catalog and authenticated reservations
- View and cancel your reservations
- Light and dark themes
- Responsive layout

## Run the full application locally

For the full local setup, follow the [instructions in the backend repository](https://github.com/mmatyjaskiewicz/energy-mix-backend#run-the-full-application-locally). Its Docker Compose setup starts the frontend, API, and PostgreSQL together.

## Run the frontend in Docker

You need Docker with Docker Compose v2.

```powershell
git clone https://github.com/mmatyjaskiewicz/energy-mix-frontend.git
cd energy-mix-frontend
docker compose up --build
```

The app is available at [http://localhost:4200](http://localhost:4200). This Compose setup starts only the frontend and sends API requests to the deployed backend by default. Override the backend URL with the `API_UPSTREAM` variable if needed. The frontend does not require a `.env` file or secrets.

## Run the frontend for development

You need a Node.js version supported by Angular 21 and npm. The development proxy forwards `/api` requests to a backend running at `http://localhost:8080`.

```powershell
npm ci
npm start
```

The development server starts at [http://localhost:4200](http://localhost:4200).

## Tests and build

```powershell
npm test
npm run build
```

## API endpoints

The frontend uses the backend endpoints under the `/api` prefix:

- `GET /api/carbonintensity/energy-mix` - energy mix forecast
- `POST /api/carbonintensity/charging-window` - recommended charging window
- `GET /api/chargers` - available chargers
- `POST /api/auth/register` and `POST /api/auth/login` - registration and login
- `GET /api/auth/me` and `POST /api/auth/logout` - user session
- `GET /api/reservations`, `POST /api/reservations`, and `DELETE /api/reservations/{id}` - reservations

## Contributing

See [`AGENTS.md`](AGENTS.md) for this repository's branch and merge rules.
