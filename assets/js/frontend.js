(function (document, window, L, utils, strings) {
	'use strict';

	strings = strings || {};

	function showError(element) {
		element.classList.add('webdmitriev-map--error');
		element.textContent = strings.error || 'The map could not be loaded.';
	}

	function initMap(element) {
		if (element.dataset.webdmitrievMapInitialized === 'true') {
			return;
		}

		var latitude = parseFloat(element.dataset.latitude);
		var longitude = parseFloat(element.dataset.longitude);
		var zoom = parseInt(element.dataset.zoom, 10);

		if (!L || !utils || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
			showError(element);
			return;
		}

		if (!Number.isFinite(zoom)) {
			zoom = 16;
		}

		element.dataset.webdmitrievMapInitialized = 'true';
		element.dataset.clinicMapInitialized = 'true';

		var map = L.map(element, {
			scrollWheelZoom: false,
			zoomControl: true
		}).setView([latitude, longitude], zoom);

		map.attributionControl.setPrefix(false);
		utils.createTiles().addTo(map);

		var popupSource = document.getElementById(element.id + '-popup');
		var marker = L.marker([latitude, longitude], {
			icon: utils.createIcon(element.dataset.markerIcon),
			title: strings.markerTitle || 'Show location details',
			alt: strings.markerAlt || 'Location marker',
			keyboard: true
		}).addTo(map);

		if (popupSource) {
			marker.bindPopup(popupSource.innerHTML, {
				closeButton: true,
				autoPanPadding: [24, 24]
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
