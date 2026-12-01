# EventHive API

EventHive is a modular backend for community events and ticket reservations. It supports attendee and organizer accounts, event management, seat availability, and booking cancellation.

## Project links

- **Live API URL:** TODO 
- **Interview video:** TODO

## Technology

- Node.js 22.x or 24.x
- TypeScript with strict mode
- Express 5
- PostgreSQL with `pg`
- Zod request validation
- bcrypt password hashing
- JWT authentication

## Run locally

### Requirements

- Node.js 22.x or 24.x
- A PostgreSQL database

### Install and configure

```powershell
npm install
Copy-Item .env.example .env
```

Set the values in `.env`:

```env
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=1d
```

Keep `.env` private and do not commit credentials. The server initializes the application tables and indexes when it starts. An optional [`schema.sql`](./schema.sql) is also included for manual database setup.

### Start and check

```powershell
npm run dev
```

The local API base URL is `http://localhost:5000/api/v1`. The root health endpoint is `GET http://localhost:5000/`.

Other project commands:

```powershell
npm run typecheck
npm run build
npm start
```

`npm start` runs the compiled application from `dist/`; run `npm run build` first.

## Authentication and roles

Signup and login are public. Protected endpoints require a JWT in the `Authorization` header:

```http
Authorization: Bearer <JWT_TOKEN>
```

The API also accepts the token without the `Bearer` prefix. The JWT contains the user's `id` and `role`.

- **Attendee:** browse events, book tickets, view their own bookings, and cancel their own bookings.
- **Organizer:** attendee permissions, except they cannot book their own events; they can create, update, and delete their own events.

## API

All request and response bodies use JSON.

Base URL: `/api/v1`

| # | Method | Endpoint | Access |
|---:|:---:|---|---|
| 1 | POST | `/auth/signup` | Public |
| 2 | POST | `/auth/login` | Public |
| 3 | POST | `/events` | Organizer |
| 4 | GET | `/events?search=` | Public |
| 5 | GET | `/events/:id` | Public |
| 6 | PATCH | `/events/:id` | Event owner (organizer) |
| 7 | DELETE | `/events/:id` | Event owner (organizer) |
| 8 | POST | `/bookings` | Attendee / organizer |
| 9 | GET | `/bookings` | Any authenticated user |
| 10 | PATCH | `/bookings/:id/cancel` | Booking owner (attendee / organizer) |

### Common response format

Successful requests use:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Validation errors use `400 Bad Request` and may include field details:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

Business-rule errors use the same error envelope with a descriptive message. Unexpected errors return `500` without exposing SQL details.

### Authentication

#### Register

`POST /auth/signup` — public; returns `201 Created`.

`role` is optional and defaults to `attendee`. Allowed roles are `attendee` and `organizer`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@example.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

The response contains the new user's `id`, `name`, `email`, `role`, `created_at`, and `updated_at`. The password is never returned.

Errors: `400` invalid input; `409` email already registered.

#### Log in

`POST /auth/login` — public; returns `200 OK`.

```json
{
  "email": "sarah@example.com",
  "password": "securePassword123"
}
```

The response contains a JWT and a user object with `id`, `name`, `email`, and `role`.

Errors: `400` invalid input; `401` invalid email or password.

### Events

#### Create an event

`POST /events` — organizer only; returns `201 Created`.

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "A workshop on modular TypeScript design.",
  "category": "tech",
  "date": "2027-01-15T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500
}
```

The API sets `organizer_id` from the authenticated user and initializes `available_seats` to `total_seats`.

Success data includes `id`, all submitted event fields, `available_seats`, `price` (returned as a decimal string), `organizer_id`, `created_at`, and `updated_at`.

Errors: `400` invalid input; `401` missing or invalid token; `403` caller is not an organizer.

#### List and search events

`GET /events` — public; returns `200 OK`.

Optional `search` performs a case-insensitive partial match against the event title and description:

```http
GET /events?search=typescript
```

The response data is an array of events, newest first. No matches return an empty array.

Each event includes `id`, `title`, `description`, `category`, `date`, `location`, `total_seats`, `available_seats`, `price`, `organizer_id`, `created_at`, and `updated_at`.

#### Get one event

`GET /events/:id` — public; returns `200 OK`.

The event response includes its organizer's `id`, `name`, and `email`.

The event fields are the same as in the list response, with an additional `organizer` object.

Errors: `400` invalid ID; `404` event not found.

#### Update an event

`PATCH /events/:id` — the event's organizer; returns `200 OK`.

Send at least one of these fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, or `price`.

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Only provided fields change. If `total_seats` changes, the API subtracts confirmed tickets sold to calculate `available_seats`; a total below tickets already sold is rejected. Changing the price affects future bookings, not existing booking totals.

Success data is the updated event object, with the same fields as the create response.

Errors: `400` invalid or empty body, or total seats below tickets sold; `401` missing or invalid token; `403` not the owner; `404` event not found.

#### Delete an event

`DELETE /events/:id` — the event's organizer; returns `200 OK` with `"data": null`.

An event with confirmed bookings cannot be deleted. Cancelled bookings are removed with their event.

Errors: `400` confirmed bookings prevent deletion; `401` missing or invalid token; `403` not the owner; `404` event not found.

### Bookings

#### Book tickets

`POST /bookings` — attendee or organizer; returns `201 Created`.

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

The API checks that the event exists, has not started, and has enough available seats. Organizers cannot book their own events. The total price is calculated from the event's current price, and the booking starts as `confirmed`.

Success data includes `id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, `created_at`, and `updated_at`.

Errors: `400` invalid input, event has started, or insufficient seats; `401` missing or invalid token; `403` organizer booking own event; `404` event not found.

#### Get my bookings

`GET /bookings` — any authenticated user; returns `200 OK`.

The response contains only the caller's bookings, newest first. Each booking includes a nested event with `id`, `title`, `date`, and `location`. No bookings return an empty array.

Each booking also includes `id`, `tickets_booked`, `total_price`, `status`, and `created_at`.

Errors: `401` missing or invalid token.

#### Cancel a booking

`PATCH /bookings/:id/cancel` — the booking's owner; returns `200 OK`.

Cancellation changes the status to `cancelled` and restores the booked tickets to the event's available seats.

Success data is the updated booking object, including `id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status`, `created_at`, and `updated_at`.

Errors: `400` invalid ID or event has started; `401` missing or invalid token; `403` booking belongs to another user; `404` booking not found; `409` booking already cancelled.

## Interview video

Answer any two interview questions from the assignment. Speak naturally and use examples you understand from this project; do not read a prepared script verbatim. Practice notes are in [`interview_speech_drafts.md`](./interview_speech_drafts.md).

**Public video URL:** TODO — replace this with the Google Drive or unlisted YouTube link before submission.
