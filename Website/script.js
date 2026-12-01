document.addEventListener('DOMContentLoaded', function () {
    // --- 1. Community Projects Filter & Join Interactions ---
    try {
        const filterContainer = document.querySelector('.filter-pills');
        const filterButtons = document.querySelectorAll('.filter-pills .pill');
        const projectCards = document.querySelectorAll('.project-card');
        const emptyStateMsg = document.getElementById('no-projects-msg');
        const projectCountBadge = document.getElementById('project-count');

        function filterProjects(selectedFilter) {
            let visibleCount = 0;

            projectCards.forEach(card => {
                const category = (card.getAttribute('data-category') || '').trim().toLowerCase();
                const matches = selectedFilter === 'all' || category === selectedFilter;
                card.style.display = matches ? 'flex' : 'none';
                if (matches) visibleCount++;
            });

            if (projectCountBadge) {
                projectCountBadge.textContent = `${visibleCount} ${visibleCount === 1 ? 'Project' : 'Projects'}`;
            }

            if (emptyStateMsg) {
                emptyStateMsg.hidden = visibleCount > 0;
            }
        }

        if (filterContainer) {
            filterContainer.addEventListener('click', function (event) {
                const button = event.target.closest('.pill');
                if (!button || !filterContainer.contains(button)) return;

                filterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');

                const selectedFilter = (button.getAttribute('data-filter') || 'all').trim().toLowerCase();
                filterProjects(selectedFilter);
            });
        }

        document.querySelectorAll('.join-btn').forEach(btn => {
            btn.addEventListener('click', function () {
                const card = btn.closest('.project-card');
                const progressText = card?.querySelector('.progress-text');
                const progressFill = card?.querySelector('.progress-bar-fill');

                const baseCurrent = parseInt(btn.getAttribute('data-current'), 10) || 0;
                const goal = parseInt(btn.getAttribute('data-goal'), 10) || 100;
                const unit = btn.getAttribute('data-unit') || 'items';

                const isJoined = btn.classList.toggle('joined');
                btn.textContent = isJoined ? '✓ Joined' : 'Join Project';

                const updatedCurrent = isJoined ? Math.min(baseCurrent + 1, goal) : baseCurrent;
                const pct = Math.round((updatedCurrent / goal) * 100);

                if (progressText) {
                    progressText.textContent = `${updatedCurrent} / ${goal} ${unit} (${pct}%)`;
                }
                if (progressFill) {
                    progressFill.style.width = `${pct}%`;
                }
            });
        });
    } catch (err) {
        console.error('Community projects setup error:', err);
    }

    // --- 2. Live Environmental Metrics (San Antonio, TX default) ---
    function setBadge(badgeEl, text, isGood) {
        if (!badgeEl) return;
        badgeEl.textContent = text;
        badgeEl.classList.remove('status-good', 'status-bad');
        badgeEl.classList.add(isGood ? 'status-good' : 'status-bad');
    }

    function formatAqiStatus(aqi) {
        if (aqi <= 50) return { label: 'Good', good: true };
        if (aqi <= 100) return { label: 'Moderate', good: true };
        if (aqi <= 150) return { label: 'Sensitive', good: false };
        return { label: 'Unhealthy', good: false };
    }

    function formatFeelsLikeStatus(feelsLikeF) {
        if (feelsLikeF < 32) return { label: 'Cold', good: true };
        if (feelsLikeF <= 88) return { label: 'Comfortable', good: true };
        if (feelsLikeF <= 100) return { label: 'Warm', good: false };
        return { label: 'Extreme Heat', good: false };
    }

    async function loadLiveMetrics(lat = 29.4241, lon = -98.4936, locationLabel = 'San Antonio, TX') {
        const aqiValueEl = document.getElementById('aqi-value');
        const aqiBadgeEl = document.getElementById('aqi-badge');
        const aqiDescEl = document.getElementById('aqi-desc');
        const heatValueEl = document.getElementById('heat-value');
        const heatBadgeEl = document.getElementById('heat-badge');
        const heatDescEl = document.getElementById('heat-desc');

        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=apparent_temperature,temperature_2m&temperature_unit=fahrenheit`;
        const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi`;

        try {
            const [weatherRes, aqiRes] = await Promise.all([fetch(weatherUrl), fetch(aqiUrl)]);
            if (!weatherRes.ok || !aqiRes.ok) {
                throw new Error(`API error: weather ${weatherRes.status}, aqi ${aqiRes.status}`);
            }

            const [weatherData, aqiData] = await Promise.all([weatherRes.json(), aqiRes.json()]);

            const feelsLike = weatherData?.current?.apparent_temperature;
            const actualTemp = weatherData?.current?.temperature_2m;
            const usAqi = aqiData?.current?.us_aqi;

            if (typeof usAqi === 'number' && aqiValueEl) {
                const roundedAqi = Math.round(usAqi);
                const status = formatAqiStatus(roundedAqi);
                aqiValueEl.textContent = String(roundedAqi);
                setBadge(aqiBadgeEl, status.label, status.good);
                if (aqiDescEl) {
                    aqiDescEl.textContent = `Live US AQI for ${locationLabel}.`;
                }
            }

            if (typeof feelsLike === 'number' && heatValueEl) {
                const roundedFeels = Math.round(feelsLike);
                const status = formatFeelsLikeStatus(roundedFeels);
                heatValueEl.textContent = `${roundedFeels}°F`;
                setBadge(heatBadgeEl, status.label, status.good);
                if (heatDescEl) {
                    const actualText = typeof actualTemp === 'number' ? ` (actual ${Math.round(actualTemp)}°F)` : '';
                    heatDescEl.textContent = `Live feels-like temperature${actualText} in ${locationLabel}.`;
                }
            }
        } catch (err) {
            console.warn('Live environmental metrics fallback:', err);
            setBadge(aqiBadgeEl, 'Offline', false);
            setBadge(heatBadgeEl, 'Offline', false);
        }
    }

    loadLiveMetrics();
    setInterval(() => loadLiveMetrics(), 10 * 60 * 1000);

    // --- 3. Global Climate Tracking Map ---
    try {
        const mapContainer = document.getElementById('climate-map');
        if (!mapContainer || typeof L === 'undefined') return;

        mapContainer.style.height = '450px';
        mapContainer.style.width = '100%';

        const map = L.map('climate-map', {
            zoomControl: true,
            fadeAnimation: true
        }).setView([20, 0], 3);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            minZoom: 1,
            attribution: '&copy; OpenStreetMap contributors',
            errorTileUrl: ''
        }).addTo(map);

        fetch('https://api.rainviewer.com/public/weather-maps.json')
            .then(res => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
            .then(data => {
                const pastFrames = data?.radar?.past;
                if (Array.isArray(pastFrames) && pastFrames.length > 0) {
                    const latestFrame = pastFrames[pastFrames.length - 1];
                    const liveRadarLayer = L.tileLayer(
                        `https://tilecache.rainviewer.com${latestFrame.path}/256/{z}/{x}/{y}/2/1_1.png`,
                        {
                            maxZoom: 19,
                            minZoom: 1,
                            attribution: '© RainViewer',
                            opacity: 0.65,
                            errorTileUrl: ''
                        }
                    ).addTo(map);

                    L.control.layers(null, { 'Live Weather & Radar': liveRadarLayer }).addTo(map);
                }
            })
            .catch(err => {
                console.warn('Radar tile layer skipped:', err);
            });

        setTimeout(() => {
            map.invalidateSize();
        }, 200);
    } catch (err) {
        console.warn('Map initialization skipped:', err);
    }
});