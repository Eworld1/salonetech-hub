# SaloneTech Hub

Final project for DCOMP 204 Web Design, Limkokwing University Sierra Leone.
Plain HTML, CSS and JavaScript. Nothing to install.

## Running it

Open `index.html` in a browser. To put it on GitHub Pages: Settings > Pages > Deploy from branch > main / root.

## Files

- `index.html`, `about.html`, `services.html`, `projects.html`, `team.html`, `estimator.html` (Get a quote), `contact.html`, `login.html`, `admin.html`
- `style.css`: all styling, including dark mode and the phone layout
- `auth.js`: login, accounts and who can open which page
- `script.js`: everything else (menu, filters, quote price, forms, admin page)
- `images/` and `fonts/` (Zilla Slab and Source Sans 3, both under the SIL Open Font License)

## Accounts

You have to log in to see the site.

| Role  | Made by | Can do |
|-------|---------|--------|
| User  | Signing up on the login page | Look at every page, send messages |
| Team  | An Admin | Also add and edit projects and team members |
| Admin | An Admin | Also delete things, read the inbox and manage accounts |

Test accounts (also on the login page):

- admin@salonetech.com / Admin@2026
- team@salonetech.com / Team@2026
- user@salonetech.com / User@2026

Before the site goes public, change these in Admin > Accounts and delete the `demoBox` block in `login.html`.
The starting accounts are in `auth.js` under `SEED`.

## Contact and quote forms

Both forms email the team through Formspree. The address is `FORMSPREE_URL` in `script.js`.
A copy is kept in Admin > Inbox, but only for messages sent from the same browser.

## Limits

There is no server. Accounts, projects and team changes are saved in the browser (localStorage), so what
you add on one computer does not appear on another. The login shows how roles work; it is not real security.
A real version would need a backend such as Firebase or Supabase.
