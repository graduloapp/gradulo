# Gradulo — strona

**[Gradulo](https://gradulo.app)** — darmowa aplikacja dla studentów: oceny i średnia ważona, punkty ECTS, plan zajęć i przypomnienia. Instagram: [@graduloapp](https://www.instagram.com/graduloapp/).

Zbudowana aplikacja Gradulo (oceny, średnia, kalendarz) do otwierania w przeglądarce i instalowania na telefonie.
Kod źródłowy jest gdzie indziej; tu jest tylko gotowa strona (`site/`).

Nowe wersje przychodzą same: workflow „Gradulo — strona” co 10 minut sprawdza, czy w panelu admina Gradulo
opublikowano nowszą wersję, sprawdza jej SHA-256 i wstawia ją na stronę.
GitHub wyłącza zaplanowane workflow po 60 dniach bez zmian w repozytorium — wtedy włącz je w zakładce Actions.

## Uruchomienie (raz)
1. Repozytorium `gradulo` na GitHubie (publiczne — GitHub Pages za darmo działa dla publicznych): wrzucić zawartość tego folderu (`site/`, `.github/`, `README.md`).
2. Settings → Pages → Source: **GitHub Actions**. Pierwszy push publikuje stronę pod `https://graduloapp.github.io/gradulo/`.
3. Supabase → SQL Editor: uruchomić `supabase/migrate-web.sql` (strona może czytać opublikowane wersje, nic więcej).
4. Supabase → Authentication → URL Configuration: dodać adres strony do **Redirect URLs** (np. `https://graduloapp.github.io/gradulo/`) —
   tam wraca link z maila, gdy ktoś kliknie link zamiast wpisać kod.
5. Własna domena — zrobione: **https://gradulo.app** (kupiona na Porkbun, odnowienie 2027-12-04).
   Porkbun → DNS (Quick Setup „GitHub”): 4 rekordy A `185.199.108–111.153`, 4 rekordy AAAA `2606:50c0:8000–8003::153`,
   CNAME `www` → `graduloapp.github.io`. GitHub → Settings → Pages → Custom domain: `gradulo.app`, „Enforce HTTPS” włączone.
   Przy wdrażaniu przez GitHub Actions plik `site/CNAME` nie jest potrzebny. W Supabase (punkt 4) są `https://gradulo.app/**`,
   `https://www.gradulo.app/**` i stary adres `https://graduloapp.github.io/gradulo/**` (przekierowuje na gradulo.app).

6. Maile z kodem logowania: **Resend** (konto przez GitHub graduloapp, region UE — Irlandia), nadawca `Gradulo <kod@gradulo.app>`.
   Porkbun → DNS: TXT `resend._domainkey` (DKIM), CNAME `send` i `rsend` (wysyłka), TXT `_dmarc`.
   Supabase → Authentication → Emails → SMTP: `smtp.resend.com`, port 465, użytkownik `resend`, hasło = klucz API z Resend
   („Supabase - kody logowania 2”, tylko wysyłka, tylko gradulo.app). Darmowy plan: 100 maili dziennie, 3000 miesięcznie.

7. Strona aktualizuje się sama zaraz po „Opublikuj”: w Supabase trigger `app_bundles_site_dispatch` (plik `supabase/migrate-web-dispatch.sql`)
   prosi GitHuba o uruchomienie workflow, gdy nowa wersja trafi do `app_bundles`. Klucz: Supabase → Integrations → Vault, sekret
   `github_dispatch` = GitHub fine-grained token „Supabase - aktualizacja strony” (tylko repo gradulo, Actions: Read and write),
   **wygasa 2027-12-04** — wtedy wygeneruj nowy (Settings → Developer settings → Fine-grained tokens → Regenerate) i podmień w Vault.
   Gdy klucz nie działa, strona i tak złapie wersję w ciągu ~10 minut (sprawdzanie co 10 minut zostaje jako zapas).

## Kopia zapasowa i czuwanie (workflow „Gradulo — kopia i czuwanie”, codziennie ok. 3:17 w nocy)
- Stuka do Supabase (darmowy projekt usypia po tygodniu bez ruchu) i włącza z powrotem oba automaty (GitHub wyłącza je po 60 dniach bez zmian).
- Robi kopię bazy: schemat `public` (konta, profile, oceny i plany w `shards`, plany grup, opinie, wersje) oraz konta logowania
  (`auth.users`, `auth.identities`). Szyfruje ją hasłem i trzyma 30 dni: Actions → przebieg z danego dnia → Artifacts.
- Sekrety (Settings → Secrets and variables → Actions): `DB_PASSWORD` — hasło bazy (Supabase → Database → Settings → Reset database
  password; nic poza kopią go nie używa), `BACKUP_PASSWORD` — hasło do kopii. **Bez `BACKUP_PASSWORD` kopii nie da się otworzyć — trzymaj je w menedżerze haseł.**
- Przywracanie (np. do nowego projektu Supabase albo lokalnego Postgresa 17):
  ```
  openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in gradulo-kopia-RRRR-MM-DD.tar.gz.enc | tar xzf -     # zapyta o BACKUP_PASSWORD
  psql "<adres bazy>" -f auth.sql                                  # najpierw konta
  pg_restore -d "<adres bazy>" --no-owner --no-privileges public.dump   # potem dane; „schema public already exists” można zignorować
  ```

Strona pokazuje zawsze wersję opublikowaną w panelu admina — nazwa „Gradulo” pojawi się na niej razem z wersją 2.11.0.

