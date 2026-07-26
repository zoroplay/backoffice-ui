#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="${ROOT_DIR}/.env"

APP_PORT="${APP_PORT:-8089}"
COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-backoffice-ui}"
APP_IMAGE_NAME="${APP_IMAGE_NAME:-backoffice-ui:staging}"

if [[ -f "${ENV_FILE}" ]]; then
  echo "Loading environment from ${ENV_FILE}"
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
else
  echo "No .env file found. Using staging defaults from docker-compose.yml"
fi

command -v docker >/dev/null 2>&1 || {
  echo "docker is required but not installed."
  exit 1
}

docker compose version >/dev/null 2>&1 || {
  echo "docker compose is required but not available."
  exit 1
}

cd "${ROOT_DIR}"

echo "Ensuring docker network exists..."
docker network create sbenet >/dev/null 2>&1 || true

echo "Stopping existing compose stack..."
docker compose down --remove-orphans || true

echo "Clearing any container bound to host port ${APP_PORT}..."
docker ps -q --filter "publish=${APP_PORT}" | xargs -r docker stop | xargs -r docker rm || true

echo "Building ${APP_IMAGE_NAME}..."
docker compose build --pull

echo "Starting ${COMPOSE_PROJECT_NAME}..."
docker compose up -d --remove-orphans

echo "Waiting for startup..."
sleep 10

echo "Recent logs:"
docker compose logs --tail=50

echo "Running containers:"
docker ps --filter "name=${COMPOSE_PROJECT_NAME}" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

echo "Deployment completed. App should be reachable on http://localhost:${APP_PORT}"
