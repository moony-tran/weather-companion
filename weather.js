const searchForm = document.getElementById("search-form");
const getWeatherBtn = document.getElementById("get-weather-btn");
const weatherIcon = document.getElementById("weather-icon");
const citySearch = document.getElementById("city-search");
const container = document.getElementById("city-suggestions");
const companionMessage = document.getElementById("companion-message");
const userNameInput = document.getElementById("user-name");
const profileForm = document.getElementById("profile-form");
const favoritesContainer = document.querySelector(".favorite-cities-container");
const hourlyContainer = document.getElementById("hourly-forecast-container");
const saveCityBtn = document.getElementById("save-city-btn");
const weatherDescriptions = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast", 
  45: "Fog",
  48: "Fog",
  51: "Drizzle",
  53: "Drizzle",
  55: "Drizzle",
  61: "Rain",
  63: "Rain", 
  65: "Rain",
  71: "Snow",
  73: "Snow", 
  75: "Snow", 
  95: "Thunderstorm"
};
const weatherIcons = {
  0: "icons/clear-day.svg",
  1: "icons/mostly-clear-day.svg",
  2: "icons/partly-cloudy-day.svg",
  3: "icons/overcast.svg", 
  45: "icons/fog.svg",
  48: "icons/fog.svg",
  51: "icons/drizzle.svg",
  53: "icons/drizzle.svg",
  55: "icons/drizzle.svg",
  61: "icons/rain.svg",
  63: "icons/rain.svg", 
  65: "icons/rain.svg",
  71: "icons/snow.svg",
  73: "icons/snow.svg", 
  75: "icons/snow.svg", 
  95: "icons/thunderstorms.svg"
};

async function searchCities(query, signal) {
  const response = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`,
    { signal }
  );
  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }
  const data = await response.json();
  return data.results ?? [];
}

let selectedCity = null;
let displayedCity = null;
const suggestionFavoriteButtons = new Map();
const searchStatus = document.getElementById("city-search-status");
let searchTimer;
let searchRequest;
let suggestions = [];
let activeRow = -1;
let activeColumn = 0;

function closeSuggestions() {
  clearTimeout(searchTimer);
  searchTimer = undefined;
  searchRequest?.abort();
  searchRequest = undefined;
  suggestions = [];
  activeRow = -1;
  activeColumn = 0;
  container.replaceChildren();
  suggestionFavoriteButtons.clear();
  citySearch.setAttribute("aria-expanded", "false");
  citySearch.removeAttribute("aria-activedescendant");
  searchStatus.textContent = "";
}

function selectSuggestion(city) {
  selectedCity = city;
  citySearch.value = city.name;
  closeSuggestions();
  citySearch.focus();
}

function displaySuggestions(cities) {
  suggestions = cities.map((city, index) => {
    const row = document.createElement("div");
    row.setAttribute("role", "row");
    row.setAttribute("aria-selected", "false");

    const label = document.createElement("span");
    label.id = `city-suggestion-${index}`;
    label.setAttribute("role", "gridcell");
    label.textContent = [city.name, city.country].filter(Boolean).join(", ");

    const favoriteCell = document.createElement("span");
    favoriteCell.setAttribute("role", "gridcell");
    const heartBtn = document.createElement("button");
    heartBtn.id = `city-suggestion-favorite-${index}`;
    heartBtn.className = "favorite-btn";
    heartBtn.type = "button";
    heartBtn.tabIndex = -1;
    suggestionFavoriteButtons.set(heartBtn, city);
    renderFavoriteButton(heartBtn, city);
    heartBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleFavorite(city);
    });

    row.addEventListener("click", () => selectSuggestion(city));
    favoriteCell.appendChild(heartBtn);
    row.append(label, favoriteCell);
    container.appendChild(row);
    return { city, row, label, heartBtn };
  });

  citySearch.setAttribute("aria-expanded", String(suggestions.length > 0));
  searchStatus.textContent = suggestions.length ? "" : "No cities found.";
}

function setActiveSuggestion(index, column) {
  suggestions[activeRow]?.row.setAttribute("aria-selected", "false");
  suggestions[activeRow]?.heartBtn.classList.remove("is-keyboard-active");
  activeRow = index;
  activeColumn = column;

  const { row, label, heartBtn } = suggestions[index];
  row.setAttribute("aria-selected", "true");
  heartBtn.classList.toggle("is-keyboard-active", column === 1);
  citySearch.setAttribute("aria-activedescendant", column === 1 ? heartBtn.id : label.id);
  row.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
}

citySearch.addEventListener("input", () => {
  selectedCity = null;
  const query = citySearch.value.trim();
  closeSuggestions();
  if (query.length < 2) return;

  searchTimer = setTimeout(async () => {
    searchTimer = undefined;
    const request = new AbortController();
    searchRequest = request;
    try {
      const cities = await searchCities(query, request.signal);
      if (searchRequest === request) displaySuggestions(cities);
    } catch (error) {
      if (searchRequest !== request) return;
      console.error("Could not search cities:", error);
      searchStatus.textContent = "Could not load suggestions. Try again.";
    } finally {
      if (searchRequest === request) searchRequest = undefined;
    }
  }, 300);
});

citySearch.addEventListener("keydown", (event) => {
  if (event.isComposing) return;
  if (event.key === "Tab") {
    closeSuggestions();
    return;
  }
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  if (event.key === "Escape" && (searchTimer !== undefined || searchRequest || suggestions.length)) {
    event.preventDefault();
    closeSuggestions();
    return;
  }
  if (!suggestions.length) return;

  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    const direction = event.key === "ArrowDown" ? 1 : -1;
    const nextRow = activeRow === -1
      ? (direction === 1 ? 0 : suggestions.length - 1)
      : Math.max(0, Math.min(activeRow + direction, suggestions.length - 1));
    setActiveSuggestion(nextRow, activeColumn);
  } else if (activeRow !== -1 && (event.key === "ArrowRight" || event.key === "ArrowLeft")) {
    event.preventDefault();
    setActiveSuggestion(activeRow, event.key === "ArrowRight" ? 1 : 0);
  } else if (activeRow !== -1 && event.key === "Enter") {
    event.preventDefault();
    const { city } = suggestions[activeRow];
    if (activeColumn === 1) {
      if (!event.repeat) toggleFavorite(city);
    } else {
      selectSuggestion(city);
    }
  }
});

// Keep the input focused when a suggestion or its favorite button is clicked.
container.addEventListener("mousedown", event => event.preventDefault());
searchForm.addEventListener("focusout", (event) => {
  if (event.relatedTarget && !container.contains(event.relatedTarget)) {
    closeSuggestions();
  }
});
document.addEventListener("pointerdown", (event) => {
  if (event.target !== citySearch && !container.contains(event.target)) {
    closeSuggestions();
  }
});

async function getWeather(latitude, longitude, signal) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude,
    longitude,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,is_day",
    hourly: "temperature_2m,weather_code,is_day",
    wind_speed_unit: "ms",
    timezone: "auto"
  });

  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Weather request failed: HTTP ${response.status}`);
  }
  return response.json();
}

const weatherStatus = document.getElementById("weather-status");
let weatherRequest;

async function showWeather() {
  if (!selectedCity) return;
  const city = selectedCity;

  weatherRequest?.abort();
  const request = new AbortController();
  weatherRequest = request;
  getWeatherBtn.textContent = "Loading...";
  getWeatherBtn.disabled = true;
  weatherStatus.textContent = `Loading weather for ${city.name}…`;

  try {
    const weatherData = await getWeather(city.latitude, city.longitude, request.signal);
    if (weatherRequest !== request) return;

    const { current, hourly } = weatherData ?? {};
    if (typeof current?.time !== "string") {
      weatherStatus.textContent = `Weather data for ${city.name} is unavailable. Try again.`;
      return;
    }

    renderHourlyForecast(hourly, current.time);
    updateElement("main-temperature", formatMeasurement(current.temperature_2m, "°C"));
    updateElement("humidity", formatMeasurement(current.relative_humidity_2m, "%"));
    updateElement("wind", formatMeasurement(current.wind_speed_10m, " m/s"));
    updateElement("feels-like", formatMeasurement(current.apparent_temperature, "°C"));
    updateElement("wind-gust", formatMeasurement(current.wind_gusts_10m, " m/s"));
    updateElement("location", [city.name, city.country].filter(Boolean).join(", "));

    const code = current.weather_code;
    const isDay = current.is_day === 1;
    const description = weatherDescriptions[code];
    const advice = Number.isFinite(current.temperature_2m)
      ? getWeatherAdvice(code, current.temperature_2m, isDay)
      : "Take care and have a wonderful day! 💗";
    updateElement("weather-main", description ?? "Weather condition unavailable");

    weatherIcon.hidden = !description;
    if (description) weatherIcon.src = getWeatherIcon(code, isDay);
    weatherIcon.alt = "";
    typeMessage(advice);
    displayedCity = city;
    updateSaveButton();
    updateCurrentCityCards();
    weatherStatus.textContent = `Weather updated for ${city.name}.`;
  } catch (error) {
    if (weatherRequest !== request) return;
    console.error("Failed to display weather:", error);
    weatherStatus.textContent = `Could not load weather for ${city.name}. Try again.`;
  } finally {
    if (weatherRequest === request) {
      weatherRequest = undefined;
      getWeatherBtn.textContent = "Get Weather";
      getWeatherBtn.disabled = false;
    }
  }
}

const forecastHours = 12;
const hourlyHeading = document.getElementById("hourly-forecast-heading");
const forecastTimestamp = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

function formatMeasurement(value, unit) {
  return Number.isFinite(value) ? `${value}${unit}` : "N/A";
}

function renderHourlyForecast(hourly, currentTime) {
  const cards = document.createDocumentFragment();
  const times = Array.isArray(hourly?.time) ? hourly.time : [];
  let count = 0;

  for (const [index, timestamp] of times.entries()) {
    const match = typeof timestamp === "string" && timestamp.match(forecastTimestamp);
    if (!match || timestamp < currentTime) continue;

    const hour = Number(match[1]);
    const time = document.createElement("time");
    time.className = "hourly-time";
    time.dateTime = timestamp;
    time.textContent = `${hour % 12 || 12} ${hour >= 12 ? "PM" : "AM"}`;

    const card = document.createElement("div");
    card.className = "hourly-card";
    card.appendChild(time);

    const code = hourly.weather_code?.[index];
    const description = weatherDescriptions[code];
    if (description) {
      const icon = document.createElement("img");
      icon.src = getWeatherIcon(code, hourly.is_day?.[index] === 1);
      icon.alt = description;
      card.appendChild(icon);
    } else {
      const unavailable = document.createElement("p");
      unavailable.textContent = "Condition unavailable";
      card.appendChild(unavailable);
    }

    const temperature = document.createElement("p");
    temperature.className = "hourly-temperature";
    temperature.textContent = formatMeasurement(hourly.temperature_2m?.[index], "°C");
    card.appendChild(temperature);
    cards.appendChild(card);

    count++;
    if (count === forecastHours) break;
  }

  hourlyHeading.textContent = count === forecastHours
    ? `Next ${forecastHours} Hours`
    : "Hourly Forecast";
  if (count === 0) {
    const unavailable = document.createElement("p");
    unavailable.textContent = "Hourly forecast unavailable.";
    cards.appendChild(unavailable);
  }
  hourlyContainer.replaceChildren(cards);
  hourlyContainer.tabIndex = count > 0 ? 0 : -1;
}

function updateElement(id, text) {
  document.getElementById(id).textContent = text;
}

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!selectedCity) {
    searchStatus.textContent = "Choose a city from the suggestions first.";
    citySearch.focus();
    return;
  }
  closeSuggestions();
  showWeather();
});

function getWeatherAdvice(code, temperature, isDay) {
  const cloudyCodes = [1, 2, 3];
  const rainyCodes = [51, 53, 55, 61, 63, 65];
  const snowyCodes = [71, 73 , 75]; 
  if (code === 0 && temperature >= 25 && temperature <= 30) {
    return isDay
    ? "It's a lovely day! Enjoy the sunshine! ☀️"
    : "The sky is clear tonight. Enjoy the peaceful evening! 🌙";
  } else if (code === 0 && temperature > 30) {
    return isDay
    ? "It's quite hot today. Remember to stay hydrated! 💧"
    : "It's a warm night. Remember to stay hydrated! 🌙";
  } else if (code === 0 && temperature <= 25) {
    return isDay	
    ? "The sun is out, but it's chilly. Bring a jacket! 🧥"
    : "It's a chilly night. Stay warm if you're heading out! 🧣"
  } else if (cloudyCodes.includes(code) && temperature >= 25 && temperature <= 30) {
    return "A little cloudy today. Hope you have a peaceful day! ☁️"
  } else if (cloudyCodes.includes(code) && temperature > 30) {
    return "It's cloudy and quite hot today. Remember to stay hydrated! 💧"
  } else if (cloudyCodes.includes(code) && temperature <= 25) {
    return "It's cloudy and quite cold today. Bring a jacket! 🧥"
  } else if (rainyCodes.includes(code) && temperature <= 22) {
    return "It's cold and rainy. Stay warm and bring an umbrella! ☔"
  } else if (rainyCodes.includes(code)) {
    return "It's rainy outside. Don't forget your umbrella! ☔"
  } else if (snowyCodes.includes(code)) {
    return "Snowy weather! Keep yourself warm! ❄️"
  } else {
    return "Take care and have a wonderful day! 💗"
  }
}

const companionAnnouncement = document.getElementById("companion-announcement");
const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let typingTimer;
let latestMessage = "";

function finishTyping() {
  clearInterval(typingTimer);
  typingTimer = undefined;
  companionMessage.textContent = latestMessage;
}

function typeMessage(message) {
  clearInterval(typingTimer);
  typingTimer = undefined;
  latestMessage = message;
  companionAnnouncement.textContent = message;

  if (motionPreference.matches) {
    finishTyping();
    return;
  }

  const characters = typeof Intl.Segmenter === "function"
    ? Array.from(new Intl.Segmenter().segment(message), part => part.segment)
    : Array.from(message);
  companionMessage.textContent = "";
  let index = 0;

  typingTimer = setInterval(() => {
    companionMessage.textContent += characters[index++];
    if (index === characters.length) finishTyping();
  }, 40);
}

motionPreference.addEventListener("change", (event) => {
  if (event.matches && typingTimer !== undefined) finishTyping();
});

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const userName = userNameInput.value.trim();
  if (!userName) {
    return;
  }
  try {
    localStorage.setItem("weatherUserName", userName);
  } catch (error) {
    console.warn("Could not save nickname:", error);
    profileStatus.textContent = "Could not save your nickname on this browser.";
    return;
  }
  profileStatus.textContent = "";
  typeMessage(`Nice to meet you, ${userName}! 💗`);
  setProfileOpen(false);
  profileButton.focus();
});

const profileSetup = document.getElementById("settings");
const profileButton = document.querySelector(".profile-button");
const navigationLinks = document.querySelectorAll(".sidebar-nav .nav-link");
const profileStatus = document.getElementById("profile-status");
let savedName;
try {
  savedName = localStorage.getItem("weatherUserName");
} catch (error) {
  console.warn("Could not read nickname:", error);
}

function setProfileOpen(isOpen) {
  profileSetup.hidden = !isOpen;
  profileButton.setAttribute("aria-expanded", String(isOpen));
}

profileButton.addEventListener("click", () => {
  const opening = profileSetup.hidden;
  setProfileOpen(opening);
  if (opening) userNameInput.focus();
});

function syncNavigation() {
  const hash = window.location.hash || "#home";
  for (const link of navigationLinks) {
    const isCurrent = link.hash === hash;
    link.classList.toggle("active", isCurrent);
    if (isCurrent) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  if (hash === "#settings") setProfileOpen(true);
}

for (const link of navigationLinks) {
  if (link.hash === "#settings") {
    link.addEventListener("click", () => setProfileOpen(true));
  }
}
window.addEventListener("hashchange", syncNavigation);

setProfileOpen(!savedName);
syncNavigation();
userNameInput.value = savedName ?? "";
typeMessage(savedName
  ? `Welcome back, ${savedName}! ☁️`
  : "Hi there! What should I call you? 💗");

function loadFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem("favoriteCities"));
    if (!Array.isArray(stored)) return [];
    const citiesById = new Map();
    for (const city of stored) {
      if (city?.id == null || typeof city.name !== "string" ||
          !Number.isFinite(city.latitude) || !Number.isFinite(city.longitude)) continue;
      citiesById.set(city.id, city);
    }
    return [...citiesById.values()];
  } catch (error) {
    console.warn("Could not read saved cities:", error);
    return [];
  }
}

let favoriteCities = loadFavorites();
let favoritesWeatherRequest;
const favoritesStatus = document.getElementById("favorites-status");
const favoriteCards = new Map();

function isCitySaved(city) {
  return favoriteCities.some(favorite => favorite.id === city.id);
}

function renderFavoriteButton(button, city) {
  const isSaved = isCitySaved(city);
  button.textContent = isSaved ? "♥" : "♡";
  button.classList.toggle("is-saved", isSaved);
  button.setAttribute("aria-pressed", String(isSaved));
  button.setAttribute("aria-label", `Save ${city.name} to favorites`);
}

function toggleFavorite(city) {
  const nextFavorites = isCitySaved(city)
    ? favoriteCities.filter(favorite => favorite.id !== city.id)
    : [...favoriteCities, city];

  try {
    localStorage.setItem("favoriteCities", JSON.stringify(nextFavorites));
  } catch (error) {
    console.error("Could not save favorite cities:", error);
    favoritesStatus.textContent = "Could not update Saved Cities on this browser.";
    return;
  }

  favoriteCities = nextFavorites;
  favoritesStatus.textContent = "";
  updateSaveButton();
  for (const [button, suggestion] of suggestionFavoriteButtons) {
    renderFavoriteButton(button, suggestion);
  }
  displayFavoriteCities();
}

function createFavoriteCard(city) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "favorite-city-card";
  button.dataset.cityId = String(city.id);

  const icon = document.createElement("img");
  icon.className = "favorite-weather-icon";
  icon.alt = "";
  icon.hidden = true;

  const cityInfo = document.createElement("span");
  cityInfo.className = "favorite-city-info";
  const name = document.createElement("span");
  name.className = "favorite-city-name";
  name.textContent = city.name;
  const country = document.createElement("span");
  country.className = "favorite-city-country";
  country.textContent = city.country ?? "";
  cityInfo.append(name, country);

  const weatherInfo = document.createElement("span");
  weatherInfo.className = "favorite-weather-info";
  const temperature = document.createElement("span");
  temperature.className = "favorite-temperature";
  const description = document.createElement("span");
  description.className = "favorite-description";
  description.textContent = "Loading weather…";
  weatherInfo.append(temperature, description);

  button.append(icon, cityInfo, weatherInfo);
  button.addEventListener("click", () => {
    selectedCity = city;
    showWeather();
  });
  updateCurrentCityCard(button);

  return { button, icon, temperature, description };
}

async function updateFavoriteWeather(city, card, signal) {
  let current;
  try {
    const weather = await getWeather(city.latitude, city.longitude, signal);
    current = weather?.current;
  } catch (error) {
    if (signal.aborted) return;
    console.warn(`Could not load weather for ${city.name}:`, error);
  }
  if (signal.aborted) return;

  const code = current?.weather_code;
  const description = weatherDescriptions[code];
  card.temperature.textContent = formatMeasurement(current?.temperature_2m, "°C");
  card.description.textContent = description ?? (current ? "Unknown weather" : "Weather unavailable");
  card.icon.hidden = !description;
  if (description) card.icon.src = getWeatherIcon(code, current.is_day === 1);
}

function displayFavoriteCities() {
  favoritesWeatherRequest?.abort();
  const request = new AbortController();
  favoritesWeatherRequest = request;

  const savedIds = new Set(favoriteCities.map(city => city.id));
  for (const [id, card] of favoriteCards) {
    if (savedIds.has(id)) continue;
    card.button.remove();
    favoriteCards.delete(id);
  }

  for (const city of favoriteCities) {
    let card = favoriteCards.get(city.id);
    if (!card) {
      card = createFavoriteCard(city);
      favoriteCards.set(city.id, card);
      favoritesContainer.appendChild(card.button);
    }
    updateFavoriteWeather(city, card, request.signal);
  }
}

function updateCurrentCityCard(card) {
  const isCurrent = displayedCity != null && card.dataset.cityId === String(displayedCity.id);
  card.classList.toggle("is-selected", isCurrent);
  if (isCurrent) card.setAttribute("aria-current", "true");
  else card.removeAttribute("aria-current");
}

function updateCurrentCityCards() {
  favoritesContainer.querySelectorAll(".favorite-city-card").forEach(updateCurrentCityCard);
}

function getWeatherIcon(code, isDay) {
  let iconPath = weatherIcons[code] ?? "icons/partly-cloudy-day.svg";

    if (code === 0) {
      iconPath = isDay
        ? "icons/clear-day.svg"
        : "icons/clear-night.svg";
    }

    if (code === 1) {
      iconPath = isDay
        ? "icons/mostly-clear-day.svg"
        : "icons/mostly-clear-night.svg";
    }

    if (code === 2) {
      iconPath = isDay
        ? "icons/partly-cloudy-day.svg"
        : "icons/partly-cloudy-night.svg";
    }

    return iconPath;
}

displayFavoriteCities(); 

function updateSaveButton() {
  saveCityBtn.hidden = !displayedCity;
  if (displayedCity) {
    renderFavoriteButton(saveCityBtn, displayedCity);
  }
}

saveCityBtn.addEventListener("click", () => {
  if (displayedCity) {
    toggleFavorite(displayedCity);
  }
});
