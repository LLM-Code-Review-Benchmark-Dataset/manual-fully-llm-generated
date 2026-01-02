// Open-Meteo API Configuration (No API key required!)
const GEOCODING_API = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const errorMessage = document.getElementById('errorMessage');
const weatherContent = document.getElementById('weatherContent');
const loading = document.getElementById('loading');

// Weather Data Elements
const cityName = document.getElementById('cityName');
const currentDate = document.getElementById('currentDate');
const localTime = document.getElementById('localTime');
const temperature = document.getElementById('temperature');
const weatherIcon = document.getElementById('weatherIcon');
const description = document.getElementById('description');
const feelsLike = document.getElementById('feelsLike');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('windSpeed');
const pressure = document.getElementById('pressure');
const forecastCards = document.getElementById('forecastCards');
const hourlyForecast = document.getElementById('hourlyForecast');
const celsiusBtn = document.getElementById('celsiusBtn');
const fahrenheitBtn = document.getElementById('fahrenheitBtn');

// Temperature Unit State
let currentUnit = 'celsius';
let weatherData = null;
let currentCityName = '';
let currentCountry = '';
let currentTimezone = '';

// Weather Code to Icon Mapping (WMO Weather codes)
const weatherIcons = {
    0: '☀️',    // Clear sky
    1: '🌤️',   // Mainly clear
    2: '⛅',   // Partly cloudy
    3: '☁️',   // Overcast
    45: '🌫️',  // Foggy
    48: '🌫️',  // Depositing rime fog
    51: '🌦️',  // Light drizzle
    53: '🌦️',  // Moderate drizzle
    55: '🌧️',  // Dense drizzle
    61: '🌧️',  // Slight rain
    63: '🌧️',  // Moderate rain
    65: '🌧️',  // Heavy rain
    71: '🌨️',  // Slight snow
    73: '🌨️',  // Moderate snow
    75: '❄️',  // Heavy snow
    77: '❄️',  // Snow grains
    80: '🌦️',  // Slight rain showers
    81: '🌧️',  // Moderate rain showers
    82: '🌧️',  // Violent rain showers
    85: '🌨️',  // Slight snow showers
    86: '❄️',  // Heavy snow showers
    95: '⛈️',  // Thunderstorm
    96: '⛈️',  // Thunderstorm with slight hail
    99: '⛈️'   // Thunderstorm with heavy hail
};

const weatherDescriptions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow fall',
    73: 'Moderate snow fall',
    75: 'Heavy snow fall',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail'
};

// Event Listeners
searchBtn.addEventListener('click', handleSearch);
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

celsiusBtn.addEventListener('click', () => {
    if (currentUnit !== 'celsius') {
        currentUnit = 'celsius';
        celsiusBtn.classList.add('active');
        fahrenheitBtn.classList.remove('active');
        updateTemperatureDisplay();
    }
});

fahrenheitBtn.addEventListener('click', () => {
    if (currentUnit !== 'fahrenheit') {
        currentUnit = 'fahrenheit';
        fahrenheitBtn.classList.add('active');
        celsiusBtn.classList.remove('active');
        updateTemperatureDisplay();
    }
});

// Initialize with default city
window.addEventListener('load', () => {
    getWeather('London');
});

// Handle Search
async function handleSearch() {
    const city = cityInput.value.trim();
    
    if (!city) {
        showError('Please enter a city name');
        return;
    }

    await getWeather(city);
}

// Fetch Weather Data
async function getWeather(city) {
    try {
        showLoading();
        hideError();

        // Step 1: Get coordinates for the city using geocoding
        const geoResponse = await fetch(
            `${GEOCODING_API}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
        );

        if (!geoResponse.ok) {
            throw new Error('Failed to fetch location data');
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error('City not found');
        }

        const location = geoData.results[0];
        const { latitude, longitude, name, country, timezone } = location;
        
        currentCityName = name;
        currentCountry = country;
        currentTimezone = timezone;

        const weatherResponse = await fetch(
            `${WEATHER_API}?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,pressure_msl&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=${currentTimezone}`
        );

        if (!weatherResponse.ok) {
            throw new Error('Failed to fetch weather data');
        }

        weatherData = await weatherResponse.json();

        displayCurrentWeather();
        displayHourlyForecast();
        displayForecast();
        updateLocalTime();

        hideLoading();
        weatherContent.classList.remove('hidden');

    } catch (error) {
        hideLoading();
        showError(error.message || 'Failed to fetch weather data');
    }
}

// Display Current Weather
function displayCurrentWeather() {
    const current = weatherData.current;
    
    cityName.textContent = `${currentCityName}, ${currentCountry}`;
    currentDate.textContent = formatDate(new Date());
    
    const temp = convertTemperature(current.temperature_2m);
    const feels = convertTemperature(current.apparent_temperature);
    const unit = currentUnit === 'celsius' ? '°C' : '°F';
    
    temperature.textContent = Math.round(temp);
    document.querySelector('.temp-unit').innerText = unit;
    weatherIcon.textContent = weatherIcons[current.weather_code] || '🌡️';
    description.textContent = weatherDescriptions[current.weather_code] || 'Unknown';
    feelsLike.textContent = `${Math.round(feels)}${unit}`;
    humidity.textContent = `${current.relative_humidity_2m}%`;
    windSpeed.textContent = `${current.wind_speed_10m} km/h`;
    pressure.textContent = `${Math.round(current.pressure_msl)} hPa`;
}

// Display 5-Day Forecast
function displayForecast() {
    forecastCards.innerHTML = '';

    const daily = weatherData.daily;
    const unit = currentUnit === 'celsius' ? '°' : '°';
    
    for (let i = 1; i <= 5 && i < daily.time.length; i++) {
        const date = new Date(daily.time[i]);
        const weatherCode = daily.weather_code[i];
        const maxTemp = Math.round(convertTemperature(daily.temperature_2m_max[i]));
        const minTemp = Math.round(convertTemperature(daily.temperature_2m_min[i]));
        
        const card = document.createElement('div');
        card.className = 'forecast-card';
        
        card.innerHTML = `
            <div class="day">${formatDay(date)}</div>
            <div class="forecast-icon">${weatherIcons[weatherCode] || '🌡️'}</div>
            <div class="temp">${maxTemp}${unit} / ${minTemp}${unit}</div>
            <div class="desc">${weatherDescriptions[weatherCode] || 'Unknown'}</div>
        `;
        
        forecastCards.appendChild(card);
    }
}

function displayHourlyForecast() {
    hourlyForecast.innerHTML = '';
    
    const hourly = weatherData.hourly;
    const unit = currentUnit === 'celsius' ? '°C' : '°F';
    
    for (let i = 1; i < 24 && i < hourly.time.length; i++) {
        const time = new Date(hourly.time[i]);
        const weatherCode = hourly.weather_code[i];
        const temp = Math.round(convertTemperature(hourly.temperature_2m[i]));
        
        const card = document.createElement('div');
        card.className = 'hourly-card';
        
        card.innerHTML = `
            <div class="hour">${formatHour(time)}</div>
            <div class="hourly-icon">${weatherIcons[weatherCode] || '🌡️'}</div>
            <div class="hourly-temp">${temp}${unit}</div>
        `;
        
        hourlyForecast.appendChild(card);
    }
}

// Temperature Conversion Functions
function convertTemperature(celsius) {
    if (currentUnit === 'fahrenheit') {
        return celsius * 9/5 + 32;
    }
    return celsius;
}

function updateTemperatureDisplay() {
    displayCurrentWeather();
    displayHourlyForecast();
    displayForecast();
}

// Update Local Time
function updateLocalTime() {
    const options = { 
        timeZone: currentTimezone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    };
    
    const updateTime = () => {
        try {
            const time = new Date().toLocaleTimeString('en-US', options);
            localTime.textContent = `Local Time: ${time}`;
        } catch (error) {
            localTime.textContent = '';
        }
    };
    
    updateTime();
    setInterval(updateTime, 1000);
}

// Utility Functions
function formatDate(date) {
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    return date.toLocaleDateString('en-US', options);
}

function formatDay(date) {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
        return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
        return 'Tomorrow';
    } else {
        return date.toLocaleDateString('en-US', { weekday: 'short' });
    }
}

function formatHour(date) {
    const now = new Date();
    if (date.getHours() == now.getHours() && date.getDate() === now.getDate()) {
        return 'Now';
    }
    return date.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
}

function showLoading() {
    loading.classList.remove('hidden');
    weatherContent.classList.add('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
    weatherContent.classList.add('hidden');
}

function hideError() {
    errorMessage.classList.remove('show');
}
