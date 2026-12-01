document.addEventListener('DOMContentLoaded', function () {
    // --- Community Projects Category Filter ---
    const filterButtons = document.querySelectorAll('.filter-pills .pill');
    const projectCards = document.querySelectorAll('.project-card');
    const emptyStateMsg = document.getElementById('no-projects-msg');

    function applyProjectFilter(selectedFilter) {
        let visibleCount = 0;

        projectCards.forEach(card => {
            const category = card.getAttribute('data-category');
            const shouldShow = selectedFilter === 'all' || category === selectedFilter;
            card.style.display = shouldShow ? 'flex' : 'none';
            if (shouldShow) {
                visibleCount += 1;
            }
        });

        if (emptyStateMsg) {
            emptyStateMsg.hidden = visibleCount > 0;
        }
    }

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');

            const selectedFilter = button.getAttribute('data-filter') || 'all';
            applyProjectFilter(selectedFilter);
        });
    });

    // --- Global Climate Tracking Map ---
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
        .then(res => {
            if (!res.ok) {
                throw new Error(`RainViewer HTTP ${res.status}`);
            }
            return res.json();
        })
        .then(data => {
            const pastFrames = data?.radar?.past;
            if (Array.isArray(pastFrames) && pastFrames.length > 0) {
                const latestFrame = pastFrames[pastFrames.length - 1];
                const liveRadarLayer = L.tileLayer(
                    `https://tilecache.rainviewer.com${latestFrame.path}/256/{z}/{x}/{y}/2/1_1.png`,
                    {
                        maxZoom: 19,
                        minZoom: 1,
                        attribution: '&copy; RainViewer',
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
});