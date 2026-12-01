const form = document.querySelector("#address-form");
const addressInput = document.querySelector("#address");
const home = document.querySelector("#home");
const browser = document.querySelector("#browser");
const frame = document.querySelector("#proxy-frame");
const currentAddress = document.querySelector("#current-address");
const statusText = document.querySelector("#status-text");
const statusDot = document.querySelector(".status-dot");
const connection = new BareMux.BareMuxConnection("/baremux/worker.js");

function setStatus(message, state = "ready") {
  statusText.textContent = message;
  statusDot.className = `status-dot${state === "ready" ? "" : ` ${state}`}`;
}

function resolveAddress(input) {
  const value = input.trim();
  if (!value) {
    throw new Error("Enter a website or search term first.");
  }

  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
    throw new Error("Only HTTP and HTTPS websites can be opened.");
  } catch (error) {
    if (error.message === "Only HTTP and HTTPS websites can be opened.") throw error;
  }

  if (/^[\w.-]+\.[a-z]{2,}(?::\d+)?(?:[/?#].*)?$/i.test(value)) {
    return `https://${value}`;
  }

  return `https://www.google.com/search?q=${encodeURIComponent(value)}`;
}

function waitForActivation(registration) {
  const worker = registration.active || registration.installing || registration.waiting;
  if (!worker) {
    throw new Error("The proxy service worker did not start.");
  }
  if (worker.state === "activated") return Promise.resolve();

  return new Promise((resolve, reject) => {
    const onStateChange = () => {
      if (worker.state === "activated") {
        worker.removeEventListener("statechange", onStateChange);
        resolve();
      } else if (worker.state === "redundant") {
        worker.removeEventListener("statechange", onStateChange);
        reject(new Error("The proxy service worker failed to activate."));
      }
    };

    worker.addEventListener("statechange", onStateChange);
    onStateChange();
  });
}

async function openAddress(input) {
  let destination;
  try {
    destination = resolveAddress(input);
  } catch (error) {
    setStatus(error.message, "error");
    addressInput.focus();
    return;
  }

  setStatus("Starting secure connection…", "loading");
  try {
    if (!("serviceWorker" in navigator)) {
      throw new Error("This browser does not support service workers.");
    }
    if (location.protocol !== "https:" && !["localhost", "127.0.0.1", "::1"].includes(location.hostname)) {
      throw new Error("Service workers require HTTPS, except on localhost.");
    }

    const registration = await navigator.serviceWorker.register("/uv/sw.js");
    await waitForActivation(registration);

    const transport = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/wisp/`;
    await connection.setTransport("/epoxy/index.mjs", [{ wisp: transport }]);

    currentAddress.textContent = destination;
    frame.src = `${__uv$config.prefix}${__uv$config.encodeUrl(destination)}`;
    home.hidden = true;
    browser.hidden = false;
    setStatus("Connected", "ready");
  } catch (error) {
    setStatus(error.message || "Could not start the proxy.", "error");
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  openAddress(addressInput.value);
});

document.querySelectorAll("[data-url]").forEach((button) => {
  button.addEventListener("click", () => openAddress(button.dataset.url));
});

document.querySelector("#home-button").addEventListener("click", () => {
  frame.src = "about:blank";
  browser.hidden = true;
  home.hidden = false;
  setStatus("Ready to browse");
  addressInput.focus();
});

document.querySelector("#close-button").addEventListener("click", () => {
  frame.src = "about:blank";
  browser.hidden = true;
  home.hidden = false;
  setStatus("Ready to browse");
});

document.querySelector("#reload-button").addEventListener("click", () => {
  frame.contentWindow.location.reload();
});
