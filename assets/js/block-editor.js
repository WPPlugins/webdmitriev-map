(function (wp, blockData) {
	'use strict';

	if (!wp.blocks || !wp.element || !wp.blockEditor || !wp.components || !wp.i18n) {
		return;
	}

	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var __ = wp.i18n.__;
	var InspectorControls = wp.blockEditor.InspectorControls;
	var useBlockProps = wp.blockEditor.useBlockProps;
	var PanelBody = wp.components.PanelBody;
	var TextControl = wp.components.TextControl;
	var SelectControl = wp.components.SelectControl;
	var RangeControl = wp.components.RangeControl;
	var ExternalLink = wp.components.ExternalLink;

	blockData = blockData || {};

	var pinSvg = function (width, height) {
		return el('svg', {
			viewBox: '0 0 40 48',
			width: String(width),
			height: String(height),
			'aria-hidden': 'true',
			focusable: 'false'
		},
			el('path', {
				d: 'M20 0C8.95 0 0 8.95 0 20c0 15.2 18.1 26.75 18.86 27.28a1.75 1.75 0 0 0 2.28 0C21.9 46.75 40 35.2 40 20 40 8.95 31.05 0 20 0Z',
				fill: '#0064E6'
			}),
			el('circle', { cx: '20', cy: '18', r: '11', fill: '#fff' }),
			el('circle', { cx: '20', cy: '18', r: '5', fill: '#0064E6' })
		);
	};

	// Kiwi mascot silhouette (assets/images/kiwi.svg), used as the block icon badge.
	var KIWI_PATH = 'M363.432,28.258c-94.14-6.275-152.797,48.358-166.302,69.029c-17.782,27.199-31.386,6.276-78.446,13.596c-47.061,7.328-75.305,32.43-76.35,80.526c-0.27,12.299,4.502,24.778,12.272,35.114c-19.619,49.555-43.775,120.448-54.3,190.909c-2.592,14.55,12.01,10.335,15.639,1.584c4.736-11.362,30.819-98.902,67.382-170.686c9.337,3.348,24.39,7.814,34.645,7.436c24.354-0.918,50.914-15.189,65.562-8.913c14.64,6.276,93.33,45.818,106.672,49.15c16.746,4.186,48.808,30.918,48.808,38.228c0,7.33,1.098,18.79,1.396,31.845c0.278,11.83,7.733,20.843,20.122,25.768c-1.711,9.381-6.42,30.089-15.936,41.182c-12.542,14.64-56.478,18.817-56.478,33.465c0,13.523,33.853,5.645,39.056,4.368c-1.504,0.512-4.718,2.539-1.404,10.272c6.284,14.649,43.927-27.19,43.927-27.19l18.754-58.315c11.272-1.206,21.636-5.888,27.272-14.91c10.453-16.71,14.496-26.488,23.004-41.821c10.462-18.826,71.118-56.406,73.216-142.245C514.042,110.883,457.563,34.533,363.432,28.258z';

	// Pin icon with the kiwi mascot badge in the bottom-right corner.
	var icon = el('span', {
		style: {
			position: 'relative',
			display: 'inline-flex',
			width: '24px',
			height: '24px'
		}
	},
		pinSvg(20, 24),
		el('span', {
			'aria-hidden': 'true',
			style: {
				position: 'absolute',
				right: '-6px',
				bottom: '-6px',
				width: '17px',
				height: '17px',
				borderRadius: '50%',
				background: '#fff',
				boxShadow: '0 0 0 1.5px #fff',
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center'
			}
		},
			el('svg', {
				viewBox: '0 0 512 512',
				width: '11',
				height: '11',
				'aria-hidden': 'true',
				focusable: 'false'
			},
				el('path', { d: KIWI_PATH, fill: '#8B5A2B' })
			)
		)
	);

	wp.blocks.registerBlockType('webdmitriev-map/map', {
		icon: icon,

		edit: function (props) {
			var attributes = props.attributes;
			var setAttributes = props.setAttributes;
			var blockProps = useBlockProps({ className: 'webdmitriev-map-block-placeholder' });

			return el(Fragment, null,
				el(InspectorControls, null,
					el(PanelBody, {
						title: __('Map display', 'webdmitriev-map'),
						initialOpen: true
					},
						el(TextControl, {
							label: __('Height', 'webdmitriev-map'),
							help: __('Leave empty to use the value from the plugin settings.', 'webdmitriev-map'),
							type: 'number',
							min: 0,
							value: attributes.height,
							onChange: function (value) {
								setAttributes({ height: value });
							}
						}),
						el(SelectControl, {
							label: __('Height unit', 'webdmitriev-map'),
							value: attributes.heightUnit,
							options: [
								{ label: __('Default', 'webdmitriev-map'), value: '' },
								{ label: 'px', value: 'px' },
								{ label: '%', value: '%' }
							],
							onChange: function (value) {
								setAttributes({ heightUnit: value });
							}
						}),
						el(RangeControl, {
							label: __('Zoom', 'webdmitriev-map'),
							help: __('Reset to use the value from the plugin settings.', 'webdmitriev-map'),
							value: attributes.zoom,
							min: 1,
							max: 19,
							allowReset: true,
							onChange: function (value) {
								setAttributes({ zoom: value });
							}
						})
					),
					el(PanelBody, {
						title: __('Location', 'webdmitriev-map'),
						initialOpen: false
					},
						el(TextControl, {
							label: __('Location number', 'webdmitriev-map'),
							help: __('Show one location instead of all. Numbers match the list on the settings page; 0 or empty shows all locations.', 'webdmitriev-map'),
							type: 'number',
							min: 0,
							value: attributes.location,
							onChange: function (value) {
								var num = parseInt(value, 10);
								setAttributes({ location: Number.isFinite(num) && num > 0 ? num : undefined });
							}
						}),
						el('p', { className: 'webdmitriev-map-block__note' },
							__('The block displays the shared locations. Edit names, addresses, coordinates, and marker icons on the plugin settings page.', 'webdmitriev-map')
						),
						blockData.settingsUrl
							? el(ExternalLink, { href: blockData.settingsUrl }, __('Edit locations', 'webdmitriev-map'))
							: null
					)
				),
				el('div', blockProps,
					pinSvg(40, 48),
					el('span', { className: 'webdmitriev-map-block-placeholder__title' }, __('Kiwi Map', 'webdmitriev-map')),
					el('span', { className: 'webdmitriev-map-block-placeholder__note' }, __('The live map is shown on the frontend.', 'webdmitriev-map'))
				)
			);
		},

		save: function () {
			return null;
		}
	});
})(window.wp, window.WebDmitrievMapBlock);
