(function (document, window, L, utils, strings) {
	'use strict';

	strings = strings || {};

	var MAX_SOCIAL_LINKS = 6;
	var MAX_LOCATIONS = 50;

	var mapState = {
		map: null,
		cards: [],
		active: null
	};

	function parseCoordinate(value) {
		var normalized = String(value).trim().replace(',', '.');
		var number = Number(normalized);
		return normalized !== '' && Number.isFinite(number) ? number : null;
	}

	function copyText(text) {
		function fallback() {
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

		if (navigator.clipboard && window.isSecureContext) {
			return navigator.clipboard.writeText(text).catch(fallback);
		}

		return fallback();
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
		var styles = ['standard', 'grayscale', 'light', 'contrast', 'dark'];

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

	function initLazyToggle() {
		var checkbox = document.getElementById('webdmitriev-map-lazy-load');
		var labelField = document.querySelector('[data-webdmitriev-map-lazy-label-field]');

		if (!checkbox || !labelField) {
			return;
		}

		function syncLabelField() {
			labelField.hidden = !checkbox.checked;
		}

		checkbox.addEventListener('change', syncLabelField);
		syncLabelField();
	}

	function getCardCoords(card) {
		var latitude = parseCoordinate(card.latField.value);
		var longitude = parseCoordinate(card.lngField.value);

		if (
			latitude === null || longitude === null ||
			latitude < -90 || latitude > 90 ||
			longitude < -180 || longitude > 180
		) {
			return null;
		}

		return { lat: latitude, lng: longitude };
	}

	function writeCoords(card, latlng) {
		card.latField.value = latlng.lat.toFixed(7);
		card.lngField.value = latlng.lng.toFixed(7);
	}

	function openCard(card) {
		card.el.classList.add('is-open');
		card.body.hidden = false;
		card.toggle.setAttribute('aria-expanded', 'true');
	}

	function closeCard(card) {
		card.el.classList.remove('is-open');
		card.body.hidden = true;
		card.toggle.setAttribute('aria-expanded', 'false');
	}

	function closeOtherCards(card) {
		mapState.cards.forEach(function (item) {
			if (item !== card && item.el.classList.contains('is-open')) {
				closeCard(item);
			}
		});
	}

	function syncActiveName() {
		var nameEl = document.querySelector('[data-webdmitriev-map-active-name]');

		if (!nameEl || !mapState.active) {
			return;
		}

		var value = mapState.active.nameField ? mapState.active.nameField.value.trim() : '';
		nameEl.textContent = value !== '' ? value : (strings.locationFallback || 'Location');
	}

	function setActiveCard(card, pan) {
		mapState.active = card;

		mapState.cards.forEach(function (item) {
			var isActive = item === card;
			item.el.classList.toggle('is-active', isActive);

			if (item.marker && item.marker.dragging) {
				if (isActive) {
					item.marker.dragging.enable();
				} else {
					item.marker.dragging.disable();
				}
			}
		});

		syncActiveName();

		if (pan !== false && card && card.marker && mapState.map) {
			mapState.map.panTo(card.marker.getLatLng());
		}
	}

	function createMarker(card) {
		var coords = getCardCoords(card) || mapState.map.getCenter();
		var iconInput = card.el.querySelector('[data-webdmitriev-map-icon-input]');

		var marker = L.marker(coords, {
			icon: utils.createIcon(iconInput ? iconInput.value : ''),
			draggable: false,
			title: strings.markerTitle || 'Drag the marker to change the coordinates',
			alt: strings.markerAlt || 'Draggable location marker',
			keyboard: true
		}).addTo(mapState.map);

		marker.on('dragend', function () {
			writeCoords(card, marker.getLatLng());
		});

		marker.on('click', function () {
			openCard(card);
			closeOtherCards(card);
			setActiveCard(card, false);
		});

		return marker;
	}

	function syncCardsOrder() {
		var container = document.querySelector('[data-webdmitriev-map-locations]');

		if (!container) {
			return;
		}

		var ordered = [];
		container.querySelectorAll('[data-webdmitriev-map-location]').forEach(function (el) {
			mapState.cards.forEach(function (card) {
				if (card.el === el) {
					ordered.push(card);
				}
			});
		});
		mapState.cards = ordered;

		mapState.cards.forEach(function (card, index) {
			var up = card.el.querySelector('[data-webdmitriev-map-location-up]');
			var down = card.el.querySelector('[data-webdmitriev-map-location-down]');

			if (up) {
				up.disabled = index === 0;
			}
			if (down) {
				down.disabled = index === mapState.cards.length - 1;
			}
		});
	}

	function generateLocationId() {
		var alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
		var existing = {};

		document.querySelectorAll('[data-webdmitriev-map-location-id-input]').forEach(function (input) {
			existing[input.value] = true;
		});

		var id = '';
		do {
			id = '';
			for (var i = 0; i < 6; i++) {
				id += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
			}
		} while (existing[id]);

		return id;
	}

	function assignLocationId(el) {
		var id = generateLocationId();
		var idInput = el.querySelector('[data-webdmitriev-map-location-id-input]');
		var idEl = el.querySelector('[data-webdmitriev-map-location-id]');

		if (idInput) {
			idInput.value = id;
		}
		if (idEl) {
			idEl.textContent = id;
		}

		return id;
	}

	function nextLocationIndex() {
		var container = document.querySelector('[data-webdmitriev-map-locations]');
		var max = -1;

		if (!container) {
			return 0;
		}

		container.querySelectorAll('[name]').forEach(function (node) {
			var match = /\[locations\]\[(\d+)\]\[/.exec(node.getAttribute('name') || '');
			if (match) {
				max = Math.max(max, parseInt(match[1], 10));
			}
		});

		return max + 1;
	}

	function moveCard(card, direction) {
		var container = card.el.parentNode;

		if (direction < 0 && card.el.previousElementSibling) {
			container.insertBefore(card.el, card.el.previousElementSibling);
		} else if (direction > 0 && card.el.nextElementSibling) {
			container.insertBefore(card.el.nextElementSibling, card.el);
		}

		syncCardsOrder();
	}

	function removeCard(card) {
		if (mapState.cards.length <= 1) {
			window.alert(strings.lastLocation || 'At least one location is required.');
			return;
		}

		if (!window.confirm(strings.confirmRemove || 'Remove this location?')) {
			return;
		}

		if (card.marker && mapState.map) {
			mapState.map.removeLayer(card.marker);
		}

		card.el.remove();
		mapState.cards = mapState.cards.filter(function (item) {
			return item !== card;
		});

		if (mapState.active === card && mapState.cards.length) {
			setActiveCard(mapState.cards[0], false);
		}

		syncCardsOrder();
	}

	function duplicateCard(card) {
		if (mapState.cards.length >= MAX_LOCATIONS) {
			return;
		}

		var template = document.querySelector('[data-webdmitriev-map-location-template]');

		if (!template) {
			return;
		}

		var index = nextLocationIndex();
		var fragment = template.content.cloneNode(true);
		var el = fragment.querySelector('[data-webdmitriev-map-location]');

		el.querySelectorAll('[name], [id], [for]').forEach(function (node) {
			['name', 'id', 'for'].forEach(function (attr) {
				if (node.hasAttribute(attr)) {
					node.setAttribute(attr, node.getAttribute(attr).replace(/__LINDEX__/g, String(index)));
				}
			});
		});

		// Copy the text field values from the source card.
		['name', 'address', 'link', 'latitude', 'longitude'].forEach(function (field) {
			var source = card.el.querySelector('[name$="[' + field + ']"]');
			var target = el.querySelector('[name$="[' + field + ']"]');

			if (source && target) {
				target.value = source.value;
			}
		});

		var sourceDescription = card.el.querySelector('textarea[name$="[description]"]');
		var targetDescription = el.querySelector('textarea[name$="[description]"]');
		if (sourceDescription && targetDescription) {
			targetDescription.value = sourceDescription.value;
		}

		var sourceIcon = card.el.querySelector('[data-webdmitriev-map-icon-input]');
		var targetIcon = el.querySelector('[data-webdmitriev-map-icon-input]');
		if (sourceIcon && targetIcon) {
			targetIcon.value = sourceIcon.value;
		}

		var titleEl = el.querySelector('[data-webdmitriev-map-location-title]');
		if (titleEl && card.nameField) {
			var name = card.nameField.value.trim();
			titleEl.textContent = name !== '' ? name : (strings.locationFallback || 'Location');
		}

		// Copy the social link rows.
		var sourceRows = card.el.querySelectorAll('[data-webdmitriev-map-social-row]');
		var rowsBox = el.querySelector('[data-webdmitriev-map-social-rows]');
		var socialTemplate = el.querySelector('[data-webdmitriev-map-social-template]');

		if (sourceRows.length && rowsBox && socialTemplate) {
			sourceRows.forEach(function (sourceRow, rowIndex) {
				var rowFragment = socialTemplate.content.cloneNode(true);
				var row = rowFragment.querySelector('[data-webdmitriev-map-social-row]');

				row.querySelectorAll('[name]').forEach(function (field) {
					field.name = field.name.replace(/__INDEX__/g, String(rowIndex));
				});

				var sourceIconInput = sourceRow.querySelector('[data-webdmitriev-map-social-icon]');
				var sourceUrl = sourceRow.querySelector('input[type="url"]');
				var sourceTab = sourceRow.querySelector('input[type="checkbox"]');

				var targetIconInput = row.querySelector('[data-webdmitriev-map-social-icon]');
				var targetUrl = row.querySelector('input[type="url"]');
				var targetTab = row.querySelector('input[type="checkbox"]');

				if (sourceIconInput && targetIconInput) {
					targetIconInput.value = sourceIconInput.value;

					var preview = row.querySelector('[data-webdmitriev-map-social-preview]');
					if (preview && sourceIconInput.value.trim() !== '') {
						preview.innerHTML = '<img src="' + sourceIconInput.value.trim().replace(/["'<>\\]/g, '') + '" alt="">';
					}
				}
				if (sourceUrl && targetUrl) {
					targetUrl.value = sourceUrl.value;
				}
				if (sourceTab && targetTab) {
					targetTab.checked = sourceTab.checked;
				}

				rowsBox.appendChild(row);
			});
		}

		// The duplicate gets a fresh ID: IDs must stay unique across locations.
		assignLocationId(el);

		card.el.parentNode.insertBefore(el, card.el.nextElementSibling);

		var newCard = bindCard(el);
		mapState.cards.push(newCard);

		if (mapState.map) {
			newCard.marker = createMarker(newCard);
		}

		// Refresh the marker icon preview and the marker itself.
		if (targetIcon) {
			targetIcon.dispatchEvent(new Event('input', { bubbles: true }));
		}

		openCard(newCard);
		closeOtherCards(newCard);
		setActiveCard(newCard);
		syncCardsOrder();

		el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
		if (newCard.nameField) {
			newCard.nameField.focus();
		}
	}

	function initIconControl(card) {
		var control = card.el.querySelector('[data-webdmitriev-map-icon-control]');

		if (!control || !utils) {
			return;
		}

		var iconInput = control.querySelector('[data-webdmitriev-map-icon-input]');
		var preview = control.querySelector('[data-webdmitriev-map-icon-preview]');
		var selectButton = control.querySelector('[data-webdmitriev-map-icon-select]');
		var removeButton = control.querySelector('[data-webdmitriev-map-icon-remove]');

		if (!iconInput || !preview || !selectButton || !removeButton) {
			return;
		}

		function refreshPreview() {
			var url = iconInput.value.trim();

			if (url !== '') {
				var safeUrl = url.replace(/["'<>\\]/g, '');
				preview.innerHTML = '<img src="' + safeUrl + '" alt="' + (strings.customIconAlt || 'Custom marker icon') + '">';
			} else {
				preview.innerHTML = utils.defaultIconHtml();
			}

			if (card.marker) {
				card.marker.setIcon(utils.createIcon(url));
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
					iconInput.value = attachment.url;
					refreshPreview();
				}
			});

			frame.open();
		});

		removeButton.addEventListener('click', function () {
			iconInput.value = '';
			refreshPreview();
		});

		iconInput.addEventListener('change', refreshPreview);
		iconInput.addEventListener('input', refreshPreview);
	}

	function initSocialLinks(container) {
		if (!container) {
			return;
		}

		var rowsBox = container.querySelector('[data-webdmitriev-map-social-rows]');
		var addButton = container.querySelector('[data-webdmitriev-map-social-add]');
		var template = container.querySelector('[data-webdmitriev-map-social-template]');

		if (!rowsBox || !addButton || !template) {
			return;
		}

		var nextIndex = rowsBox.querySelectorAll('[data-webdmitriev-map-social-row]').length;

		function bindRow(row) {
			var iconInput = row.querySelector('[data-webdmitriev-map-social-icon]');
			var preview = row.querySelector('[data-webdmitriev-map-social-preview]');
			var selectButton = row.querySelector('[data-webdmitriev-map-social-select]');
			var removeButton = row.querySelector('[data-webdmitriev-map-social-remove]');

			function refreshPreview() {
				var url = iconInput.value.trim().replace(/["'<>\\]/g, '');
				preview.innerHTML = url !== '' ? '<img src="' + url + '" alt="">' : '';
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
						iconInput.value = attachment.url;
						refreshPreview();
					}
				});

				frame.open();
			});

			removeButton.addEventListener('click', function () {
				row.remove();
			});

			iconInput.addEventListener('input', refreshPreview);
			iconInput.addEventListener('change', refreshPreview);
		}

		rowsBox.querySelectorAll('[data-webdmitriev-map-social-row]').forEach(bindRow);

		addButton.addEventListener('click', function () {
			if (rowsBox.querySelectorAll('[data-webdmitriev-map-social-row]').length >= MAX_SOCIAL_LINKS) {
				return;
			}

			var fragment = template.content.cloneNode(true);
			var row = fragment.querySelector('[data-webdmitriev-map-social-row]');

			row.querySelectorAll('[name]').forEach(function (field) {
				field.name = field.name.replace(/__INDEX__/g, String(nextIndex));
			});

			nextIndex += 1;
			rowsBox.appendChild(row);
			bindRow(row);
			var urlField = row.querySelector('input[type="url"]');
			if (urlField) {
				urlField.focus();
			}
		});
	}

	function bindCard(el) {
		var card = {
			el: el,
			body: el.querySelector('[data-webdmitriev-map-location-body]'),
			toggle: el.querySelector('[data-webdmitriev-map-location-toggle]'),
			titleEl: el.querySelector('[data-webdmitriev-map-location-title]'),
			nameField: el.querySelector('[data-webdmitriev-map-location-name]'),
			latField: el.querySelector('[data-webdmitriev-map-lat]'),
			lngField: el.querySelector('[data-webdmitriev-map-lng]'),
			marker: null
		};

		if (card.titleEl && card.titleEl.textContent.trim() === '') {
			card.titleEl.textContent = strings.locationFallback || 'Location';
		}

		if (card.toggle) {
			card.toggle.addEventListener('click', function () {
				var isOpen = card.el.classList.toggle('is-open');
				card.body.hidden = !isOpen;
				card.toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');

				if (isOpen) {
					closeOtherCards(card);
					setActiveCard(card);
				}
			});
		}

		if (card.nameField && card.titleEl) {
			card.nameField.addEventListener('input', function () {
				var value = card.nameField.value.trim();
				card.titleEl.textContent = value !== '' ? value : (strings.locationFallback || 'Location');

				if (mapState.active === card) {
					syncActiveName();
				}
			});
		}

		var locateButton = el.querySelector('[data-webdmitriev-map-locate]');
		if (locateButton) {
			locateButton.addEventListener('click', function () {
				openCard(card);
				closeOtherCards(card);
				setActiveCard(card);

				var picker = document.querySelector('.webdmitriev-map-admin__picker');
				if (picker) {
					picker.scrollIntoView({ behavior: 'smooth', block: 'start' });
					picker.classList.add('is-flashed');
					window.setTimeout(function () {
						picker.classList.remove('is-flashed');
					}, 1600);
				}
			});
		}

		var upButton = el.querySelector('[data-webdmitriev-map-location-up]');
		var downButton = el.querySelector('[data-webdmitriev-map-location-down]');
		var removeButton = el.querySelector('[data-webdmitriev-map-location-remove]');
		var duplicateButton = el.querySelector('[data-webdmitriev-map-location-duplicate]');
		var copyIdButton = el.querySelector('[data-webdmitriev-map-location-copy-id]');
		var idInput = el.querySelector('[data-webdmitriev-map-location-id-input]');

		if (copyIdButton && idInput) {
			copyIdButton.addEventListener('click', function () {
				var id = idInput.value.trim();

				if (!id) {
					return;
				}

				copyText(id).then(function () {
					copyIdButton.classList.add('is-copied');
					window.setTimeout(function () {
						copyIdButton.classList.remove('is-copied');
					}, 1600);
				});
			});
		}

		if (duplicateButton) {
			duplicateButton.addEventListener('click', function () {
				duplicateCard(card);
			});
		}
		if (upButton) {
			upButton.addEventListener('click', function () {
				moveCard(card, -1);
			});
		}
		if (downButton) {
			downButton.addEventListener('click', function () {
				moveCard(card, 1);
			});
		}
		if (removeButton) {
			removeButton.addEventListener('click', function () {
				removeCard(card);
			});
		}

		[card.latField, card.lngField].forEach(function (field) {
			if (!field) {
				return;
			}
			field.addEventListener('change', function () {
				var coords = getCardCoords(card);

				if (coords && card.marker && mapState.map) {
					card.marker.setLatLng(coords);
					mapState.map.panTo(coords);
				}
			});
		});

		initSocialLinks(el.querySelector('[data-webdmitriev-map-social]'));
		initIconControl(card);

		return card;
	}

	function initCards() {
		document.querySelectorAll('[data-webdmitriev-map-location]').forEach(function (el) {
			mapState.cards.push(bindCard(el));
		});
		syncCardsOrder();
	}

	function initLocationAdd() {
		var addButton = document.querySelector('[data-webdmitriev-map-location-add]');
		var template = document.querySelector('[data-webdmitriev-map-location-template]');
		var container = document.querySelector('[data-webdmitriev-map-locations]');

		if (!addButton || !template || !container) {
			return;
		}

		addButton.addEventListener('click', function () {
			if (mapState.cards.length >= MAX_LOCATIONS) {
				return;
			}

			var index = nextLocationIndex();
			var fragment = template.content.cloneNode(true);
			var el = fragment.querySelector('[data-webdmitriev-map-location]');

			el.querySelectorAll('[name], [id], [for]').forEach(function (node) {
				['name', 'id', 'for'].forEach(function (attr) {
					if (node.hasAttribute(attr)) {
						node.setAttribute(attr, node.getAttribute(attr).replace(/__LINDEX__/g, String(index)));
					}
				});
			});

			assignLocationId(el);

			container.appendChild(el);

			var card = bindCard(el);
			mapState.cards.push(card);

			if (mapState.map) {
				card.marker = createMarker(card);
				var center = mapState.map.getCenter();
				card.marker.setLatLng(center);
				writeCoords(card, center);
			}

			openCard(card);
			closeOtherCards(card);
			setActiveCard(card);
			syncCardsOrder();

			el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
			if (card.nameField) {
				card.nameField.focus();
			}
		});
	}

	function initMap() {
		var container = document.getElementById('webdmitriev-map-admin-map');
		var zoomField = document.getElementById('webdmitriev-map-zoom');

		if (!container || !zoomField || !L || !utils) {
			return;
		}

		var zoom = parseInt(zoomField.value, 10) || 16;
		var center = null;

		mapState.cards.forEach(function (card) {
			if (!center) {
				center = getCardCoords(card);
			}
		});

		if (!center) {
			center = { lat: 55.751244, lng: 37.618423 };
		}

		var map = L.map(container).setView([center.lat, center.lng], zoom);
		map.attributionControl.setPrefix(false);
		utils.createTiles().addTo(map);
		mapState.map = map;

		mapState.cards.forEach(function (card) {
			card.marker = createMarker(card);
		});

		var fitCheckbox = document.getElementById('webdmitriev-map-fit-bounds');

		function fitAllMarkers() {
			var markers = mapState.cards.map(function (card) {
				return card.marker;
			}).filter(Boolean);

			if (markers.length < 2) {
				return;
			}

			var group = L.featureGroup(markers);
			map.fitBounds(group.getBounds(), {
				padding: [24, 24],
				maxZoom: parseInt(zoomField.value, 10) || 16
			});
		}

		function centerOnMain() {
			var coords = mapState.cards.length ? getCardCoords(mapState.cards[0]) : null;

			if (coords) {
				map.setView([coords.lat, coords.lng], parseInt(zoomField.value, 10) || 16);
			}
		}

		if (!fitCheckbox || fitCheckbox.checked) {
			fitAllMarkers();
		} else {
			centerOnMain();
		}

		if (fitCheckbox) {
			fitCheckbox.addEventListener('change', function () {
				if (fitCheckbox.checked) {
					fitAllMarkers();
				} else {
					centerOnMain();
				}
			});
		}

		if (mapState.cards.length) {
			setActiveCard(mapState.cards[0], false);
		}

		map.on('click', function (event) {
			if (!mapState.active || !mapState.active.marker) {
				return;
			}
			mapState.active.marker.setLatLng(event.latlng);
			writeCoords(mapState.active, event.latlng);
		});

		map.on('zoomend', function () {
			zoomField.value = map.getZoom();
		});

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

	function initGeocodeSearch() {
		var input = document.querySelector('[data-webdmitriev-map-geocode-input]');
		var submit = document.querySelector('[data-webdmitriev-map-geocode-submit]');
		var resultsBox = document.querySelector('[data-webdmitriev-map-geocode-results]');

		if (!input || !submit || !resultsBox) {
			return;
		}

		var searching = false;

		function showStatus(text) {
			resultsBox.innerHTML = '';
			var status = document.createElement('p');
			status.className = 'webdmitriev-map-geocode-results__status';
			status.setAttribute('role', 'status');
			status.textContent = text;
			resultsBox.appendChild(status);
			resultsBox.hidden = false;
		}

		function hideResults() {
			resultsBox.hidden = true;
			resultsBox.innerHTML = '';
		}

		function chooseResult(item) {
			var latitude = parseFloat(item.lat);
			var longitude = parseFloat(item.lon);

			if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
				return;
			}

			var card = mapState.active;

			if (card && card.marker && mapState.map && window.L) {
				var position = window.L.latLng(latitude, longitude);
				card.marker.setLatLng(position);
				writeCoords(card, position);
				mapState.map.setView(position, Math.max(mapState.map.getZoom(), 16));
			}

			hideResults();
			input.focus();
		}

		function renderResults(items) {
			resultsBox.innerHTML = '';
			var list = document.createElement('ul');
			list.className = 'webdmitriev-map-geocode-results__list';

			items.forEach(function (item) {
				var entry = document.createElement('li');
				var button = document.createElement('button');
				button.type = 'button';
				button.textContent = item.display_name;
				button.addEventListener('click', function () {
					chooseResult(item);
				});
				entry.appendChild(button);
				list.appendChild(entry);
			});

			resultsBox.appendChild(list);
			resultsBox.hidden = false;
		}

		function search() {
			var query = input.value.trim();

			if (!query || searching) {
				return;
			}

			searching = true;
			submit.disabled = true;
			showStatus(strings.geocodeSearching || 'Searching…');

			var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=' + encodeURIComponent(query);
			if (strings.geocodeLanguage) {
				url += '&accept-language=' + encodeURIComponent(strings.geocodeLanguage);
			}

			fetch(url).then(function (response) {
				if (!response.ok) {
					throw new Error('HTTP ' + response.status);
				}
				return response.json();
			}).then(function (items) {
				if (!items || !items.length) {
					showStatus(strings.geocodeNoResults || 'No results found.');
				} else {
					renderResults(items);
				}
			}).catch(function () {
				showStatus(strings.geocodeError || 'The search request failed. Try again.');
			}).finally(function () {
				searching = false;
				submit.disabled = false;
			});
		}

		submit.addEventListener('click', search);
		input.addEventListener('keydown', function (event) {
			if (event.key === 'Enter') {
				event.preventDefault();
				search();
			}
			if (event.key === 'Escape') {
				hideResults();
			}
		});
		document.addEventListener('click', function (event) {
			if (!resultsBox.hidden && !resultsBox.contains(event.target) && event.target !== input && event.target !== submit) {
				hideResults();
			}
		});
	}

	function init() {
		initMapStyle();
		initCards();
		initMap();
		initLocationAdd();
		initCopyButton();
		initHeightUnit();
		initLazyToggle();
		initGeocodeSearch();
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})(document, window, window.L, window.WebDmitrievMapUtils, window.WebDmitrievMapAdminStrings);
