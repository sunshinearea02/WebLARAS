<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>LARAS Control Center — Landslide Alert and Rescue Adaptive System</title>
    <script src="https://cdn.tailwindcss.com"></script>
    @include('partials.theme')
    <!-- CSS Leaflet ditanam langsung, supaya peta mini tetap rapi walau CDN gagal -->
    <style id="leaflet-css">
/* required styles */

.leaflet-pane,
.leaflet-tile,
.leaflet-marker-icon,
.leaflet-marker-shadow,
.leaflet-tile-container,
.leaflet-pane > svg,
.leaflet-pane > canvas,
.leaflet-zoom-box,
.leaflet-image-layer,
.leaflet-layer {
	position: absolute;
	left: 0;
	top: 0;
	}
.leaflet-container {
	overflow: hidden;
	}
.leaflet-tile,
.leaflet-marker-icon,
.leaflet-marker-shadow {
	-webkit-user-select: none;
	   -moz-user-select: none;
	        user-select: none;
	  -webkit-user-drag: none;
	}
/* Prevents IE11 from highlighting tiles in blue */
.leaflet-tile::selection {
	background: transparent;
}
/* Safari renders non-retina tile on retina better with this, but Chrome is worse */
.leaflet-safari .leaflet-tile {
	image-rendering: -webkit-optimize-contrast;
	}
/* hack that prevents hw layers "stretching" when loading new tiles */
.leaflet-safari .leaflet-tile-container {
	width: 1600px;
	height: 1600px;
	-webkit-transform-origin: 0 0;
	}
.leaflet-marker-icon,
.leaflet-marker-shadow {
	display: block;
	}
/* .leaflet-container svg: reset svg max-width decleration shipped in Joomla! (joomla.org) 3.x */
/* .leaflet-container img: map is broken in FF if you have max-width: 100% on tiles */
.leaflet-container .leaflet-overlay-pane svg {
	max-width: none !important;
	max-height: none !important;
	}
.leaflet-container .leaflet-marker-pane img,
.leaflet-container .leaflet-shadow-pane img,
.leaflet-container .leaflet-tile-pane img,
.leaflet-container img.leaflet-image-layer,
.leaflet-container .leaflet-tile {
	max-width: none !important;
	max-height: none !important;
	width: auto;
	padding: 0;
	}

.leaflet-container img.leaflet-tile {
	/* See: https://bugs.chromium.org/p/chromium/issues/detail?id=600120 */
	mix-blend-mode: plus-lighter;
}

.leaflet-container.leaflet-touch-zoom {
	-ms-touch-action: pan-x pan-y;
	touch-action: pan-x pan-y;
	}
.leaflet-container.leaflet-touch-drag {
	-ms-touch-action: pinch-zoom;
	/* Fallback for FF which doesn't support pinch-zoom */
	touch-action: none;
	touch-action: pinch-zoom;
}
.leaflet-container.leaflet-touch-drag.leaflet-touch-zoom {
	-ms-touch-action: none;
	touch-action: none;
}
.leaflet-container {
	-webkit-tap-highlight-color: transparent;
}
.leaflet-container a {
	-webkit-tap-highlight-color: rgba(51, 181, 229, 0.4);
}
.leaflet-tile {
	filter: inherit;
	visibility: hidden;
	}
.leaflet-tile-loaded {
	visibility: inherit;
	}
.leaflet-zoom-box {
	width: 0;
	height: 0;
	-moz-box-sizing: border-box;
	     box-sizing: border-box;
	z-index: 800;
	}
/* workaround for https://bugzilla.mozilla.org/show_bug.cgi?id=888319 */
.leaflet-overlay-pane svg {
	-moz-user-select: none;
	}

.leaflet-pane         { z-index: 400; }

.leaflet-tile-pane    { z-index: 200; }
.leaflet-overlay-pane { z-index: 400; }
.leaflet-shadow-pane  { z-index: 500; }
.leaflet-marker-pane  { z-index: 600; }
.leaflet-tooltip-pane   { z-index: 650; }
.leaflet-popup-pane   { z-index: 700; }

.leaflet-map-pane canvas { z-index: 100; }
.leaflet-map-pane svg    { z-index: 200; }

.leaflet-vml-shape {
	width: 1px;
	height: 1px;
	}
.lvml {
	behavior: url(#default#VML);
	display: inline-block;
	position: absolute;
	}


/* control positioning */

.leaflet-control {
	position: relative;
	z-index: 800;
	pointer-events: visiblePainted; /* IE 9-10 doesn't have auto */
	pointer-events: auto;
	}
.leaflet-top,
.leaflet-bottom {
	position: absolute;
	z-index: 1000;
	pointer-events: none;
	}
.leaflet-top {
	top: 0;
	}
.leaflet-right {
	right: 0;
	}
.leaflet-bottom {
	bottom: 0;
	}
.leaflet-left {
	left: 0;
	}
.leaflet-control {
	float: left;
	clear: both;
	}
.leaflet-right .leaflet-control {
	float: right;
	}
.leaflet-top .leaflet-control {
	margin-top: 10px;
	}
.leaflet-bottom .leaflet-control {
	margin-bottom: 10px;
	}
.leaflet-left .leaflet-control {
	margin-left: 10px;
	}
.leaflet-right .leaflet-control {
	margin-right: 10px;
	}


/* zoom and fade animations */

.leaflet-fade-anim .leaflet-popup {
	opacity: 0;
	-webkit-transition: opacity 0.2s linear;
	   -moz-transition: opacity 0.2s linear;
	        transition: opacity 0.2s linear;
	}
.leaflet-fade-anim .leaflet-map-pane .leaflet-popup {
	opacity: 1;
	}
.leaflet-zoom-animated {
	-webkit-transform-origin: 0 0;
	    -ms-transform-origin: 0 0;
	        transform-origin: 0 0;
	}
svg.leaflet-zoom-animated {
	will-change: transform;
}

.leaflet-zoom-anim .leaflet-zoom-animated {
	-webkit-transition: -webkit-transform 0.25s cubic-bezier(0,0,0.25,1);
	   -moz-transition:    -moz-transform 0.25s cubic-bezier(0,0,0.25,1);
	        transition:         transform 0.25s cubic-bezier(0,0,0.25,1);
	}
.leaflet-zoom-anim .leaflet-tile,
.leaflet-pan-anim .leaflet-tile {
	-webkit-transition: none;
	   -moz-transition: none;
	        transition: none;
	}

.leaflet-zoom-anim .leaflet-zoom-hide {
	visibility: hidden;
	}


/* cursors */

.leaflet-interactive {
	cursor: pointer;
	}
.leaflet-grab {
	cursor: -webkit-grab;
	cursor:    -moz-grab;
	cursor:         grab;
	}
.leaflet-crosshair,
.leaflet-crosshair .leaflet-interactive {
	cursor: crosshair;
	}
.leaflet-popup-pane,
.leaflet-control {
	cursor: auto;
	}
.leaflet-dragging .leaflet-grab,
.leaflet-dragging .leaflet-grab .leaflet-interactive,
.leaflet-dragging .leaflet-marker-draggable {
	cursor: move;
	cursor: -webkit-grabbing;
	cursor:    -moz-grabbing;
	cursor:         grabbing;
	}

/* marker & overlays interactivity */
.leaflet-marker-icon,
.leaflet-marker-shadow,
.leaflet-image-layer,
.leaflet-pane > svg path,
.leaflet-tile-container {
	pointer-events: none;
	}

.leaflet-marker-icon.leaflet-interactive,
.leaflet-image-layer.leaflet-interactive,
.leaflet-pane > svg path.leaflet-interactive,
svg.leaflet-image-layer.leaflet-interactive path {
	pointer-events: visiblePainted; /* IE 9-10 doesn't have auto */
	pointer-events: auto;
	}

/* visual tweaks */

.leaflet-container {
	background: #ddd;
	outline-offset: 1px;
	}
.leaflet-container a {
	color: #0078A8;
	}
.leaflet-zoom-box {
	border: 2px dotted #38f;
	background: rgba(255,255,255,0.5);
	}


/* general typography */
.leaflet-container {
	font-family: "Helvetica Neue", Arial, Helvetica, sans-serif;
	font-size: 12px;
	font-size: 0.75rem;
	line-height: 1.5;
	}


/* general toolbar styles */

.leaflet-bar {
	box-shadow: 0 1px 5px rgba(0,0,0,0.65);
	border-radius: 4px;
	}
.leaflet-bar a {
	background-color: #fff;
	border-bottom: 1px solid #ccc;
	width: 26px;
	height: 26px;
	line-height: 26px;
	display: block;
	text-align: center;
	text-decoration: none;
	color: black;
	}
.leaflet-bar a,
.leaflet-control-layers-toggle {
	background-position: 50% 50%;
	background-repeat: no-repeat;
	display: block;
	}
.leaflet-bar a:hover,
.leaflet-bar a:focus {
	background-color: #f4f4f4;
	}
.leaflet-bar a:first-child {
	border-top-left-radius: 4px;
	border-top-right-radius: 4px;
	}
.leaflet-bar a:last-child {
	border-bottom-left-radius: 4px;
	border-bottom-right-radius: 4px;
	border-bottom: none;
	}
.leaflet-bar a.leaflet-disabled {
	cursor: default;
	background-color: #f4f4f4;
	color: #bbb;
	}

.leaflet-touch .leaflet-bar a {
	width: 30px;
	height: 30px;
	line-height: 30px;
	}
.leaflet-touch .leaflet-bar a:first-child {
	border-top-left-radius: 2px;
	border-top-right-radius: 2px;
	}
.leaflet-touch .leaflet-bar a:last-child {
	border-bottom-left-radius: 2px;
	border-bottom-right-radius: 2px;
	}

/* zoom control */

.leaflet-control-zoom-in,
.leaflet-control-zoom-out {
	font: bold 18px 'Lucida Console', Monaco, monospace;
	text-indent: 1px;
	}

.leaflet-touch .leaflet-control-zoom-in, .leaflet-touch .leaflet-control-zoom-out  {
	font-size: 22px;
	}


/* layers control */

.leaflet-control-layers {
	box-shadow: 0 1px 5px rgba(0,0,0,0.4);
	background: #fff;
	border-radius: 5px;
	}
.leaflet-control-layers-toggle {
	background-image: url(https://unpkg.com/leaflet@1.9.4/dist/images/layers.png);
	width: 36px;
	height: 36px;
	}
.leaflet-retina .leaflet-control-layers-toggle {
	background-image: url(https://unpkg.com/leaflet@1.9.4/dist/images/layers-2x.png);
	background-size: 26px 26px;
	}
.leaflet-touch .leaflet-control-layers-toggle {
	width: 44px;
	height: 44px;
	}
.leaflet-control-layers .leaflet-control-layers-list,
.leaflet-control-layers-expanded .leaflet-control-layers-toggle {
	display: none;
	}
.leaflet-control-layers-expanded .leaflet-control-layers-list {
	display: block;
	position: relative;
	}
.leaflet-control-layers-expanded {
	padding: 6px 10px 6px 6px;
	color: #333;
	background: #fff;
	}
.leaflet-control-layers-scrollbar {
	overflow-y: scroll;
	overflow-x: hidden;
	padding-right: 5px;
	}
.leaflet-control-layers-selector {
	margin-top: 2px;
	position: relative;
	top: 1px;
	}
.leaflet-control-layers label {
	display: block;
	font-size: 13px;
	font-size: 1.08333em;
	}
.leaflet-control-layers-separator {
	height: 0;
	border-top: 1px solid #ddd;
	margin: 5px -10px 5px -6px;
	}

/* Default icon URLs */
.leaflet-default-icon-path { /* used only in path-guessing heuristic, see L.Icon.Default */
	background-image: url(https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png);
	}


/* attribution and scale controls */

.leaflet-container .leaflet-control-attribution {
	background: #fff;
	background: rgba(255, 255, 255, 0.8);
	margin: 0;
	}
.leaflet-control-attribution,
.leaflet-control-scale-line {
	padding: 0 5px;
	color: #333;
	line-height: 1.4;
	}
.leaflet-control-attribution a {
	text-decoration: none;
	}
.leaflet-control-attribution a:hover,
.leaflet-control-attribution a:focus {
	text-decoration: underline;
	}
.leaflet-attribution-flag {
	display: inline !important;
	vertical-align: baseline !important;
	width: 1em;
	height: 0.6669em;
	}
.leaflet-left .leaflet-control-scale {
	margin-left: 5px;
	}
.leaflet-bottom .leaflet-control-scale {
	margin-bottom: 5px;
	}
.leaflet-control-scale-line {
	border: 2px solid #777;
	border-top: none;
	line-height: 1.1;
	padding: 2px 5px 1px;
	white-space: nowrap;
	-moz-box-sizing: border-box;
	     box-sizing: border-box;
	background: rgba(255, 255, 255, 0.8);
	text-shadow: 1px 1px #fff;
	}
.leaflet-control-scale-line:not(:first-child) {
	border-top: 2px solid #777;
	border-bottom: none;
	margin-top: -2px;
	}
.leaflet-control-scale-line:not(:first-child):not(:last-child) {
	border-bottom: 2px solid #777;
	}

.leaflet-touch .leaflet-control-attribution,
.leaflet-touch .leaflet-control-layers,
.leaflet-touch .leaflet-bar {
	box-shadow: none;
	}
.leaflet-touch .leaflet-control-layers,
.leaflet-touch .leaflet-bar {
	border: 2px solid rgba(0,0,0,0.2);
	background-clip: padding-box;
	}


/* popup */

.leaflet-popup {
	position: absolute;
	text-align: center;
	margin-bottom: 20px;
	}
.leaflet-popup-content-wrapper {
	padding: 1px;
	text-align: left;
	border-radius: 12px;
	}
.leaflet-popup-content {
	margin: 13px 24px 13px 20px;
	line-height: 1.3;
	font-size: 13px;
	font-size: 1.08333em;
	min-height: 1px;
	}
.leaflet-popup-content p {
	margin: 17px 0;
	margin: 1.3em 0;
	}
.leaflet-popup-tip-container {
	width: 40px;
	height: 20px;
	position: absolute;
	left: 50%;
	margin-top: -1px;
	margin-left: -20px;
	overflow: hidden;
	pointer-events: none;
	}
.leaflet-popup-tip {
	width: 17px;
	height: 17px;
	padding: 1px;

	margin: -10px auto 0;
	pointer-events: auto;

	-webkit-transform: rotate(45deg);
	   -moz-transform: rotate(45deg);
	    -ms-transform: rotate(45deg);
	        transform: rotate(45deg);
	}
.leaflet-popup-content-wrapper,
.leaflet-popup-tip {
	background: white;
	color: #333;
	box-shadow: 0 3px 14px rgba(0,0,0,0.4);
	}
.leaflet-container a.leaflet-popup-close-button {
	position: absolute;
	top: 0;
	right: 0;
	border: none;
	text-align: center;
	width: 24px;
	height: 24px;
	font: 16px/24px Tahoma, Verdana, sans-serif;
	color: #757575;
	text-decoration: none;
	background: transparent;
	}
.leaflet-container a.leaflet-popup-close-button:hover,
.leaflet-container a.leaflet-popup-close-button:focus {
	color: #585858;
	}
.leaflet-popup-scrolled {
	overflow: auto;
	}

.leaflet-oldie .leaflet-popup-content-wrapper {
	-ms-zoom: 1;
	}
.leaflet-oldie .leaflet-popup-tip {
	width: 24px;
	margin: 0 auto;

	-ms-filter: "progid:DXImageTransform.Microsoft.Matrix(M11=0.70710678, M12=0.70710678, M21=-0.70710678, M22=0.70710678)";
	filter: progid:DXImageTransform.Microsoft.Matrix(M11=0.70710678, M12=0.70710678, M21=-0.70710678, M22=0.70710678);
	}

.leaflet-oldie .leaflet-control-zoom,
.leaflet-oldie .leaflet-control-layers,
.leaflet-oldie .leaflet-popup-content-wrapper,
.leaflet-oldie .leaflet-popup-tip {
	border: 1px solid #999;
	}


/* div icon */

.leaflet-div-icon {
	background: #fff;
	border: 1px solid #666;
	}


/* Tooltip */
/* Base styles for the element that has a tooltip */
.leaflet-tooltip {
	position: absolute;
	padding: 6px;
	background-color: #fff;
	border: 1px solid #fff;
	border-radius: 3px;
	color: #222;
	white-space: nowrap;
	-webkit-user-select: none;
	-moz-user-select: none;
	-ms-user-select: none;
	user-select: none;
	pointer-events: none;
	box-shadow: 0 1px 3px rgba(0,0,0,0.4);
	}
.leaflet-tooltip.leaflet-interactive {
	cursor: pointer;
	pointer-events: auto;
	}
.leaflet-tooltip-top:before,
.leaflet-tooltip-bottom:before,
.leaflet-tooltip-left:before,
.leaflet-tooltip-right:before {
	position: absolute;
	pointer-events: none;
	border: 6px solid transparent;
	background: transparent;
	content: "";
	}

/* Directions */

.leaflet-tooltip-bottom {
	margin-top: 6px;
}
.leaflet-tooltip-top {
	margin-top: -6px;
}
.leaflet-tooltip-bottom:before,
.leaflet-tooltip-top:before {
	left: 50%;
	margin-left: -6px;
	}
.leaflet-tooltip-top:before {
	bottom: 0;
	margin-bottom: -12px;
	border-top-color: #fff;
	}
.leaflet-tooltip-bottom:before {
	top: 0;
	margin-top: -12px;
	margin-left: -6px;
	border-bottom-color: #fff;
	}
.leaflet-tooltip-left {
	margin-left: -6px;
}
.leaflet-tooltip-right {
	margin-left: 6px;
}
.leaflet-tooltip-left:before,
.leaflet-tooltip-right:before {
	top: 50%;
	margin-top: -6px;
	}
.leaflet-tooltip-left:before {
	right: 0;
	margin-right: -12px;
	border-left-color: #fff;
	}
.leaflet-tooltip-right:before {
	left: 0;
	margin-left: -12px;
	border-right-color: #fff;
	}

/* Printing */

@media print {
	/* Prevent printers from removing background-images of controls. */
	.leaflet-control {
		-webkit-print-color-adjust: exact;
		print-color-adjust: exact;
		}
	}

.leaflet-routing-container, .leaflet-routing-error {
    width: 320px;
    background-color: white;
    padding-top: 4px;
    transition: all 0.2s ease;
    box-sizing: border-box;
}

.leaflet-control-container .leaflet-routing-container-hide {
    width: 32px;
    height: 32px;
}

.leaflet-routing-container h2 {
    font-size: 14px;
}

.leaflet-routing-container h3 {
    font-size: 12px;
    font-weight: normal;
}

.leaflet-routing-collapsible .leaflet-routing-geocoders {
    margin-top: 20px;
}

.leaflet-routing-alt, .leaflet-routing-geocoders, .leaflet-routing-error {
    padding: 6px;
    margin-top: 2px;
    margin-bottom: 6px;
    border-bottom: 1px solid #ccc;
    max-height: 320px;
    overflow-y: auto;
    transition: all 0.2s ease;
}

.leaflet-control-container .leaflet-routing-container-hide .leaflet-routing-alt, 
.leaflet-control-container .leaflet-routing-container-hide .leaflet-routing-geocoders {
    display: none;
}

.leaflet-bar .leaflet-routing-alt:last-child {
    border-bottom: none;
}

.leaflet-routing-alt-minimized {
    color: #888;
    max-height: 64px;
    overflow: hidden;
    cursor: pointer;
}

.leaflet-routing-alt table {
    border-collapse: collapse;
}

.leaflet-routing-alt tr:hover {
    background-color: #eee;
    cursor: pointer;
}

.leaflet-routing-alt::-webkit-scrollbar {
    width: 8px;
}

.leaflet-routing-alt::-webkit-scrollbar-track {
    border-radius: 2px;
    background-color: #eee;
}

.leaflet-routing-alt::-webkit-scrollbar-thumb {
    border-radius: 2px;
    background-color: #888;
}

.leaflet-routing-icon {
    background-image: url(https://unpkg.com/leaflet-routing-machine@3.2.12/dist/leaflet.routing.icons.png);
    -webkit-background-size: 240px 20px;
    background-size: 240px 20px;
    background-repeat: no-repeat;
    margin: 0;
    content: '';
    display: inline-block;
    vertical-align: top;
    width: 20px;
    height: 20px;
}

.leaflet-routing-icon-continue         { background-position: 0 0; }
.leaflet-routing-icon-sharp-right      { background-position: -20px 0; }
.leaflet-routing-icon-turn-right       { background-position: -40px 0; }
.leaflet-routing-icon-bear-right       { background-position: -60px 0; }
.leaflet-routing-icon-u-turn           { background-position: -80px 0; }
.leaflet-routing-icon-sharp-left       { background-position: -100px 0; }
.leaflet-routing-icon-turn-left        { background-position: -120px 0; }
.leaflet-routing-icon-bear-left        { background-position: -140px 0; }
.leaflet-routing-icon-depart           { background-position: -160px 0; }
.leaflet-routing-icon-enter-roundabout { background-position: -180px 0; }
.leaflet-routing-icon-arrive           { background-position: -200px 0; }
.leaflet-routing-icon-via              { background-position: -220px 0; }

.leaflet-routing-geocoders div {
    padding: 4px 0px 4px 0px;
}

.leaflet-routing-geocoders input {
    width: 303px;
    width: calc(100% - 4px);
    line-height: 1.67;
    border: 1px solid #ccc;
}

.leaflet-routing-geocoders button {
    font: bold 18px 'Lucida Console', Monaco, monospace;
    border: 1px solid #ccc;
    border-radius: 4px;
    background-color: white;
    margin: 0;
    margin-right: 3px;
    float: right;
    cursor: pointer;
    transition: background-color 0.2s ease;
}

.leaflet-routing-add-waypoint:after {
    content: '+';
}

.leaflet-routing-reverse-waypoints:after {
    font-weight: normal;
    content: '\21c5';
}

.leaflet-routing-geocoders button:hover {
    background-color: #eee;
}

.leaflet-routing-geocoders input,.leaflet-routing-remove-waypoint,.leaflet-routing-geocoder {
    position: relative;
}

.leaflet-routing-geocoder-result {
    font: 12px/1.5 "Helvetica Neue", Arial, Helvetica, sans-serif;
    position: absolute;
    max-height: 0;
    overflow: hidden;
    transition: all 0.5s ease;
    z-index: 1000; /* Arbitrary, but try to be above "most" things. */
}

.leaflet-routing-geocoder-result table {
    width: 100%;
    border: 1px solid #ccc;
    border-radius: 0 0 4px 4px;
    background-color: white;
    cursor: pointer;
}

.leaflet-routing-geocoder-result-open {
    max-height: 800px;
}

.leaflet-routing-geocoder-selected, .leaflet-routing-geocoder-result tr:hover {
    background-color: #eee;
}

.leaflet-routing-geocoder-no-results {
    font-style: italic;
    color: #888;
}

.leaflet-routing-remove-waypoint {
    background-color: transparent;
    display: inline-block;
    vertical-align: middle;
    cursor: pointer;
}

.leaflet-routing-remove-waypoint:after {
    position: absolute;
    display: block;
    width: 15px;
    height: 1px;
    z-index: 1;
    right: 1px;
    top: 4px;
    bottom: 0;
    margin: auto;
    padding: 2px;
    font-size: 18px;
    font-weight: bold;
    content: "\00d7";
    text-align: center;
    cursor: pointer;
    color: #ccc;
    background: white;
    padding-bottom: 16px;
    margin-top: -16px;
    padding-right: 4px;
    line-height: 1;
}

.leaflet-routing-remove-waypoint:hover {
    color: black;
}

.leaflet-routing-instruction-distance {
    width: 48px;
}

.leaflet-routing-collapse-btn {
    position: absolute;
    top: 0;
    right: 6px;
    font-size: 24px;
    color: #ccc;
    font-weight: bold;
}

.leaflet-routing-collapse-btn:after {
    content: '\00d7';
}

.leaflet-routing-container-hide .leaflet-routing-collapse-btn {
    position: relative;
    left: 4px;
    top: 4px;
    display: block;
    width: 26px;
    height: 23px;
    background-image: url(https://unpkg.com/leaflet-routing-machine@3.2.12/dist/routing-icon.png);
}

.leaflet-routing-container-hide .leaflet-routing-collapse-btn:after {
    content: none;
}

.leaflet-top .leaflet-routing-container.leaflet-routing-container-hide {
    margin-top: 10px !important;
}
.leaflet-right .leaflet-routing-container.leaflet-routing-container-hide {
    margin-right: 10px !important;
}
.leaflet-bottom .leaflet-routing-container.leaflet-routing-container-hide {
    margin-bottom: 10px !important;
}
.leaflet-left .leaflet-routing-container.leaflet-routing-container-hide {
    margin-left: 10px !important;
}

@media only screen and (max-width: 640px) {
    .leaflet-routing-container {
        margin: 0 !important;
        padding: 0 !important;
        width: 100%;
        height: 100%;
    }
}

</style>
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" defer></script>

    <style>
        .leaflet-popup-content-wrapper { border-radius: 12px; }
        .leaflet-container { font-family: 'Inter', sans-serif; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #f1f5f9; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
        ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

        @keyframes pulse-ring {
            0% { transform: scale(0.93); opacity: 1; }
            80%, 100% { transform: scale(1.15); opacity: 0; }
        }
        .pulse-ring {
            animation: pulse-ring 2s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
        }
        @keyframes fade-slide-up {
            from { opacity: 0; transform: translateY(24px); }
            to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-up { animation: fade-slide-up 0.6s ease forwards; }
        .animate-fade-up-delay-1 { animation: fade-slide-up 0.6s ease 0.15s forwards; opacity: 0; }
        .animate-fade-up-delay-2 { animation: fade-slide-up 0.6s ease 0.3s forwards; opacity: 0; }
        .animate-fade-up-delay-3 { animation: fade-slide-up 0.6s ease 0.45s forwards; opacity: 0; }

        #landing-page { transition: opacity 0.4s ease, transform 0.4s ease; }
        #dashboard-page { transition: opacity 0.4s ease, transform 0.4s ease; display: none; }

        .status-aman { background: #f0fdf4; border-color: #22c55e; }
        .status-waspada { background: #fff9ed; border-color: #FAB44B; }
        .status-bahaya { background: #fff1f2; border-color: #f43f5e; }
        .status-unknown { background: #f8fafc; border-color: #94a3b8; }

        .bar-aman { width: var(--bar-w); background: #22c55e; }
        .bar-waspada { width: var(--bar-w); background: #FAB44B; }
        .bar-bahaya { width: var(--bar-w); background: #f43f5e; }

        .stat-card { transition: transform 0.2s ease, box-shadow 0.2s ease; }
        .stat-card:hover { transform: translateY(-2px); }

        details.edu-accordion summary { cursor: pointer; list-style: none; }
        details.edu-accordion summary::-webkit-details-marker { display: none; }
        details.edu-accordion[open] summary .chev { transform: rotate(180deg); }

        @keyframes float-hero {
            0%   { transform: translateY(20px); opacity: 0.7; }
            50%  { transform: translateY(-15px); opacity: 1; }
            100% { transform: translateY(20px); opacity: 0.7; }
        }
        
    </style>
</head>
<body class="bg-cream-50 antialiased text-deep-900 overflow-x-hidden">

    @include('partials.navbar', ['active' => 'home'])


<div id="landing-page">
@php
    // ===== Beranda: portal informasi warga, tanpa angka teknis =====
    $posko   = collect($posko ?? [])->values();
    $lastAgo = $current?->timestamp ? \Illuminate\Support\Carbon::parse($current->timestamp)->locale('id')->diffForHumans() : null;

    $cuaca    = $weatherInfo['condition'] ?? null;
    $adaCuaca = $cuaca && ! in_array($cuaca, ['Memuat...', 'Gagal memuat cuaca', 'Tidak tersedia', 'N/A'], true);

    $layanan = [
        ['/images/icons/peta.png', 'Pemantauan & evakuasi', 'Status lereng & rute ke posko', route('peta-evakuasi.index')],
        ['/images/icons/checkin.svg', 'Check-in warga', 'Daftar warga di posko', route('checkin.index')],
        ['/images/icons/hazard-ditutup.png', 'Lapor jalan', 'Jalan tertutup / rusak', route('peta-evakuasi.index') . '#lapor-jalan'],
        ['/images/icons/chat.png', 'Tanya LARAS', 'Asisten tanya-jawab', route('chatbot.index')],
        ['/images/icons/edukasi.svg', 'Edukasi', 'Siap hadapi longsor', route('edukasi.index')],
        ['/images/icons/telepon.png', 'Kontak darurat', 'BPBD & Pusdalops', route('kontak.index')],
        // tautan luar: dibuka di tab baru
        ['/images/icons/cuaca.svg', 'Info cuaca BMKG', 'Prakiraan cuaca terkini', 'https://www.bmkg.go.id/cuaca/prakiraan-cuaca/35'],
    ];
    $fitur = [
        ['/images/icons/sensor.svg', 'Pemantauan lereng 24 jam', 'Alat di lereng memeriksa kebasahan tanah, hujan, dan gerakan tanah terus-menerus.'],
        ['/images/icons/jam.svg', 'Perkiraan 1 jam ke depan', 'Memperkirakan kondisi lereng supaya warga punya waktu bersiap.'],
        ['/images/icons/wa-peringatan.svg', 'Peringatan lewat WhatsApp', 'Dicek kader desa terlebih dahulu, lalu dikirim ke WhatsApp warga.'],
        ['/images/icons/rute.svg', 'Peta & rute evakuasi', 'Menunjukkan jalan menuju posko terdekat dari lokasi Anda.'],
        ['/images/icons/hazard-ditutup.png', 'Laporan kondisi jalan', 'Warga dapat menandai jalan tertutup agar orang lain mencari jalan lain.'],
        ['/images/icons/surya.svg', 'Tetap bekerja tanpa sinyal', 'Bertenaga surya dan tidak bergantung pada sinyal seluler.'],
    ];
    $panduan = [
        ['Cek status lereng', 'Buka <b>Pemantauan &amp; Evakuasi</b>, pilih desa, lalu ketuk titik pantau untuk melihat kondisinya.'],
        ['Kenali rute evakuasi', 'Di peta yang sama, ikuti garis biru dari posisi Anda menuju posko terdekat.'],
        ['Laporkan jalan bermasalah', 'Di halaman peta, tekan <b>Laporkan Kondisi Jalan</b> bila jalan tertutup atau rusak.'],
        ['Minta bantuan', 'Tombol <b>telepon</b> di kanan bawah berisi nomor darurat, tombol <b>chat</b> untuk Tanya LARAS.'],
    ];
    $siap = [
        ['warning', 'Kenali tanda longsor', 'Retakan, rembesan air, pohon miring', 'tanda'],
        ['traffic', 'Arti status LARAS', 'Aman, Waspada, dan Bahaya', 'status'],
        ['backpack', 'Siapkan tas siaga', 'Barang penting yang dibawa', 'tas'],
        ['directions_run', 'Saat terjadi longsor', 'Langkah evakuasi yang aman', 'saat'],
    ];
@endphp

    <style>
        .home-label { font-size: 12.5px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #1d2a62; }
    </style>

    <!-- ===================== HERO ===================== -->
    <section id="beranda" class="relative overflow-hidden bg-deep-900">
        <img src="/images/laras-node-lapangan.jpg" alt="Alat LARAS terpasang di tanah lereng dengan panel surya" class="absolute inset-0 w-full h-full object-cover">
        <div class="absolute inset-0 bg-gradient-to-b from-deep-950/90 via-deep-900/85 to-deep-900/75 md:bg-gradient-to-r md:from-deep-950/95 md:via-deep-900/80 md:to-deep-900/30"></div>
        <div class="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 text-white animate-fade-up">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/20 text-[11.5px] font-semibold">
                <span class="material-symbols-outlined text-[15px]" aria-hidden="true">location_on</span>Kecamatan Pacet, Kabupaten Mojokerto
            </span>
            <h1 class="mt-4 text-[1.7rem] leading-tight sm:text-[2rem] lg:text-[2.3rem] font-extrabold tracking-tight">Lereng Terpantau, Warga Selamat</h1>
            <p class="mt-3 text-[14.5px] leading-relaxed text-deep-100 max-w-[52ch]">
                LARAS memantau lereng rawan longsor sepanjang hari, memberi peringatan lebih awal kepada warga, dan menuntun menuju posko evakuasi terdekat.
            </p>
            <div class="mt-6 flex flex-wrap gap-2.5">
                <a href="{{ route('peta-evakuasi.index') }}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-deep-900 hover:bg-air-100 text-[14px] font-semibold transition">
                    <span class="material-symbols-outlined text-[18px] text-teal-600" aria-hidden="true">monitoring</span>Lihat status lereng
                </a>
                <a href="{{ route('peta-evakuasi.index') }}" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/40 text-white hover:bg-white/10 text-[14px] font-semibold transition">
                    <span class="material-symbols-outlined text-[18px]" aria-hidden="true">directions_run</span>Rute evakuasi
                </a>
            </div>
            @if($adaCuaca)
            <p class="mt-6 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-[13px]">
                <span class="material-symbols-outlined text-[18px] text-cream-200" aria-hidden="true">partly_cloudy_day</span>
                <span><span class="text-deep-200">Cuaca BMKG, {{ \Illuminate\Support\Str::before($weatherInfo['location'] ?? 'Pacet', ',') }}:</span> <strong class="font-semibold">{{ $cuaca }}</strong>@if(!empty($weatherInfo['temp'])), {{ $weatherInfo['temp'] }}°C @endif</span>
            </p>
            @endif
        </div>
    </section>

    <div class="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-5">

        <!-- ===================== LAYANAN CEPAT + POSKO ===================== -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section id="layanan" class="lg:col-span-8 card p-4 sm:p-5 flex flex-col">
                <h2 class="home-label">Layanan cepat</h2>
                <div class="mt-3 flex-1 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    @foreach($layanan as [$ic, $judul, $ket, $href])
                        @php $luar = str_starts_with($href, 'http') && ! str_starts_with($href, url('/')); @endphp
                        <a href="{{ $href }}" @if($luar) target="_blank" rel="noopener" @endif class="group rounded-xl border border-air-300 hover:border-teal-500 hover:shadow-lift p-3 flex flex-col gap-2 transition last:col-span-2 sm:last:col-span-1">
                            <img src="{{ $ic }}" alt="" class="w-11 h-11 rounded-full group-hover:scale-105 transition">
                            <span class="block text-[13.5px] font-semibold text-deep-900 leading-snug">{{ $judul }}</span>
                            <span class="block text-[12px] text-deep-500 leading-snug -mt-1">{{ $ket }}</span>
                            <span class="mt-auto pt-1 hidden sm:inline-flex w-6 h-6 rounded-full bg-air-200 text-deep-800 group-hover:bg-teal-500 group-hover:text-white items-center justify-center transition">
                                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">{{ $luar ? 'open_in_new' : 'chevron_right' }}</span>
                            </span>
                        </a>
                    @endforeach
                </div>
            </section>

            <section class="lg:col-span-4 card p-4 sm:p-5 flex flex-col">
                <div class="flex items-center justify-between gap-2">
                    <h2 class="home-label">Posko evakuasi</h2>
                    <a href="{{ route('peta-evakuasi.index') }}" class="text-[12px] font-semibold text-teal-700 hover:underline">Lihat di peta →</a>
                </div>
                <ul class="mt-2 divide-y divide-air-200 flex-1">
                    @forelse($posko->take(5) as $p)
                        @php $jp = config('laras.jenis_posko.' . ($p['jenis'] ?? 'evakuasi')) ?? config('laras.jenis_posko.evakuasi'); @endphp
                        <li class="py-2 flex items-center gap-2.5">
                            <img src="{{ $jp['ikon'] }}" alt="" class="w-7 h-7 rounded-full shrink-0">
                            <span class="min-w-0">
                                <span class="block text-[13px] font-semibold text-deep-900 truncate">{{ $p['nama'] ?? 'Posko' }} <span class="ml-1 px-1.5 py-px rounded text-[10px] font-semibold text-white align-middle" style="background: {{ $jp['warna'] }}">{{ $jp['label'] }}</span></span>
                                @if(!empty($p['lokasi']) && $p['lokasi'] !== '-')<span class="block text-[11.5px] text-deep-500 truncate">{{ $p['lokasi'] }}</span>@endif
                            </span>
                        </li>
                    @empty
                        <li class="py-2 text-[13px] text-deep-500">Daftar posko belum tersedia. Tanyakan kepada kader desa.</li>
                    @endforelse
                </ul>
            </section>
        </div>

        <!-- ===================== FITUR LARAS + SIAP UNTUK BENCANA ===================== -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <section id="fitur" class="lg:col-span-8 card p-4 sm:p-5">
                <h2 class="home-label">Kenali fitur LARAS</h2>
                <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1">
                    @foreach($fitur as [$ic, $judul, $ket])
                        <div class="flex gap-3 py-2.5">
                            <img src="{{ $ic }}" alt="" class="w-10 h-10 shrink-0 rounded-full">
                            <span>
                                <span class="block text-[13.5px] font-semibold text-deep-900">{{ $judul }}</span>
                                <span class="block text-[12px] text-deep-500 leading-relaxed mt-0.5">{{ $ket }}</span>
                            </span>
                        </div>
                    @endforeach
                </div>
            </section>

            <section id="siap" class="lg:col-span-4 card p-4 sm:p-5 flex flex-col">
                <h2 class="home-label">Siap untuk bencana</h2>
                <p class="text-[12px] text-deep-500 mt-0.5">Kenali tanda, siapkan diri, selamatkan keluarga.</p>
                <ul class="mt-2 flex-1">
                    @foreach($siap as [$ic, $judul, $ket, $anchor])
                        <li>
                            <a href="{{ route('edukasi.index') }}#{{ $anchor }}" class="group flex items-center gap-3 py-2.5 border-b border-air-200 last:border-0">
                                <span class="material-symbols-outlined text-[22px] text-teal-600" aria-hidden="true">{{ $ic }}</span>
                                <span class="flex-1 min-w-0">
                                    <span class="block text-[13.5px] font-semibold text-deep-900 group-hover:text-teal-700">{{ $judul }}</span>
                                    <span class="block text-[12px] text-deep-500">{{ $ket }}</span>
                                </span>
                                <span class="material-symbols-outlined text-[18px] text-deep-300 group-hover:text-teal-600" aria-hidden="true">chevron_right</span>
                            </a>
                        </li>
                    @endforeach
                </ul>
            </section>
        </div>

        <!-- ===================== PANDUAN MEMAKAI WEB ===================== -->
        <section id="panduan" class="card p-4 sm:p-5">
            <div class="flex flex-wrap items-baseline justify-between gap-2">
                <h2 class="home-label">Cara memakai web LARAS</h2>
                <p class="text-[12px] text-deep-500">Bisa dibuka tanpa login, cukup dari HP.</p>
            </div>
            <ol class="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                @foreach($panduan as $i => [$judul, $ket])
                    <li class="rounded-xl bg-air-50 border border-air-200 p-3 flex gap-3">
                        <span class="w-7 h-7 shrink-0 rounded-full bg-teal-500 text-white text-[13px] font-bold flex items-center justify-center">{{ $i + 1 }}</span>
                        <span>
                            <span class="block text-[13.5px] font-semibold text-deep-900">{{ $judul }}</span>
                            <span class="block text-[12px] text-deep-600 leading-relaxed mt-0.5">{!! $ket !!}</span>
                        </span>
                    </li>
                @endforeach
            </ol>
            <div class="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[12px]">
                <p class="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-800"><b>Aman</b> · beraktivitas seperti biasa, tetap waspada saat hujan deras.</p>
                <p class="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-amber-800"><b>Waspada</b> · siapkan tas siaga dan pantau arahan kader.</p>
                <p class="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800"><b>Bahaya</b> · segera menuju posko evakuasi terdekat.</p>
            </div>
        </section>

        <!-- ===================== DATA LONGSOR ===================== -->
        <section id="urgensi" class="rounded-2xl bg-deep-900 text-white p-5 sm:p-6">
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:divide-x lg:divide-white/10">
                <div class="lg:pr-5">
                    <p class="font-heading font-extrabold text-[1.6rem] leading-none text-cream-200">330</p>
                    <p class="mt-1.5 text-[13px] font-semibold">Kejadian longsor 2025</p>
                    <p class="text-[11.5px] text-deep-200">naik dari 184 kejadian pada 2024</p>
                </div>
                <div class="lg:px-5">
                    <p class="font-heading font-extrabold text-[1.6rem] leading-none text-cream-200">68.935</p>
                    <p class="mt-1.5 text-[13px] font-semibold">Jiwa terdampak 2025</p>
                    <p class="text-[11.5px] text-deep-200">naik dari 48.344 jiwa pada 2024</p>
                </div>
                <div class="lg:px-5">
                    <p class="font-heading font-extrabold text-[1.6rem] leading-none text-teal-300">60<span class="text-[13px] font-bold ml-1">menit</span></p>
                    <p class="mt-1.5 text-[13px] font-semibold">Peringatan lebih awal</p>
                    <p class="text-[11.5px] text-deep-200">sebelum kondisi lereng kritis</p>
                </div>
                <div class="lg:pl-5">
                    <p class="font-heading font-extrabold text-[1.6rem] leading-none text-teal-300">24<span class="text-[13px] font-bold ml-1">jam</span></p>
                    <p class="mt-1.5 text-[13px] font-semibold">Pemantauan otomatis</p>
                    <p class="text-[11.5px] text-deep-200">siang dan malam</p>
                </div>
            </div>
            <p class="mt-4 pt-3 border-t border-white/10 text-[11.5px] text-deep-200">LARAS melengkapi sistem peringatan dini (EWS) yang sudah ada, bukan menggantikannya. Sumber data kejadian: BNPB, 2025.</p>
        </section>
    </div>

    <!-- ===================== FOOTER ===================== -->
    <footer class="mt-6 bg-deep-900 text-white">
        <div class="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            <div>
                <div class="flex items-center gap-2.5">
                    <span class="w-9 h-9 rounded-lg bg-white flex items-center justify-center overflow-hidden"><img src="/images/logo_laras.png" alt="" class="w-7 h-7 object-contain"></span>
                    <span class="leading-tight"><span class="block font-heading font-bold text-[16px]">LARAS</span><span class="block text-[10.5px] text-deep-200">Landslide Alert and Rescue Adaptive System</span></span>
                </div>
                <p class="mt-3 text-[12.5px] text-deep-200 leading-relaxed">Sistem peringatan dini dan navigasi evakuasi longsor untuk warga Kecamatan Pacet, Kabupaten Mojokerto.</p>
            </div>
            <div>
                <p class="text-[11px] font-semibold uppercase tracking-wider text-cream-200">Layanan</p>
                <ul class="mt-2.5 space-y-1.5 text-[13px] text-deep-100">
                    <li><a href="{{ route('peta-evakuasi.index') }}" class="hover:text-white">Pemantauan &amp; rute evakuasi</a></li>
                    <li><a href="{{ route('chatbot.index') }}" class="hover:text-white">Tanya LARAS</a></li>
                    <li><a href="{{ route('edukasi.index') }}" class="hover:text-white">Edukasi longsor</a></li>
                </ul>
            </div>
            <div>
                <p class="text-[11px] font-semibold uppercase tracking-wider text-cream-200">Darurat 24 jam</p>
                <ul class="mt-2.5 space-y-1.5 text-[13px] text-deep-100">
                    @php $K = config('laras.kontak'); @endphp
                    <li><a href="{{ $K['darurat']['tel'] }}" class="hover:text-white">117 · Darurat bencana</a></li>
                    @foreach($K['pusdalops_wa'] as $wa)
                    <li><a href="{{ $wa['wa'] }}" target="_blank" rel="noopener" class="hover:text-white">{{ $wa['nomor'] }} · Pusdalops PB (WA)</a></li>
                    @endforeach
                    <li><a href="{{ $K['bpbd_kab']['pusdalops_tel'] }}" class="hover:text-white">{{ $K['bpbd_kab']['pusdalops'] }} · BPBD Kab. Mojokerto</a></li>
                    <li><a href="{{ route('kontak.index') }}" class="font-semibold text-cream-200 hover:text-white">Alamat &amp; informasi kontak →</a></li>
                </ul>
            </div>
            <div>
                <p class="text-[11px] font-semibold uppercase tracking-wider text-cream-200">Pengembang</p>
                <p class="mt-2.5 text-[13px] text-deep-100 leading-relaxed">Tim Bismillah Medalis<br>Departemen Teknik Komputer<br>Institut Teknologi Sepuluh Nopember</p>
                <p class="mt-2 text-[11.5px] text-deep-200">Sumber data: BMKG (cuaca), BNPB (kejadian bencana)</p>
            </div>
        </div>
        <div class="border-t border-white/10">
            <div class="max-w-[1200px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row justify-between gap-1.5 text-[11.5px] text-deep-300">
                <span>© {{ date('Y') }} LARAS · Institut Teknologi Sepuluh Nopember</span>
                <span>Alat bantu peringatan dini. Ikuti selalu arahan kader desa dan BPBD.</span>
            </div>
        </div>
    </footer>

</div>

<script>
    // Tautan lama /#live dialihkan ke halaman Pemantauan & Evakuasi
    if (location.hash === '#live') location.replace(@json(route('peta-evakuasi.index')));
</script>

</body>
</html>
