<?php
/**
 * Plugin Name:       WebDmitriev Map
 * Description:       A lightweight OpenStreetMap map with one custom location, a customizable marker icon, an interactive coordinate picker, and a shortcode.
 * Version:           2.6.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            webdmitriev
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       webdmitriev-map
 * Domain Path:       /languages
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

final class WebDmitriev_Map_Plugin {
	const VERSION            = '2.6.0';
	const LEAFLET_VER        = '1.9.4';
	const OPTION_NAME        = 'webdmitriev_map_settings';
	const LEGACY_OPTION_NAME = 'clinic_map_settings';

	private static $instance = null;
	private $map_counter     = 0;

	public static function instance() {
		if ( null === self::$instance ) {
			self::$instance = new self();
		}

		return self::$instance;
	}

	public static function activate() {
		if ( false !== get_option( self::OPTION_NAME, false ) ) {
			return;
		}

		$legacy = get_option( self::LEGACY_OPTION_NAME, false );
		if ( ! is_array( $legacy ) ) {
			return;
		}

		$height_unit = isset( $legacy['height_unit'] ) && '%' === $legacy['height_unit'] ? '%' : 'px';
		$height      = isset( $legacy['height'] ) ? absint( $legacy['height'] ) : 400;
		$name        = isset( $legacy['clinic_name'] ) ? sanitize_text_field( $legacy['clinic_name'] ) : '';

		$settings = array(
			'location_name' => '' !== $name ? $name : 'My location',
			'address'       => isset( $legacy['address'] ) ? sanitize_text_field( $legacy['address'] ) : '',
			'link'          => isset( $legacy['link'] ) && is_string( $legacy['link'] ) ? esc_url_raw( $legacy['link'] ) : '',
			'latitude'      => isset( $legacy['latitude'] ) && is_numeric( $legacy['latitude'] ) ? (float) $legacy['latitude'] : 55.751244,
			'longitude'     => isset( $legacy['longitude'] ) && is_numeric( $legacy['longitude'] ) ? (float) $legacy['longitude'] : 37.618423,
			'zoom'          => min( 19, max( 1, isset( $legacy['zoom'] ) ? absint( $legacy['zoom'] ) : 16 ) ),
			'height'        => '%' === $height_unit ? min( 100, max( 10, $height ) ) : min( 1200, max( 200, $height ) ),
			'height_unit'   => $height_unit,
			'map_style'     => 'standard',
		);

		add_option( self::OPTION_NAME, $settings, '', 'no' );
	}

	private function __construct() {
		add_action( 'init', array( $this, 'register_shortcode' ), 20 );
		add_action( 'init', array( $this, 'register_block' ), 25 );
		add_action( 'wp_enqueue_scripts', array( $this, 'register_frontend_assets' ) );
		add_action( 'admin_init', array( $this, 'register_settings' ) );
		add_action( 'admin_menu', array( $this, 'register_admin_page' ) );
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_admin_assets' ) );
		add_filter( 'allowed_block_types_all', array( $this, 'filter_allowed_block_types' ), 10, 1 );
		add_filter( 'block_categories_all', array( $this, 'register_block_category' ), 10, 1 );
		add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), array( $this, 'add_settings_link' ) );
	}

	public function defaults() {
		return array(
			'location_name' => __( 'My location', 'webdmitriev-map' ),
			'address'       => '',
			'link'          => '',
			'description'   => '',
			'social_links'  => array(),
			'latitude'      => 55.751244,
			'longitude'     => 37.618423,
			'zoom'          => 16,
			'height'        => 400,
			'height_unit'   => 'px',
			'map_style'     => 'standard',
			'marker_icon'   => '',
			'block_enabled'      => true,
			'lazy_load'          => false,
			'lazy_button_label'  => '',
		);
	}

	public function get_settings() {
		$saved = get_option( self::OPTION_NAME, array() );

		if ( ! is_array( $saved ) ) {
			$saved = array();
		}

		return wp_parse_args( $saved, $this->defaults() );
	}

	public function register_shortcode() {
		add_shortcode( 'webdmitriev_map', array( $this, 'render_shortcode' ) );

		// Keep maps created by Clinic Map 1.x working after the upgrade.
		if ( ! shortcode_exists( 'clinic_map' ) ) {
			add_shortcode( 'clinic_map', array( $this, 'render_shortcode' ) );
		}
	}

	public function register_block() {
		if ( ! function_exists( 'register_block_type' ) ) {
			return;
		}

		wp_register_script(
			'webdmitriev-map-block-editor',
			plugins_url( 'assets/js/block-editor.js', __FILE__ ),
			array( 'wp-blocks', 'wp-element', 'wp-i18n', 'wp-block-editor', 'wp-components' ),
			(string) filemtime( plugin_dir_path( __FILE__ ) . 'assets/js/block-editor.js' ),
			true
		);

		wp_localize_script(
			'webdmitriev-map-block-editor',
			'WebDmitrievMapBlock',
			array(
				'settingsUrl' => admin_url( 'admin.php?page=webdmitriev-map' ),
			)
		);

		wp_set_script_translations( 'webdmitriev-map-block-editor', 'webdmitriev-map', plugin_dir_path( __FILE__ ) . 'languages' );

		register_block_type(
			__DIR__ . '/block.json',
			array(
				'render_callback' => array( $this, 'render_block' ),
			)
		);
	}

	public function render_block( $attributes ) {
		$atts = array();

		if ( isset( $attributes['height'] ) && '' !== trim( (string) $attributes['height'] ) ) {
			$atts['height'] = $attributes['height'];
		}

		if ( isset( $attributes['heightUnit'] ) && in_array( $attributes['heightUnit'], array( 'px', '%' ), true ) ) {
			$atts['height_unit'] = $attributes['heightUnit'];
		}

		if ( isset( $attributes['zoom'] ) && is_numeric( $attributes['zoom'] ) ) {
			$atts['zoom'] = absint( $attributes['zoom'] );
		}

		$html = $this->render_shortcode( $atts );

		if ( function_exists( 'get_block_wrapper_attributes' ) ) {
			return sprintf( '<div %s>%s</div>', get_block_wrapper_attributes(), $html );
		}

		return $html;
	}

	public function filter_allowed_block_types( $allowed ) {
		$settings = $this->get_settings();

		if ( ! empty( $settings['block_enabled'] ) ) {
			return $allowed;
		}

		if ( ! is_array( $allowed ) ) {
			$allowed = array_keys( WP_Block_Type_Registry::get_instance()->get_all_registered() );
		}

		return array_values( array_diff( $allowed, array( 'webdmitriev-map/map' ) ) );
	}

	public function register_block_category( $categories ) {
		foreach ( $categories as $category ) {
			if ( isset( $category['slug'] ) && 'kiwi-blocks' === $category['slug'] ) {
				return $categories;
			}
		}

		array_unshift(
			$categories,
			array(
				'slug'  => 'kiwi-blocks',
				'title' => __( 'Kiwi blocks', 'webdmitriev-map' ),
				'icon'  => null,
			)
		);

		return $categories;
	}

	public function register_frontend_assets() {
		static $registered = false;

		if ( $registered ) {
			return;
		}
		$registered = true;

		wp_register_style(
			'webdmitriev-map-leaflet',
			plugins_url( 'assets/leaflet/leaflet.css', __FILE__ ),
			array(),
			self::LEAFLET_VER
		);

		wp_register_style(
			'webdmitriev-map-frontend',
			plugins_url( 'assets/css/frontend.css', __FILE__ ),
			array( 'webdmitriev-map-leaflet' ),
			self::VERSION
		);

		wp_register_script(
			'webdmitriev-map-leaflet',
			plugins_url( 'assets/leaflet/leaflet.js', __FILE__ ),
			array(),
			self::LEAFLET_VER,
			true
		);

		wp_register_script(
			'webdmitriev-map-utils',
			plugins_url( 'assets/js/map-utils.js', __FILE__ ),
			array( 'webdmitriev-map-leaflet' ),
			self::VERSION,
			true
		);

		wp_register_script(
			'webdmitriev-map-frontend',
			plugins_url( 'assets/js/frontend.js', __FILE__ ),
			array( 'webdmitriev-map-utils' ),
			self::VERSION,
			true
		);

		wp_localize_script(
			'webdmitriev-map-frontend',
			'WebDmitrievMapStrings',
			array(
				'error'       => __( 'The map could not be loaded.', 'webdmitriev-map' ),
				'markerTitle' => __( 'Show location details', 'webdmitriev-map' ),
				'markerAlt'   => __( 'Location marker', 'webdmitriev-map' ),
			)
		);

		global $post;
		if (
			! is_admin() &&
			$post instanceof WP_Post &&
			(
				has_shortcode( $post->post_content, 'webdmitriev_map' ) ||
				has_shortcode( $post->post_content, 'clinic_map' ) ||
				( function_exists( 'has_block' ) && has_block( 'webdmitriev-map/map', $post ) )
			)
		) {
			wp_enqueue_style( 'webdmitriev-map-frontend' );
			wp_enqueue_script( 'webdmitriev-map-frontend' );
		}
	}

	public function render_shortcode( $atts ) {
		$this->register_frontend_assets();

		wp_enqueue_style( 'webdmitriev-map-frontend' );
		wp_enqueue_script( 'webdmitriev-map-frontend' );

		$settings = $this->get_settings();
		$atts     = shortcode_atts(
			array(
				'height'      => $settings['height'],
				'height_unit' => $settings['height_unit'],
				'zoom'        => $settings['zoom'],
			),
			$atts,
			'webdmitriev_map'
		);

		$height_input = is_scalar( $atts['height'] ) ? trim( (string) $atts['height'] ) : '';
		$height_unit  = $this->normalize_height_unit( $atts['height_unit'] );

		if ( '%' === substr( $height_input, -1 ) ) {
			$height_unit  = '%';
			$height_input = rtrim( $height_input, ' %' );
		}

		$height    = absint( $height_input );
		$height    = '%' === $height_unit ? min( 100, max( 10, $height ) ) : min( 1200, max( 200, $height ) );
		$zoom      = min( 19, max( 1, absint( $atts['zoom'] ) ) );
		$map_style = $this->normalize_map_style( $settings['map_style'] );
		$lazy      = ! empty( $settings['lazy_load'] );
		$lazy_label = isset( $settings['lazy_button_label'] ) && '' !== trim( (string) $settings['lazy_button_label'] )
			? trim( (string) $settings['lazy_button_label'] )
			: __( 'Load map', 'webdmitriev-map' );
		$map_class = 'webdmitriev-map webdmitriev-map--style-' . $map_style . ' clinic-map';
		if ( $lazy ) {
			$map_class .= ' webdmitriev-map--lazy';
		}
		$map_id = 'webdmitriev-map-' . ++$this->map_counter;

		ob_start();
		?>
		<div
			id="<?php echo esc_attr( $map_id ); ?>"
			class="<?php echo esc_attr( $map_class ); ?>"
			style="--webdmitriev-map-height: <?php echo esc_attr( $height . $height_unit ); ?>; --clinic-map-height: <?php echo esc_attr( $height . $height_unit ); ?>;"
			data-webdmitriev-map
			data-clinic-map
			data-latitude="<?php echo esc_attr( $settings['latitude'] ); ?>"
			data-longitude="<?php echo esc_attr( $settings['longitude'] ); ?>"
			data-zoom="<?php echo esc_attr( $zoom ); ?>"
			data-marker-icon="<?php echo esc_attr( $settings['marker_icon'] ); ?>"
			<?php if ( $lazy ) : ?>
				data-lazy="true"
			<?php endif; ?>
			role="region"
			aria-label="<?php echo esc_attr( sprintf( /* translators: %s: location name. */ __( 'Map: %s', 'webdmitriev-map' ), $settings['location_name'] ) ); ?>"
		><?php if ( $lazy ) : ?><button type="button" class="webdmitriev-map__lazy" data-webdmitriev-map-lazy aria-label="<?php echo esc_attr( sprintf( /* translators: %s: location name. */ __( 'Load the interactive map: %s', 'webdmitriev-map' ), $settings['location_name'] ) ); ?>">
				<svg class="webdmitriev-map__lazy-pin" viewBox="0 0 40 48" width="40" height="48" aria-hidden="true" focusable="false"><path d="M20 0C8.95 0 0 8.95 0 20c0 15.2 18.1 26.75 18.86 27.28a1.75 1.75 0 0 0 2.28 0C21.9 46.75 40 35.2 40 20 40 8.95 31.05 0 20 0Z" fill="#0064E6"/><circle cx="20" cy="18" r="11" fill="#fff"/><circle cx="20" cy="18" r="5" fill="#0064E6"/></svg>
				<span class="webdmitriev-map__lazy-title"><?php echo esc_html( $settings['location_name'] ); ?></span>
				<span class="webdmitriev-map__lazy-action"><?php echo esc_html( $lazy_label ); ?></span>
			</button><?php endif; ?></div>
		<div id="<?php echo esc_attr( $map_id ); ?>-popup" class="webdmitriev-map__popup-source clinic-map__popup-source" hidden>
			<div class="webdmitriev-map-popup clinic-map-popup">
				<strong class="webdmitriev-map-popup__title clinic-map-popup__title"><?php echo esc_html( $settings['location_name'] ); ?></strong>
				<?php if ( '' !== $settings['address'] ) : ?>
					<span class="webdmitriev-map-popup__address clinic-map-popup__address"><?php echo esc_html( $settings['address'] ); ?></span>
				<?php endif; ?>
				<?php if ( '' !== $settings['description'] ) : ?>
					<span class="webdmitriev-map-popup__description"><?php echo nl2br( esc_html( $settings['description'] ) ); ?></span>
				<?php endif; ?>
				<?php if ( '' !== $settings['link'] ) : ?>
					<a class="webdmitriev-map-popup__link clinic-map-popup__link" href="<?php echo esc_url( $settings['link'] ); ?>"><?php esc_html_e( 'View location details', 'webdmitriev-map' ); ?></a>
				<?php endif; ?>
				<?php if ( ! empty( $settings['social_links'] ) && is_array( $settings['social_links'] ) ) : ?>
					<span class="webdmitriev-map-popup__social">
						<?php foreach ( $settings['social_links'] as $social ) : ?>
							<?php
							$social_url  = isset( $social['url'] ) ? $social['url'] : '';
							$social_host = wp_parse_url( $social_url, PHP_URL_HOST );
							$social_host = is_string( $social_host ) ? $social_host : $social_url;
							if ( '' === $social_url ) {
								continue;
							}
							?>
							<a class="webdmitriev-map-popup__social-link" href="<?php echo esc_url( $social_url ); ?>"<?php echo ! empty( $social['new_tab'] ) ? ' target="_blank" rel="noopener noreferrer"' : ''; ?> aria-label="<?php echo esc_attr( $social_host ); ?>">
								<?php if ( ! empty( $social['icon'] ) ) : ?>
									<img src="<?php echo esc_url( $social['icon'] ); ?>" alt="" loading="lazy">
								<?php else : ?>
									<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M10.59 13.41a1 1 0 0 0 1.41 1.41 3.98 3.98 0 0 0 5.66 0l3-3a4 4 0 1 0-5.66-5.66l-1.44 1.44a1 1 0 0 0 1.41 1.41l1.44-1.44a2 2 0 1 1 2.83 2.83l-3 3a2 2 0 0 1-2.83 0 1 1 0 0 0-1.41 1.41ZM13.41 10.59a1 1 0 0 0-1.41-1.41 3.98 3.98 0 0 0-5.66 0l-3 3a4 4 0 1 0 5.66 5.66l1.44-1.44a1 1 0 1 0-1.41-1.41l-1.44 1.44a2 2 0 1 1-2.83-2.83l3-3a2 2 0 0 1 2.83 0 1 1 0 0 0 1.41-1.41Z" fill="currentColor"/></svg>
								<?php endif; ?>
							</a>
						<?php endforeach; ?>
					</span>
				<?php endif; ?>
			</div>
		</div>
		<noscript><p class="webdmitriev-map__noscript clinic-map__noscript"><?php esc_html_e( 'Enable JavaScript to view the interactive map.', 'webdmitriev-map' ); ?></p></noscript>
		<?php
		return ob_get_clean();
	}

	public function register_settings() {
		register_setting(
			'webdmitriev_map_group',
			self::OPTION_NAME,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( $this, 'sanitize_settings' ),
				'default'           => $this->defaults(),
			)
		);
	}

	public function sanitize_settings( $input ) {
		$current = $this->get_settings();
		$output  = $current;
		$input   = is_array( $input ) ? $input : array();

		$name = isset( $input['location_name'] ) ? sanitize_text_field( $input['location_name'] ) : '';
		if ( '' === $name ) {
			add_settings_error(
				self::OPTION_NAME,
				'webdmitriev_map_name_required',
				__( 'Enter a location name. The previous name has been kept.', 'webdmitriev-map' )
			);
		} else {
			$output['location_name'] = $name;
		}

		$output['address'] = isset( $input['address'] ) ? sanitize_text_field( $input['address'] ) : '';
		$link              = isset( $input['link'] ) && is_string( $input['link'] ) ? trim( $input['link'] ) : '';
		$output['link']    = esc_url_raw( $link );

		$output['description'] = isset( $input['description'] ) ? sanitize_textarea_field( $input['description'] ) : '';
		$output['social_links'] = $this->sanitize_social_links( isset( $input['social_links'] ) ? $input['social_links'] : array() );

		$latitude = $this->normalize_coordinate( isset( $input['latitude'] ) ? $input['latitude'] : '' );
		if ( null === $latitude || $latitude < -90 || $latitude > 90 ) {
			add_settings_error(
				self::OPTION_NAME,
				'webdmitriev_map_latitude_invalid',
				__( 'Latitude must be a number between -90 and 90. The previous value has been kept.', 'webdmitriev-map' )
			);
		} else {
			$output['latitude'] = $latitude;
		}

		$longitude = $this->normalize_coordinate( isset( $input['longitude'] ) ? $input['longitude'] : '' );
		if ( null === $longitude || $longitude < -180 || $longitude > 180 ) {
			add_settings_error(
				self::OPTION_NAME,
				'webdmitriev_map_longitude_invalid',
				__( 'Longitude must be a number between -180 and 180. The previous value has been kept.', 'webdmitriev-map' )
			);
		} else {
			$output['longitude'] = $longitude;
		}

		$zoom                 = isset( $input['zoom'] ) ? absint( $input['zoom'] ) : $current['zoom'];
		$height               = isset( $input['height'] ) ? absint( $input['height'] ) : $current['height'];
		$height_unit          = isset( $input['height_unit'] ) ? $this->normalize_height_unit( $input['height_unit'] ) : $current['height_unit'];
		$output['zoom']        = min( 19, max( 1, $zoom ) );
		$output['height_unit'] = $height_unit;
		$output['height']      = '%' === $height_unit ? min( 100, max( 10, $height ) ) : min( 1200, max( 200, $height ) );
		$output['map_style']   = $this->normalize_map_style( isset( $input['map_style'] ) ? $input['map_style'] : $current['map_style'] );

		$icon_input = isset( $input['marker_icon'] ) && is_string( $input['marker_icon'] ) ? trim( $input['marker_icon'] ) : '';
		if ( '' === $icon_input ) {
			$output['marker_icon'] = '';
		} else {
			$icon_url  = esc_url_raw( $icon_input );
			$icon_path = wp_parse_url( $icon_url, PHP_URL_PATH );
			$icon_ext  = is_string( $icon_path ) ? strtolower( pathinfo( $icon_path, PATHINFO_EXTENSION ) ) : '';

			if ( '' === $icon_url || ! in_array( $icon_ext, array( 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg' ), true ) ) {
				add_settings_error(
					self::OPTION_NAME,
					'webdmitriev_map_icon_invalid',
					__( 'The marker icon must be a PNG, JPG, WEBP, GIF, or SVG image URL. The previous icon has been kept.', 'webdmitriev-map' )
				);
			} else {
				$output['marker_icon'] = $icon_url;
			}
		}

		$output['block_enabled'] = ! empty( $input['block_enabled'] );
		$output['lazy_load']     = ! empty( $input['lazy_load'] );

		$lazy_label = isset( $input['lazy_button_label'] ) ? sanitize_text_field( $input['lazy_button_label'] ) : '';
		$output['lazy_button_label'] = $lazy_label;

		return $output;
	}

	private function sanitize_social_links( $links ) {
		$output = array();

		if ( ! is_array( $links ) ) {
			return $output;
		}

		foreach ( $links as $link ) {
			if ( ! is_array( $link ) ) {
				continue;
			}

			$icon = isset( $link['icon'] ) && is_string( $link['icon'] ) ? esc_url_raw( trim( $link['icon'] ) ) : '';
			$url  = isset( $link['url'] ) && is_string( $link['url'] ) ? esc_url_raw( trim( $link['url'] ) ) : '';

			if ( '' === $url ) {
				continue;
			}

			$output[] = array(
				'icon'    => $icon,
				'url'     => $url,
				'new_tab' => ! empty( $link['new_tab'] ),
			);

			if ( count( $output ) >= 6 ) {
				break;
			}
		}

		return $output;
	}

	private function normalize_height_unit( $unit ) {
		return is_string( $unit ) && in_array( $unit, array( '%', 'percent' ), true ) ? '%' : 'px';
	}

	private function normalize_map_style( $style ) {
		$styles = array( 'standard', 'grayscale', 'light', 'contrast', 'dark' );

		return is_string( $style ) && in_array( $style, $styles, true ) ? $style : 'standard';
	}

	private function normalize_coordinate( $value ) {
		$value = trim( str_replace( ',', '.', (string) $value ) );

		if ( '' === $value || ! is_numeric( $value ) ) {
			return null;
		}

		return (float) $value;
	}

	public function register_admin_page() {
		add_menu_page(
			'WebDmitriev Map',
			'WebDmitriev Map',
			'manage_options',
			'webdmitriev-map',
			array( $this, 'render_admin_page' ),
			'dashicons-location-alt',
			80
		);
	}

	public function enqueue_admin_assets( $hook_suffix ) {
		if ( 'toplevel_page_webdmitriev-map' !== $hook_suffix ) {
			return;
		}

		wp_enqueue_media();

		wp_enqueue_style(
			'webdmitriev-map-leaflet',
			plugins_url( 'assets/leaflet/leaflet.css', __FILE__ ),
			array(),
			self::LEAFLET_VER
		);

		wp_enqueue_style(
			'webdmitriev-map-admin',
			plugins_url( 'assets/css/admin.css', __FILE__ ),
			array( 'webdmitriev-map-leaflet' ),
			self::VERSION
		);

		wp_enqueue_script(
			'webdmitriev-map-leaflet',
			plugins_url( 'assets/leaflet/leaflet.js', __FILE__ ),
			array(),
			self::LEAFLET_VER,
			true
		);

		wp_enqueue_script(
			'webdmitriev-map-utils',
			plugins_url( 'assets/js/map-utils.js', __FILE__ ),
			array( 'webdmitriev-map-leaflet' ),
			self::VERSION,
			true
		);

		wp_enqueue_script(
			'webdmitriev-map-admin',
			plugins_url( 'assets/js/admin.js', __FILE__ ),
			array( 'webdmitriev-map-utils' ),
			self::VERSION,
			true
		);

		wp_localize_script(
			'webdmitriev-map-admin',
			'WebDmitrievMapAdminStrings',
			array(
				'copied'          => __( 'Copied', 'webdmitriev-map' ),
				'copyError'       => __( 'Copy the shortcode manually.', 'webdmitriev-map' ),
				'markerTitle'     => __( 'Drag the marker to change the coordinates', 'webdmitriev-map' ),
				'markerAlt'       => __( 'Draggable location marker', 'webdmitriev-map' ),
				'selectIconTitle' => __( 'Select marker icon', 'webdmitriev-map' ),
				'selectIconButton' => __( 'Use this icon', 'webdmitriev-map' ),
				'defaultIconAlt'  => __( 'Default marker icon', 'webdmitriev-map' ),
				'customIconAlt'   => __( 'Custom marker icon', 'webdmitriev-map' ),
				'geocodeSearching'  => __( 'Searching…', 'webdmitriev-map' ),
				'geocodeNoResults'  => __( 'No results found.', 'webdmitriev-map' ),
				'geocodeError'      => __( 'The search request failed. Try again.', 'webdmitriev-map' ),
				'geocodeLanguage'   => str_replace( '_', '-', get_locale() ),
			)
		);
	}

	public function render_admin_page() {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}

		$settings    = $this->get_settings();
		$height_unit = $this->normalize_height_unit( $settings['height_unit'] );
		$height_min  = '%' === $height_unit ? 10 : 200;
		$height_max  = '%' === $height_unit ? 100 : 1200;
		$map_style   = $this->normalize_map_style( $settings['map_style'] );
		?>
		<div class="wrap webdmitriev-map-admin">
			<h1>WebDmitriev Map</h1>
			<p class="webdmitriev-map-admin__intro"><?php echo wp_kses_post( __( 'Configure the marker and popup content, then add <code>[webdmitriev_map]</code> to any post or page.', 'webdmitriev-map' ) ); ?></p>

			<?php settings_errors(); ?>

			<form method="post" action="options.php">
				<?php settings_fields( 'webdmitriev_map_group' ); ?>

				<div class="webdmitriev-map-admin__layout">
					<section class="webdmitriev-map-admin__settings" aria-labelledby="webdmitriev-map-settings-title">
						<h2 id="webdmitriev-map-settings-title"><?php esc_html_e( 'Location details', 'webdmitriev-map' ); ?></h2>

						<div class="webdmitriev-map-field">
							<label for="webdmitriev-map-name"><?php esc_html_e( 'Location name', 'webdmitriev-map' ); ?> <span aria-hidden="true">*</span></label>
							<input type="text" id="webdmitriev-map-name" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[location_name]" value="<?php echo esc_attr( $settings['location_name'] ); ?>" required class="regular-text">
							<p class="description"><?php esc_html_e( 'Used as the popup heading and the accessible map label.', 'webdmitriev-map' ); ?></p>
						</div>

						<div class="webdmitriev-map-field">
							<label for="webdmitriev-map-address"><?php esc_html_e( 'Address', 'webdmitriev-map' ); ?></label>
							<input type="text" id="webdmitriev-map-address" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[address]" value="<?php echo esc_attr( $settings['address'] ); ?>" class="regular-text" placeholder="<?php echo esc_attr__( '10 Example Street', 'webdmitriev-map' ); ?>">
						</div>

						<div class="webdmitriev-map-field">
							<label for="webdmitriev-map-link"><?php esc_html_e( 'Location page URL', 'webdmitriev-map' ); ?></label>
							<input type="url" id="webdmitriev-map-link" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[link]" value="<?php echo esc_attr( $settings['link'] ); ?>" class="regular-text" placeholder="https://example.com/location/">
							<p class="description"><?php esc_html_e( 'If filled in, the popup will include a link to this page.', 'webdmitriev-map' ); ?></p>
						</div>

						<div class="webdmitriev-map-field">
							<label for="webdmitriev-map-description"><?php esc_html_e( 'Description', 'webdmitriev-map' ); ?></label>
							<textarea id="webdmitriev-map-description" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[description]" rows="3" class="large-text"><?php echo esc_textarea( $settings['description'] ); ?></textarea>
							<p class="description"><?php esc_html_e( 'Shown in the popup below the address.', 'webdmitriev-map' ); ?></p>
						</div>

						<div class="webdmitriev-map-field">
							<span class="webdmitriev-map-field__title"><?php esc_html_e( 'Social links', 'webdmitriev-map' ); ?></span>
							<div class="webdmitriev-map-social" data-webdmitriev-map-social>
								<div class="webdmitriev-map-social__rows" data-webdmitriev-map-social-rows>
									<?php foreach ( $settings['social_links'] as $index => $social ) : ?>
										<div class="webdmitriev-map-social__row" data-webdmitriev-map-social-row>
											<span class="webdmitriev-map-social__preview" data-webdmitriev-map-social-preview aria-hidden="true">
												<?php if ( '' !== $social['icon'] ) : ?>
													<img src="<?php echo esc_url( $social['icon'] ); ?>" alt="">
												<?php endif; ?>
											</span>
											<input type="url" class="regular-text" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[social_links][<?php echo esc_attr( $index ); ?>][icon]" value="<?php echo esc_attr( $social['icon'] ); ?>" placeholder="<?php echo esc_attr__( 'Icon URL', 'webdmitriev-map' ); ?>" data-webdmitriev-map-social-icon>
											<button type="button" class="button" data-webdmitriev-map-social-select><?php esc_html_e( 'Select', 'webdmitriev-map' ); ?></button>
											<input type="url" class="regular-text" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[social_links][<?php echo esc_attr( $index ); ?>][url]" value="<?php echo esc_attr( $social['url'] ); ?>" placeholder="https://">
											<label class="webdmitriev-map-social__tab">
												<input type="checkbox" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[social_links][<?php echo esc_attr( $index ); ?>][new_tab]" value="1" <?php checked( ! empty( $social['new_tab'] ) ); ?>>
												<span><?php esc_html_e( 'New tab', 'webdmitriev-map' ); ?></span>
											</label>
											<button type="button" class="button webdmitriev-map-social__remove" data-webdmitriev-map-social-remove aria-label="<?php echo esc_attr__( 'Remove social link', 'webdmitriev-map' ); ?>">&times;</button>
										</div>
									<?php endforeach; ?>
								</div>
								<button type="button" class="button" data-webdmitriev-map-social-add><?php esc_html_e( 'Add social link', 'webdmitriev-map' ); ?></button>
								<p class="description"><?php esc_html_e( 'Icons with links shown in the popup, up to 6. Rows without a link are not saved.', 'webdmitriev-map' ); ?></p>
							</div>
							<template data-webdmitriev-map-social-template>
								<div class="webdmitriev-map-social__row" data-webdmitriev-map-social-row>
									<span class="webdmitriev-map-social__preview" data-webdmitriev-map-social-preview aria-hidden="true"></span>
									<input type="url" class="regular-text" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[social_links][__INDEX__][icon]" value="" placeholder="<?php echo esc_attr__( 'Icon URL', 'webdmitriev-map' ); ?>" data-webdmitriev-map-social-icon>
									<button type="button" class="button" data-webdmitriev-map-social-select><?php esc_html_e( 'Select', 'webdmitriev-map' ); ?></button>
									<input type="url" class="regular-text" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[social_links][__INDEX__][url]" value="" placeholder="https://">
									<label class="webdmitriev-map-social__tab">
										<input type="checkbox" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[social_links][__INDEX__][new_tab]" value="1">
										<span><?php esc_html_e( 'New tab', 'webdmitriev-map' ); ?></span>
									</label>
									<button type="button" class="button webdmitriev-map-social__remove" data-webdmitriev-map-social-remove aria-label="<?php echo esc_attr__( 'Remove social link', 'webdmitriev-map' ); ?>">&times;</button>
								</div>
							</template>
						</div>

						<div class="webdmitriev-map-field webdmitriev-map-field--icon">
							<label for="webdmitriev-map-icon"><?php esc_html_e( 'Marker icon', 'webdmitriev-map' ); ?></label>
							<div class="webdmitriev-map-icon-control">
								<span class="webdmitriev-map-icon-preview" id="webdmitriev-map-icon-preview" aria-hidden="true">
									<?php if ( '' !== $settings['marker_icon'] ) : ?>
										<img src="<?php echo esc_url( $settings['marker_icon'] ); ?>" alt="">
									<?php else : ?>
										<svg viewBox="0 0 40 48" width="40" height="48" aria-hidden="true" focusable="false"><path d="M20 0C8.95 0 0 8.95 0 20c0 15.2 18.1 26.75 18.86 27.28a1.75 1.75 0 0 0 2.28 0C21.9 46.75 40 35.2 40 20 40 8.95 31.05 0 20 0Z" fill="#0064E6"/><circle cx="20" cy="18" r="11" fill="#fff"/><circle cx="20" cy="18" r="5" fill="#0064E6"/></svg>
									<?php endif; ?>
								</span>
								<div class="webdmitriev-map-icon-fields">
									<input type="url" id="webdmitriev-map-icon" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[marker_icon]" value="<?php echo esc_attr( $settings['marker_icon'] ); ?>" class="regular-text" placeholder="https://example.com/icon.png">
									<div class="webdmitriev-map-icon-buttons">
										<button type="button" class="button" data-webdmitriev-map-icon-select><?php esc_html_e( 'Select image', 'webdmitriev-map' ); ?></button>
										<button type="button" class="button" data-webdmitriev-map-icon-remove><?php esc_html_e( 'Remove', 'webdmitriev-map' ); ?></button>
									</div>
									<p class="description"><?php esc_html_e( 'PNG, JPG, WEBP, GIF, or SVG, recommended size 40x48 px. The image is fitted into the fixed 40x48 px frame; the icon size cannot be changed.', 'webdmitriev-map' ); ?></p>
								</div>
							</div>
						</div>

						<div class="webdmitriev-map-field-group">
							<div class="webdmitriev-map-field">
								<label for="webdmitriev-map-latitude"><?php esc_html_e( 'Latitude', 'webdmitriev-map' ); ?></label>
								<input type="text" inputmode="decimal" id="webdmitriev-map-latitude" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[latitude]" value="<?php echo esc_attr( $settings['latitude'] ); ?>" required>
							</div>
							<div class="webdmitriev-map-field">
								<label for="webdmitriev-map-longitude"><?php esc_html_e( 'Longitude', 'webdmitriev-map' ); ?></label>
								<input type="text" inputmode="decimal" id="webdmitriev-map-longitude" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[longitude]" value="<?php echo esc_attr( $settings['longitude'] ); ?>" required>
							</div>
						</div>

						<div class="webdmitriev-map-field-group">
							<div class="webdmitriev-map-field">
								<label for="webdmitriev-map-zoom"><?php esc_html_e( 'Zoom', 'webdmitriev-map' ); ?></label>
								<input type="number" id="webdmitriev-map-zoom" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[zoom]" value="<?php echo esc_attr( $settings['zoom'] ); ?>" min="1" max="19" step="1" required>
								<p class="description"><?php esc_html_e( 'From 1 to 19.', 'webdmitriev-map' ); ?></p>
							</div>
							<div class="webdmitriev-map-field">
								<label for="webdmitriev-map-height"><?php esc_html_e( 'Frontend height', 'webdmitriev-map' ); ?></label>
								<div class="webdmitriev-map-height-control">
									<input type="number" id="webdmitriev-map-height" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[height]" value="<?php echo esc_attr( $settings['height'] ); ?>" min="<?php echo esc_attr( $height_min ); ?>" max="<?php echo esc_attr( $height_max ); ?>" step="1" required>
									<select id="webdmitriev-map-height-unit" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[height_unit]" aria-label="<?php echo esc_attr__( 'Height unit', 'webdmitriev-map' ); ?>">
										<option value="px" <?php selected( $height_unit, 'px' ); ?>>px</option>
										<option value="%" <?php selected( $height_unit, '%' ); ?>>%</option>
									</select>
								</div>
								<p class="description"><?php esc_html_e( 'Pixels: 200–1200; percent: 10–100. Percentage height requires a parent container with an explicit height.', 'webdmitriev-map' ); ?></p>
							</div>
						</div>

						<div class="webdmitriev-map-field">
							<label for="webdmitriev-map-style"><?php esc_html_e( 'Map appearance', 'webdmitriev-map' ); ?></label>
							<select id="webdmitriev-map-style" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[map_style]">
								<option value="standard" <?php selected( $map_style, 'standard' ); ?>><?php esc_html_e( 'Standard', 'webdmitriev-map' ); ?></option>
								<option value="grayscale" <?php selected( $map_style, 'grayscale' ); ?>><?php esc_html_e( 'Grayscale', 'webdmitriev-map' ); ?></option>
								<option value="light" <?php selected( $map_style, 'light' ); ?>><?php esc_html_e( 'Soft', 'webdmitriev-map' ); ?></option>
								<option value="contrast" <?php selected( $map_style, 'contrast' ); ?>><?php esc_html_e( 'High contrast', 'webdmitriev-map' ); ?></option>
								<option value="dark" <?php selected( $map_style, 'dark' ); ?>><?php esc_html_e( 'Dark', 'webdmitriev-map' ); ?></option>
							</select>
							<p class="description"><?php esc_html_e( 'Changes only the map tiles. The marker, popup, and controls keep their colors.', 'webdmitriev-map' ); ?></p>
						</div>

						<div class="webdmitriev-map-field">
							<span class="webdmitriev-map-field__title"><?php esc_html_e( 'Gutenberg block', 'webdmitriev-map' ); ?></span>
							<label class="webdmitriev-map-checkbox" for="webdmitriev-map-block-enabled">
								<input type="checkbox" id="webdmitriev-map-block-enabled" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[block_enabled]" value="1" <?php checked( ! empty( $settings['block_enabled'] ) ); ?>>
								<span><?php esc_html_e( 'Show the block in the editor inserter', 'webdmitriev-map' ); ?></span>
							</label>
							<p class="description"><?php esc_html_e( 'If you only use the shortcode, hide the block from the inserter. Maps already added as blocks keep working.', 'webdmitriev-map' ); ?></p>
						</div>

						<div class="webdmitriev-map-field">
							<span class="webdmitriev-map-field__title"><?php esc_html_e( 'Lazy loading', 'webdmitriev-map' ); ?></span>
							<label class="webdmitriev-map-checkbox" for="webdmitriev-map-lazy-load">
								<input type="checkbox" id="webdmitriev-map-lazy-load" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[lazy_load]" value="1" <?php checked( ! empty( $settings['lazy_load'] ) ); ?>>
								<span><?php esc_html_e( 'Load the map only after a visitor clicks the placeholder', 'webdmitriev-map' ); ?></span>
							</label>
							<p class="description"><?php esc_html_e( 'Shows a privacy-friendly placeholder instead of the map. OpenStreetMap tiles are requested only when a visitor chooses to load the map.', 'webdmitriev-map' ); ?></p>

							<div class="webdmitriev-map-field webdmitriev-map-field--nested" data-webdmitriev-map-lazy-label-field<?php echo empty( $settings['lazy_load'] ) ? ' hidden' : ''; ?>>
								<label for="webdmitriev-map-lazy-button-label"><?php esc_html_e( 'Button label', 'webdmitriev-map' ); ?></label>
								<input type="text" id="webdmitriev-map-lazy-button-label" name="<?php echo esc_attr( self::OPTION_NAME ); ?>[lazy_button_label]" value="<?php echo esc_attr( $settings['lazy_button_label'] ); ?>" class="regular-text" placeholder="<?php echo esc_attr__( 'Load map', 'webdmitriev-map' ); ?>">
								<p class="description"><?php esc_html_e( 'Text of the placeholder button. Leave empty to use the default "Load map".', 'webdmitriev-map' ); ?></p>
							</div>
						</div>
					</section>

					<section class="webdmitriev-map-admin__picker" aria-labelledby="webdmitriev-map-picker-title">
						<div class="webdmitriev-map-admin__picker-heading">
							<div>
								<h2 id="webdmitriev-map-picker-title"><?php esc_html_e( 'Position on the map', 'webdmitriev-map' ); ?></h2>
								<p><?php esc_html_e( 'Click the map or drag the marker.', 'webdmitriev-map' ); ?></p>
							</div>
							<span class="webdmitriev-map-admin__live"><span aria-hidden="true"></span> <?php esc_html_e( 'Automatic coordinates', 'webdmitriev-map' ); ?></span>
						</div>
						<div class="webdmitriev-map-geocode">
							<label class="screen-reader-text" for="webdmitriev-map-geocode-input"><?php esc_html_e( 'Search for an address', 'webdmitriev-map' ); ?></label>
							<input type="text" id="webdmitriev-map-geocode-input" class="regular-text" placeholder="<?php echo esc_attr__( 'Search for an address', 'webdmitriev-map' ); ?>" data-webdmitriev-map-geocode-input>
							<button type="button" class="button" data-webdmitriev-map-geocode-submit><?php esc_html_e( 'Search', 'webdmitriev-map' ); ?></button>
						</div>
						<div class="webdmitriev-map-geocode-results" data-webdmitriev-map-geocode-results hidden></div>
						<div id="webdmitriev-map-admin-map" class="webdmitriev-map-admin__map webdmitriev-map--style-<?php echo esc_attr( $map_style ); ?>" role="application" aria-label="<?php echo esc_attr__( 'Location coordinate picker', 'webdmitriev-map' ); ?>"></div>
						<div class="webdmitriev-map-admin__shortcode">
							<div>
								<strong><?php esc_html_e( 'Shortcode', 'webdmitriev-map' ); ?></strong>
								<code id="webdmitriev-map-shortcode">[webdmitriev_map]</code>
							</div>
							<button type="button" class="button" data-webdmitriev-map-copy><?php esc_html_e( 'Copy', 'webdmitriev-map' ); ?></button>
							<span class="webdmitriev-map-admin__copied" data-webdmitriev-map-copied aria-live="polite"></span>
						</div>
					</section>
				</div>

				<?php submit_button( __( 'Save settings', 'webdmitriev-map' ) ); ?>
			</form>
		</div>
		<?php
	}

	public function add_settings_link( $links ) {
		$settings_link = sprintf(
			'<a href="%s">%s</a>',
			esc_url( admin_url( 'admin.php?page=webdmitriev-map' ) ),
			esc_html__( 'Settings', 'webdmitriev-map' )
		);

		array_unshift( $links, $settings_link );

		return $links;
	}
}

register_activation_hook( __FILE__, array( 'WebDmitriev_Map_Plugin', 'activate' ) );
WebDmitriev_Map_Plugin::instance();
