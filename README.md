# PennyWise

Personal finance tracker — HTML/CSS frontend, Django backend, Firebase database.

## Setup

### Backend (`server/`)

1. Install dependencies:
   ```
   py -m pip install -r requirements.txt
   ```

2. Copy `.env.example` to `.env` and fill in your values:
   ```
   cp .env.example .env
   ```

3. Download your Firebase service account key from Firebase Console → Project Settings → Service Accounts, save it as `server/firebase-credentials.json`.

4. Run the server:
   ```
   py manage.py runserver
   ```

### Frontend (`client/`)

1. Open `client/js/firebase-config.js` and replace the placeholder values with your Firebase project config (from Firebase Console → Project Settings → General).

2. Serve the `client/` folder with any static server, e.g.:
   ```
   py -m http.server 5500
   ```
   Then open `http://localhost:5500`.

## Structure

```
client/
  index.html
  manifest.json
  sw.js
  css/          # variables, base, layout, components, page styles
  js/
    app.js            # router + auth listener
    api.js            # fetch wrapper with Firebase auth token
    store.js          # prefs + runtime cache
    utils.js          # formatters + default categories
    quickAdd.js       # FAB modal logic
    firebase-config.js
    pages/            # one module per page

server/
  manage.py
  requirements.txt
  pennywise/    # Django project (settings, urls, wsgi)
  api/          # Django app (views, urls, authentication, firebase)
```
