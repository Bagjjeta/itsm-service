# ITSM Service – System zarządzania zgłoszeniami

## Wymagania
- Java 21
- Docker Desktop

## Uruchomienie projektu

1. W głównym katalogu projektu utwórz plik `.env` (np. na podstawie `.env.example`):
   ```env
   POSTGRES_DB=<TWOJA NAZWA BAZY>
   POSTGRES_USER=<TWÓJ UŻYTKOWNIK>
   POSTGRES_PASSWORD=<TWOJE HASŁO>

   KEYCLOAK_DB_USER=<TWÓJ UŻYTKOWNIK BAZY KEYCLOAK>
   KEYCLOAK_DB_PASSWORD=<HASŁO BAZY KEYCLOAK>
   KEYCLOAK_ADMIN_USER=<TWÓJ LOGIN ADMINISTRATORA KEYCLOAK>
   KEYCLOAK_ADMIN_PASSWORD=<HASŁO ADMINISTRATORA KEYCLOAK>
   ```
2. Uruchom bazę danych PostgreSQL oraz usługę KeyCloak w 2 kontenerach Docker:
   ```bash
   docker compose up -d
   ```
3. Uruchom aplikację Spring Boot (z poziomu IntelliJ IDEA uruchamiając klasę `ServiceApplication` lub z terminala):
   ```bash
   ./mvnw spring-boot:run
   ```
4. Dokumentacja API (Swagger UI) jest dostępna pod adresem:
   - http://localhost:8080/swagger-ui/index.html
5. Panel zarządzania KeyCloak
   - http://localhost:8081

# Konta deweloperskie (Keycloak – środowisko lokalne)

> **Uwaga:** Poniższe konta służą wyłącznie do lokalnego developmentu i testów. Są importowane automatycznie przy starcie kontenera Keycloaka z pliku `keycloak/realm-export.json` (hasła w pliku eksportu są zahashowane).

## Dane logowania (Realm: `itsm`)

| Użytkownik | Login (`username`) | Hasło | E-mail | Dział (`department`) | Rola |
|---|---|---|---|---|---|
| Jan Kowalski | `jan.kowalski` | `haslo123` | `jan.kowalski@itsm.local` | `HR` | `EMPLOYEE` |
| Anna Nowak | `anna.nowak` | `haslo123` | `anna.nowak@itsm.local` | `IT` | `IT_SPECIALIST` |
| Piotr Wiśniewski | `admin` | `admin123` | `admin@itsm.local` | `IT` | `ADMIN` |

## Zakres uprawnień ról

- **`EMPLOYEE`** – może tworzyć zgłoszenia, przeglądać i komentować wyłącznie własne zgłoszenia oraz odczytywać swój profil (`/api/auth/me`) i listę użytkowników (`GET /api/users/**`).
- **`IT_SPECIALIST`** – widzi wszystkie zgłoszenia, może je przypisywać (`PATCH /api/tickets/{id}/assign`) oraz zmieniać ich statusy (`PATCH /api/tickets/{id}/status`).
- **`ADMIN`** – pełny dostęp do systemu, w tym tworzenie i usuwanie użytkowników (`POST`/`DELETE /api/users`) oraz usuwanie zgłoszeń (`DELETE /api/tickets/{id}`).

## Przydatne adresy i logowanie

- **Swagger UI:** `http://localhost:8080/swagger-ui/index.html`
  1. Kliknij **Authorize** (prawy górny róg).
  2. `client_id` jest wypełnione jako `itsm-client`, pole `client_secret` zostaw **puste**.
  3. Zaznacz scope'y: `openid`, `profile`, `email` → **Authorize** → zaloguj się jednym z kont z tabeli powyżej.
  4. Aby zmienić konto/rolę (lub odświeżyć wygasły token po 5 min): **Authorize → Logout → Authorize**.
- **Panel administratora Keycloaka:** `http://localhost:8081` (dane z pliku `.env`: `KEYCLOAK_ADMIN_USER` / `KEYCLOAK_ADMIN_PASSWORD`).
- **Publiczna konfiguracja auth dla frontendu:** `GET http://localhost:8080/api/auth/config`.

## Reset środowiska lokalnego (ponowny import z `realm-export.json`)

Jeśli konta lub konfiguracja Keycloaka nie zaimportowały się po `git pull` (bo w wolumenie istnieje już stara baza):

```bash
docker compose down -v && docker compose up -d
```
