# Dokumentacja Techniczna Aplikacji "Stan Minimalny"

## O projekcie
**Stan Minimalny** to lekka aplikacja internetowa (frontend) wraz z serwerem API (backend) w języku Node.js, stworzona do monitorowania stanów magazynowych oraz trendów sprzedaży na podstawie danych z systemu ERP InsERT Nexo. Aplikacja informuje o konieczności domówienia asortymentu w oparciu o ustalone "stany minimalne" oraz "optymalne" z przypisanymi priorytetami (Krytyczny Brak, Poniżej Minimum). Oferuje również zestawienie bestsellerów.

## Architektura i Stack Technologiczny
*   **Backend:** Node.js, Express.js (serwer HTTP)
*   **Łączność z bazą danych:** Biblioteka `mssql` (połączenie z serwerem MS SQL - InsERT Nexo)
*   **Frontend (UI):** Vanilla JavaScript, HTML5, CSS3 (styl: Dark Mode, Glassmorphism)
*   **Wykresy GUI:** Biblioteka `Chart.js` załadowana przez CDN.
*   **Baza danych:** 
    * Widok *Odczyt:* Baza główna (Nexo) na porcie (domyślnie TCP: 1433).
    * Widok *Zapis:* Lokalna baza SQL Server `StanMinimalny` (przygotowana struktura na przyszłe zapisy - m.in. komentarze, flagi konfiguracyjne aplikacji, własne parametry rotacji).

---

## Zmienne środowiskowe (.env)
Baza konfiguracji całego systemu to plik `.env` i parametry środowiskowe bazy SQL Server.
*   `PORT` - na którym porcie włącza się serwer (np. domyślnie `3000`).
*   `DB_SERVER` - adres IP lub nazwa serwera bazy danych MS SQL Server (np. `localhost`, `192.168.X.X`).
*   `DB_PORT` - port SQL, najczęściej `1433`.
*   `DB_USER` na jakim koncie łączymy się do bazy (ma on posiadać uprawnienia read-only do Nexo).
*   `DB_PASSWORD` hasło serwera bazy danych.
*   `DB_ENCRYPT` parametr `true`/`false` - dot. środowisk z restrykcyjnym Azure/SSL.
*   `DB_NEXO_DATABASE` - Prawdziwa i poprawna nazwa podmiotu w firmie.
*   `DB_APP_DATABASE` - Baza stanowa aplikacji (nazwana `StanMinimalny`).

---

## 🗺️ Mapa Projektu (Project Map / Structure)
Pełny układ katalogów i wszystkich plików zaangażowanych w rozwiązanie projektu.

```text
/StanMinimalnyApp
 ├── .env                         # Konfiguracja bazodanowa (haseła, urle, ip)
 ├── package.json                 # Projekt Node.js, konfiguracja i zależności projektu (npm install)
 ├── server.js                    # Główny silnik aplikacji - startuje API oraz serwuje statyczne pliki GUI.
 ├── config/
 │   └── db.js                    # Sterownik bazy. Tworzy pule połączeniowe z MSSQL (App Pool, Nexo Pool) 
 ├── controllers/
 │   └── inventoryController.js   # Logika i zapytania (SELECT/JOIN) do MS SQL
 │                                # - getMissingStock - Braki towarowe (Tabelki: Asortymenty, StanyMagazynowe, StanWMagazynieZakresy)
 │                                # - getSalesTrends - Sprzedaż / Bestselerry (Tabele: PozycjeDokumentu, Dokumenty, Asortymenty)
 ├── routes/
 │   └── api.js                   # Trasy dla API pod adresami http (np. router.get('/missing-stock'))
 └── public/                      # Warstwa interfejsu klienta (FRONTEND)
     ├── index.html               # Struktura UI - pasek boczny (Sidebar) i główne okno (Content) 
     ├── style.css                # Responsywność, paleta barw, efekty szkła "Glassmorphism"
     └── app.js                   # Odpytywanie fetch() endpointów '/api/*', renderowanie tabel HTML i wykresów Chart.js. Logika zmieniania kart.

```

---

## Endpointy API i Źródła w Bazie Danych Nexo

### 1. Endpoint: `/api/missing-stock` (Stan Magazynowy i Alerting)
Oparty o schemat **ModelDanychContainer**.
Służy do pokazania listy produktów, których magazyn jest pusty, bądź spadł poniżej minimum ustawionego w asortymencie.
**Tabele Użyte w SQL:**
*   `Asortymenty` (A) – Podstawowe dane zdefiniowane w programie `Symbol` oraz `Nazwa`.
*   `StanyMagazynowe` (S) –  Wskazuje pole `IloscDostepna`. 
*   `StanWMagazynieZakresy` (Z) – Z tej tabeli na zapleczu uzyskujemy stan suwaków z karty: `StanMinimalny` i `StanOptymalny`.
**Logika:** Jeśli `IloscDostepna` <= `StanMinimalny`, aplikacja nakazuje domówienie wyliczając brakującą resztę `(StanOptymalny - IloscDostepna)`.

### 2. Endpoint: `/api/sales-trends` (Top Rotacja z 30 dni)
Widok analizy dla najlepszych zysków i sprzedanego wolumenu w oparciu o datę dokumentu.
**Tabele Użyte w SQL:**
*   `PozycjeDokumentu` (P) - Do podziału pozycje wyciągnięte ze sfinalizowanych faktur (np. `SprzedanaIlosc`, `WartoscSprzedazy`).
*   `Dokumenty` (D) – Połączone w celu ustalenia typu transakcji `D.Symbol IN ('FS', 'PA', 'PI')`  oraz czy wpisują się w klamry czasowe ostatnich X dni.

---

## 🚀 Jak uruchomić (Instrukcja)
1. Przeprowadź instalację zależności w głównym folderze `StanMinimalnyApp`:
   ```bash
   npm install
   ```
2. Skonfiguruj poprawnie dane do bazy i serwera w `.env`
3. Serwer i API uruchom pisząc poleceniem:
   ```bash
   node server.js
   ```
4. Aplikacja będzie dostępna globalnie przez okno w przeglądarce pod zadeklarowanym adresem (http://localhost:3000)
