# Tom's Proxy

A lightweight browser-proxy interface powered by the Ultraviolet service worker and Wisp transport. The home page, navigation controls, and styles are original; the proxy engine is provided by its upstream packages.

## Run locally

Requirements: Node.js 20 or newer.

```powershell
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Enter an `https://` or `http://` address, a domain name, or a search phrase. The service worker requires HTTPS when hosted remotely; localhost is supported over HTTP.

By default the server listens only on `127.0.0.1`, so it is not exposed to other devices. To change the port, set `PORT`. To listen on another interface, set `HOST` explicitly; exposing a proxy publicly can create abuse and bandwidth risks, so use an access-controlled trusted environment.

For safety, the Wisp transport blocks direct-IP, loopback, and private-network destinations, disables UDP, and permits only ports 80 and 443.

The app uses Ultraviolet, Bare Mux, Epoxy Transport, and Wisp JS. Browsing behavior and site compatibility depend on those upstream projects and on the destination site's own policies.

## Check

```powershell
npm test
```

## Deploy to Render

Create a Render web service from this repository and select the Docker runtime. The Dockerfile binds the server to `0.0.0.0` and uses Render's `PORT` environment variable.

Exposing a proxy publicly can create abuse and bandwidth risks. Use access controls and deploy only in an environment you trust.
