const getWeatherBtn = document.getElementById("get-weather-btn");
const weatherIcon = document.getElementById("weather-icon");
const citySearch = document.getElementById("city-search");
const container = document.getElementById("city-suggestions");
const companionMessage = document.getElementById("companion-message");
const userNameInput = document.getElementById("user-name");
const saveNameBtn = document.getElementById("save-name-btn");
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

async function searchCities(query) {
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    const data = await response.json();
    return data.results ?? []
  } catch (error) {
    console.error("There was an error ", error);
    return []
  }
}

let selectedCity = null;
let searchTimer; //debouncing

function displaySuggestions(cities) {
  container.innerHTML = "";

  cities.forEach(city => {
    const cityInfo = document.createElement("div");
    cityInfo.textContent = `${city.name}, ${city.country}`;
    container.appendChild(cityInfo);
    cityInfo.addEventListener("click", () => {
      citySearch.value = city.name
      container.innerHTML = "";
      selectedCity = city;
    });
    const alreadySaved = favoriteCities.some(
      favorite => favorite.id === city.id
    );
    const heartBtn = document.createElement("button");
    heartBtn.className = "favorite-btn";
    heartBtn.type = "button";
    cityInfo.appendChild(heartBtn);
    heartBtn.textContent = alreadySaved ? "♥" : "♡";
    heartBtn.classList.toggle("is-saved", alreadySaved);
    heartBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      const isFavorite = favoriteCities.some(
        favorite => favorite.id === city.id
      );
      if (isFavorite) {
        removeFavorite(city.id);
        heartBtn.textContent = "♡";
      } else {
        addFavorite(city);
        heartBtn.textContent = "♥";
      }
    })
  });
}

citySearch.addEventListener("input", () => {
  selectedCity = null;
  const query = citySearch.value.trim();
  container.innerHTML = "";

  clearTimeout(searchTimer); // Cancel the previous timer

  if (query.length < 2) {
    return;
  } 

  searchTimer = setTimeout(async () => {
    const cities = await searchCities(query);

    if (citySearch.value.trim() !== query || selectedCity) {
    return;
    }

    displaySuggestions(cities)
    console.log("Searching for:", query);
  }, 300);
});

//fetch and return weather data
async function getWeather(latitude, longitude) {
 try {
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,is_day&hourly=temperature_2m,weather_code,is_day,weather_code&wind_speed_unit=ms&timezone=auto`);
    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }
    const data = await response.json();
    return data
  } catch (error) {
    console.error("There was an error ", error);
    return null
  }
}

async function showWeather() {
  if (!selectedCity) {
    return;
  }
  const city = selectedCity;

  getWeatherBtn.textContent = "Loading...";
  getWeatherBtn.disabled = true;

  try {
    const weatherData = await getWeather(
    city.latitude,
    city.longitude);

    if (!weatherData) {
      alert("Something went wrong, please try again later");
      return;
    }

    if (!weatherData?.current || !weatherData?.hourly) {
      alert("Weather data is unavailable.");
      return;
    }

    const hourlyTimes = weatherData.hourly.time;
    const currentTime = weatherData.current.time;

    const startIndex = hourlyTimes.findIndex((time) => {
      return time >= currentTime;
    });

    const nextSixHours = hourlyTimes.slice(startIndex, startIndex + 6);
    const nextSixTemperatures = weatherData.hourly.temperature_2m.slice(startIndex, startIndex + 6);
    const nextSixWeatherCodes = weatherData.hourly.weather_code.slice(startIndex, startIndex + 6);
    const nextSixIsDay = weatherData.hourly.is_day.slice(startIndex, startIndex + 6);

    hourlyContainer.innerHTML = "";
    weatherIcon.alt = "Weather condition"

    nextSixHours.forEach((time, index) => {
      const temperature = nextSixTemperatures[index];
      const code = nextSixWeatherCodes[index];
      const isDay = nextSixIsDay[index];
      const timePart = time.split("T")[1];
      const hourString = timePart.split(":")[0];
      const hour = Number(hourString);
      const period = hour >= 12 ? "PM" : "AM"; 
      const hour12 = (hour % 12) || 12;
      const formattedTime = `${hour12} ${period}`;

      const hourlyCard = document.createElement("div");
      hourlyCard.className = "hourly-card";

      const textTime = document.createElement("p");
      textTime.textContent = `${formattedTime}`;

      const textTemperature = document.createElement("p");
      textTemperature.className = "hourly-temperature";
      textTemperature.textContent = `${temperature}°C`;

      const weatherIcon = document.createElement("img");
      weatherIcon.src = getWeatherIcon(code, isDay);

      hourlyCard.appendChild(textTime);
      hourlyCard.appendChild(weatherIcon);
      hourlyCard.appendChild(textTemperature)
      hourlyContainer.appendChild(hourlyCard);
    });

    updateElement("main-temperature", weatherData.current?.temperature_2m, "°C");
    updateElement("humidity", weatherData.current?.relative_humidity_2m, "%");
    updateElement("wind", weatherData.current?.wind_speed_10m, " m/s");
    updateElement("feels-like", weatherData.current?.apparent_temperature, "°C");
    updateElement("wind-gust", weatherData.current?.wind_gusts_10m, " m/s");
    updateElement("location", `${city.name}, ${city.country}`);
    
    const temperature = weatherData.current?.temperature_2m;
    const code = weatherData.current?.weather_code; 
    const isDay = weatherData.current?.is_day === 1;
    const advice = getWeatherAdvice(code ,temperature, isDay);
    const description = weatherDescriptions[code] ?? "Unknown weather";
    updateElement("weather-main", description);

    weatherIcon.src = getWeatherIcon(code, isDay);
    weatherIcon.alt = description;
    weatherIcon.hidden = false;
    typeMessage(advice);
    updateSaveButton();
    console.log(weatherData.hourly);
  } catch (error) {
  console.error("Failed to display weather:", error);
  alert("Unable to display weather. Please try again.");
  } finally {
    getWeatherBtn.textContent = "Get Weather";
    getWeatherBtn.disabled = false;
  }
} 

//update HTML element 
function updateElement(id, value, unit = "") {
  const element = document.getElementById(id);

  element.textContent =
    value == null ? "N/A" : `${value}${unit}`;
}

getWeatherBtn.addEventListener("click", showWeather);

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

let typingTimer;

function typeMessage(message) {
  clearInterval(typingTimer);
  companionMessage.textContent = "";

  let index = 0;

  typingTimer = setInterval(() => {
    if (index >= message.length) {
      clearInterval(typingTimer);
      return;
    }

    companionMessage.textContent += message[index];
    index++;
  }, 40);
}

saveNameBtn.addEventListener("click", () => {
  const userName = userNameInput.value.trim();
  if (!userName) {
    return;
  }
  saveUserName(userName)
  typeMessage(`Nice to meet you, ${userName}!💗`)
  updateProfileUI()
});

function saveUserName(name) {
  localStorage.setItem("weatherUserName", name)
}

function getUserName() {
  const savedName = localStorage.getItem("weatherUserName");
  if (!savedName) {
    return "friend";
  }
  return savedName;
}

function greetUser() {
  const savedName = localStorage.getItem("weatherUserName");
  if (savedName) {
    return typeMessage(`Welcome back, ${savedName}! ☁️`);
  } else {
    typeMessage("Hi there! What should I call you? 💗")
  };
}

greetUser();

const profileSetup = document.querySelector(".profile-setup");

function updateProfileUI() {
  const savedName = localStorage.getItem("weatherUserName");

  profileSetup.hidden = Boolean(savedName);
}

updateProfileUI();

let favoriteCities = JSON.parse(
  localStorage.getItem("favoriteCities")
) ?? []; 
function saveFavorites() {
  const favoritesJSON = JSON.stringify(favoriteCities);
  localStorage.setItem("favoriteCities", favoritesJSON);
}

function addFavorite(city) {
  const alreadySaved = favoriteCities.some(favorite => favorite.id === city.id);
  if (alreadySaved) {
    return 
  }
  favoriteCities.push(city);
  saveFavorites();
  displayFavoriteCities();
}

function removeFavorite(cityId) {
  favoriteCities = favoriteCities.filter(favorite => favorite.id !== cityId);
  saveFavorites();
  displayFavoriteCities();
}

async function displayFavoriteCities() {
  favoritesContainer.innerHTML = "";

  for (const city of favoriteCities) {
    
    const weatherData = await getWeather(city.latitude, city.longitude);

    if (!weatherData?.current) 
      continue
    const temperature = weatherData.current.temperature_2m;
    const code = weatherData.current.weather_code;
    const description = weatherDescriptions[code] ?? "Unknown weather";
    const isDay = weatherData.current.is_day === 1;

    const cityCards = document.createElement("div");
    cityCards.className = "favorite-city-card";

    const cityName = document.createElement("h3");
    cityName.className = "favorite-city-name";
    cityName.textContent = city.name;

    const cityIcon = document.createElement("img");
    cityIcon.className = "favorite-weather-icon";
    cityIcon.src = getWeatherIcon(code, isDay);

    const cityTemperature = document.createElement("p");
    cityTemperature.className = "favorite-temperature";
    cityTemperature.textContent = `${temperature}°C`;

    const cityDescription = document.createElement("p");
    cityDescription.className = "favorite-description";
    cityDescription.textContent = description;

    cityIcon.alt = description;
    
    // Group the city name and country
    const cityInfo = document.createElement("div");
    cityInfo.className = "favorite-city-info";

    const cityCountry = document.createElement("p");
    cityCountry.className = "favorite-city-country";
    cityCountry.textContent = city.country;

    cityInfo.appendChild(cityName);
    cityInfo.appendChild(cityCountry);

    // Group the temperature and description
    const weatherInfo = document.createElement("div");
    weatherInfo.className = "favorite-weather-info";

    weatherInfo.appendChild(cityTemperature);
    weatherInfo.appendChild(cityDescription);

    // Add everything to the card
    cityCards.appendChild(cityIcon);
    cityCards.appendChild(cityInfo);
    cityCards.appendChild(weatherInfo);

    favoritesContainer.appendChild(cityCards);

    // Highlight the selected city
    if (selectedCity?.id === city.id) {
      cityCards.classList.add("is-selected");
    }

    cityCards.addEventListener("click", () => {
      selectedCity = city;

      document.querySelectorAll(".favorite-city-card")
        .forEach(card => card.classList.remove("is-selected"));

      cityCards.classList.add("is-selected");

      showWeather();
    });
  }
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
  if (!selectedCity) {
    saveCityBtn.hidden = true;
    return;
  }

  saveCityBtn.hidden = false;

  const isSaved = favoriteCities.some(
    city => city.id === selectedCity.id
  );

  saveCityBtn.textContent = isSaved ? "♥" : "♡";
  saveCityBtn.classList.toggle("is-saved", isSaved);
  saveCityBtn.setAttribute("aria-pressed", String(isSaved));
  saveCityBtn.setAttribute(
    "aria-label",
    isSaved ? "Remove city from favorites" : "Save city"
  );

  saveCityBtn.addEventListener("click", () => {
  if (!selectedCity) return;

  const isSaved = favoriteCities.some(
    city => city.id === selectedCity.id
  );

  if (isSaved) {
    removeFavorite(selectedCity.id);
  } else {
    addFavorite(selectedCity);
  }

  updateSaveButton();
    if (isFavorite) {
    removeFavorite(city.id);
    } else {
      addFavorite(city);
    }

    const nowSaved = favoriteCities.some(
      favorite => favorite.id === city.id
    );

    heartBtn.textContent = nowSaved ? "♥" : "♡";
    heartBtn.classList.toggle("is-saved", nowSaved);

    updateSaveButton();
  });
}