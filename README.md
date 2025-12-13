# Alvoryn

## Events SaaS Backend

### Backend Project Structure & Architecture
#### Project Structure Overview

The project is structured using a **Modular Architecture**, where features are grouped into self-contained "modules" (e.g., `auth`, `users`, `events`). This makes the codebase scalable and easier to maintain.

```
backend/
├── src/
│   ├── config/           # Configuration files (Environment variables, Logger)
│   ├── infrastructure/   # External services (Database, Redis, Queues)
│   ├── middlewares/      # Express middlewares (Auth, Error handling, Validation)
│   ├── modules/          # Feature-based modules (The core application logic)
│   ├── utils/            # Shared utility functions and classes
│   ├── app.ts            # Express application setup 
│   └── index.ts          # Application entry point (Server startup)
├── .env                  # Environment keys (DB credentials, API keys)
└── package.json          # Dependencies and scripts setup
```

#### Modules Overview

The `modules` directory contains the core application logic, grouped into feature-based modules. Each module has its own subdirectory, containing:

- `controllers/`: Route handlers for API endpoints
- `entities/`: Database entities (TypeORM models)
- `repositories/`: Data access layer (TypeORM repositories) #if required
- `services/`: Business logic (Application services)
- `routes/`: API routes (Express routers)

#### Infrastructure Overview

The `infrastructure` directory contains external services and utilities used by the application. It includes:

- `database/`: Database configuration and entities
- `redis/`: Redis configuration and utilities
- `queues/`: Message queue configuration and utilities

#### Middlewares Overview

The `middlewares` directory contains middleware functions used by the application. It includes:

- `auth/`: Authentication middleware
- `error/`: Error handling middleware
- `validation/`: Request validation middleware

#### Utils Overview

The `utils` directory contains utility functions and classes used by the application. It includes:

- `logger/`: Logger utilities
- `constants/`: Application constants
- `helpers/`: Helper functions

#### App.ts Overview

The `app.ts` file is the main entry point of the application. It sets up the Express server and includes:

- `app.ts`: Express application setup
- `index.ts`: Application entry point (Server startup)

* * *


## API Documentation

This document provides comprehensive API documentation for the Events SaaS backend

### Base URL

- **Node.js Backend**: `http://localhost:4000/api`

* * *

## Authentication Endpoints

| Endpoint | Method | Description |
| --- | --- | --- |
| `/auth/login` | POST | User login |
| `/auth/logout` | POST | User logout |
| `/auth/register` | POST | Account registration |
| `/auth/refresh` | POST | Refresh JWT token |
| `/auth/forgot-password` | POST | Send password reset email |
| `/auth/reset-password/{token}` | POST | Reset password with token |
| `/auth/validate-reset-token/{token}` | GET | Validate reset token |
| `/auth/invitation/{token}` | GET | Get invitation details |
| `/auth/invitation/{token}` | POST | Accept invitation |

* * *

## User Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/users/me` | GET | Get current user profile |
| `/users/me` | PUT | Update current user profile |
| `/users` | GET | Get all users (admin) |
| `/users` | POST | Create new user |
| `/users/{id}` | GET | Get user by ID |
| `/users/{id}` | PUT | Update user |
| `/users/{id}/email-change/{token}` | POST | Confirm email change |
| `/users/{id}/invitation` | POST | Resend invitation |
| `/users/{id}/invitation` | DELETE | Delete invitation |
| `/users/{id}/confirm-email/{token}` | POST | Confirm email address |
| `/users/{id}/resend-email-confirmation` | POST | Resend email confirmation |

* * *

## Account Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/accounts/{id?}` | GET | Get account details |
| `/accounts/{id}` | PUT | Update account |
| `/accounts/{id}/stripe/connect` | POST | Create Stripe Connect account |
| `/accounts/{id}/stripe/connect_accounts` | GET | Get Stripe Connect accounts |

* * *

## Organizer Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/organizers` | GET | Get organizers |
| `/organizers` | POST | Create organizer |
| `/organizers/{id}` | GET | Get organizer details |
| `/organizers/{id}` | POST | Update organizer (with file upload) |
| `/organizers/{id}/status` | PUT | Update organizer status |
| `/organizers/{id}/events` | GET | Get organizer events |
| `/organizers/{id}/stats` | GET | Get organizer statistics |
| `/organizers/{id}/orders` | GET | Get organizer orders |
| `/organizers/{id}/settings` | GET | Get organizer settings |
| `/organizers/{id}/settings` | PATCH | Update organizer settings |
| `/organizers/{id}/reports/{type}` | GET | Get organizer reports |

* * *

## Event Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events` | GET | Get all events |
| `/events` | POST | Create new event |
| `/events/{id}` | GET | Get event details |
| `/events/{id}` | PUT | Update event |
| `/events/{id}/status` | PUT | Update event status |
| `/events/{id}/duplicate` | POST | Duplicate event |
| `/events/{id}/stats` | GET | Get event statistics |
| `/events/{id}/settings` | GET | Get event settings |
| `/events/{id}/settings` | PUT | Update event settings |
| `/events/{id}/settings` | PATCH | Partial update event settings |

* * *

## Product Category Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/product-categories` | GET | Get product categories |
| `/events/{eventId}/product-categories` | POST | Create product category |
| `/events/{eventId}/product-categories/{id}` | GET | Get product category |
| `/events/{eventId}/product-categories/{id}` | PUT | Update product category |
| `/events/{eventId}/product-categories/{id}` | DELETE | Delete product category |

* * *

## Product/Ticket Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/products` | GET | Get event products |
| `/events/{eventId}/products` | POST | Create product |
| `/events/{eventId}/products/sort` | POST | Sort products |
| `/events/{eventId}/products/{id}` | GET | Get product details |
| `/events/{eventId}/products/{id}` | PUT | Update product |
| `/events/{eventId}/products/{id}` | DELETE | Delete product |

* * *

## Order Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/orders` | GET | Get event orders |
| `/events/{eventId}/orders/{id}` | GET | Get order details |
| `/events/{eventId}/orders/{id}` | PUT | Update order |
| `/events/{eventId}/orders/{id}/message` | POST | Send message to order |
| `/events/{eventId}/orders/{id}/refund` | POST | Refund order (Stripe integration) |
| `/events/{eventId}/orders/{id}/resend_confirmation` | POST | Resend order confirmation |
| `/events/{eventId}/orders/{id}/cancel` | POST | Cancel order |
| `/events/{eventId}/orders/{id}/mark-as-paid` | POST | Mark order as paid |
| `/events/{eventId}/orders/export` | POST | Export orders |
| `/events/{eventId}/orders/{id}/invoice` | GET | Download order invoice |

* * *

## Attendee Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/attendees` | GET | Get event attendees |
| `/events/{eventId}/attendees` | POST | Create attendee |
| `/events/{eventId}/attendees/{id}` | GET | Get attendee details |
| `/events/{eventId}/attendees/{id}` | PUT | Update attendee |
| `/events/{eventId}/attendees/{id}` | PATCH | Partial update attendee |
| `/events/{eventId}/attendees/export` | POST | Export attendees |
| `/events/{eventId}/attendees/{id}/resend-ticket` | POST | Resend attendee ticket |
| `/events/{eventId}/attendees/{id}/check_in` | POST | Check in attendee |

* * *

## Question Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/questions` | GET | Get event questions |
| `/events/{eventId}/questions` | POST | Create question |
| `/events/{eventId}/questions/sort` | POST | Sort questions |
| `/events/{eventId}/questions/{id}` | GET | Get question details |
| `/events/{eventId}/questions/{id}` | PUT | Update question |
| `/events/{eventId}/questions/{id}` | DELETE | Delete question |
| `/events/{eventId}/questions/{qId}/answers/{aId}` | PUT | Update question answer |
| `/events/{eventId}/questions/answers/export` | GET/POST | Export question answers |

* * *

## Promo Code Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/promo-codes` | GET | Get promo codes |
| `/events/{eventId}/promo-codes` | POST | Create promo code |
| `/events/{eventId}/promo-codes/{id}` | GET | Get promo code details |
| `/events/{eventId}/promo-codes/{id}` | PUT | Update promo code |
| `/events/{eventId}/promo-codes/{id}` | DELETE | Delete promo code |

* * *

## Affiliate Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/affiliates` | GET | Get affiliates |
| `/events/{eventId}/affiliates` | POST | Create affiliate |
| `/events/{eventId}/affiliates/{id}` | GET | Get affiliate details |
| `/events/{eventId}/affiliates/{id}` | PUT | Update affiliate |
| `/events/{eventId}/affiliates/{id}` | DELETE | Delete affiliate |
| `/events/{eventId}/affiliates/export` | POST | Export affiliates |

* * *

## Message Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/messages` | GET | Get event messages |
| `/events/{eventId}/messages` | POST | Send message |

* * *

## Tax & Fee Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/taxes/` | POST | Create tax |
| `/taxes/{id}` | GET | Get tax details |
| `/taxes/{id}` | PUT | Update tax |
| `/taxes/{id}` | DELETE | Delete tax |
| `/taxes/event/{eventId}` | GET | Get taxes by event |
| `/fees/` | POST | Create fee |
| `/fees/{id}` | GET | Get fee details |
| `/fees/{id}` | PUT | Update fee |
| `/fees/{id}` | DELETE | Delete fee |
| `/fees/event/{eventId}` | GET | Get fees by event |
| `/calculate/order` | POST | Calculate order total |
| `/calculate/preview` | POST | Preview calculation |

* * *

## Email Template Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/email-templates/` | POST | Create email template |
| `/email-templates/{id}` | GET | Get template details |
| `/email-templates/{id}` | PUT | Update template |
| `/email-templates/{id}` | DELETE | Delete template |
| `/email-templates/event/{eventId}` | GET | Get templates by event |
| `/email-templates/{id}/preview` | POST | Preview template |
| `/email-templates/{id}/send` | POST | Send email |
| `/email-templates/{id}/bulk-send` | POST | Bulk send emails |
| `/email-templates/{id}/duplicate` | POST | Duplicate template |
| `/email-templates/logs/event/{eventId}` | GET | Get email logs |
| `/email-templates/logs/{logId}/retry` | POST | Retry failed email |
| `/email-templates/stats/event/{eventId}` | GET | Get email statistics |

## Image Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/images` | POST | Upload image |
| `/images/{id}` | DELETE | Delete image |
| `/events/{eventId}/images` | GET | Get event images |
| `/events/{eventId}/images` | POST | Upload event image |
| `/events/{eventId}/images/{id}` | DELETE | Delete event image |

* * *

## Reports Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/reports/` | GET | Get reports |
| `/reports/` | POST | Generate report |
| `/reports/{id}` | GET | Get report details |
| `/reports/{id}` | DELETE | Delete report |
| `/reports/{id}/download` | GET | Download report |
| `/events/{eventId}/reports/{type}` | GET | Get event report |
| `/organizers/{organizerId}/reports/{type}` | GET | Get organizer report |

* * *

## Webhook Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/webhooks/` | POST | Create webhook |
| `/webhooks/{id}` | GET | Get webhook details |
| `/webhooks/{id}` | PUT | Update webhook |
| `/webhooks/{id}` | DELETE | Delete webhook |
| `/webhooks/event/{eventId}` | GET | Get event webhooks |
| `/webhooks/{id}/logs` | GET | Get webhook logs |
| `/webhooks/{id}/test` | POST | Test webhook |

* * *

## Admin Panel

| Endpoint | Method | Description |
| --- | --- | --- |
| `/admin/stats` | GET | Get admin statistics |
| `/admin/dashboard` | GET | Get dashboard data |
| `/admin/settings` | GET | Get system settings |
| `/admin/settings` | POST | Create/update setting |
| `/admin/settings/{key}` | DELETE | Delete setting |
| `/admin/users` | GET | Get users with stats |
| `/admin/users/{id}/suspend` | POST | Suspend user |
| `/admin/users/{id}/activate` | POST | Activate user |
| `/admin/users/bulk-update` | POST | Bulk update users |
| `/admin/roles` | GET | Get all roles |
| `/admin/roles` | POST | Create role |
| `/admin/roles/{id}` | PUT | Update role |
| `/admin/roles/{id}` | DELETE | Delete role |
| `/admin/users/{id}/assign-role` | POST | Assign role to user |
| `/admin/export` | POST | Export admin data |

* * *

## Public API Endpoints

| Endpoint | Method | Description |
| --- | --- | --- |
| `/public/events/{id}` | GET | Get public event details |
| `/public/organizers/{id}` | GET | Get public organizer |
| `/public/organizers/{id}/events` | GET | Get organizer events (public) |
| `/public/organizers/{id}/contact` | POST | Contact organizer |
| `/public/events/{eventId}/order` | POST | Create public order |
| `/public/events/{eventId}/order/{orderId}` | GET | Get public order |
| `/public/events/{eventId}/order/{orderId}` | PUT | Complete public order |
| `/public/events/{eventId}/attendees/{id}` | GET | Get public attendee |
| `/public/events/{eventId}/questions` | GET | Get public questions |
| `/public/events/{eventId}/promo-codes/{code}` | GET | Get public promo code |
| `/public/color-themes` | GET | Get color themes |

* * *

## Payment Integration (Stripe)



* * *

## Check-in Lists Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/check-in-lists` | GET | Get check-in lists |
| `/events/{eventId}/check-in-lists` | POST | Create check-in list |
| `/events/{eventId}/check-in-lists/{id}` | GET | Get check-in list |
| `/events/{eventId}/check-in-lists/{id}` | PUT | Update check-in list |
| `/events/{eventId}/check-in-lists/{id}` | DELETE | Delete check-in list |
| `/check-ins` | POST | Check in attendee |
| `/check-in-lists/{listId}/check-ins` | GET | Get check-ins for list |
| `/check-ins/{id}` | DELETE | Undo check-in |
| `/events/{eventId}/check-in-stats` | GET | Get check-in statistics |

* * *

## Capacity Assignments Management

| Endpoint | Method | Description |
| --- | --- | --- |
| `/events/{eventId}/capacity-assignments` | GET | Get capacity assignments |
| `/events/{eventId}/capacity-assignments` | POST | Create capacity assignment |
| `/events/{eventId}/capacity-assignments/{id}` | GET | Get capacity assignment |
| `/events/{eventId}/capacity-assignments/{id}` | PUT | Update capacity assignment |
| `/events/{eventId}/capacity-assignments/{id}` | DELETE | Delete capacity assignment |
| `/capacity-assignments/assign-product` | POST | Assign product to capacity |
| `/products/{id}/capacity-assignment` | DELETE | Remove product from capacity |
| `/events/{eventId}/capacity-stats` | GET | Get capacity statistics |
| `/capacity-assignments/{id}/availability` | GET | Check capacity availability |

* * *