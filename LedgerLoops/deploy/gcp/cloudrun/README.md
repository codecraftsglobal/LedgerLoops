# Deploy LedgerLoop to Google Cloud Run

This deploys the frontend and backend as separate public Cloud Run services. PostgreSQL data is stored in Cloud SQL; Cloud Run's local filesystem is ephemeral and must not be used for persistent uploads.

## Prerequisites

- A GCP project with billing enabled, and `gcloud` installed and authenticated.
- A Cloud SQL for PostgreSQL instance and database. Record its connection name (`PROJECT_ID:REGION:INSTANCE`), database name, and database username.
- A runtime service account granted:
  - `roles/cloudsql.client`
  - `roles/secretmanager.secretAccessor`
- Two Secret Manager secrets containing the database user's password and a unique JWT signing secret of at least 64 bytes. The secret names default to `ledgerloops-db-password` and `ledgerloops-jwt-secret`.

Enable the APIs:

```bash
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  sqladmin.googleapis.com \
  secretmanager.googleapis.com \
  --project PROJECT_ID
```

Create secrets without putting their values in shell history:

```bash
read -rsp "Database password: " DB_PASSWORD; echo
printf %s "$DB_PASSWORD" | gcloud secrets create ledgerloops-db-password \
  --data-file=- --replication-policy=automatic --project PROJECT_ID
unset DB_PASSWORD

JWT_VALUE="$(openssl rand -base64 64)"
printf %s "$JWT_VALUE" | gcloud secrets create ledgerloops-jwt-secret \
  --data-file=- --replication-policy=automatic --project PROJECT_ID
unset JWT_VALUE
```

Grant the runtime service account access to those secrets and Cloud SQL. Replace the example account with the service account created for this app:

```bash
PROJECT_ID="your-gcp-project"
RUNTIME_SERVICE_ACCOUNT="ledgerloops-runtime@${PROJECT_ID}.iam.gserviceaccount.com"
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:${RUNTIME_SERVICE_ACCOUNT}" \
  --role=roles/cloudsql.client
gcloud secrets add-iam-policy-binding ledgerloops-db-password \
  --project "$PROJECT_ID" \
  --member="serviceAccount:${RUNTIME_SERVICE_ACCOUNT}" \
  --role=roles/secretmanager.secretAccessor
gcloud secrets add-iam-policy-binding ledgerloops-jwt-secret \
  --project "$PROJECT_ID" \
  --member="serviceAccount:${RUNTIME_SERVICE_ACCOUNT}" \
  --role=roles/secretmanager.secretAccessor
```

## Deploy

From the repository root, set the project, region, Cloud SQL connection name, database, user, and runtime service account, then run the script:

```bash
export PROJECT_ID="your-gcp-project"
export REGION="us-central1"
export CLOUD_SQL_INSTANCE="${PROJECT_ID}:${REGION}:ledgerloops-db"
export DATABASE_NAME="ledgerloops"
export DATABASE_USER="ledgerloops"
export RUNTIME_SERVICE_ACCOUNT="ledgerloops-runtime@${PROJECT_ID}.iam.gserviceaccount.com"

bash deploy/gcp/cloudrun/deploy.sh
```

The script builds from each app's existing Dockerfile, deploys the API before the frontend, attaches Cloud SQL through its Java Socket Factory, injects passwords from Secret Manager, and then restricts API CORS to the deployed frontend URL. Both services allow unauthenticated requests so browsers can use the app; the API still relies on the application's own authentication and authorization.

Optional environment variables:

- `BACKEND_SERVICE`, `FRONTEND_SERVICE`: Cloud Run service names.
- `DB_PASSWORD_SECRET`, `JWT_SECRET`: Secret Manager secret names.
- `RELEASE`: frontend release label (defaults to `latest`).
- `SIMPLE_SERVICES_HOST`, `SIMPLE_SERVICES_GET_SUBSCRIPTION_KEY`: optional external subscription service configuration.

## Production considerations

- The app writes uploaded files to local paths. Cloud Run instances are disposable, so configure durable object storage (for example, Cloud Storage) before relying on file uploads in production.
- Set up backups and appropriate maintenance for Cloud SQL. Do not use the development H2 fallback for production.
- Custom domains and HTTPS can be configured through Cloud Run after both services deploy. If the frontend domain changes, update the API's `CORS_ALLOWED_ORIGINS` to that exact origin.
