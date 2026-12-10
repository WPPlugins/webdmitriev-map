=== WebDmitriev Map ===
Contributors: webdmitriev
Tags: map, openstreetmap, leaflet, shortcode, location
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 3.3.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

A lightweight OpenStreetMap map with multiple customizable locations and marker icons, an interactive coordinate picker, and a shortcode.

== Description ==

WebDmitriev Map adds a precise location map with one or multiple markers to a WordPress website. It is designed for contact pages, local businesses, offices, clinics, shops, and other websites that need clear markers with concise popups rather than a complex store locator.

The plugin uses Leaflet and OpenStreetMap tiles. Leaflet is bundled locally, no API key is required, and no map library is loaded from a third-party CDN.

Features:

* Gutenberg block with per-block height and zoom overrides and wide/full alignment.
* Multiple locations (up to 50): each location has its own name, address, destination link, multiline description, social links, marker icon, and coordinates.
* The locations accordion keeps settings tidy: the first location is the main one the map centers on, locations can be reordered with arrows and duplicated with one click.
* Every location has a stable ID with a copy button: show a single location on any page with the `location` shortcode attribute or the block sidebar setting, for example `[webdmitriev_map location="a1b2c3"]`. The ID survives reordering and removal of other locations.
* Optional Schema.org JSON-LD markup: each location shown on a map is described as a Place with its name, address, link, and coordinates.
* Social links in the popup: up to 6 icons with links per location, each optionally opening in a new tab.
* Custom marker icon per location: upload a PNG, JPG, WEBP, GIF, or SVG via the Media Library. The default pin icon is used when no custom image is set.
* The marker icon frame is fixed at 40x48 px; custom images are fitted into it and the size cannot be changed.
* Manual latitude and longitude fields with decimal-comma support.
* Interactive coordinate picker with all markers on one map: open a location to make it active, then click the map, drag its marker, or use the address search. A banner always shows which location is being edited.
* Address search in the picker: type an address and jump the active marker to a found location (OpenStreetMap Nominatim, admin-side only).
* The frontend automatically fits the map view to show all markers; optionally it can center on the main location at the configured zoom instead — useful when markers are far apart.
* Configurable zoom from 1 to 19.
* Map height in pixels or percent.
* Standard, grayscale, soft, high-contrast, and dark tile appearance presets with live administrator preview.
* Per-shortcode height and zoom overrides.
* Accessible marker, popup, controls, and map label.
* Responsive layout and reduced-motion support.
* Frontend assets load only when the map shortcode is present or rendered.
* Optional privacy-friendly lazy loading: a placeholder is shown first, and OpenStreetMap tiles are requested only after a visitor clicks it. The placeholder button label is customizable.
* English and Russian interface translations.
* No tracking, embedded map advertising, user accounts, or API keys.

Use the shortcode:

[webdmitriev_map]

Optional attributes:

* `height` — 200–1200 pixels or 10–100 percent.
* `height_unit` — `px` or `%`.
* `zoom` — a value from 1 to 19.
* `location` — the ID of a single location to show (displayed next to each location on the settings page with a copy button). Omit it to show all locations.

Examples:

[webdmitriev_map height="500" height_unit="px" zoom="17"]
[webdmitriev_map height="100" height_unit="%"]
[webdmitriev_map height="100%"]
[webdmitriev_map location="a1b2c3"]

For percentage height, the parent container must have an explicit height. Otherwise, the browser may calculate the map height as zero.

== Installation ==

1. In WordPress, go to Plugins > Add New and search for WebDmitriev Map, or upload the plugin ZIP.
2. Activate the plugin.
3. Open WebDmitriev Map in the administrator menu.
4. Enter the location name, optional address and link, coordinates, zoom, height, and map appearance.
5. Click the map or drag the marker to refine the position, then save the settings.
6. Add `[webdmitriev_map]` to a post, page, or another shortcode-aware area.

== Upgrading from Clinic Map 1.x ==

WebDmitriev Map 2.0.0 is the public, universal successor to the private Clinic Map plugin.

1. Back up the website and database.
2. Deactivate Clinic Map, but do not delete it yet.
3. Install and activate WebDmitriev Map.
4. Open WebDmitriev Map and verify the migrated name, address, link, coordinates, zoom, and height.
5. Check the page that contains the old shortcode.
6. After verification, the old Clinic Map plugin can be deleted.

The previous `[clinic_map]` shortcode remains supported as a legacy alias, so existing content does not need to be rewritten immediately. New content should use `[webdmitriev_map]`.

Settings are copied from `clinic_map_settings` during activation. The legacy option is not changed or removed by WebDmitriev Map.

== Frequently Asked Questions ==

= Does the plugin require an API key? =

No. Leaflet and the standard public OpenStreetMap tile endpoint do not require an API key in this plugin.

= Can I change the map colors? =

Yes. Choose Standard, Grayscale, Soft, High contrast, or Dark in Map appearance. Soft combines reduced saturation, higher brightness, lower contrast, and a subtle warm tint. These presets use CSS filters on the tile layer only, so the marker, popup, controls, and attribution keep their normal colors.

Standard OpenStreetMap tiles are raster images. These presets change the overall appearance but cannot assign separate custom colors to roads, water, parks, or buildings. Such per-feature styling requires a compatible styled-tile provider.

= Can I show multiple different locations? =

Yes. Add as many locations as you need on the settings page — up to 50. Every location has its own popup content and marker icon, and the frontend map automatically fits the view to show all markers. The first location in the list is the main one: it defines the initial map center for a single-location map and the label of the lazy-loading placeholder.

= Can I show only one location on a specific page? =

Yes. Every location has a stable ID shown next to its name on the settings page, with a copy button. Use it in the shortcode — `[webdmitriev_map location="a1b2c3"]` — or in the "Location ID" field of the block sidebar. The ID never changes when you reorder, duplicate, or remove other locations, so your maps keep pointing to the right place.

= Why is my percentage-height map invisible? =

A percentage is calculated from the parent element's height. Give the parent container an explicit height, for example 500px, or use a pixel value in the shortcode instead.

= Are map resources loaded on every page? =

No. The plugin detects the shortcode in post content and also enqueues assets when the shortcode is rendered. Pages without the map do not load its frontend CSS or JavaScript.

= Can I hide the visible shortcode after deleting the plugin? =

WordPress displays an unregistered shortcode as plain text. This behavior happens after a plugin is removed and cannot be controlled by the removed plugin itself. Delete or replace the shortcode in content before removing the plugin, or handle missing shortcodes in the active theme.

= What happens to my settings when I deactivate or delete the plugin? =

Deactivation preserves settings. Deleting WebDmitriev Map through the WordPress administrator removes its own `webdmitriev_map_settings` option. It does not delete the legacy Clinic Map option.

= Can I use the public OpenStreetMap tiles on a high-traffic website? =

The public tile service is a shared community resource with usage limits and no service-level guarantee. Review its tile usage policy. For heavy traffic or commercial service requirements, use an appropriate tile provider and adapt the tile endpoint to that provider's terms.

== Screenshots ==

1. Settings page: the locations accordion with stable location IDs, one-click duplication, per-location details, social links, and a marker icon.
2. The coordinate picker shows all markers; a banner indicates which location is being edited.
3. Privacy-friendly lazy loading: the map loads only after a visitor clicks the placeholder.
4. The frontend popup with the description and social links.
5. The Dark appearance preset on the frontend.
6. Global map settings: zoom, height, appearance presets, map view, Gutenberg block, lazy loading, and Schema.org markup.

== External services ==

This plugin connects visitors' and administrators' browsers to the public OpenStreetMap tile server:

* Service: OpenStreetMap standard tile service.
* Endpoint: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`.
* Purpose: displaying raster map tiles in the administrator coordinate picker and on frontend pages that render the shortcode.
* When requests occur: only when a map is displayed. No tiles are requested on frontend pages without the map. When the optional lazy loading setting is enabled, tiles are requested only after a visitor clicks the map placeholder.
* Data involved: requested tile coordinates and normal HTTP connection metadata, such as IP address and browser user agent, are processed by the service to deliver the tiles. The plugin does not send the configured location name, address, or destination link to this service.
* API key or account: not required.

OpenStreetMap tile usage policy:
https://operations.osmfoundation.org/policies/tiles/

The plugin also connects the administrator's browser to the Nominatim geocoding service:

* Service: Nominatim search API (OpenStreetMap).
* Endpoint: `https://nominatim.openstreetmap.org/search`.
* Purpose: finding coordinates for a typed address in the administrator coordinate picker.
* When requests occur: only in the plugin settings page, only when the administrator submits the address search form. No requests are made while typing, and the service is never contacted on frontend pages.
* Data involved: the search query typed by the administrator and normal HTTP connection metadata, such as IP address and browser user agent, are processed by the service to return matching places. The plugin does not send the configured location name, address, or destination link to this service.
* API key or account: not required.

Nominatim usage policy:
https://operations.osmfoundation.org/policies/nominatim/

OpenStreetMap Foundation privacy policy:
https://osmfoundation.org/wiki/Privacy_Policy

The plugin makes no server-side requests to OpenStreetMap. Map tiles are requested directly by the browser. The server hosting WordPress must allow visitors to reach the tile endpoint for the map images to appear.

== Third-party components ==

Leaflet 1.9.4 is included locally under the BSD 2-Clause License. Its license is included in `assets/leaflet/LICENSE`.

Map data and tiles are © OpenStreetMap contributors. The required OpenStreetMap attribution remains visible on both maps:
https://www.openstreetmap.org/copyright

== Privacy ==

WebDmitriev Map stores the configured location details in the WordPress database. It does not set cookies, create user accounts, add analytics, or track visitors.

When a map is displayed, the browser contacts OpenStreetMap to retrieve map tiles as described in the External services section. Site owners should include this third-party processing in their own privacy documentation where required.

== Changelog ==

= 3.3.0 =

* New "Map view" setting: choose between fitting all markers into the map view (default) or centering on the main (first) location at the configured zoom — useful when markers are in different cities. The administrator coordinate picker follows the setting live.

= 3.2.0 =

* Locations now have stable unique IDs shown in a chip next to the location name, with a one-click copy button.
* The `location` shortcode attribute and the block sidebar field now accept the location ID instead of its list position, so reordering or removing locations never breaks single-location maps. Numeric positions from 3.1.0 keep working as a fallback.
* Improved the copy-to-clipboard reliability in the settings.

= 3.1.0 =

* Locations on the settings page are numbered, and the new `location` shortcode attribute (also available in the block sidebar) shows a single location by its number, for example `[webdmitriev_map location="2"]`.
* Locations can be duplicated with one click: the copy keeps the name, address, link, description, social links, marker icon, and coordinates.
* Added optional Schema.org JSON-LD markup: every location shown on a map is output as a Place with its name, address, link, and coordinates. Can be disabled on the settings page.

= 3.0.0 =

* Multiple locations: add as many markers as needed (up to 50), each with its own name, address, destination link, multiline description, social links, marker icon, and coordinates.
* Redesigned settings page: locations are managed in an accordion with reordering arrows and removal confirmation; the first location is the main one the map centers on.
* The coordinate picker displays all markers: open a location to make it active, then click the map, drag its marker, or use the address search to update its coordinates.
* A banner above the picker always shows which location is being edited, and each location has a "Locate on the map" button that activates it and scrolls to the map.
* The frontend displays all markers on one map and automatically fits the view to show them all when there is more than one.
* Settings from previous versions migrate automatically: the existing location becomes the first one in the list, keeping all its content.
* Plugin CSS and JavaScript files are now cache-busted by file modification time, so updates apply without a hard browser refresh.

= 2.6.1 =

* Simplified the social links editor: the icon is now picked only through the Media Library, and the redundant icon URL field was removed. Existing icons are kept.

= 2.6.0 =

* Extended the marker popup: added a multiline description field shown below the address.
* Added social links to the popup: up to 6 rows with a custom icon (Media Library or URL), a link, and an optional "open in a new tab" toggle per row.
* Social links are keyboard accessible, labeled with their domain, and use `rel="noopener noreferrer"` when opening in a new tab.

= 2.5.1 =

* Added address search (geocoding via OpenStreetMap Nominatim) to the administrator coordinate picker: type an address, pick from up to five results, and the marker moves to the found location.
* Search results are localized to the site language; Nominatim is documented in the External services section.
* Added a Dark tile appearance preset with a matching dark lazy-loading placeholder.
* The custom button label field is now shown only when lazy loading is enabled.

= 2.5.0 =

* Added optional lazy loading: the map renders as a placeholder and OpenStreetMap tiles are requested only after a visitor clicks it (privacy-friendly, GDPR-oriented).
* The placeholder button label is customizable from the settings page; the default "Load map" is used when the field is empty.
* The placeholder is fully keyboard accessible and respects reduced-motion preferences.

= 2.4.1 =

* Fixed the Gutenberg block not being selectable by clicking it in the editor: the block placeholder now uses the required block wrapper props, so click selection, the block toolbar, and keyboard navigation work as expected.

= 2.4.0 =

* Added a Gutenberg block with an editor placeholder, a kiwi mascot icon badge, height and zoom controls.
* Blocks are grouped under the shared "Kiwi blocks" category used across the WebDmitriev plugin family.
* Per-block height and zoom overrides, plus wide and full alignment support.
* Added a setting to hide the block from the editor inserter for shortcode-only sites. Existing blocks keep working.
* Frontend styles now load early when the map is added as a block.
* The shortcode remains fully supported; the block and the shortcode share the same renderer.

= 2.3.0 =

* Added a customizable marker icon: choose an image from the Media Library or paste an image URL.
* Supported icon formats: PNG, JPG, WEBP, GIF, and SVG. The icon is fitted into the fixed 40x48 px frame; the size is not configurable.
* Added a live icon preview on the settings page and on the administrator coordinate picker.
* The default pin icon remains in place when no custom image is set; removing the custom image restores it.

= 2.2.0 =

* Refined the Light preset into a softer, warmer appearance inspired by light business maps.
* Renamed the visible Light option to Soft while preserving the existing `light` setting value.
* Adjusted the Soft filter to retain more map detail with reduced saturation, higher brightness, lower contrast, and a subtle warm tint.
* Existing Light selections apply the new Soft appearance automatically without saving settings again.

= 2.1.0 =

* Added Standard, Grayscale, Light, and High contrast map appearance presets.
* Added live appearance preview to the administrator coordinate picker.
* Applied color filters only to map tiles, preserving marker, popup, control, and attribution colors.
* Kept existing installations on the Standard appearance by default.

= 2.0.0 =

* Renamed and prepared the plugin for public distribution as WebDmitriev Map.
* Replaced clinic-specific fields and graphics with universal location settings and a neutral marker.
* Added the primary `[webdmitriev_map]` shortcode.
* Kept `[clinic_map]` as a legacy shortcode alias.
* Added automatic settings migration from Clinic Map 1.x.
* Added English source strings and a Russian translation.
* Preserved pixel and percentage heights, shortcode overrides, and conditional asset loading.
* Documented OpenStreetMap requests, privacy considerations, licensing, and upgrade steps.

= 1.1.0 =

* Added pixel and percentage height units.
* Added `height_unit` and the shorthand `height="100%"` shortcode forms.

= 1.0.1 =

* Removed the Leaflet prefix from attribution while retaining OpenStreetMap attribution.

= 1.0.0 =

* Initial private release with one location, an interactive coordinate picker, and the `[clinic_map]` shortcode.

== Upgrade Notice ==

= 3.3.0 =

Adds the "Map view" setting for maps with far-apart markers. The default keeps the current behavior, so existing maps look unchanged.

= 3.2.0 =

Single-location maps now use stable location IDs instead of list positions. IDs are assigned automatically on update; shortcodes with numeric positions from 3.1.0 keep working.

= 3.1.0 =

Adds numbered locations with a single-location shortcode attribute, one-click location duplication, and optional Schema.org markup (enabled by default). Existing maps keep working unchanged.

= 3.0.0 =

Adds multiple locations with a redesigned settings page. Your existing location migrates automatically and keeps working; no action is required after updating.

= 2.6.1 =

Simplifies the social links editor; all saved icons and links stay in place.

= 2.6.0 =

Adds a description field and social links with icons to the marker popup. The popup stays unchanged until the new fields are filled in.

= 2.5.1 =

Adds address search to the coordinate picker and a Dark map appearance preset. All settings keep their current values.

= 2.5.0 =

Adds optional lazy loading with a customizable placeholder button. The current behavior is unchanged until the setting is enabled.

= 2.4.1 =

Fixes block selection in the editor: the map block can now be selected by clicking it directly, without using the List View.

= 2.4.0 =

Adds a Gutenberg block in the Kiwi blocks category. Existing shortcodes keep working unchanged.

= 2.3.0 =

Adds a customizable marker icon with Media Library support. The default pin icon is kept when no custom image is set, so no action is required after updating.

= 2.2.0 =

The Light appearance is now Soft: a warmer, more balanced preset. Existing selections update automatically and no settings migration is required.

= 2.1.0 =

Adds four map appearance presets with live preview. Existing maps retain the Standard appearance until another option is selected.

= 2.0.0 =

Universal public release. Settings migrate from Clinic Map 1.x during activation, and the old shortcode remains supported.
