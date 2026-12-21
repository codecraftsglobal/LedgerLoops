#!/usr/bin/env bash
set -euo pipefail

required_vars=(
  PROJECT_ID
  REGION
  CLOUD_SQL_INSTANCE
  DATABASE_NAME
  DATABASE_USER
  RUNTIME_SERVICE_ACCOUNT
)

for name in "${required_vars[@]}"; do
  if [[ -z "${!name:-}" ]]; then
    echo "Missing required environment variable: ${name}" >&2
    exit 1
  fi
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/../../.." && pwd)"
BACKEND_SERVICE="${BACKEND_SERVICE:-ledgerloops-api}"
FRONTEND_SERVICE="${FRONTEND_SERVICE:-ledgerloops-web}"
DB_PASSWORD_SECRET="${DB_PASSWORD_SECRET:-ledgerloops-db-password}"
JWT_SECRET="${JWT_SECRET:-ledgerloops-jwt-secret}"

if ! command -v gcloud >/dev/null 2>&1; then
  echo "gcloud CLI is required. Install it and authenticate before deploying." >&2
  exit 1
fi

JDBC_URL="jdbc:postgresql:///${DATABASE_NAME}?cloudSqlInstance=${CLOUD_SQL_INSTANCE}&socketFactory=com.google.cloud.sql.postgres.SocketFactory&sslmode=disable"

gcloud run deploy "${BACKEND_SERVICE}" \
  --project "${PROJECT_ID}" \
  --region "${REGION}" \
  --source "${REPO_ROOT}/apps/backend" \
  --allow-unauthenticated \
  --port 8080 \
  --memory 1Gi \
  --service-account "${RUNTIME_SERVICE_ACCOUNT}" \
  --add-cloudsql-instances "${CLOUD_SQL_INSTANCE}" \
  --set-env-vars "SIMPLEACCOUNTS_DB_HOST=cloudsql,SIMPLEACCOUNTS_DB_PORT=5432,SIMPLEACCOUNTS_DB=${DATABASE_NAME},SIMPLEACCOUNTS_DB_USER=${DATABASE_USER},SIMPLEACCOUNTS_DB_SSL=false,SIMPLEACCOUNTS_DB_SSLMODE=disable,SIMPLEACCOUNTS_DB_SSLROOTCERT=,SPRING_DATASOURCE_URL=${JDBC_URL},CORS_ALLOWED_ORIGINS=https://invalid.example" \
  --set-secrets "SIMPLEACCOUNTS_DB_PASSWORD=${DB_PASSWORD_SECRET}:latest,JWT_SECRET=${JWT_SECRET}:latest"

BACKEND_URL="$(gcloud run services describe "${BACKEND_SERVICE}" \
  --project "${PROJECT_ID}" \
  --region "${REGION}" \
  --format='value(status.url)')"

if [[ -z "${BACKEND_URL}" ]]; then
  echo "Could not determine the deployed backend URL." >&2
  exit 1
fi

gcloud run deploy "${FRONTEND_SERVICE}" \
  --project "${PROJECT_ID}" \
  --region "${REGION}" \
  --source "${REPO_ROOT}/apps/frontend" \
  --allow-unauthenticated \
  --port 80 \
  --set-env-vars "SIMPLEACCOUNTS_HOST=${BACKEND_URL},SIMPLEACCOUNTS_RELEASE=${RELEASE:-latest},SIMPLE_SERVICES_HOST=${SIMPLE_SERVICES_HOST:-},SIMPLE_SERVICES_GET_SUBSCRIPTION_KEY=${SIMPLE_SERVICES_GET_SUBSCRIPTION_KEY:-}"

FRONTEND_URL="$(gcloud run services describe "${FRONTEND_SERVICE}" \
  --project "${PROJECT_ID}" \
  --region "${REGION}" \
  --format='value(status.url)')"

if [[ -z "${FRONTEND_URL}" ]]; then
  echo "Could not determine the deployed frontend URL." >&2
  exit 1
fi

gcloud run services update "${BACKEND_SERVICE}" \
  --project "${PROJECT_ID}" \
  --region "${REGION}" \
  --update-env-vars "CORS_ALLOWED_ORIGINS=${FRONTEND_URL},SIMPLEACCOUNTS_HOST=${BACKEND_URL}"

printf 'Frontend: %s\nBackend:  %s\n' "${FRONTEND_URL}" "${BACKEND_URL}"
