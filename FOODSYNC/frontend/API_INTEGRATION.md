# API Integration Contract — Intelligent Food Resource Management System (IFRMS)

This specification defines the REST API contracts expected by the frontend when `VITE_APP_MODE=api`.

## Base Configuration

- **Base URL**: Configured via `VITE_API_URL` (e.g. `https://api.example.org/api/v1`)
- **Authentication**: `Authorization: Bearer <jwt_token>` attached automatically by `src/services/api/apiClient.js`
- **Content-Type**: `application/json` (except `POST /uploads` which uses `multipart/form-data`)

## Standard JSON Response Envelopes

### Success Response
```json
{
  "success": true,
  "data": {},
  "message": "Operation completed successfully"
}
```

### Error Response
```json
{
  "success": false,
  "message": "Human-readable error description",
  "errors": [
    { "field": "quantity", "message": "Quantity exceeds available verified inventory" }
  ]
}
```

---

## Endpoints by Module

### 1. Authentication
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `POST` | `/auth/login` | Public | `{ email, password }` | `{ user, token }` |
| `POST` | `/auth/register` | Public | `{ name, email, organisationName, role, password }` | `{ user, token }` |
| `POST` | `/auth/forgot-password` | Public | `{ email }` | `{ sent: true }` |
| `POST` | `/auth/reset-password` | Public | `{ token, password }` | `{ updated: true }` |

### 2. Events
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `GET` | `/events` | Bearer | Query params optional | `Event[]` |
| `GET` | `/events/:id` | Bearer | — | `Event` |
| `POST` | `/events` | Bearer | `{ name, type, date, location, expectedAttendance, servingStyle, status, description, notes, menu }` | `Event` |
| `PUT` | `/events/:id` | Bearer | Partial/Full `Event` | `Event` |
| `DELETE` | `/events/:id` | Bearer | — | `{ id }` |

### 3. Predictive Food Preparation Engine
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `POST` | `/preparation/forecast` | Bearer | `{ eventId, eventType, expectedAttendees, servingStyle, menuItems, bufferPercent, constraintsNote }` | `{ recommendedKg, minEstimateKg, maxEstimateKg, recommendedPortions, uncertaintyBandPercent, dataAdequacy, methodology, ingredientPlan, estimatedProcurementCost }` |
| `GET` | `/preparation/evaluations` | Bearer | — | `ForecastEvaluation[]` |
| `POST` | `/preparation/feedback` | Bearer | `{ eventId, actualPreparedKg, actualConsumedKg, actualLeftoversKg, actualAttendance, feedback, notes }` | `ForecastEvaluation` |

### 4. Ingredients
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `GET` | `/ingredients` | Bearer | — | `Ingredient[]` |
| `POST` | `/ingredients` | Bearer | `{ name, category, unit, pricePerUnit, inventoryQty, storageInfo, supplier }` | `Ingredient` |
| `PUT` | `/ingredients/:id` | Bearer | Updated `Ingredient` | `Ingredient` |
| `DELETE` | `/ingredients/:id` | Bearer | — | `{ id }` |

### 5. Surplus Management
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `GET` | `/surplus` | Bearer | — | `SurplusReport[]` |
| `POST` | `/surplus` | Bearer | `{ eventId, foodItem, quantity, unit, preparedAt, availabilityDeadline, storageConditions, foodCategory, dietaryClassification, declaredAllergens, packagingInfo, handlingInfo, description, attachments }` | `SurplusReport` |
| `PUT` | `/surplus/:id` | Bearer | Partial `SurplusReport` | `SurplusReport` |

### 6. Recipient Demand
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `GET` | `/demand` | Bearer | — | `RecipientDemand[]` |
| `POST` | `/demand` | Bearer | `{ foodCategory, preferredItems, requiredQuantity, unit, urgency, deadline, dietaryRestrictions, allergenRestrictions, recipientCapacityKg, collectionAvailability, notes }` | `RecipientDemand` |
| `PUT` | `/demand/:id` | Bearer | Partial `RecipientDemand` | `RecipientDemand` |

### 7. Human Food Verification
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `GET` | `/verification/pending` | Bearer (`VERIFIER`, `ADMIN`) | — | `{ pending: SurplusReport[], completed: SurplusReport[] }` |
| `POST` | `/verification/:id/decision` | Bearer (`VERIFIER`, `ADMIN`) | `{ decision: "APPROVE" | "REJECT" | "REQUEST_INFO", notes, rejectionReason, checklist }` | `SurplusReport` |

### 8. Intelligent Redistribution / Allocation
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `GET` | `/allocations` | Bearer | — | `Allocation[]` |
| `GET` | `/allocations/recommendations` | Bearer | — | `AllocationRecommendation[]` |
| `POST` | `/allocations` | Bearer | `{ surplusId, demandId, quantityKg }` | `Allocation` (backend enforces all 8 hard constraints) |
| `PATCH` | `/allocations/:id/status` | Bearer | `{ status }` or `{ recipientOfferStatus }` | `Allocation` |

### 9. Collection Tracking & Distribution Confirmation
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `GET` | `/collections` | Bearer | — | `Collection[]` |
| `PATCH` | `/collections/:id/status` | Bearer | `{ status, note, failureReason }` | `Collection` |
| `GET` | `/distributions` | Bearer | — | `Distribution[]` |
| `POST` | `/distributions/:id/confirm` | Bearer | `{ receivedKg, distributedKg, distributionDate, status, notes }` | `Distribution` |

### 10. Research Simulation Lab & Analytics
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `GET` | `/simulations` | Bearer | — | `SimulationRun[]` |
| `POST` | `/simulations/run` | Bearer | `ScenarioInputs` | `{ inputs, results, ranAt }` |
| `POST` | `/simulations` | Bearer | `{ name, inputs, results }` | `SimulationRun` |
| `DELETE` | `/simulations/:id` | Bearer | — | `{ id }` |
| `GET` | `/analytics/overview` | Bearer | Optional filter query params | `DashboardAnalyticsPayload` |

### 11. Notifications, Users, Organisations & File Uploads
| Method | Endpoint | Auth | Request Payload | Expected `data` |
|---|---|---|---|---|
| `GET` | `/notifications` | Bearer | — | `Notification[]` |
| `PATCH` | `/notifications/:id/read` | Bearer | — | `Notification` |
| `PATCH` | `/notifications/read-all` | Bearer | — | `Notification[]` |
| `GET` | `/users` | Bearer (`ADMIN`) | — | `User[]` |
| `PATCH` | `/users/:id` | Bearer (`ADMIN`) | `{ status, role }` | `User` |
| `GET` | `/organisations` | Bearer (`ADMIN`) | — | `Organisation[]` |
| `POST` | `/organisations` | Bearer (`ADMIN`) | `{ name, type, city, contactEmail, capacityKg }` | `Organisation` |
| `POST` | `/uploads` | Bearer | `multipart/form-data` (`file`) | `{ id, name, type, sizeKb, url }` |
