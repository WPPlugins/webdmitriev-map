<?php
/**
 * Remove WebDmitriev Map settings.
 */

if ( ! defined( 'WP_UNINSTALL_PLUGIN' ) ) {
	exit;
}

delete_option( 'webdmitriev_map_settings' );
