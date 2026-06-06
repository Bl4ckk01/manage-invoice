# ManageInvoice

ManageInvoice is a desktop invoice manager built with Electron, Vite, Tailwind CSS, Chart.js and sql.js. It provides a compact dashboard for revenue metrics and a simple invoice management screen for creating, editing and deleting records.

## Features

- Desktop app powered by Electron
- Vite-based frontend workflow
- Local invoice storage with sql.js
- Dashboard cards for issued invoices, monthly total and total revenue
- Revenue chart grouped by month
- Invoice create, edit and delete actions
- Invoice statuses: draft, sent, paid, overdue and cancelled

## Tech Stack

- Electron
- Vite
- Tailwind CSS
- Chart.js
- sql.js

## Requirements

- Node.js
- npm

## Getting Started

Install dependencies:

```bash
npm install
```

Start the app in development mode:

```bash
npm run start
```

This command starts the Vite dev server and launches Electron at the same time.

## Available Scripts

```bash
npm run dev
```

Starts only the Vite development server.

```bash
npm run electron
```

Starts only the Electron shell.

```bash
npm run start
```

Starts Vite and Electron together.

## Project Structure

```text
ManageInvoice/
|-- electron/
|   |-- main.js
|   `-- preload.js
|-- src/
|   |-- index.html
|   |-- invoices.html
|   `-- style.css
|-- package.json
|-- postcss.config.js
`-- vite.config.js
```

## Local Data

Invoices are stored locally through sql.js in Electron's user data directory. Local database files should not be committed to the repository.

## Repository Notes

Do not commit `node_modules/`, build output or local database files. They are already covered by `.gitignore`.

## License

MIT