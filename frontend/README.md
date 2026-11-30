# Peopleboard frontend

React and Vite interface for the CRUD app backend. It supports account creation,
login, searching and viewing users, editing a user's name or email, and deleting
users.

## Run it

In one terminal, start the API from `backend`:

```sh
npm run dev
```

In another terminal, start the frontend from `frontend`:

```sh
npm install
npm run dev
```

Open the Vite URL (usually `http://localhost:5173`). The development server forwards `/users` API requests to `http://localhost:4000`. Set `VITE_API_TARGET` if the backend uses a different URL.
