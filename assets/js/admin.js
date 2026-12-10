(function (document, window, L, utils, strings) {
	'use strict';

	strings = strings || {};

	var adminMarker = null;

	function parseCoordinate(value) {
		var normalized = String(value).trim().replace(',', '.');
		var number = Number(normalized);
		return normalized !== '' && Number.isFinite(number) ? number : null;
	}

	function copyText(text) {
		if (navigator.clipboard && window.isSecureContext) {
			return navigator.clipboard.writeText(text);
		}

		return new Promise(function (resolve, reject) {
			var textarea = document.createElement('textarea');
			textarea.value = text;
			textarea.setAttribute('readonly', '');
			textarea.style.position = 'fixed';
			textarea.style.opacity = '0';
			document.body.appendChild(textarea);
			textarea.select();

			if (document.execCommand('copy')) {
				resolve();
			} else {
				reject(new Error('Copy failed'));
			}

			document.body.removeChild(textarea);
		});
	}

	function initCopyButton() {
		var button = document.querySelector('[data-webdmitriev-map-copy]');
		var feedback = document.querySelector('[data-webdmitriev-map-copied]');
		var shortcode = document.getElementById('webdmitriev-map-shortcode');

		if (!button || !feedback || !shortcode) {
			return;
		}

		button.addEventListener('click', function () {
			copyText(shortcode.textContent.trim()).then(function () {
				feedback.textContent = strings.copied || 'Copied';
				button.disabled = true;
				window.setTimeout(function () {
					feedback.textContent = '';
					button.disabled = false;
				}, 1800);
			}).catch(function () {
				feedback.textContent = strings.copyError || 'Copy the shortcode manually.';
			});
		});
	}

	function initHeightUnit() {
		var heightField = document.getElementById('webdmitriev-map-height');
		var unitField = document.getElementById('webdmitriev-map-height-unit');

		if (!heightField || !unitField) {
			return;
		}

		function syncHeightRange() {
			var isPercent = unitField.value === '%';
			var min = isPercent ? 10 : 200;
			var max = isPercent ? 100 : 1200;
			var value = parseInt(heightField.value, 10);

			heightField.min = min;
			heightField.max = max;

			if (!Number.isFinite(value) || value < min || value > max) {
				heightField.value = isPercent ? 100 : 400;
			}
		}

		unitField.addEventListener('change', syncHeightRange);
		syncHeightRange();
	}

	function initMapStyle() {
		var styleField = document.getElementById('webdmitriev-map-style');
		var container = document.getElementById('webdmitriev-map-admin-map');
		var styles = ['standard', 'grayscale', 'light', 'contrast'];

		if (!styleField || !container) {
			return;
		}

		function syncMapStyle() {
			var style = styles.indexOf(styleField.value) !== -1 ? styleField.value : 'standard';

			styles.forEach(function (item) {
				container.classList.remove('webdmitriev-map--style-' + item);
			});
			container.classList.add('webdmitriev-map--style-' + style);
		}

		styleField.addEventListener('change', syncMapStyle);
		syncMapStyle();
	}

	function initMap() {
		var container = document.getElementById('webdmitriev-map-admin-map');
		var latitudeField = document.getElementById('webdmitriev-map-latitude');
		var longitudeField = document.getElementById('webdmitriev-map-longitude');
		var zoomField = document.getElementById('webdmitriev-map-zoom');

		if (!container || !latitudeField || !longitudeField || !zoomField || !L || !utils) {
			return;
		}

		var latitude = parseCoordinate(latitudeField.value);
		var longitude = parseCoordinate(longitudeField.value);
		var zoom = parseInt(zoomField.value, 10) || 16;

		if (latitude === null || longitude === null) {
			latitude = 55.751244;
			longitude = 37.618423;
		}

		var map = L.map(container).setView([latitude, longitude], zoom);
		map.attributionControl.setPrefix(false);
		utils.createTiles().addTo(map);

		var iconField = document.getElementById('webdmitriev-map-icon');
		var marker = L.marker([latitude, longitude], {
			icon: utils.createIcon(iconField ? iconField.value : ''),
			draggable: true,
			title: strings.markerTitle || 'Drag the marker to change the coordinates',
			alt: strings.markerAlt || 'Draggable location marker',
			keyboard: true
		}).addTo(map);

		adminMarker = marker;

		function updateFields(position) {
			latitudeField.value = position.lat.toFixed(7);
			longitudeField.value = position.lng.toFixed(7);
		}

		marker.on('dragend', function () {
			updateFields(marker.getLatLng());
		});

		map.on('click', function (event) {
			marker.setLatLng(event.latlng);
			updateFields(event.latlng);
		});

		map.on('zoomend', function () {
			zoomField.value = map.getZoom();
		});

		function updatePositionFromFields() {
			var nextLatitude = parseCoordinate(latitudeField.value);
			var nextLongitude = parseCoordinate(longitudeField.value);

			if (nextLatitude === null || nextLongitude === null || nextLatitude < -90 || nextLatitude > 90 || nextLongitude < -180 || nextLongitude > 180) {
				return;
			}

			var nextPosition = L.latLng(nextLatitude, nextLongitude);
			marker.setLatLng(nextPosition);
			map.panTo(nextPosition);
		}

		latitudeField.addEventListener('change', updatePositionFromFields);
		longitudeField.addEventListener('change', updatePositionFromFields);
		zoomField.addEventListener('change', function () {
			var nextZoom = parseInt(zoomField.value, 10);
			if (nextZoom >= 1 && nextZoom <= 19) {
				map.setZoom(nextZoom);
			}
		});

		window.requestAnimationFrame(function () {
			map.invalidateSize();
		});
	}

	function initIconPicker() {
		var iconField = document.getElementById('webdmitriev-map-icon');
		var preview = document.getElementById('webdmitriev-map-icon-preview');
		var selectButton = document.querySelector('[data-webdmitriev-map-icon-select]');
		var removeButton = document.querySelector('[data-webdmitriev-map-icon-remove]');

		if (!iconField || !preview || !selectButton || !removeButton || !utils) {
			return;
		}

		function refreshPreview() {
			var url = iconField.value.trim();

			if (url !== '') {
				var safeUrl = url.replace(/["'<>\\]/g, '');
				preview.innerHTML = '<img src="' + safeUrl + '" alt="' + (strings.customIconAlt || 'Custom marker icon') + '">';
			} else {
				preview.innerHTML = utils.defaultIconHtml();
			}

			if (adminMarker) {
				adminMarker.setIcon(utils.createIcon(url));
			}
		}

		selectButton.addEventListener('click', function () {
			if (!window.wp || !wp.media) {
				return;
			}

			var frame = wp.media({
				title: strings.selectIconTitle || 'Select marker icon',
				button: {
					text: strings.selectIconButton || 'Use this icon'
				},
				library: {
					type: 'image'
				},
				multiple: false
			});

			frame.on('select', function () {
				var attachment = frame.state().get('selection').first().toJSON();

				if (attachment && attachment.url) {
					iconField.value = attachment.url;
					refreshPreview();
				}
			});

			frame.open();
		});

		removeButton.addEventListener('click', function () {
			iconField.value = '';
			refreshPreview();
		});

		iconField.addEventListener('change', refreshPreview);
		iconField.addEventListener('input', refreshPreview);
	}

	function init() {
		initMapStyle();
		initMap();
		initCopyButton();
		initHeightUnit();
		initIconPicker();
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})(document, window, window.L, window.WebDmitrievMapUtils, window.WebDmitrievMapAdminStrings);
