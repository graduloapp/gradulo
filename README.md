# Gradulo — strona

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
5. Własna domena (np. `gradulo.pl`): plik `site/CNAME` z jedną linijką `gradulo.pl`, u rejestratora rekord CNAME `www` → `<login>.github.io`
   i rekordy A dla domeny głównej (adresy z dokumentacji GitHub Pages), potem w Settings → Pages wpisać domenę i włączyć „Enforce HTTPS”.
   Ten sam adres trzeba też dopisać w Supabase (punkt 4).

Strona pokazuje zawsze wersję opublikowaną w panelu admina — nazwa „Gradulo” pojawi się na niej razem z wersją 2.11.0.

