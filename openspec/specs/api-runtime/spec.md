# api-runtime Specification

## Purpose

Cross-cutting API behaviour that every endpoint relies on: health reporting,
request correlation, structured logging, a single error response shape and
an explicit CORS policy.

## Requirements

### Requirement: Health endpoint
`GET /api/v1/health` SHALL report liveness and database reachability (NFR-5).
It returns 200 with `{ status: "ok", database: "ok" }` when the database
answers, and 503 with the shared error shape when it does not.

#### Scenario: Healthy service
- **WHEN** a client calls `GET /api/v1/health` and the database is reachable
- **THEN** the response is 200 with body `{ "status": "ok", "database": "ok" }`

#### Scenario: Database unavailable
- **WHEN** a client calls `GET /api/v1/health` and the database cannot be queried
- **THEN** the response is 503 with the shared error shape and `error` `ServiceUnavailable`

### Requirement: Shared error shape
Every error response SHALL have the body `{ statusCode, error, message,
details? }`, produced by one global handler. Errors are never returned with
status 200 (NFR-5, D5).

#### Scenario: Unknown route
- **WHEN** a client calls `GET /api/v1/does-not-exist`
- **THEN** the response is 404 with body containing `statusCode` 404, `error` `NotFound` and a `message`

#### Scenario: Unexpected server error
- **WHEN** an endpoint raises an unhandled exception
- **THEN** the response is 500 with the shared error shape
- **AND** the body contains no stack trace or internal details

### Requirement: Request correlation ID
Every response SHALL carry an `X-Request-Id` header. A valid incoming
`X-Request-Id` is reused; otherwise a new one is generated (NFR-5).

#### Scenario: Client sends an ID
- **WHEN** a request arrives with `X-Request-Id: abc-123`
- **THEN** the response has `X-Request-Id: abc-123`

#### Scenario: Client sends no ID
- **WHEN** a request arrives without `X-Request-Id`
- **THEN** the response has a newly generated, non-empty `X-Request-Id`

### Requirement: Structured request logging
Each request SHALL produce one JSON log line with level, message, requestId,
method, path, status and duration in ms. Request bodies, secrets and
personal data are never logged (NFR-5).

#### Scenario: Request is logged
- **WHEN** a client calls `GET /api/v1/health` with `X-Request-Id: abc-123`
- **THEN** one JSON log line is written containing `requestId` `abc-123`, `method` `GET`, `path` `/api/v1/health`, `status` 200 and a numeric `durationMs`

### Requirement: CORS allowlist
The API SHALL allow cross-origin requests only from origins in a configured
allowlist; wildcard `*` is never used (D5).

#### Scenario: Allowed origin
- **WHEN** a request comes from an origin in the allowlist
- **THEN** the response includes `Access-Control-Allow-Origin` set to that origin

#### Scenario: Disallowed origin
- **WHEN** a request comes from an origin not in the allowlist
- **THEN** the response has no `Access-Control-Allow-Origin` header

### Requirement: Validated configuration at startup
The API SHALL validate its configuration from environment variables at
startup and refuse to start with a clear error when a value is missing or
invalid (D5).

#### Scenario: Invalid configuration
- **WHEN** the API starts with an empty CORS allowlist or an invalid log level
- **THEN** startup fails with an error naming the invalid setting
