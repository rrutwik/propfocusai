# PropFocus BE Assessment

## Overview
This is a scalable ingestion pipeline for large real-estate inventory CSV files using Node.js, TypeScript, PostgreSQL, and Redis.

## Prerequisites
- Node.js (v18+)
- Docker & Docker Compose (for DB and Redis)

## Setup

1.  **Install Dependencies**
    ```bash
    npm install
    ```

2.  **Environment Configuration**
    Copy `.env.example` to `.env`:
    ```bash
    cp .env.example .env
    ```

3.  **Start Infrastructure**
    Start PostgreSQL and Redis:
    ```bash
    docker-compose up -d
    ```

4.  **Database Migration**
    Apply Prisma migrations:
    ```bash
    npx prisma migrate dev --name init
    ```

5.  **Build**
    ```bash
    npx tsc
    ```

6.  **Run Server**
    ```bash
    node dist/server.js
    ```
    Or for development:
    ```bash
    npx nodemon src/server.ts
    ```

## API Endpoints

### Upload CSV
- **URL**: `POST /projects/import`
- **Body**: `form-data` with `file` field (CSV).
- **Response**:
    ```json
    {
        "import_id": "uuid",
        "status": "PENDING"
    }
    ```

### Check Status
- **URL**: `GET /projects/import/:id/status`
- **Response**:
    ```json
    {
        "import_id": "uuid",
        "status": "COMPLETED",
        "created_at": "...",
        "updated_at": "..."
    }
    ```

## Architecture
- **Express.js**: API Server.
- **BullMQ**: Job queue for asynchronous processing.
- **Prisma**: ORM for PostgreSQL.
- **CSV Parser**: Streaming parser to handle large files efficiently.
- **Worker**: Dedicated worker to process jobs from the queue.

## Notes
- The worker uses `for await` loop to process CSV rows sequentially (or in small batches) to avoid memory issues with large files.
- `upsert` is used to handle idempotent updates for Projects, Towers, and Units.
