(function (document, window, L, utils, strings) {
	'use strict';

	strings = strings || {};

	function showError(element) {
		element.classList.add('webdmitriev-map--error');
		element.textContent = strings.error || 'The map could not be loaded.';
	}

	function parseLocations(element) {
		var raw = element.dataset.locations;

		if (!raw) {
			return [];
		}

		try {
			var parsed = JSON.parse(raw);

			if (!Array.isArray(parsed)) {
				return [];
			}

			return parsed.filter(function (location) {
				return location && Number.isFinite(location.lat) && Number.isFinite(location.lng);
			});
		} catch (error) {
			return [];
		}
	}

	function initMap(element) {
		if (element.dataset.webdmitrievMapInitialized === 'true') {
			return;
		}

		var locations = parseLocations(element);
		var zoom = parseInt(element.dataset.zoom, 10);

		if (!L || !utils || locations.length === 0) {
			showError(element);
			return;
		}

		if (!Number.isFinite(zoom)) {
			zoom = 16;
		}

		element.dataset.webdmitrievMapInitialized = 'true';
		element.dataset.clinicMapInitialized = 'true';

		var main = locations[0];
		var map = L.map(element, {
			scrollWheelZoom: false,
			zoomControl: true
		}).setView([main.lat, main.lng], zoom);

		map.attributionControl.setPrefix(false);
		utils.createTiles().addTo(map);

		var markers = [];

		locations.forEach(function (location) {
			var marker = L.marker([location.lat, location.lng], {
				icon: utils.createIcon(location.icon),
				title: location.name || strings.markerTitle || 'Show location details',
				alt: strings.markerAlt || 'Location marker',
				keyboard: true
			}).addTo(map);

			var popupSource = document.getElementById(location.popup);

			if (popupSource) {
				marker.bindPopup(popupSource.innerHTML, {
					closeButton: true,
					autoPanPadding: [24, 24]
				});
			}

			markers.push(marker);
		});

		if (markers.length > 1 && element.dataset.fitBounds !== 'false') {
			var group = L.featureGroup(markers);
			map.fitBounds(group.getBounds(), {
				padding: [24, 24],
				maxZoom: zoom
			});
		}

		if ('ResizeObserver' in window) {
			var resizeObserver = new ResizeObserver(function () {
				map.invalidateSize();
			});
			resizeObserver.observe(element);
		} else {
			window.addEventListener('resize', function () {
				map.invalidateSize();
			});
		}
	}

	function activateLazy(element, trigger) {
		if (trigger) {
			trigger.remove();
		}
		element.removeAttribute('data-lazy');
		element.classList.remove('webdmitriev-map--lazy');
		initMap(element);
	}

	function init() {
		document.querySelectorAll('[data-webdmitriev-map]').forEach(function (element) {
			if (element.dataset.lazy === 'true') {
				var trigger = element.querySelector('[data-webdmitriev-map-lazy]');

				if (trigger) {
					trigger.addEventListener('click', function () {
						activateLazy(element, trigger);
					});
					return;
				}
			}

			initMap(element);
		});
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})(document, window, window.L, window.WebDmitrievMapUtils, window.WebDmitrievMapStrings);
