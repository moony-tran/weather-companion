# Weather Companion

[Live demo](https://moony-tran.github.io/weather-companion/)

A responsive weather dashboard built with vanilla JavaScript, HTML, and CSS. Search for a city to see its current conditions and up to 12 hours of forecasts, or save it for quick access later.

## Features

- Search for cities with keyboard-accessible suggestions.
- View current conditions and scroll through hourly forecasts.
- Save favorite cities and a nickname in the browser with local storage.
- Get short weather-based messages from the companion, with support for reduced motion.

## Implementation highlights

- **Request handling:** City search is debounced. New searches cancel previous requests, and outdated responses cannot replace newer results.
- **Keyboard interaction:** Use the arrow keys to navigate city suggestions, Enter to make a selection, and Escape to close the list. Favorite buttons expose their saved state with `aria-pressed`.
- **Responsive layout:** CSS Grid and Flexbox adapt the dashboard to smaller screens. The hourly forecast scrolls independently.

## Run locally

Clone or download this repository and serve the project folder using a local HTTP server. For example, if Python 3 is installed:

```sh
python3 -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in your browser. City search and forecasts require an internet connection.

## Data and testing

City search and weather data come from [Open-Meteo](https://open-meteo.com/). The primary search, forecast, and favorite flows were tested in Chrome using the live API and keyboard input. VoiceOver testing is pending.
