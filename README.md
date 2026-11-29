# SmogSathi AI

**Hack2skill PromptWars Virtual - Challenge 6: Urban Air Quality Assistant**

SmogSathi AI is a responsive web application that helps households understand modeled local air-quality conditions and choose practical daily actions. It combines air-quality data, household preferences, deterministic recommendations, and an optional Gemini conversation. Recommendations explain why they apply and the expected impact of a choice.

## The problem

Urban pollution can make routine decisions difficult: whether to exercise outdoors, when to run errands or ventilate a home, and how to reduce exposure or avoidable emissions. AQI labels alone do not explain what a household can do next. SmogSathi turns local readings and a household's routine into clear, actionable guidance.

## Intended users and household persona

The primary persona is an urban household planning around winter smog. A household may include children, older adults, or people with respiratory sensitivity, and may have different commute patterns, outdoor schedules, cooking fuels, filtration options, and ventilation constraints.

The profile is optional and can be started with defaults. The app does not ask for names, email addresses, or street addresses.

## Challenge alignment

For **Challenge 6: Urban Air Quality Assistant**, SmogSathi connects local air-quality information to decisions people can take at home, outdoors, while commuting, and with their community. It explains why recommendations are relevant and describes their likely direct effect, with explicit assumptions where the engine provides an emissions estimate.

The app distinguishes modeled US EPA AQI and European AQI from India's CPCB AQI. It does not present Open-Meteo output as a ground-monitor reading.

## Main features

- Current modeled US AQI, European AQI, and pollutant concentrations, with a 24-hour hourly forecast.
- Preset cities, location search, and optional browser geolocation.
- A local household profile for sensitivity groups, schedule, commute, cooking fuel, smoke habits, filtration, ventilation, and sustainability goals.
- Deterministic recommendations across outdoor routines, indoor air, commuting, household pollution reduction, and community actions.
- Action checklists and a daily progress summary stored in browser LocalStorage.
- Optional Gemini chat using current air-quality and household context. Deterministic recommendations remain available if chat is unconfigured or unavailable.
- Offline-aware states and cached readings for recently viewed locations.

## Technology stack

- **Frontend:** React 19, Vite 6, Tailwind CSS 4.
- **Backend:** Node.js 20+, Express 4, Helmet, CORS, and dotenv.
- **Tests:** Vitest.
- **External services:** Open-Meteo Air Quality API, Open-Meteo Geocoding API, and Google Gemini REST API.

## System architecture

- **Browser application:** React components present conditions, household preferences, progress, and guidance.
- **Recommendation engine:** Pure deterministic rules in the frontend combine profile and air-quality context.
- **Express API:** Validates requests and mediates calls to external services.
- **Open-Meteo:** Provides modeled air-quality data and location search.
- **Gemini:** Receives chat requests and selected context through the backend only.
- **LocalStorage:** Persists profile, selected location, and completed action IDs in the browser.

The frontend requests AQI and geocoding data from the backend. It computes recommendations locally. For Gemini chat, the browser sends the user message and selected context to the backend; the backend adds its server-side key and forwards the request to Gemini.

## Live air-quality and location data

The backend requests current conditions and hourly forecast variables from Open-Meteo's Air Quality API using the selected latitude and longitude. The application presents US AQI, European AQI, and available pollutant values. It labels these as modeled data, not direct CPCB or ground-sensor observations. Air-quality responses are cached on the server for 10 minutes; the browser also caches recently fetched locations.

Location search uses Open-Meteo's Geocoding API. Browser geolocation is optional and is requested only when the user selects **Use My Location**.

## Context-aware recommendation logic

The engine is deterministic and rules-based; Gemini does not decide the action plan. It normalizes the profile and combines it with current and forecast air-quality values.

Its rules consider:

- US AQI, European AQI, and PM2.5 severity thresholds.
- Forecast peaks and the cleanest modeled daytime hour, when available.
- Household sensitivity groups and typical outdoor activity.
- Schedule, commute mode, cooking fuel, indoor smoke habits, filtration, ventilation, and sustainability goals.

The engine groups and prioritizes recommendations, then explains the triggering conditions, relevance, expected benefit, and an alternative. Some commute recommendations include **estimated** emissions comparisons with their assumptions shown in the interface. These are illustrative calculations, not measurements of a user's actual impact.

## Gemini integration and direct impact

Gemini is an optional conversational layer for questions about the displayed conditions and recommendations. The browser sends the message and selected context to the backend. The backend validates and limits the request, constructs the Gemini request, and sends the API key in the x-goog-api-key header. The key is read from GEMINI_API_KEY on the server and is never intended for a VITE_ variable or frontend bundle. Chat requests are rate-limited and Gemini calls have an 8-second timeout. If Gemini is not configured or cannot reply, the backend returns clearly labeled local guidance based on relevant dashboard recommendations and available readings.

The system instruction tells Gemini to use supplied values, identify the AQI scale, acknowledge unavailable or stale data, avoid medical diagnosis, and keep guidance concise. The deterministic engine remains available without Gemini.

Each recommendation describes a direct expected effect, such as reducing time outdoors during elevated modeled pollution, improving indoor dust control, or avoiding a solo vehicle trip. Effects are qualitative unless a recommendation explicitly shows an estimated emissions calculation and its assumptions. The app does not claim measured pollution reductions from an individual user's choices.

## Setup

### Requirements

- Node.js 20 or later.
- npm 10 or later.

### Install dependencies

From the project root:

    npm run install:all

### Configure environment

Create local environment files from the templates.

**macOS/Linux**

    cp backend/.env.example backend/.env
    cp frontend/.env.example frontend/.env

**Windows PowerShell**

    Copy-Item backend\.env.example backend\.env
    Copy-Item frontend\.env.example frontend\.env

Set GEMINI_API_KEY in backend/.env to enable Gemini-powered replies. Without a working key or upstream connection, chat still provides clearly labeled local guidance from the household recommendations and current dashboard context. Do not put secrets in frontend variables or commit local .env files.

## Environment variables

| Variable | Used by | Purpose | Default |
|---|---|---|---|
| PORT | Backend | HTTP port | 5000 |
| NODE_ENV | Backend | Runtime environment and error responses | development |
| CORS_ORIGIN | Backend | Allowed frontend origin | http://localhost:5173 |
| GEMINI_API_KEY | Backend | Server-side Gemini credential | Empty |
| GEMINI_MODEL | Backend | Gemini model name | gemini-3.8-flash |
| OPEN_METEO_AQI_BASE_URL | Backend | Air-quality API endpoint | Open-Meteo Air Quality API |
| OPEN_METEO_GEOCODING_BASE_URL | Backend | Geocoding API endpoint | Open-Meteo Geocoding API |
| VITE_API_BASE_URL | Frontend | Backend API base path | /api/v1 |

Vite exposes VITE_ variables to browser code. Never store credentials in them.

## Run the application

Start both development servers from the project root:

    npm run dev

- Frontend: http://localhost:5173
- Backend: http://localhost:5000
- Health endpoint: http://localhost:5000/api/v1/health

To run one service separately:

    npm run dev:backend
    npm run dev:frontend

The Vite development server proxies /api requests to the backend. For a separate production deployment, configure the frontend host to route /api/v1 to the backend.

## Tests and production build

Run all backend and frontend tests:

    npm test

Build the production frontend bundle:

    npm run build

## Assumptions and limitations

- Air-quality values are model-derived and can differ from nearby monitors and local conditions. Coverage and resolution depend on the upstream CAMS model selected for a location.
- US AQI and European AQI use different scales. Neither should be treated as India's CPCB AQI.
- Advice such as choosing a lower-AQI time window is based on modeled forecasts, not a guarantee of safer exposure.
- Recommendations are general information, not medical advice or a diagnosis. Follow local public-health guidance and consult a qualified clinician about symptoms.
- Emissions comparisons use fixed assumptions documented with the recommendation; real-world vehicle, route, occupancy, and transit emissions vary.
- Household profiles are stored locally by default. When a user sends a Gemini chat message, selected profile details?including sensitivity selections, and current air-quality context are sent to the backend and Google Gemini to generate a reply.
- Gemini availability depends on a valid server key, network access, model availability, and provider quotas. No account system or cross-device profile sync is implemented.

## Data sources and attribution

- [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) - modeled current and forecast air-quality variables. The upstream documentation identifies Copernicus Atmosphere Monitoring Service (CAMS) forecast datasets as sources and requests clear attribution to CAMS and Open-Meteo.
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api) - location search. Its documentation attributes location data to GeoNames.
- [Google Gemini API documentation](https://ai.google.dev/gemini-api/docs) - conversational response integration.

## Security and privacy

- Keep Gemini credentials in the backend environment; do not expose them through frontend configuration or source control.
- .gitignore excludes local .env files. Example files should contain placeholders only.
- The API uses Helmet headers, configured CORS, JSON body limits, input validation, upstream timeouts, bounded in-memory caching, and a process-local rate limiter for chat.
- No user account or server-side profile store is implemented. Profile and checklist preferences are stored in browser LocalStorage.
- Chat requests transmit the user's message and selected context to the backend; the backend forwards context to Gemini. Avoid entering personal or sensitive details that are not needed for the question.

## Future improvements

- Add automated component and browser interaction tests for location selection, profile setup, checklist actions, and chat error states.
- Add monitoring and a shared rate limiter for deployments with multiple backend instances.
- Review health guidance and quantitative assumptions against authoritative public-health and emissions sources.
- Offer explicit controls for which profile fields are included in Gemini requests.
- Evaluate local monitor integration and clearly communicate uncertainty and spatial resolution.

