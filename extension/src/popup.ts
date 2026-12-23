import { API, LABEL, type Pending, type Scan } from "./shared";

const app = document.getElementById("app")!;
const nav = document.getElementById("nav")!;
let generation = 0; // cancels polling when the user navigates elsewhere

// All content is inserted as text nodes: page- or server-supplied strings are never parsed as HTML.
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: object = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  Object.assign(el, props);
  el.append(...children);
  return el;
}
const show = (...nodes: Node[]) => { app.replaceChildren(...nodes); };
const button = (label: string, onclick: () => void, primary = false) => h("button", { type: "button", onclick, className: primary ? "primary" : "" }, label);
const title = (t: string, sub?: string) => h("div", {}, h("h1", {}, t), ...(sub ? [h("p", { className: "muted" }, sub)] : []));
const link = (label: string, path: string, primary = false) => h("a", { href: `${API}${path}`, target: "_blank", rel: "noreferrer", className: `link ${primary ? "primary" : ""}` }, label);
const badge = (s: Scan) => h("span", { className: `badge ${s.category ?? ""}` }, s.category ? LABEL[s.category] : s.status.toLowerCase());

const getToken = async () => (await chrome.storage.local.get("token")).token as string | undefined;
async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${API}/api/extension${path}`, { ...init, credentials: "omit", headers: token ? { ...init.headers, Authorization: `Bearer ${token}` } : init.headers })
    .catch(() => { throw new Error("Cannot reach VERITAS AI. Check that the service is running."); });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) await chrome.storage.local.remove(["token", "account"]);
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

function setNav(connected: boolean) {
  nav.replaceChildren(...(connected ? [button("Home", () => void home()), button("History", () => void history()), button("Settings", () => void settings())] : []));
}

// Screen 36
function welcome() {
  setNav(false);
  show(title("Welcome", "Detect. Verify. Stay Secure."),
    h("div", { className: "card" }, h("ul", {},
      h("li", {}, "Right-click any image and choose “Check with VERITAS AI”."),
      h("li", {}, "Nothing is uploaded until you confirm."),
      h("li", {}, "No browsing history is collected and pages are never scanned silently."),
      h("li", {}, "Site access is requested only for the image you confirm."))),
    button("Get started", async () => { await chrome.storage.local.set({ onboarded: true }); await home(); }, true));
}

// Screen 37
function connect(message = "") {
  setNav(false);
  const input = h("input", { type: "text", maxLength: 10, id: "code", autocomplete: "off" });
  const error = h("p", { className: "err", role: "alert" }, message);
  const form = h("form", { className: "card" }, h("label", { htmlFor: "code" }, "Connect code"), input, h("p", {}), h("button", { className: "primary" }, "Connect account"));
  form.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const r = await api<{ token: string; email: string; name: string }>("/connect", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: input.value.trim().toUpperCase() }) });
      await chrome.storage.local.set({ token: r.token, account: { name: r.name, email: r.email } });
      await home();
    } catch (err) { error.textContent = (err as Error).message; }
  };
  show(title("Connect your account", "In the web app, open Settings → Security and generate a connect code. Your password is never typed here."), form, error, link("Open security settings", "/settings/security"));
}

// Screen 38
async function home() {
  if (!(await getToken())) return connect();
  const run = ++generation;
  setNav(true);
  const { account } = await chrome.storage.local.get("account");
  const { pending } = await chrome.storage.session.get("pending");
  const recent = h("div", { className: "card muted" }, "Loading recent results…");
  show(title("Quick scan", `Signed in as ${(account as { email: string } | undefined)?.email ?? ""}`),
    h("div", { className: "card" }, h("p", {}, "Right-click an image on any page and choose “Check with VERITAS AI”.")),
    ...(pending ? [button("Review selected image", () => void selected(), true)] : []),
    recent, link("Open web app", "/dashboard"));
  try {
    const { scans } = await api<{ scans: Scan[] }>("/scans");
    if (run !== generation) return;
    recent.className = "card";
    recent.replaceChildren(h("strong", {}, "Recent"), ...(scans.length ? scans.slice(0, 3).map(row) : [h("p", { className: "muted" }, "No scans yet.")]));
  } catch (e) { recent.className = "card err"; recent.textContent = (e as Error).message; }
}

const row = (s: Scan) => h("p", {}, button(s.fileName ?? s.id, () => void result(s.id)), " ", badge(s));

// Screen 39
async function selected() {
  if (!(await getToken())) return connect("Connect your account to scan this image.");
  generation++;
  setNav(true);
  const { pending } = await chrome.storage.session.get("pending");
  const p = pending as Pending | undefined;
  if (!p) return home();
  const error = h("p", { className: "err", role: "alert" });
  const go = button("Confirm and scan", async () => {
    go.disabled = true; error.textContent = "";
    try {
      const url = new URL(p.url);
      if (url.protocol === "blob:") throw new Error("This image only exists inside the page. Save it and upload it in the web app.");
      // Must be the first await after the click so Chrome accepts it as a user gesture.
      if (url.protocol !== "data:" && !(await chrome.permissions.request({ origins: [`${url.protocol}//${url.hostname}/*`] }))) throw new Error("Permission to read this image was not granted.");
      show(title("Analysing…"), h("progress", {}));
      const res = await fetch(p.url, { credentials: "omit", referrerPolicy: "no-referrer" });
      if (!res.ok) throw new Error("The website did not allow the image to be downloaded.");
      const blob = await res.blob();
      if (blob.size > 25 * 1024 * 1024) throw new Error("The image is too large.");
      const form = new FormData();
      form.set("file", blob, decodeURIComponent(url.protocol === "data:" ? "image" : url.pathname.split("/").pop() || "image").slice(0, 100));
      form.set("consent", "true");
      const { id } = await api<{ id: string }>("/scans", { method: "POST", body: form });
      await chrome.storage.session.remove("pending");
      await result(id);
    } catch (e) {
      error.textContent = (e as Error).message; go.disabled = false;
      show(title("Selected image"), error, go, button("Cancel", () => void cancel()));
    }
  }, true);
  const cancel = async () => { await chrome.storage.session.remove("pending"); await home(); };
  show(title("Selected image", p.page ? `From ${p.page}` : undefined),
    h("div", { className: "card" }, h("img", { className: "preview", src: p.url, alt: "Selected image preview", referrerPolicy: "no-referrer" })),
    h("p", { className: "muted" }, "Only this image is sent to VERITAS AI. Confirm that you have permission to analyse it."),
    go, button("Cancel", () => void cancel()), error);
}

// Screens 40 and 41
async function result(id: string) {
  const run = ++generation;
  setNav(true);
  for (let i = 0; i < 90 && run === generation; i++) {
    let s: Scan;
    try { s = await api<Scan>(`/scans/${encodeURIComponent(id)}`); }
    catch (e) { if (run === generation) show(title("Could not load result"), h("p", { className: "err" }, (e as Error).message), button("Back", () => void home())); return; }
    if (run !== generation) return;
    if (s.status === "COMPLETED") {
      show(title("Quick result"),
        ...(s.isDemo ? [h("p", { className: "card demo" }, "DEMO MODE: this score is synthetic and says nothing about the image.")] : [h("p", { className: "card muted" }, "Research model: not validated. It misses many fakes and can flag genuine images.")]),
        h("div", { className: "card" }, h("span", { className: `score ${s.category}` }, String(s.score)), " / 100  ", badge(s)),
        h("div", { className: "card" }, h("strong", {}, "Key findings"), h("ul", {}, ...(s.findings ?? []).map((f) => h("li", {}, f.title)))),
        h("p", { className: "muted" }, "AI signal only, not proof. Verify the source before acting or sharing."),
        link("Open full report", `/analyses/${s.id}`, true), button("Done", () => void home()));
      return;
    }
    if (s.status === "FAILED" || s.status === "CANCELLED") return show(title("Scan did not finish"), h("p", { className: "err" }, s.error ?? s.status.toLowerCase()), button("Back", () => void home()));
    show(title("Analysing…", s.status === "QUEUED" ? "Waiting in the queue" : "Evaluating signals"), h("progress", { max: 100, value: s.progress ?? 0 }));
    await new Promise((r) => setTimeout(r, 1500));
  }
  if (run === generation) show(title("Still processing"), h("p", { className: "muted" }, "Check History in a moment."), button("Back", () => void home()));
}

// Screen 42
async function history() {
  const run = ++generation;
  show(title("Scan history", "Scans made from this extension"), h("progress", {}));
  try {
    const { scans } = await api<{ scans: Scan[] }>("/scans");
    if (run !== generation) return;
    show(title("Scan history", "Scans made from this extension"), h("div", { className: "card" }, ...(scans.length ? scans.map(row) : [h("p", { className: "muted" }, "No scans yet.")])), link("Open full history", "/history"));
  } catch (e) { show(title("Scan history"), h("p", { className: "err" }, (e as Error).message), button("Back", () => void home())); }
}

// Screen 43
async function settings() {
  generation++;
  const granted = (await chrome.permissions.getAll()).origins ?? [];
  const optional = granted.filter((o) => !o.startsWith(new URL(API).protocol + "//" + new URL(API).hostname));
  show(title("Settings and permissions"),
    h("div", { className: "card" }, h("strong", {}, "Site access"),
      ...(optional.length ? optional.map((o) => h("p", {}, o, " ", button("Remove", async () => { await chrome.permissions.remove({ origins: [o] }); await settings(); }))) : [h("p", { className: "muted" }, "No extra sites have access.")])),
    h("div", { className: "card" }, h("strong", {}, "Scanning and privacy"), h("p", { className: "muted" }, "Scans happen only when you confirm. No browsing history is stored. Files follow your account retention policy.")),
    link("Privacy and data settings", "/settings/privacy"),
    button("Disconnect this extension", async () => {
      await api("/me", { method: "DELETE" }).catch(() => {});
      await chrome.storage.local.remove(["token", "account"]);
      await chrome.storage.session.clear();
      connect("Disconnected.");
    }));
}

const { onboarded } = await chrome.storage.local.get("onboarded");
if (location.hash === "#scan") await selected();
else if (!onboarded) welcome();
else await home();
