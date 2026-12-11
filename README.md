# Energy Mix — frontend

Frontend aplikacji Energy Mix do przeglądania prognoz miksu energetycznego w Wielkiej Brytanii, wyznaczania czystych okien ładowania oraz rezerwowania ładowarek.

> **Wdrożona aplikacja:** [Otwórz Energy Mix](https://energy-mix-frontend-hn7h.onrender.com)

## Stack technologiczny

- Angular 21 i TypeScript
- RxJS i Angular HttpClient
- Chart.js
- Vitest
- Nginx i Docker do uruchamiania wersji kontenerowej

## Funkcjonalności

- Dashboard z trzydniową prognozą miksu energetycznego i wykresami źródeł energii
- Wyliczanie optymalnego okna ładowania na podstawie udziału czystej energii
- Rejestracja, logowanie i wylogowanie użytkownika
- Przywracanie sesji użytkownika na podstawie ciasteczka JWT HttpOnly
- Lista ładowarek i tworzenie rezerwacji dla zalogowanych użytkowników
- Podgląd i anulowanie własnych rezerwacji
- Przełączanie motywu jasnego i ciemnego
- Responsywny interfejs

## Uruchamianie frontendu w Dockerze

Wymagany jest Docker z Docker Compose v2.

```powershell
git clone https://github.com/mmatyjaskiewicz/energy-mix-frontend.git
cd energy-mix-frontend
docker compose up --build
```

Aplikacja będzie dostępna pod adresem [http://localhost:4200](http://localhost:4200). Ten Compose uruchamia wyłącznie frontend. Domyślnie wysyła żądania API do wdrożonego backendu; można zmienić adres przez zmienną `API_UPSTREAM`. Frontend nie wymaga pliku `.env` ani sekretów.

## Lokalne uruchomienie developerskie

Wymagane są Node.js zgodny z Angular 21 oraz npm. Proxy developerskie przekazuje żądania `/api` do backendu działającego pod `http://localhost:8080`.

```powershell
npm ci
npm start
```

Serwer developerski uruchomi aplikację pod adresem [http://localhost:4200](http://localhost:4200). Pełny lokalny stos, razem z backendem i PostgreSQL, najlepiej uruchomić zgodnie z instrukcją w [repozytorium backendu](https://github.com/mmatyjaskiewicz/energy-mix-backend): sklonuj backend i wykonaj w nim `docker compose up --build`.

## Testy i build

```powershell
npm test
npm run build
```

## Struktura API

Frontend korzysta z endpointów backendu pod prefiksem `/api`:

- `GET /api/carbonintensity/energy-mix` — prognoza miksu energetycznego
- `POST /api/carbonintensity/charging-window` — optymalne okno ładowania
- `GET /api/chargers` — dostępne ładowarki
- `POST /api/auth/register` i `POST /api/auth/login` — rejestracja i logowanie
- `GET /api/auth/me` i `POST /api/auth/logout` — sesja użytkownika
- `GET /api/reservations`, `POST /api/reservations` i `DELETE /api/reservations/{id}` — rezerwacje
