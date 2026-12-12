// Startup file for hosting panels (Plesk "Node.js", cPanel "Setup Node.js App", Passenger).
// Set this file as the "Application Startup File". Run `npm run build` before starting.
// Locally you can also use: npm start
/* eslint-disable @typescript-eslint/no-require-imports -- plain CommonJS, run directly by Node */
const { createServer } = require("node:http");
const next = require("next");

const port = parseInt(process.env.PORT || "3000", 10);
const hostname = "localhost";
const dev = process.env.NODE_ENV === "development";
// hostname/port let Next.js reach itself to speed up Server Action redirects.
// If that fails (e.g. PORT unknown behind Passenger) it falls back to a normal redirect
// and logs "failed to get redirect response", which is harmless.
const app = next({ dev, dir: __dirname, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`> Late Breaker ready on port ${port} (${dev ? "development" : "production"})`);
  });
});
