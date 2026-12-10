(function (window, L) {
	'use strict';

	if (!L) {
		return;
	}

	var DEFAULT_ICON_SVG = '<svg viewBox="0 0 40 48" width="40" height="48" aria-hidden="true" focusable="false"><path d="M20 0C8.95 0 0 8.95 0 20c0 15.2 18.1 26.75 18.86 27.28a1.75 1.75 0 0 0 2.28 0C21.9 46.75 40 35.2 40 20 40 8.95 31.05 0 20 0Z" fill="#0064E6"/><circle cx="20" cy="18" r="11" fill="#fff"/><circle cx="20" cy="18" r="5" fill="#0064E6"/></svg>';

	function sanitizeIconUrl(iconUrl) {
		return String(iconUrl).trim().replace(/["'<>\\]/g, '');
	}

	function createIcon(iconUrl) {
		var safeUrl = typeof iconUrl === 'string' ? sanitizeIconUrl(iconUrl) : '';
		var isCustom = safeUrl !== '';

		return L.divIcon({
			className: 'webdmitriev-map-marker' + (isCustom ? ' webdmitriev-map-marker--custom' : ''),
			html: isCustom
				? '<img class="webdmitriev-map-marker__image" src="' + safeUrl + '" width="40" height="48" alt="" aria-hidden="true">'
				: DEFAULT_ICON_SVG,
			iconSize: [40, 48],
			iconAnchor: [20, 46],
			popupAnchor: [0, -43]
		});
	}

	function defaultIconHtml() {
		return DEFAULT_ICON_SVG;
	}

	function createTiles() {
		return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
			maxZoom: 19,
			attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
		});
	}

	window.WebDmitrievMapUtils = {
		createIcon: createIcon,
		createTiles: createTiles,
		defaultIconHtml: defaultIconHtml
	};
})(window, window.L);
