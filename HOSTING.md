# Hosting

The app needs PostgreSQL, a worker process and, for the detection models, about 3 GB of free memory.
Free-tier terms change often; the notes below were checked on 23 December 2026. Confirm them before relying on them.

## Option A: viva or demo day, from your own laptop (free, no account)
Run the app as usual, then expose it with a temporary Cloudflare tunnel. You get an `https://….trycloudflare.com`
address that works on a phone, camera included, for as long as the command runs.

```powershell
winget install Cloudflare.cloudflared
```
```powershell
cloudflared tunnel --url http://localhost:3000
```

Put that address in `APP_URL` in `web/.env` and restart the web app and worker, or sign-in is refused.
**Anyone with the address can reach your laptop's app.** Before opening it: change the three seeded
account passwords, set `REQUIRE_STAFF_MFA="true"`, and close the tunnel when you finish.

## GitHub Codespaces: free hours, no card
A temporary server that runs the real models. It is not 24×7 hosting.

1. On the repository page choose **Code**, **Codespaces**, **Create codespace on main**.
2. Wait. The first start builds the app and downloads about 1.5 GB of models.
3. The terminal prints the address. Open it, or send it to a friend.
4. To create your administrator: `docker compose run --rm web npm run admin:create -- you@example.com "Your Name"`

The link works while the codespace is running. It stops after a period without your activity (set up to 240
minutes under GitHub Settings, Codespaces) and visitors do not keep it awake. Stop it yourself when done, to
save the monthly quota. Anyone with a public link can sign up and upload, so make it private afterwards.

## Option B: a free cloud server that stays online
[Oracle Cloud Always Free](https://www.oracle.com/cloud/free/) offers ARM servers; sources in 2026 report
2 CPUs and 12 GB of memory, enough for the whole stack. It asks for a card to verify identity, and a region
may have no free capacity. This route has not been tried with this project, including on ARM.

A free host name can come from [DuckDNS](https://www.duckdns.org). Point it at the server, open ports 80 and 443, then:

```bash
git clone https://github.com/Vedant-spec/Veritas-AI.git && cd Veritas-AI
cat > .env <<SETTINGS
DOMAIN=yourname.duckdns.org
APP_URL=https://yourname.duckdns.org
POSTGRES_PASSWORD=$(openssl rand -hex 16)
DATA_ENCRYPTION_KEY=$(openssl rand -base64 32)
AI_SERVICE_TOKEN=$(openssl rand -hex 32)
MODEL_MODE=research
SMTP_USER=
SMTP_PASS=
SETTINGS
chmod 600 .env
docker compose run --rm --no-deps --user root -v "$PWD/ai-service/models:/app/models" ai python -m app.fetch_models
docker compose -f docker-compose.yml -f docker-compose.https.yml up -d --build
docker compose run --rm web npm run admin:create -- you@example.com "Your Name"
```

Keep `DATA_ENCRYPTION_KEY` somewhere safe: without it the stored files cannot be read.

## Not suitable
Hugging Face now requires a paid plan for Docker Spaces
([documentation](https://huggingface.co/docs/hub/en/spaces-overview)).

## Before real people use it
This system handles face images. It has had no security audit or legal review.
