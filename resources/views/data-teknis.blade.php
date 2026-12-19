<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Dashboard Sensor — LARAS</title>
    <script src="https://cdn.tailwindcss.com"></script>
    @include('partials.theme')
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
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

        #dashboard-page { display: block; }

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

    <script>
        const phpLogs    = @json($logs);
        const phpCurrent = @json($current ?? null);
        const phpWeather = @json($weatherInfo ?? 'N/A');
        // jam server (zona waktu aplikasi) untuk menghitung "diperbarui X menit lalu" dengan benar
        const SERVER_NOW_MS = new Date(@json(now()->format('Y-m-d\TH:i:s'))).getTime();
        const CLOCK_SKEW_MS = isNaN(SERVER_NOW_MS) ? 0 : Date.now() - SERVER_NOW_MS;
    </script>
</head>
<body class="bg-cream-50 antialiased text-deep-900 overflow-x-hidden">

    @include('partials.navbar', ['active' => 'teknis'])

<div id="dashboard-page">
@php
    $status = strtoupper($current->status_ai ?? 'UNKNOWN');
    $isBahaya = $status === 'BAHAYA';
    $isWaspada = $status === 'WASPADA';
    if ($isBahaya) {
        [$statusBg, $statusTextColor, $statusLabel] = ['bg-rose-50 border-rose-500', 'text-rose-700', 'BAHAYA · EVAKUASI SEGERA'];
    } elseif ($isWaspada) {
        [$statusBg, $statusTextColor, $statusLabel] = ['bg-yellow-50 border-yellow-500', 'text-yellow-700', 'WASPADA · SIAGA PENUH'];
    } else {
        [$statusBg, $statusTextColor, $statusLabel] = ['bg-white border-emerald-500', 'text-emerald-700', 'AMAN'];
    }
    $mPct  = min(100, max(0, $current->soil_moisture ?? 0));
    $mdPct = min(100, max(0, $current->moisture_percent_deep ?? 0));
    $r = $current->rain_1h_mm ?? 0;   // curah hujan 1 jam terakhir (rainfall_mm = hujan per paket ~12 dtk)
    $rainCat = $r > 50 ? ['Sangat lebat', 'text-rose-600'] : ($r > 20 ? ['Lebat', 'text-orange-600'] : ($r > 5 ? ['Sedang', 'text-amber-600'] : ($r > 0 ? ['Ringan', 'text-sky-600'] : ['Tidak hujan', 'text-slate-400'])));
    $wCards = [
        ['wSoil', 'water_drop', 'Air di tanah permukaan', 'Kebasahan tanah dekat permukaan (±25 cm).'],
        ['wDeep', 'layers',     'Air di tanah bagian dalam', 'Kebasahan tanah lebih dalam (±75 cm).'],
        ['wRain', 'rainy',      'Hujan di lereng', 'Dari alat penakar hujan di lokasi.'],
        ['wMove', 'landslide',  'Gerakan tanah', 'Perubahan kemiringan tiang sensor.'],
    ];
    $bmkgUrl = 'https://www.bmkg.go.id/cuaca/prakiraan-cuaca/35'; // prakiraan cuaca Provinsi Jawa Timur
@endphp
    <style>
        .lv-label { font-size: 12px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #1d2a62; }
        .lv-card { background: #fff; border: 1px solid #d6e4ef; border-radius: .75rem; }
        .lv-chart { position: relative; height: 150px; }
        .lv-nav { font-size: 11px; padding: 2px 8px; border-radius: 6px; background: #f1f5f9; color: #475569; }
        .lv-nav:hover { background: #e2e8f0; }
        .lv-help { margin-top: 10px; display: flex; gap: 6px; align-items: flex-start; padding: 7px 9px; border-radius: 8px;
                   background: #f5f8fb; border: 1px solid #d6e4ef; font-size: 11.5px; line-height: 1.55; color: #313d70; }
        .lv-help .material-symbols-outlined { font-size: 16px; color: #437118; margin-top: 1px; }
        .lv-help b { color: #1d2a62; }
    </style>

    <main class="max-w-[1200px] mx-auto px-4 sm:px-6 py-5">
        <!-- Judul + pilihan tampilan -->
        <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div>
                <h1 class="text-[1.3rem] font-bold text-deep-900 leading-tight"><span id="lvTitle">Kecamatan Pacet</span> <span class="text-[13px] font-medium text-deep-500">Kec. Pacet, Kab. Mojokerto</span></h1>
            </div>
            <a href="{{ route('peta-evakuasi.index') }}" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-air-300 hover:bg-air-100 text-[12.5px] font-semibold text-teal-700">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">map</span>Pemantauan &amp; evakuasi (tampilan warga)
            </a>
        </div>

        <!-- Pilih desa: tiap tombol menampilkan status desa (node terparah yang datanya masih segar) -->
        <div class="lv-card px-3 py-2 mb-4 flex items-center gap-3">
            <span class="hidden sm:inline-flex items-center gap-1 text-[12px] font-semibold text-deep-500 shrink-0">
                <span class="material-symbols-outlined text-[17px]" aria-hidden="true">location_on</span>Pilih desa
            </span>
            <div id="desaBar" class="no-scrollbar flex-1 min-w-0 overflow-x-auto flex gap-2" role="tablist" aria-label="Pilih desa"></div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div class="lg:col-span-8 space-y-4">

                {{-- ================= MODE WARGA (bahasa awam) ================= --}}
                <div id="wargaMain" class="space-y-4">
                    <section id="wStatusCard" class="rounded-xl border-2 p-4 sm:p-5 bg-white border-air-300">
                        <div class="flex items-start gap-3.5">
                            <div id="wStatusIcon" class="w-12 h-12 shrink-0 rounded-xl flex items-center justify-center bg-slate-100 text-slate-500">
                                <span class="material-symbols-outlined text-[28px]">help</span>
                            </div>
                            <div class="min-w-0 flex-1">
                                <p class="text-[11px] font-semibold uppercase tracking-wider text-deep-400">Kondisi lereng saat ini</p>
                                <h2 id="wStatusTitle" class="text-[1.4rem] leading-tight font-extrabold text-deep-900">Memuat…</h2>
                                <p id="wStatusDesc" class="mt-1 text-[13.5px] leading-relaxed text-deep-700"></p>
                                <p id="wUpdated" class="mt-1.5 inline-flex items-center gap-1 text-[12px] text-deep-500">
                                    <span class="material-symbols-outlined text-[15px]">schedule</span><span>—</span>
                                </p>
                            </div>
                        </div>
                        <div class="mt-3 rounded-lg bg-white/70 border p-3" style="border-color: rgba(29,42,98,.08)">
                            <p class="text-[13px] font-bold text-deep-900 flex items-center gap-1.5"><span class="material-symbols-outlined text-[17px] text-teal-600">checklist</span>Yang perlu Anda lakukan</p>
                            <ol id="wTodo" class="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[13px] text-deep-700"></ol>
                        </div>
                        <div id="wActions" class="mt-3 flex flex-wrap gap-2">
                            <a href="{{ route('peta-evakuasi.index') }}" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-500 hover:bg-teal-600 text-white text-[13px] font-semibold transition">
                                <span class="material-symbols-outlined text-[17px]">route</span>Lihat rute &amp; posko evakuasi
                            </a>
                            <a id="wCall112" href="tel:117" class="hidden items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[13px] font-semibold transition">
                                <span class="material-symbols-outlined text-[17px]">call</span>Telepon darurat 117
                            </a>
                        </div>
                    </section>

                    <section>
                        <div class="flex items-baseline justify-between gap-3 mb-2">
                            <h3 class="lv-label">Yang dirasakan sensor di lereng</h3>
                            <p class="text-[11.5px] text-deep-500">Dari <span id="wFromNode" class="font-semibold text-deep-700">—</span> · diperbarui tiap 10 detik</p>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            @foreach($wCards as [$id, $ic, $title, $help])
                            <div id="{{ $id }}" class="lv-card p-3.5 flex flex-col gap-2">
                                <div class="flex items-center gap-2.5">
                                    <span class="w-8 h-8 shrink-0 rounded-lg bg-air-200 text-deep-800 flex items-center justify-center"><span class="material-symbols-outlined text-[18px]">{{ $ic }}</span></span>
                                    <p class="text-[13px] font-semibold text-deep-900 flex-1">{{ $title }}</p>
                                    <span class="flex items-center gap-1.5">
                                        <span data-w="dot" class="w-2.5 h-2.5 rounded-full bg-slate-300"></span>
                                        <span data-w="word" class="text-[13.5px] font-bold text-deep-900">—</span>
                                    </span>
                                </div>
                                <div data-w="bar" class="hidden">
                                    <div class="relative h-2 rounded-full overflow-hidden flex">
                                        <span class="h-full bg-emerald-200" style="width:55%"></span><span class="h-full bg-amber-200" style="width:20%"></span><span class="h-full bg-rose-200" style="width:25%"></span>
                                        <span data-w="pin" class="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-deep-900 border-2 border-white shadow" style="left:0%"></span>
                                    </div>
                                    <div class="mt-0.5 flex justify-between text-[10.5px] text-deep-400"><span>Kering</span><span>Basah</span><span>Jenuh</span></div>
                                </div>
                                <p data-w="mean" class="text-[12.5px] text-deep-700 leading-relaxed"></p>
                                <p class="mt-auto text-[11px] text-deep-400">{{ $help }} <span data-w="raw" class="font-mono"></span></p>
                            </div>
                            @endforeach
                        </div>
                    </section>

                    <section class="lv-card p-3.5">
                        <p class="text-[13px] font-bold text-deep-900 flex items-center gap-1.5"><span class="material-symbols-outlined text-[17px] text-teal-600">history</span>Perubahan dalam 1 jam terakhir</p>
                        <ul id="wTrend" class="mt-1.5 space-y-1 text-[13px] text-deep-700"></ul>
                    </section>
                </div>
                {{-- ================= /MODE WARGA ================= --}}

                {{-- ================= MODE TEKNIS ================= --}}
                <div id="teknisMain" class="space-y-4">
                    <!-- Pilih titik (node) di desa terpilih -->
                    <div class="flex items-center gap-2">
                        <span class="text-[12px] font-semibold text-slate-500 shrink-0">Titik pantau</span>
                        <div id="nodeBar" class="no-scrollbar flex-1 min-w-0 overflow-x-auto flex gap-1.5" role="tablist" aria-label="Pilih titik pantau"></div>
                    </div>
                    <div id="statusCard" class="transition-all duration-300 rounded-xl border-l-4 border p-4 flex flex-wrap items-center justify-between gap-3 {{ $statusBg }}">
                        <div>
                            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Status titik <span id="statusNodeCode" class="font-mono normal-case tracking-normal text-slate-600"></span></p>
                            <p id="statusText" class="text-[1.15rem] font-extrabold tracking-tight {{ $statusTextColor }}">{{ $statusLabel }}</p>
                        </div>
                        <div class="text-right">
                            <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Data terakhir</p>
                            <p id="lastUpdate" class="font-mono text-[12.5px] font-semibold text-slate-700">{{ $current->timestamp ?? '-' }}</p>
                        </div>
                    </div>

                    @if($isBahaya)
                    <div id="humanInLoopBanner" class="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl p-3">
                        <span class="material-symbols-outlined text-[18px] text-rose-600">groups</span>
                        <p class="text-[12px] text-rose-700 leading-relaxed"><strong>Notifikasi sudah dikirim ke kader untuk dicek di lapangan.</strong> Peringatan disebarkan ke warga setelah dikonfirmasi kader.</p>
                    </div>
                    @endif

                    <!-- Bacaan sensor terbaru -->
                    <section class="lv-card p-4">
                        <h3 class="lv-label">Bacaan sensor terbaru</h3>
                        <div class="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                            <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                <p class="text-[11px] text-slate-500">Kelembapan dangkal</p>
                                <p class="font-mono text-[1.15rem] font-semibold text-slate-800"><span id="valMoisture">{{ number_format($current->soil_moisture ?? 0, 1) }}</span><span class="text-[11px] text-slate-400 ml-0.5">%</span></p>
                                <div class="w-full bg-slate-200/70 rounded-full h-1.5 mt-1"><div id="valMoistureBar" class="h-1.5 rounded-full transition-all duration-300 {{ $mPct > 75 ? 'bg-rose-500' : ($mPct > 55 ? 'bg-yellow-500' : 'bg-blue-500') }}" style="width: {{ $mPct }}%"></div></div>
                            </div>
                            <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                <p class="text-[11px] text-slate-500">Kelembapan dalam</p>
                                <p class="font-mono text-[1.15rem] font-semibold text-slate-800"><span id="valMoistureDeep">{{ number_format($current->moisture_percent_deep ?? 0, 1) }}</span><span class="text-[11px] text-slate-400 ml-0.5">%</span></p>
                                <div class="w-full bg-slate-200/70 rounded-full h-1.5 mt-1"><div id="valMoistureDeepBar" class="h-1.5 rounded-full transition-all duration-300 {{ $mdPct > 75 ? 'bg-rose-500' : ($mdPct > 55 ? 'bg-yellow-500' : 'bg-emerald-500') }}" style="width: {{ $mdPct }}%"></div></div>
                            </div>
                            <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                <p class="text-[11px] text-slate-500">Curah hujan</p>
                                <p class="font-mono text-[1.15rem] font-semibold text-sky-700"><span id="valRainfall">{{ number_format($r, 1) }}</span><span class="text-[11px] text-slate-400 ml-0.5">mm/jam</span></p>
                                <p id="valRainfallCategory" class="text-[11.5px] font-semibold {{ $rainCat[1] }}">{{ $rainCat[0] }}</p>
                            </div>
                            <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                <p class="text-[11px] text-slate-500">Pitch</p>
                                <p class="font-mono text-[1.15rem] font-semibold text-slate-800"><span id="valPitch">{{ number_format($current->pitch ?? 0, 2) }}</span><span class="text-[11px] text-slate-400 ml-0.5">°</span></p>
                            </div>
                            <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                <p class="text-[11px] text-slate-500">Roll</p>
                                <p class="font-mono text-[1.15rem] font-semibold text-slate-800"><span id="valRoll">{{ number_format($current->roll ?? 0, 2) }}</span><span class="text-[11px] text-slate-400 ml-0.5">°</span></p>
                            </div>
                            <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                <p class="text-[11px] text-slate-500" title="Selisih percepatan terhadap 1 g pada bacaan terakhir. Node diam = mendekati 0.">Guncangan</p>
                                <p class="font-mono text-[1.15rem] font-semibold text-slate-800"><span id="valVibration">{{ $current?->vibration === null ? '–' : number_format($current->vibration, 3) }}</span><span class="text-[11px] text-slate-400 ml-0.5">g</span></p>
                            </div>
                        </div>
                        <div class="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            @foreach([['valAccel', 'Akselerometer', ['accel_x', 'accel_y', 'accel_z']], ['valGyro', 'Giroskop', ['gyro_x', 'gyro_y', 'gyro_z']]] as [$gid, $glabel, $cols])
                            <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                <p class="text-[11px] text-slate-500">{{ $glabel }} <span class="text-slate-400">(nilai mentah sensor)</span></p>
                                <div id="{{ $gid }}" class="mt-1 grid grid-cols-3 gap-1.5 text-center font-mono">
                                    @foreach($cols as $i => $c)
                                    <div class="rounded-md bg-white border border-slate-100 py-1">
                                        <span class="block text-[10px] font-bold text-slate-400">{{ ['X', 'Y', 'Z'][$i] }}</span>
                                        <span class="text-[12px] font-semibold text-slate-700">{{ number_format($current->$c ?? 0, 1) }}</span>
                                    </div>
                                    @endforeach
                                </div>
                            </div>
                            @endforeach
                        </div>
                    </section>

                    <!-- Daya node (power monitoring dari INA219) -->
                    <section class="lv-card p-4">
                        <div class="flex items-center justify-between gap-2">
                            <h3 class="lv-label">Daya node</h3>
                            <span id="pwrChip" class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-500">Tidak terbaca</span>
                        </div>
                        <div class="mt-3 grid grid-cols-1 sm:grid-cols-[220px_1fr] gap-3">
                            <div class="grid grid-cols-3 sm:grid-cols-1 gap-2.5">
                                <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                    <p class="text-[11px] text-slate-500">Sisa baterai</p>
                                    <p class="font-mono text-[1.15rem] font-semibold text-slate-800"><span id="pwrPct">–</span><span class="text-[11px] text-slate-400 ml-0.5">%</span></p>
                                    <div class="w-full bg-slate-200/70 rounded-full h-1.5 mt-1"><div id="pwrBar" class="h-1.5 rounded-full transition-all duration-300 bg-slate-300" style="width:0%"></div></div>
                                </div>
                                <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                    <p class="text-[11px] text-slate-500">Tegangan</p>
                                    <p class="font-mono text-[1.15rem] font-semibold text-slate-800"><span id="pwrVolt">–</span><span class="text-[11px] text-slate-400 ml-0.5">V</span></p>
                                </div>
                                <div class="rounded-lg bg-slate-50 border border-slate-100 p-2.5">
                                    <p class="text-[11px] text-slate-500">Perubahan tegangan</p>
                                    <p class="font-mono text-[1.15rem] font-semibold text-slate-800"><span id="pwrTrend">–</span></p>
                                    <p id="pwrTrendTxt" class="text-[11.5px] font-semibold text-slate-400">&nbsp;</p>
                                </div>
                            </div>
                            <div class="lv-chart" style="height:100%;min-height:200px"><canvas id="batteryChart"></canvas></div>
                        </div>
                        <div class="lv-help"><span class="material-symbols-outlined" aria-hidden="true">info</span><p><b>Cara membaca:</b> Diukur sensor INA219 di node. Di bawah 20% node bisa mati, cek panel surya atau ganti baterai. Tegangan naik terus biasanya berarti sedang diisi.</p></div>
                    </section>

                    <!-- Grafik riwayat -->
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        @foreach([
                            ['Riwayat kelembapan dangkal', 'prevMoist', 'nextMoist', 'moistSlideInfo', 'moistureChart',
                             'Kebasahan tanah atas (±25 cm). Di atas 55% basah, di atas 75% hampir jenuh. ← → untuk data sebelumnya.'],
                            ['Riwayat kelembapan dalam', 'prevMoistDeep', 'nextMoistDeep', 'moistDeepSlideInfo', 'moistureDeepChart',
                             'Kebasahan tanah dalam (±75 cm), berubah lebih lambat. Ikut naik = air sudah meresap jauh, waspadai.'],
                            ['Riwayat akselerometer', 'prevAccel', 'nextAccel', 'accelSlideInfo', 'accelChart',
                             'Sensor gerak sumbu X, Y, Z. Diam = garis datar (Z tinggi karena gravitasi). Lonjakan = tiang terguncang atau bergeser.'],
                            ['Riwayat status lereng', 'prevSlide', 'nextSlide', 'slideInfo', 'statusChart',
                             'Status tiap data. Naik = memburuk, turun = membaik.'],
                        ] as [$judul, $prev, $next, $info, $canvas, $bantuan])
                        <section class="lv-card p-3.5">
                            <div class="flex justify-between items-center gap-2 mb-2">
                                <h3 class="text-[12.5px] font-semibold text-slate-700">{{ $judul }}</h3>
                                <div class="flex items-center gap-1">
                                    <button type="button" onclick="{{ $prev }}()" class="lv-nav" aria-label="Sebelumnya">&#8592;</button>
                                    <span id="{{ $info }}" class="text-[10.5px] text-slate-400 font-mono min-w-[64px] text-center">Slide 1 / 1</span>
                                    <button type="button" onclick="{{ $next }}()" class="lv-nav" aria-label="Berikutnya">&#8594;</button>
                                </div>
                            </div>
                            <div class="lv-chart"><canvas id="{{ $canvas }}"></canvas></div>
                            <div class="lv-help"><span class="material-symbols-outlined" aria-hidden="true">info</span><p><b>Cara membaca:</b> {{ $bantuan }}</p></div>
                        </section>
                        @endforeach
                    </div>

                    <!-- Analitik prediktif -->
                    <section class="lv-card p-4 border-purple-100">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 class="lv-label" style="color:#6b21a8">Analitik prediktif</h3>
                                <p class="text-[11.5px] text-slate-500">Prakiraan status jendela berikutnya dari model RF + LSTM.</p>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <span class="text-[11px] font-semibold text-purple-500">Interval</span>
                                <button id="btnInterval1" onclick="setForecastInterval(1)" class="px-2.5 py-1 text-[11.5px] font-bold rounded-md bg-purple-600 text-white transition-all">1 Menit</button>
                                <button id="btnInterval5" onclick="setForecastInterval(5)" class="px-2.5 py-1 text-[11.5px] font-bold rounded-md bg-white border border-purple-200 text-purple-600 hover:bg-purple-50 transition-all">5 Menit</button>
                            </div>
                        </div>
                        <div class="mt-2.5 flex flex-wrap gap-1.5" id="forecastStatusPills">
                            <span class="flex items-center gap-1.5 bg-purple-50 rounded-full px-2.5 py-0.5 border border-purple-100"><span class="text-[10.5px] font-semibold text-purple-500">Prakiraan berikutnya</span><span id="nextForecastStatus" class="text-[10px] font-black text-purple-800 font-mono">—</span></span>
                            <span class="flex items-center gap-1.5 bg-purple-50 rounded-full px-2.5 py-0.5 border border-purple-100"><span class="text-[10.5px] font-semibold text-purple-500">Keyakinan RF</span><span id="nextRfConf" class="text-[10px] font-black text-indigo-700 font-mono">—</span></span>
                            <span class="flex items-center gap-1.5 bg-purple-50 rounded-full px-2.5 py-0.5 border border-purple-100"><span class="text-[10.5px] font-semibold text-purple-500">Keyakinan LSTM</span><span id="nextLstmConf" class="text-[10px] font-black text-indigo-700 font-mono">—</span></span>
                        </div>
                    </section>

                    <!-- Prediksi status 1 jam ke depan: grafik garis (1 jam tercatat + 1 jam prediksi) -->
                    <section class="lv-card p-3.5">
                        <div class="flex flex-wrap justify-between items-baseline gap-2">
                            <h3 class="text-[12.5px] font-semibold text-slate-700">Prediksi status 1 jam ke depan</h3>
                            <p id="predConf" class="text-[11px] text-slate-500"></p>
                        </div>
                        <div id="predSteps" class="mt-2.5 grid grid-cols-3 gap-2"></div>
                        <div class="lv-chart mt-3" style="height:200px"><canvas id="predChart"></canvas></div>
                        <div class="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-semibold text-slate-500">
                            <span class="flex items-center gap-1"><span class="inline-block w-5 border-t-[3px] border-teal-600"></span>Status tercatat</span>
                            <span class="flex items-center gap-1"><span class="inline-block w-5 border-t-[3px] border-dashed border-purple-500"></span>Prediksi model</span>
                            <span class="flex items-center gap-1"><span class="w-3 h-3 rounded-sm bg-emerald-100 border border-emerald-200"></span>Zona Aman</span>
                            <span class="flex items-center gap-1"><span class="w-3 h-3 rounded-sm bg-amber-100 border border-amber-200"></span>Zona Waspada</span>
                            <span class="flex items-center gap-1"><span class="w-3 h-3 rounded-sm bg-rose-100 border border-rose-200"></span>Zona Bahaya</span>
                        </div>
                        <div class="lv-help"><span class="material-symbols-outlined" aria-hidden="true">info</span><p><b>Cara membaca:</b> Hijau = status 1 jam terakhir, ungu putus-putus = prediksi 1 jam ke depan, dipisah garis <b>Sekarang</b>. Ungu masuk zona kuning/merah = diperkirakan memburuk.</p></div>
                    </section>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <section class="lv-card p-3.5">
                            <div class="flex justify-between items-center gap-2 mb-2">
                                <div>
                                    <h3 class="text-[12.5px] font-semibold text-slate-700">Tingkat keyakinan model</h3>
                                    <p class="text-[10.5px] text-slate-400">RF dan LSTM per waktu</p>
                                </div>
                                <div class="flex items-center gap-1">
                                    <button type="button" onclick="prevConfSlide()" class="lv-nav" aria-label="Sebelumnya">&#8592;</button>
                                    <span id="confSlideInfo" class="text-[10.5px] text-slate-400 font-mono min-w-[64px] text-center">Slide 1 / 1</span>
                                    <button type="button" onclick="nextConfSlide()" class="lv-nav" aria-label="Berikutnya">&#8594;</button>
                                </div>
                            </div>
                            <div class="lv-chart"><canvas id="confidenceChart"></canvas></div>
                            <div class="lv-help"><span class="material-symbols-outlined" aria-hidden="true">info</span><p><b>Cara membaca:</b> Keyakinan model (0–100%). Di atas 80% bisa dipegang; di bawah 60% cek data sensor dan lapangan.</p></div>
                        </section>

                        <section class="lv-card p-3.5">
                        <div class="flex flex-wrap justify-between items-center gap-2 mb-2">
                            <div>
                                <h3 class="text-[12.5px] font-semibold text-slate-700">Proyeksi kelembapan</h3>
                                <p class="text-[10.5px] text-slate-400">Rata-rata bergerak, <span id="projectionWindowLabel">1 menit</span> ke depan</p>
                            </div>
                            <p class="text-[11px] text-slate-500">Proyeksi berikutnya: <span id="projectedMoistureVal" class="font-mono text-[13px] font-black text-purple-700">—</span> %</p>
                        </div>
                        <div class="lv-chart"><canvas id="forecastMoistureChart"></canvas></div>
                        <div class="lv-help"><span class="material-symbols-outlined" aria-hidden="true">info</span><p><b>Cara membaca:</b> Garis penuh = kelembapan tercatat, putus-putus = proyeksi sederhana dari tren terakhir (bukan AI). Interval 1/5 menit mengatur jarak titik.</p></div>
                        </section>
                    </div>
                </div>{{-- /teknisMain --}}
            </div>

            <!-- ================= KOLOM SAMPING ================= -->
            <aside class="lg:col-span-4 space-y-4">
                <a href="{{ $bmkgUrl }}" target="_blank" rel="noopener" aria-label="Info cuaca prakiraan terkini BMKG (buka situs BMKG di tab baru)"
                   class="group flex items-center gap-2.5 rounded-lg border border-air-300 bg-white hover:border-teal-500 hover:bg-air-50 px-3 py-2 transition">
                    <img src="{{ asset('images/logo bmkg.png') }}" alt="" class="w-4 h-5 object-contain shrink-0">
                    <span class="flex-1 text-[12.5px] font-semibold text-deep-800 group-hover:text-teal-700">Info cuaca prakiraan terkini BMKG</span>
                    <span class="material-symbols-outlined text-[16px] text-deep-400 group-hover:text-teal-600" aria-hidden="true">open_in_new</span>
                </a>

                <section class="warga-only lv-card p-3.5">
                    <h3 class="lv-label">Titik pantau di <span id="wDesaName">desa ini</span></h3>
                    <ul id="wNodeList" class="mt-1.5 divide-y divide-air-200"></ul>
                    <p class="mt-1.5 text-[11px] text-deep-500">Status desa = titik paling berisiko yang aktif (15 menit terakhir).</p>
                </section>

                <section class="warga-only lv-card p-3.5 flex items-start gap-3">
                    <span class="w-9 h-9 shrink-0 rounded-lg bg-air-200 text-deep-800 flex items-center justify-center"><span class="material-symbols-outlined text-[20px]">update</span></span>
                    <div class="min-w-0">
                        <p class="text-[11.5px] text-deep-500">Perkiraan 1 jam ke depan</p>
                        <p id="wForecast" class="text-[15px] font-bold text-deep-900">Sedang dihitung…</p>
                        <p id="wForecastNote" class="mt-0.5 text-[12px] text-deep-600 leading-relaxed"></p>
                    </div>
                </section>

                <section class="warga-only lv-card p-3.5">
                    <h3 class="lv-label">Arti warna status</h3>
                    <ul class="mt-2 space-y-1.5 text-[12.5px]">
                        <li class="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-emerald-900"><b class="text-emerald-800">Aman</b> · lereng stabil, beraktivitas seperti biasa.</li>
                        <li class="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-amber-900"><b class="text-amber-800">Waspada</b> · tanah jenuh air atau mulai bergerak, bersiap mengungsi.</li>
                        <li class="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-rose-900"><b class="text-rose-800">Bahaya</b> · risiko longsor tinggi, segera ke posko evakuasi.</li>
                    </ul>
                    <p class="mt-2 text-[11px] text-deep-500">LARAS alat bantu. Selalu ikuti arahan kader desa dan BPBD.</p>
                </section>

                <section class="teknis-only lv-card p-3.5">
                    <div class="flex items-center justify-between">
                        <h3 class="lv-label">Pembaruan otomatis</h3>
                        <button id="refreshToggleBtn" onclick="toggleAutoRefresh()" class="px-2.5 py-1 text-[11.5px] font-bold rounded-md bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-colors">● Aktif</button>
                    </div>
                    <p class="mt-1.5 text-[12px] text-slate-500">Data sensor diperbarui tiap 10 detik. Terakhir: <span id="lastRefreshTime" class="font-mono text-slate-700">—</span></p>
                </section>

                <section class="teknis-only lv-card overflow-hidden">
                    <div class="px-3.5 py-2.5 border-b border-slate-100">
                        <h3 class="lv-label">Riwayat data titik ini (50 terbaru)</h3>
                    </div>
                    <div class="overflow-x-auto max-h-80 overflow-y-auto">
                        <table class="w-full text-[11.5px]">
                            <thead class="bg-slate-50 sticky top-0">
                                <tr class="text-slate-500">
                                    <th class="text-left px-3 py-2 font-semibold">Waktu</th>
                                    <th class="text-right px-2 py-2 font-semibold">Lembap %</th>
                                    <th class="text-right px-2 py-2 font-semibold">Guncangan (g)</th>
                                    <th class="text-right px-2 py-2 font-semibold">Baterai %</th>
                                    <th class="text-center px-2 py-2 font-semibold">Status</th>
                                </tr>
                            </thead>
                            <tbody id="logBody" class="divide-y divide-slate-50">
                                <tr><td colspan="5" class="px-3 py-6 text-center text-slate-400">Memuat…</td></tr>
                            </tbody>
                        </table>
                    </div>
                </section>
            </aside>
        </div>
    </main>
</div>

<script>
Chart.defaults.font.family = 'Inter, ui-sans-serif, sans-serif';
Chart.defaults.color = '#64748b';
Chart.defaults.font.size = 10.5;
// label waktu mendatar supaya tidak memakan tinggi grafik
Chart.defaults.scale.ticks.maxRotation = 0;
Chart.defaults.scale.ticks.autoSkipPadding = 18;
Chart.defaults.plugins.legend.labels.boxWidth = 10;

const PAGE = 10;

function fmtLabel(ts) {
    if (!ts) return 'N/A';
    const d = new Date(ts);
    if (isNaN(d.getTime())) return ts;
    const day = String(d.getDate()).padStart(2, '0');
    const mon = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'][d.getMonth()];
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return day + ' ' + mon + ' ' + hh + ':' + mm;
}

// Halaman grafik dihitung dari data terbaru ke belakang, supaya halaman terakhir selalu penuh
function pageSlice(arr, slide, size) {
    const total = Math.max(1, Math.ceil(arr.length / size));
    const end = arr.length - (total - 1 - slide) * size;
    return arr.slice(Math.max(0, end - size), Math.max(0, end));
}

let moistSlide = 0, moistDeepSlide = 0, accelSlide = 0, currentSlide = 0;
let moistureChart = null, moistureDeepChart = null, accelChart = null, statusChart = null;
let allStatusData = [];

// sumbu Y grafik status: hanya garis AMAN / WASPADA / BAHAYA
function statusTicks(axis) { axis.ticks = [1, 2, 3].map(value => ({ value })); }

function statusToNumber(s) {
    const su = (s || '').toUpperCase();
    if (su === 'AMAN') return 1;
    if (su === 'WASPADA') return 2;
    if (su === 'BAHAYA') return 3;
    return 0;
}

function getStatusColor(s) {
    const su = (s || '').toUpperCase();
    if (su === 'AMAN') return { bg: 'rgba(34,197,94,0.25)', border: '#22c55e' };
    if (su === 'WASPADA') return { bg: 'rgba(250,180,75,0.25)', border: '#FAB44B' };
    if (su === 'BAHAYA') return { bg: 'rgba(244,63,94,0.25)', border: '#f43f5e' };
    return { bg: 'rgba(148,163,184,0.2)', border: '#94a3b8' };
}

function renderMoistureSlide() {
    const total = Math.max(1, Math.ceil(nodeLogs.length / PAGE));
    const slice = pageSlice(nodeLogs, moistSlide, PAGE);
    document.getElementById('moistSlideInfo').textContent = 'Slide ' + (moistSlide + 1) + ' / ' + total;
    if (moistureChart) moistureChart.destroy();
    moistureChart = new Chart(document.getElementById('moistureChart'), {
        type: 'line',
        data: {
            labels: slice.map(d => fmtLabel(d.timestamp)),
            datasets: [{
                label: 'Kelembapan dangkal (%)',
                data: slice.map(d => d.soil_moisture),
                borderColor: '#437118',
                backgroundColor: 'rgba(67,113,24,0.08)',
                fill: true, tension: 0.4, pointRadius: 3, borderWidth: 2
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { min: 0, max: 100, grid: { color: '#f1f5f9' } }, x: { grid: { color: '#f1f5f9' } } }
        }
    });
}

function prevMoist() { if (moistSlide > 0) { moistSlide--; renderMoistureSlide(); } }
function nextMoist() { if (moistSlide < Math.ceil(nodeLogs.length / PAGE) - 1) { moistSlide++; renderMoistureSlide(); } }
function renderMoistureDeepSlide() {
    const total = Math.max(1, Math.ceil(nodeLogs.length / PAGE));
    const slice = pageSlice(nodeLogs, moistDeepSlide, PAGE);
    document.getElementById('moistDeepSlideInfo').textContent = 'Slide ' + (moistDeepSlide + 1) + ' / ' + total;
    if (moistureDeepChart) moistureDeepChart.destroy();
    moistureDeepChart = new Chart(document.getElementById('moistureDeepChart'), {
        type: 'line',
        data: {
            labels: slice.map(d => fmtLabel(d.timestamp)),
            datasets: [{
                label: 'Kelembapan dalam (%)',
                data: slice.map(d => d.moisture_percent_deep),
                borderColor: '#1d2a62',
                backgroundColor: 'rgba(29,42,98,0.08)',
                fill: true, tension: 0.4, pointRadius: 3, borderWidth: 2
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { min: 0, max: 100, grid: { color: '#f1f5f9' } }, x: { grid: { color: '#f1f5f9' } } }
        }
    });
}

function prevMoistDeep() { if (moistDeepSlide > 0) { moistDeepSlide--; renderMoistureDeepSlide(); } }
function nextMoistDeep() { if (moistDeepSlide < Math.ceil(nodeLogs.length / PAGE) - 1) { moistDeepSlide++; renderMoistureDeepSlide(); } }

function renderAccelSlide() {
    const total = Math.max(1, Math.ceil(nodeLogs.length / PAGE));
    const slice = pageSlice(nodeLogs, accelSlide, PAGE);
    document.getElementById('accelSlideInfo').textContent = 'Slide ' + (accelSlide + 1) + ' / ' + total;
    if (accelChart) accelChart.destroy();
    accelChart = new Chart(document.getElementById('accelChart'), {
        type: 'line',
        data: {
            labels: slice.map(d => fmtLabel(d.timestamp)),
            datasets: [
                { label: 'X', data: slice.map(d => d.accel_x), borderColor: '#1d2a62', tension: 0.4, pointRadius: 2, borderWidth: 1.5 },
                { label: 'Y', data: slice.map(d => d.accel_y), borderColor: '#437118', tension: 0.4, pointRadius: 2, borderWidth: 1.5 },
                { label: 'Z', data: slice.map(d => d.accel_z), borderColor: '#a99f45', tension: 0.4, pointRadius: 2, borderWidth: 1.5 }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: true, position: 'top', labels: { boxWidth: 10, font: { size: 10 } } } },
            scales: { x: { grid: { color: '#f1f5f9' } }, y: { grid: { color: '#f1f5f9' } } }
        }
    });
}

function prevAccel() { if (accelSlide > 0) { accelSlide--; renderAccelSlide(); } }
function nextAccel() { if (accelSlide < Math.ceil(nodeLogs.length / PAGE) - 1) { accelSlide++; renderAccelSlide(); } }

function renderSlide() {
    const total = Math.max(1, Math.ceil(allStatusData.length / PAGE));
    const slice = pageSlice(allStatusData, currentSlide, PAGE);
    document.getElementById('slideInfo').textContent = 'Slide ' + (currentSlide + 1) + ' / ' + total;
    if (statusChart) statusChart.destroy();
    // Grafik garis bertangga: status adalah tingkat (AMAN/WASPADA/BAHAYA), jadi garis
    // naik/turun tegak saat status berubah. Warna titik & ruas garis mengikuti status.
    const stStatus = slice.map(d => d.status_ai ?? d.status);
    const stColor  = i => getStatusColor(stStatus[i]).border;
    statusChart = new Chart(document.getElementById('statusChart'), {
        type: 'line',
        data: {
            labels: slice.map(d => fmtLabel(d.timestamp)),
            datasets: [{
                label: 'Status lereng',
                data: stStatus.map(statusToNumber),
                stepped: 'before',
                fill: false,
                borderWidth: 2.5,
                pointRadius: 4,
                pointHoverRadius: 6,
                pointBackgroundColor: stStatus.map(s => getStatusColor(s).border),
                pointBorderColor: '#ffffff',
                pointBorderWidth: 1.5,
                segment: { borderColor: ctx => stColor(ctx.p1DataIndex) }
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: ctx => ' Status: ' + ((stStatus[ctx.dataIndex] || 'UNKNOWN').toUpperCase()) } }
            },
            scales: {
                y: {
                    min: 0.5, max: 3.5, grid: { color: '#f1f5f9' }, afterBuildTicks: statusTicks,
                    ticks: { callback: v => { if(v==1) return 'AMAN'; if(v==2) return 'WASPADA'; if(v==3) return 'BAHAYA'; return ''; } }
                },
                x: { grid: { color: '#f1f5f9' } }
            }
        }
    });
}

function prevSlide() { if (currentSlide > 0) { currentSlide--; renderSlide(); } }
function nextSlide() { if (currentSlide < Math.ceil(allStatusData.length / PAGE) - 1) { currentSlide++; renderSlide(); } }

function nodeQuery() { return selNode !== null && selNode !== undefined ? '?node_id=' + encodeURIComponent(selNode) : ''; }

function initCharts() {
    chartsReady = true;
    const tok = ++chartTok;
    moistSlide = Math.max(0, Math.ceil(nodeLogs.length / PAGE) - 1);
    moistDeepSlide = Math.max(0, Math.ceil(nodeLogs.length / PAGE) - 1);
    accelSlide = moistSlide;
    renderMoistureSlide();
    renderMoistureDeepSlide();
    renderAccelSlide();

    fetch('/api/status-history' + nodeQuery())
        .then(r => r.json())
        .then(data => {
            if (tok !== chartTok) return;
            allStatusData = data;
            currentSlide = Math.max(0, Math.ceil(data.length / PAGE) - 1);
            renderSlide();
        })
        .catch(() => {
            allStatusData = nodeLogs.map(l => ({ timestamp: l.timestamp, status: l.status_ai }));
            currentSlide = Math.max(0, Math.ceil(allStatusData.length / PAGE) - 1);
            renderSlide();
        });
    loadForecastData(tok);
}

let autoRefreshEnabled = true;
let autoRefreshInterval = null;

function toggleAutoRefresh() {
    autoRefreshEnabled = !autoRefreshEnabled;
    const btn = document.getElementById('refreshToggleBtn');
    if (autoRefreshEnabled) {
        btn.textContent = '● Aktif';
        btn.className = 'px-2.5 py-1 text-[11.5px] font-bold rounded-md bg-emerald-100 text-emerald-700 hover:bg-emerald-200 transition-colors';
        startAutoRefresh();
    } else {
        btn.textContent = '○ Nonaktif';
        btn.className = 'px-2.5 py-1 text-[11.5px] font-bold rounded-md bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors';
        if (autoRefreshInterval) clearInterval(autoRefreshInterval);
    }
}

function updateDOMWithLatest(d) {
    if (!d) return;
    const status = (d.status_ai || '').toString().toUpperCase();

    const card = document.getElementById('statusCard');
    const txt = document.getElementById('statusText');
    card.className = 'transition-all duration-300 rounded-xl border-l-4 border p-4 flex flex-wrap items-center justify-between gap-3 ';
    if (status === 'BAHAYA') {
        card.className += 'bg-rose-50 border-rose-500';
        txt.className = 'text-[1.15rem] font-extrabold tracking-tight text-rose-700';
        txt.textContent = 'BAHAYA · EVAKUASI SEGERA';
    } else if (status === 'WASPADA') {
        card.className += 'bg-yellow-50 border-yellow-500';
        txt.className = 'text-[1.15rem] font-extrabold tracking-tight text-yellow-700';
        txt.textContent = 'WASPADA · SIAGA PENUH';
    } else {
        card.className += 'bg-white border-emerald-500';
        txt.className = 'text-[1.15rem] font-extrabold tracking-tight text-emerald-700';
        txt.textContent = 'AMAN';
    }

    const setEl = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };
    setEl('valMoisture', parseFloat(d.soil_moisture || 0).toFixed(1));
    setEl('valMoistureDeep', parseFloat(d.moisture_percent_deep || 0).toFixed(1));
    const hujanJam = parseFloat(d.rain_1h_mm ?? 0) || 0;   // mm/jam (1 jam terakhir), bukan hujan per paket
    setEl('valRainfall', hujanJam.toFixed(1));
    setEl('valPitch', parseFloat(d.pitch || 0).toFixed(2));
    setEl('valRoll', parseFloat(d.roll || 0).toFixed(2));
    setEl('valVibration', d.vibration === null || d.vibration === undefined ? '–' : parseFloat(d.vibration).toFixed(3));
    setEl('lastUpdate', d.timestamp || '—');

    const moistureBar = document.getElementById('valMoistureBar');
    if (moistureBar) {
        const mp = Math.min(100, Math.max(0, parseFloat(d.soil_moisture || 0)));
        moistureBar.style.width = mp + '%';
        moistureBar.className = 'h-1.5 rounded-full transition-all duration-300 ' + (mp > 75 ? 'bg-rose-500' : (mp > 55 ? 'bg-yellow-500' : 'bg-blue-500'));
    }
    const moistureDeepBar = document.getElementById('valMoistureDeepBar');
    if (moistureDeepBar) {
        const mdp = Math.min(100, Math.max(0, parseFloat(d.moisture_percent_deep || 0)));
        moistureDeepBar.style.width = mdp + '%';
        moistureDeepBar.className = 'h-1.5 rounded-full transition-all duration-300 ' + (mdp > 75 ? 'bg-rose-500' : (mdp > 55 ? 'bg-yellow-500' : 'bg-emerald-500'));
    }
    const rainCat = document.getElementById('valRainfallCategory');
    if (rainCat) {
        const r = hujanJam;
        let cat = 'Tidak hujan', color = 'text-slate-400';
        if (r > 50) { cat = 'Sangat lebat'; color = 'text-rose-600'; }
        else if (r > 20) { cat = 'Lebat'; color = 'text-orange-600'; }
        else if (r > 5) { cat = 'Sedang'; color = 'text-amber-600'; }
        else if (r > 0) { cat = 'Ringan'; color = 'text-sky-600'; }
        rainCat.textContent = cat;
        rainCat.className = 'text-[11.5px] font-semibold ' + color;
    }

    const now = new Date();
    const timeStr = now.getHours().toString().padStart(2,'0') + ':' + now.getMinutes().toString().padStart(2,'0') + ':' + now.getSeconds().toString().padStart(2,'0');
    setEl('lastRefreshTime', timeStr);
}

function startAutoRefresh() {
    if (autoRefreshInterval) clearInterval(autoRefreshInterval);
    autoRefreshInterval = setInterval(() => {
        if (!autoRefreshEnabled) return;
        fetch('/api/nodes-now')
            .then(r => r.json())
            .then(applyNodesNow)
            .catch(() => {});
    }, 10000);
}

let bmkgRefreshInterval = null;

function updateBmkgDisplay(w) {
    if (!w) return;
    const put = (id, v) => { const e = document.getElementById(id); if (e && v !== undefined && v !== null && v !== '') e.textContent = v; };
    put('bmkgKondisi', w.condition);
    put('bmkgSuhu', w.temp != null ? w.temp + '°C' : null);
    put('bmkgRh', w.humidity != null ? w.humidity + '%' : null);
    put('bmkgHujan', w.rainfall != null ? w.rainfall + ' mm/3 jam' : null);
    put('bmkgLokasi', w.location);
    const el = document.getElementById('bmkg-display');
    if (!el) return;
    let text = '' + (w.condition || 'N/A');
    if (w.temp)     text += ' · ' + w.temp + '°C';
    if (w.humidity) text += ' · RH ' + w.humidity + '%';
    if (w.rainfall && parseFloat(w.rainfall) > 0) text += ' · ' + w.rainfall + ' mm/3 jam';
    el.textContent = text;
}

function fetchBmkg() {
    fetch('/api/weather-bmkg')
        .then(r => r.json())
        .then(w => updateBmkgDisplay(w))
        .catch(() => {});
}

function startBmkgRefresh() {
    if (bmkgRefreshInterval) clearInterval(bmkgRefreshInterval);
    fetchBmkg(); // langsung fetch pertama kali
    bmkgRefreshInterval = setInterval(fetchBmkg, 5 * 60 * 1000); // refresh tiap 5 menit
}



let forecastInterval = 1;
let allForecastData  = [];
let confSlide        = 0;
let confidenceChart      = null;
let forecastMoistureChart = null;

function setForecastInterval(min) {
    forecastInterval = min;
    document.getElementById('btnInterval1').className = min === 1
        ? 'px-2.5 py-1 text-[11.5px] font-bold rounded-md bg-purple-600 text-white transition-all'
        : 'px-2.5 py-1 text-[11.5px] font-bold rounded-md bg-white border border-purple-200 text-purple-600 hover:bg-purple-50 transition-all';
    document.getElementById('btnInterval5').className = min === 5
        ? 'px-2.5 py-1 text-[11.5px] font-bold rounded-md bg-purple-600 text-white transition-all'
        : 'px-2.5 py-1 text-[11.5px] font-bold rounded-md bg-white border border-purple-200 text-purple-600 hover:bg-purple-50 transition-all';
    const lbl = document.getElementById('projectionWindowLabel');
    if (lbl) lbl.textContent = min + ' menit';
    renderForecastCharts();
}

function sampleByInterval(data, intervalMin) {
    if (!data.length) return data;
    if (data.length < 2) return data;
    const t1 = new Date(data[0].timestamp).getTime();
    const t2 = new Date(data[1].timestamp).getTime();
    const diffMs = Math.abs(t2 - t1);
    const diffMin = diffMs / 60000;
    const step = Math.max(1, Math.round(intervalMin / (diffMin || 1)));
    return data.filter((_, i) => i % step === 0);
}

function generateProjectedTimestamps(lastTs, count, intervalMin) {
    const result = [];
    let base = new Date(lastTs).getTime();
    for (let i = 1; i <= count; i++) {
        base += intervalMin * 60 * 1000;
        const d = new Date(base);
        const day = String(d.getDate()).padStart(2,'0');
        const mon = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'][d.getMonth()];
        const hh  = String(d.getHours()).padStart(2,'0');
        const mm  = String(d.getMinutes()).padStart(2,'0');
        result.push(day + ' ' + mon + ' ' + hh + ':' + mm);
    }
    return result;
}

function projectMoisture(data, steps, intervalMin) {
    if (!data.length) return [];
    const sampled = sampleByInterval(data, intervalMin);
    const window  = Math.min(5, sampled.length);
    const last5   = sampled.slice(-window).map(d => parseFloat(d.moisture_percent || 0));
    const avg     = last5.reduce((a, b) => a + b, 0) / last5.length;
    const trend   = last5.length >= 2 ? (last5[last5.length-1] - last5[0]) / last5.length * 0.3 : 0;
    const result  = [];
    for (let i = 1; i <= steps; i++) {
        result.push(Math.min(100, Math.max(0, avg + trend * i)));
    }
    return result;
}

const FORECAST_PAGE = 10;

function renderConfidenceChart(data) {
    const sampled = sampleByInterval(data, forecastInterval);
    const total   = Math.max(1, Math.ceil(sampled.length / FORECAST_PAGE));
    confSlide     = Math.min(confSlide, total - 1);
    const slice   = pageSlice(sampled, confSlide, FORECAST_PAGE);
    document.getElementById('confSlideInfo').textContent = 'Slide ' + (confSlide + 1) + ' / ' + total;

    if (confidenceChart) confidenceChart.destroy();
    confidenceChart = new Chart(document.getElementById('confidenceChart'), {
        type: 'line',
        data: {
            labels: slice.map(d => fmtLabel(d.timestamp)),
            datasets: [
                {
                    label: 'Keyakinan RF',
                    data: slice.map(d => d.rf_confidence != null ? parseFloat(d.rf_confidence) : null),
                    borderColor: '#437118',
                    backgroundColor: 'rgba(67,113,24,0.08)',
                    fill: false, tension: 0.4, pointRadius: 3, borderWidth: 2,
                    spanGaps: true
                },
                {
                    label: 'Keyakinan LSTM',
                    data: slice.map(d => d.lstm_confidence != null ? parseFloat(d.lstm_confidence) : null),
                    borderColor: '#1d2a62',
                    backgroundColor: 'rgba(152,171,203,0.08)',
                    fill: false, tension: 0.4, pointRadius: 3, borderWidth: 2,
                    spanGaps: true
                },
                {
                    label: 'Keyakinan prakiraan',
                    data: slice.map(d => d.forecast_confidence != null ? parseFloat(d.forecast_confidence) : null),
                    borderColor: '#a99f45',
                    backgroundColor: 'rgba(152,171,203,0.08)',
                    fill: false, tension: 0.4, pointRadius: 3, borderWidth: 2,
                    borderDash: [4, 3],
                    spanGaps: true
                }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { display: true, position: 'top', labels: { boxWidth: 10, font: { size: 10 } } },
                tooltip: {
                    callbacks: {
                        label: ctx => ctx.dataset.label + ': ' + (ctx.raw != null ? ctx.raw.toFixed(1) + '%' : 'N/A')
                    }
                }
            },
            scales: {
                y: { min: 0, max: 100, grid: { color: '#eef1f3' }, ticks: { callback: v => v + '%', color: '#1d2a62' } },
                x: { grid: { color: '#eef1f3' } }
            }
        }
    });
}

function renderForecastMoistureChart(data) {
    const sampled     = sampleByInterval(data, forecastInterval);
    const histSlice   = sampled.slice(-FORECAST_PAGE); // last N historical points
    const projSteps   = 5;
    const projValues  = projectMoisture(data, projSteps, forecastInterval);
    const lastTs      = histSlice.length ? histSlice[histSlice.length - 1].timestamp : new Date().toISOString();
    const projLabels  = generateProjectedTimestamps(lastTs, projSteps, forecastInterval);

    const histLabels  = histSlice.map(d => fmtLabel(d.timestamp));
    const histValues  = histSlice.map(d => parseFloat(d.moisture_percent || 0));

    const allLabels   = [...histLabels, ...projLabels];
    const histDataset = [...histValues, ...new Array(projSteps).fill(null)];
    const projDataset = [...new Array(histLabels.length - 1).fill(null), histValues[histValues.length - 1] || null, ...projValues];

    if (projValues.length) {
        document.getElementById('projectedMoistureVal').textContent = projValues[0].toFixed(1);
    }

    if (forecastMoistureChart) forecastMoistureChart.destroy();
    forecastMoistureChart = new Chart(document.getElementById('forecastMoistureChart'), {
        type: 'line',
        data: {
            labels: allLabels,
            datasets: [
                {
                    label: 'Kelembapan aktual (%)',
                    data: histDataset,
                    borderColor: '#437118',
                    backgroundColor: 'rgba(67,113,24,0.08)',
                    fill: true, tension: 0.4, pointRadius: 3, borderWidth: 2,
                    spanGaps: false
                },
                {
                    label: 'Proyeksi +' + forecastInterval + ' menit',
                    data: projDataset,
                    borderColor: '#a99f45',
                    backgroundColor: 'rgba(152,171,203,0.12)',
                    fill: true, tension: 0.4, pointRadius: 4, borderWidth: 2,
                    borderDash: [5, 4],
                    pointStyle: 'triangle',
                    spanGaps: false
                }
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { display: true, position: 'top', labels: { boxWidth: 10, font: { size: 10 } } },
                annotation: {}
            },
            scales: {
                y: { min: 0, max: 100, grid: { color: '#eef1f3' }, ticks: { callback: v => v + '%', color: '#1d2a62' } },
                x: { grid: { color: '#eef1f3' } }
            }
        }
    });
}

function updateForecastPills(data) {
    if (!data.length) return;
    const latest = data[data.length - 1];
    const el = document.getElementById('nextForecastStatus');
    const rfEl = document.getElementById('nextRfConf');
    const lstmEl = document.getElementById('nextLstmConf');
    if (el) {
        el.textContent = latest.forecast_status || '—';
        const s = (latest.forecast_status || '').toUpperCase();
        el.className = 'text-[10px] font-black font-mono ' + (s === 'BAHAYA' ? 'text-rose-700' : s === 'WASPADA' ? 'text-yellow-700' : 'text-emerald-700');
    }
    if (rfEl)   rfEl.textContent   = latest.rf_confidence   != null ? parseFloat(latest.rf_confidence).toFixed(1)   + '%' : '—';
    if (lstmEl) lstmEl.textContent = latest.lstm_confidence != null ? parseFloat(latest.lstm_confidence).toFixed(1) + '%' : '—';
    if (typeof updateWargaForecast === 'function') updateWargaForecast(latest);
}

// ---- Prediksi status 1 jam ke depan ----
// Satu grafik garis: kiri "Sekarang" = status tercatat 1 jam terakhir (garis penuh),
// kanan = status yang diprediksi model untuk 1 jam ke depan (garis putus-putus).
// Data jam t memprediksi status jam t + 60 menit, jadi prediksi yang dibuat dalam 1 jam terakhir
// mengisi 1 jam ke depan. Latar hijau/kuning/merah = zona Aman/Waspada/Bahaya.
const PRED_HORIZON_MIN = 60;
const PRED_HISTORY_MIN = 60;
const PRED_TEXT = { AMAN: 'text-emerald-700', WASPADA: 'text-amber-700', BAHAYA: 'text-rose-700' };
const PRED_BOX  = { AMAN: 'bg-emerald-50 border-emerald-200', WASPADA: 'bg-amber-50 border-amber-200', BAHAYA: 'bg-rose-50 border-rose-200' };
const PRED_WORD = { AMAN: 'Aman', WASPADA: 'Waspada', BAHAYA: 'Bahaya' };
let predChart = null;

function renderPredictionChart(data) {
    const canvas = document.getElementById('predChart');
    if (!canvas) return;
    const steps = document.getElementById('predSteps'), conf = document.getElementById('predConf');
    const MIN = 60000;
    const hhmm = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    if (predChart) { predChart.destroy(); predChart = null; }

    const rows = (data || []).map(d => ({ t: wTime(d.timestamp), st: String(d.status || '').toUpperCase(), fc: String(d.forecast_status || '').toUpperCase(), rf: d.rf_confidence }))
        .filter(r => r.t).map(r => Object.assign(r, { t: r.t.getTime() }));
    if (!rows.length) {
        steps.innerHTML = '<p class="col-span-3 text-[12px] text-slate-500">Belum ada data prediksi untuk titik ini.</p>';
        conf.textContent = '';
        return;
    }

    const last = rows[rows.length - 1], now = last.t;
    const rel = t => (t - now) / MIN;                       // menit relatif terhadap "sekarang"

    // Garis tercatat: 1 jam terakhir sampai sekarang
    const tercatat = rows.filter(r => r.t >= now - PRED_HISTORY_MIN * MIN && PRED_WORD[r.st]).map(r => ({ x: rel(r.t), y: statusToNumber(r.st), st: r.st }));
    // Garis prediksi: mulai dari status sekarang, lalu prediksi yang jatuh di 1 jam ke depan
    const prediksi = rows.filter(r => r.t > now - PRED_HORIZON_MIN * MIN && PRED_WORD[r.fc])
        .map(r => ({ x: rel(r.t) + PRED_HORIZON_MIN, y: statusToNumber(r.fc), st: r.fc }));
    if (PRED_WORD[last.st]) prediksi.unshift({ x: 0, y: statusToNumber(last.st), st: last.st });

    // Ringkasan: sekarang, +30 menit, +60 menit
    const predAt = m => {
        let best = null;
        prediksi.forEach(p => { if (p.x > 0 && Math.abs(p.x - m) <= 10 && (!best || Math.abs(p.x - m) < Math.abs(best.x - m))) best = p; });
        return best ? best.st : null;
    };
    const box = (label, time, st) => '<div class="rounded-lg border px-2.5 py-2 ' + (PRED_BOX[st] || 'bg-slate-50 border-slate-200') + '">'
        + '<p class="text-[10.5px] text-slate-500">' + label + ' · ' + hhmm(time) + '</p>'
        + '<p class="text-[14px] font-bold ' + (PRED_TEXT[st] || 'text-slate-400') + '">' + (PRED_WORD[st] || 'Belum ada') + '</p></div>';
    steps.innerHTML = box('Sekarang', now, last.st) + box('30 menit lagi', now + 30 * MIN, predAt(30)) + box('60 menit lagi', now + 60 * MIN, predAt(60));
    conf.textContent = last.rf != null ? 'Keyakinan model terbaru ' + parseFloat(last.rf).toFixed(0) + '%' : '';

    // Latar zona status + garis "Sekarang"
    const zona = {
        id: 'zonaStatus',
        beforeDatasetsDraw(chart) {
            const { ctx, chartArea: a, scales: { y } } = chart;
            [[1, 'rgba(16,185,129,0.10)'], [2, 'rgba(245,158,11,0.13)'], [3, 'rgba(244,63,94,0.12)']].forEach(([v, c]) => {
                const top = y.getPixelForValue(v + 0.5), bot = y.getPixelForValue(v - 0.5);
                ctx.fillStyle = c;
                ctx.fillRect(a.left, Math.max(top, a.top), a.right - a.left, Math.min(bot, a.bottom) - Math.max(top, a.top));
            });
        },
        afterDatasetsDraw(chart) {
            const { ctx, chartArea: a, scales: { x } } = chart, px = x.getPixelForValue(0);
            ctx.save();
            ctx.strokeStyle = '#1f2937'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
            ctx.beginPath(); ctx.moveTo(px, a.top); ctx.lineTo(px, a.bottom); ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = '600 10px Inter, sans-serif'; ctx.textAlign = 'center';
            const w = ctx.measureText('Sekarang').width + 10;
            ctx.fillStyle = '#1f2937'; ctx.fillRect(px - w / 2, a.top, w, 15);
            ctx.fillStyle = '#fff'; ctx.fillText('Sekarang', px, a.top + 11);
            ctx.restore();
        },
    };

    predChart = new Chart(canvas, {
        type: 'line',
        data: {
            datasets: [
                { label: 'Tercatat', data: tercatat, stepped: 'before', borderColor: '#437118', borderWidth: 3,
                  pointRadius: 0, pointHoverRadius: 5, pointBackgroundColor: '#437118' },
                { label: 'Prediksi', data: prediksi, stepped: 'before', borderColor: '#a855f7', borderWidth: 3, borderDash: [7, 5],
                  pointRadius: 0, pointHoverRadius: 5, pointBackgroundColor: '#a855f7' },
            ],
        },
        options: {
            responsive: true, maintainAspectRatio: false, parsing: true,
            interaction: { mode: 'nearest', axis: 'x', intersect: false },
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: {
                    title: items => items.length ? hhmm(now + items[0].parsed.x * MIN) : '',
                    label: c => ' ' + c.dataset.label + ': ' + (PRED_WORD[c.raw.st] || '—'),
                } },
            },
            scales: {
                x: { type: 'linear', min: -PRED_HISTORY_MIN, max: PRED_HORIZON_MIN, grid: { color: '#f1f5f9' },
                     ticks: { stepSize: 15, callback: v => v === 0 ? 'Sekarang' : hhmm(now + v * MIN) } },
                y: { min: 0.5, max: 3.5, grid: { color: '#f1f5f9' }, afterBuildTicks: statusTicks,
                     ticks: { callback: v => ({ 1: 'AMAN', 2: 'WASPADA', 3: 'BAHAYA' }[v] || '') } },
            },
        },
        plugins: [zona],
    });
}

function renderForecastCharts() {
    if (!allForecastData.length) { renderPredictionChart([]); return; }
    confSlide = Math.max(0, Math.ceil(sampleByInterval(allForecastData, forecastInterval).length / FORECAST_PAGE) - 1);
    updateForecastPills(allForecastData);
    renderPredictionChart(allForecastData);
    renderConfidenceChart(allForecastData);
    renderForecastMoistureChart(allForecastData);
}

function prevConfSlide() { if (confSlide > 0) { confSlide--; renderConfidenceChart(allForecastData); } }
function nextConfSlide() {
    const max = Math.ceil(sampleByInterval(allForecastData, forecastInterval).length / FORECAST_PAGE) - 1;
    if (confSlide < max) { confSlide++; renderConfidenceChart(allForecastData); }
}

function loadForecastData(tok) {
    fetch('/api/forecast-history' + nodeQuery())
        .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(data => {
            if (tok !== undefined && tok !== chartTok) return;
            if (!Array.isArray(data) || data.length === 0) throw new Error('empty');
            allForecastData = data.map(d => ({
                timestamp:           d.timestamp,
                status:              (d.status || 'AMAN').toString().toUpperCase(),
                forecast_status:     (d.forecast_status || d.status || 'AMAN').toString().toUpperCase(),
                forecast_confidence: d.forecast_confidence != null ? parseFloat(d.forecast_confidence) : null,
                rf_confidence:       d.rf_confidence       != null ? parseFloat(d.rf_confidence)       : null,
                lstm_confidence:     d.lstm_confidence     != null ? parseFloat(d.lstm_confidence)     : null,
                moisture_percent:    parseFloat(d.moisture_percent || 0),
                vibration:           parseFloat(d.vibration || 0),
                pitch:               parseFloat(d.pitch || 0),
            }));
            renderForecastCharts();
        })
        .catch(() => {
            allForecastData = nodeLogs.map(l => ({
                timestamp:           l.timestamp,
                status:              (l.status || l.status_ai || 'AMAN').toString().toUpperCase(),
                forecast_status:     (l.forecast_status || l.status || l.status_ai || 'AMAN').toString().toUpperCase(),
                forecast_confidence: l.forecast_confidence != null ? parseFloat(l.forecast_confidence) : null,
                rf_confidence:       l.rf_confidence       != null ? parseFloat(l.rf_confidence)       : null,
                lstm_confidence:     l.lstm_confidence     != null ? parseFloat(l.lstm_confidence)     : null,
                moisture_percent:    parseFloat(l.moisture_percent || l.soil_moisture || 0),
                vibration:           parseFloat(l.vibration || 0),
                pitch:               parseFloat(l.pitch || 0),
            }));
            renderForecastCharts();
        });
}




// =====================================================================
// MODE WARGA: menerjemahkan data sensor ke bahasa sehari-hari
// =====================================================================
const W_STATUS = {
    AMAN: {
        title: 'Aman', icon: 'verified_user',
        card: 'bg-emerald-50 border-emerald-300', iconBox: 'bg-emerald-500 text-white', titleColor: 'text-emerald-800',
        desc: 'Kondisi lereng saat ini aman. Silakan beraktivitas seperti biasa, tetapi tetap waspada saat hujan deras dan lama.',
        todo: ['Beraktivitas seperti biasa.', 'Kenali rute evakuasi dan posko terdekat dari rumah Anda.', 'Siapkan tas siaga di rumah (dokumen, obat, senter, air minum).'],
        call: false,
    },
    WASPADA: {
        title: 'Waspada', icon: 'warning',
        card: 'bg-amber-50 border-amber-300', iconBox: 'bg-amber-500 text-white', titleColor: 'text-amber-800',
        desc: 'Tanah mulai jenuh air atau ada tanda pergerakan. Bersiaplah jika sewaktu-waktu harus mengungsi.',
        todo: ['Siapkan tas siaga dan letakkan di dekat pintu.', 'Jauhi tebing dan lereng curam, terutama saat hujan.', 'Pastikan lansia, anak-anak, dan anggota keluarga yang sakit siap dibawa.', 'Ikuti informasi dan arahan dari kader desa.'],
        call: true,
    },
    BAHAYA: {
        title: 'Bahaya: segera mengungsi', icon: 'directions_run',
        card: 'bg-rose-50 border-rose-300', iconBox: 'bg-rose-600 text-white', titleColor: 'text-rose-800',
        desc: 'Risiko longsor tinggi. Segera tinggalkan area lereng dan menuju posko evakuasi terdekat lewat rute yang sudah ditentukan.',
        todo: ['Tinggalkan rumah sekarang dan bawa tas siaga.', 'Ikuti rute evakuasi menuju posko, jangan mengambil jalan pintas.', 'Dahulukan lansia, anak-anak, dan penyandang disabilitas.', 'Sesampainya di posko, lapor (check-in) ke kader.'],
        call: true,
    },
    UNKNOWN: {
        title: 'Belum ada data terbaru', icon: 'help',
        card: 'bg-slate-50 border-slate-300', iconBox: 'bg-slate-400 text-white', titleColor: 'text-slate-700',
        desc: 'Sensor belum mengirim data terbaru. Jika hujan deras berlangsung lama, tetap waspada dan ikuti arahan kader desa.',
        todo: ['Perhatikan tanda alam: retakan tanah, rembesan air, suara gemuruh dari lereng.', 'Ikuti arahan kader desa.', 'Jika merasa terancam, segera menjauh dari lereng dan hubungi 117.'],
        call: true,
    },
};

const wHist = [];          // riwayat {t, moist, deep, pitch, roll, rain} untuk membandingkan 1 jam terakhir
let wLatest = null;

function wTime(ts) {
    if (!ts) return null;
    const d = new Date(String(ts).replace(' ', 'T'));
    return isNaN(d.getTime()) ? null : d;
}
function wNum(v) { const n = parseFloat(v); return isNaN(n) ? null : n; }
function wAgo(d) {
    if (!d) return 'belum ada data';
    const s = Math.max(0, (Date.now() - CLOCK_SKEW_MS - d.getTime()) / 1000);
    if (s < 60) return 'baru saja';
    if (s < 3600) return Math.floor(s / 60) + ' menit lalu';
    if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
    return Math.floor(s / 86400) + ' hari lalu';
}
function wPushHist(d) {
    if (!d) return;
    const t = wTime(d.timestamp);
    if (!t) return;
    if (wHist.length && wHist[wHist.length - 1].t.getTime() === t.getTime()) return;
    wHist.push({ t, moist: wNum(d.soil_moisture ?? d.moisture_percent), deep: wNum(d.moisture_percent_deep),
                 pitch: wNum(d.pitch), roll: wNum(d.roll), rain: wNum(d.rain_1h_mm ?? d.rainfall_mm) });   // riwayat: >0 = ada hujan
    while (wHist.length > 2000) wHist.shift();
}
// data acuan: kira-kira 1 jam sebelum data terbaru (atau data paling awal yang tersedia)
function wRef() {
    if (wHist.length < 2) return null;
    const last = wHist[wHist.length - 1].t.getTime();
    let ref = wHist[0];
    for (const h of wHist) { if (last - h.t.getTime() <= 3600 * 1000) { ref = h; break; } }
    return ref === wHist[wHist.length - 1] ? null : ref;
}

function wSoilWord(v) {
    if (v === null) return ['Tidak terbaca', 'bg-slate-300', 'Sensor belum mengirim angka kelembapan.'];
    if (v > 75) return ['Sangat basah', 'bg-rose-500', 'Tanah sudah jenuh air. Tanah jenuh lebih mudah longsor.'];
    if (v > 55) return ['Basah', 'bg-amber-500', 'Tanah menyerap banyak air. Perlu diperhatikan bila hujan berlanjut.'];
    if (v > 30) return ['Lembap (normal)', 'bg-emerald-500', 'Kadar air tanah dalam batas wajar.'];
    return ['Kering', 'bg-emerald-500', 'Tanah kering, risiko longsor akibat air rendah.'];
}
function wRainWord(r) {
    if (r === null) return ['Tidak terbaca', 'bg-slate-300', 'Alat penakar hujan belum mengirim data.'];
    if (r > 50) return ['Hujan sangat lebat', 'bg-rose-500', 'Hujan sangat deras. Waspadai longsor dan banjir bandang.'];
    if (r > 20) return ['Hujan lebat', 'bg-rose-500', 'Hujan deras. Air cepat meresap ke tanah lereng.'];
    if (r > 5)  return ['Hujan sedang', 'bg-amber-500', 'Hujan cukup deras. Pantau terus bila berlangsung lama.'];
    if (r > 0)  return ['Hujan ringan', 'bg-emerald-500', 'Gerimis atau hujan ringan.'];
    return ['Tidak hujan', 'bg-emerald-500', 'Saat ini tidak ada hujan di lokasi sensor.'];
}
function wMoveWord(d, ref) {
    const p = wNum(d.pitch), r = wNum(d.roll);
    if (p === null && r === null) return ['Tidak terbaca', 'bg-slate-300', 'Sensor gerakan belum mengirim data.', null];
    if (!ref || ref.pitch === null) return ['Stabil', 'bg-emerald-500', 'Belum cukup data pembanding. Belum terlihat pergeseran.', null];
    const delta = Math.max(Math.abs((p ?? 0) - (ref.pitch ?? 0)), Math.abs((r ?? 0) - (ref.roll ?? 0)));
    if (delta >= 3) return ['Bergerak', 'bg-rose-500', 'Tiang sensor miring cukup besar dibanding sebelumnya. Bisa tanda tanah bergeser.', delta];
    if (delta >= 1) return ['Bergeser sedikit', 'bg-amber-500', 'Ada sedikit perubahan kemiringan. Kader akan memeriksa ke lapangan.', delta];
    return ['Stabil', 'bg-emerald-500', 'Tidak ada pergeseran berarti dibanding sebelumnya.', delta];
}

function wSetCard(id, word, dot, mean, raw, pinPct) {
    const card = document.getElementById(id);
    if (!card) return;
    card.querySelector('[data-w="word"]').textContent = word;
    card.querySelector('[data-w="dot"]').className = 'w-2.5 h-2.5 rounded-full ' + dot;
    card.querySelector('[data-w="mean"]').textContent = mean;
    card.querySelector('[data-w="raw"]').textContent = raw ? '(' + raw + ')' : '';
    const bar = card.querySelector('[data-w="bar"]');
    if (bar) {
        if (pinPct === null || pinPct === undefined) { bar.classList.add('hidden'); }
        else { bar.classList.remove('hidden'); bar.querySelector('[data-w="pin"]').style.left = 'calc(' + Math.max(0, Math.min(100, pinPct)) + '% - 7px)'; }
    }
}

function updateWarga(d) {
    if (!d) return;
    wLatest = d;
    wPushHist(d);
    const ref = wRef();

    // --- Status besar ---
    const key = (d.status_ai || d.status || '').toString().toUpperCase();
    const s = W_STATUS[key] || W_STATUS.UNKNOWN;
    const card = document.getElementById('wStatusCard');
    card.className = 'rounded-xl border-2 p-4 sm:p-5 ' + s.card;
    const ib = document.getElementById('wStatusIcon');
    ib.className = 'w-12 h-12 shrink-0 rounded-xl flex items-center justify-center ' + s.iconBox;
    ib.innerHTML = '<span class="material-symbols-outlined text-[28px]">' + s.icon + '</span>';
    const tt = document.getElementById('wStatusTitle');
    tt.textContent = s.title;
    tt.className = 'text-[1.4rem] leading-tight font-extrabold ' + s.titleColor;
    document.getElementById('wStatusDesc').textContent = s.desc;
    document.getElementById('wTodo').innerHTML = s.todo.map((t, i) =>
        '<li class="flex items-start gap-2"><span class="w-5 h-5 shrink-0 rounded-full bg-deep-900 text-white text-[11px] font-bold flex items-center justify-center mt-px">' + (i + 1) + '</span><span>' + t + '</span></li>').join('');
    const call = document.getElementById('wCall112');
    call.classList.toggle('hidden', !s.call);
    call.classList.toggle('inline-flex', s.call);
    wRenderUpdated();

    // --- Kartu kondisi lereng ---
    const m = wNum(d.soil_moisture ?? d.moisture_percent), md = wNum(d.moisture_percent_deep), rain = wNum(d.rain_1h_mm);
    let w = wSoilWord(m);  wSetCard('wSoil', w[0], w[1], w[2], m === null ? '' : m.toFixed(0) + '%', m);
    w = wSoilWord(md);     wSetCard('wDeep', w[0], w[1], w[2], md === null ? '' : md.toFixed(0) + '%', md);
    w = wRainWord(rain);   wSetCard('wRain', w[0], w[1], w[2], rain === null ? '' : rain.toFixed(1) + ' mm/jam', null);
    w = wMoveWord(d, ref); wSetCard('wMove', w[0], w[1], w[2], w[3] === null ? '' : 'berubah ' + w[3].toFixed(1) + '°', null);

    // --- Perubahan 1 jam terakhir ---
    const tr = [];
    if (ref && m !== null && ref.moist !== null) {
        const dm = m - ref.moist;
        tr.push(dm > 5 ? 'Tanah permukaan <b>makin basah</b> (naik ' + dm.toFixed(0) + ' poin).'
              : dm < -5 ? 'Tanah permukaan <b>mulai mengering</b> (turun ' + Math.abs(dm).toFixed(0) + ' poin).'
              : 'Kelembapan tanah permukaan <b>relatif tetap</b>.');
    }
    if (ref && md !== null && ref.deep !== null) {
        const dd = md - ref.deep;
        if (dd > 5) tr.push('Air sudah <b>meresap ke tanah bagian dalam</b> (naik ' + dd.toFixed(0) + ' poin).');
    }
    const rainyRecent = wHist.filter(h => ref && h.t >= ref.t && (h.rain ?? 0) > 0).length;
    if (ref) tr.push(rainyRecent ? 'Tercatat <b>hujan</b> di lokasi sensor dalam periode ini.' : '<b>Tidak tercatat hujan</b> di lokasi sensor.');
    if (!tr.length) tr.push('Belum cukup data untuk membandingkan dengan 1 jam sebelumnya.');
    document.getElementById('wTrend').innerHTML = tr.map(t => '<li class="flex items-start gap-2"><span class="text-teal-600 mt-0.5">•</span><span>' + t + '</span></li>').join('');
}

function wRenderUpdated() {
    const el = document.querySelector('#wUpdated span:last-child');
    if (!el || !wLatest) return;
    const d = wTime(wLatest.timestamp);
    const old = d && (Date.now() - CLOCK_SKEW_MS - d.getTime()) > 15 * 60 * 1000;
    el.innerHTML = 'Data sensor diperbarui ' + wAgo(d) + (old ? ' · <b class="text-amber-700">data sudah lama, sensor mungkin sedang tidak mengirim</b>' : '');
}

function updateWargaForecast(latest) {
    const el = document.getElementById('wForecast'), note = document.getElementById('wForecastNote');
    if (!el || !latest) return;
    const fs = (latest.forecast_status || '').toUpperCase();
    const now = (wLatest?.status_ai || '').toUpperCase();
    const word = { AMAN: 'Aman', WASPADA: 'Waspada', BAHAYA: 'Bahaya' }[fs];
    if (!word) { el.textContent = 'Belum tersedia'; note.textContent = 'Perkiraan muncul setelah sensor mengirim data cukup lama.'; return; }
    const rank = { AMAN: 0, WASPADA: 1, BAHAYA: 2 };
    let txt = word;
    if (now in rank) txt = rank[fs] > rank[now] ? 'Diperkirakan memburuk menjadi ' + word : rank[fs] < rank[now] ? 'Diperkirakan membaik menjadi ' + word : 'Diperkirakan tetap ' + word;
    el.textContent = txt;
    el.className = 'text-[15px] font-bold ' + (fs === 'BAHAYA' ? 'text-rose-700' : fs === 'WASPADA' ? 'text-amber-700' : 'text-emerald-700');
    const c = latest.rf_confidence;
    const sure = c == null ? '' : c >= 80 ? 'Komputer cukup yakin dengan perkiraan ini.' : c >= 60 ? 'Perkiraan ini cukup bisa dipegang, tetap pantau.' : 'Perkiraan ini belum pasti, tetap pantau perkembangan.';
    note.textContent = (sure + ' Perkiraan bisa berubah, keputusan mengungsi tetap mengikuti arahan kader.').trim();
}


// =====================================================================
// PILIH DESA & TITIK PANTAU
// Status desa = titik paling berisiko yang datanya masih segar (<= 15 menit).
// Tampilan warga memakai titik itu; Data Teknis bisa memilih titik lain di desa yang sama.
// =====================================================================
const FRESH_MIN = 15;
const RANK = { AMAN: 1, WASPADA: 2, BAHAYA: 3 };
const ST_UI = {
    AMAN:    ['Aman',                'bg-emerald-500', 'text-emerald-700 bg-emerald-50'],
    WASPADA: ['Waspada',             'bg-amber-500',   'text-amber-700 bg-amber-50'],
    BAHAYA:  ['Bahaya',              'bg-rose-500',    'text-rose-700 bg-rose-50'],
    PENDING: ['Sedang dicek',        'bg-slate-300',   'text-slate-600 bg-slate-100'],
    OFFLINE: ['Tidak mengirim data', 'bg-slate-300',   'text-slate-600 bg-slate-100'],
    NODATA:  ['Belum ada data',      'bg-slate-300',   'text-slate-600 bg-slate-100'],
    UNKNOWN: ['Belum ada data',      'bg-slate-300',   'text-slate-600 bg-slate-100'],
};
let NODES = @json($nodes ?? []);
const LATEST = {};          // node_id -> baris sensor terbaru
let selDesa = null, selNode = null;
let nodeLogs = [];          // riwayat titik terpilih (untuk grafik & tabel)
let chartsReady = false, chartTok = 0;

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sameId = (a, b) => String(a) === String(b);

function nodeState(n) {
    const st = String(n.status || '').toUpperCase();
    if (st === 'UNKNOWN' || n.age_min === null || n.age_min === undefined) return 'NODATA';
    if (n.age_min > FRESH_MIN) return 'OFFLINE';
    return RANK[st] ? st : 'PENDING';
}
function nodeName(n) { return n ? (n.node_name || n.node_code || ('Titik ' + n.id)) : '—'; }
function desaStatus(nodes) {
    const f = nodes.map(nodeState).filter(s => RANK[s]);
    return f.length ? f.sort((a, b) => RANK[b] - RANK[a])[0] : 'UNKNOWN';
}
function desaList() {
    const map = {};
    NODES.forEach(n => { const k = n.desa || 'Lainnya'; (map[k] = map[k] || []).push(n); });
    return Object.keys(map).sort((a, b) => a === 'Lainnya' ? 1 : b === 'Lainnya' ? -1 : a.localeCompare(b))
        .map(name => ({ name, nodes: map[name], status: desaStatus(map[name]) }));
}
function repNode(nodes) {
    const fresh = nodes.filter(n => RANK[nodeState(n)]).sort((a, b) => RANK[nodeState(b)] - RANK[nodeState(a)]);
    if (fresh.length) return fresh[0];
    const withData = nodes.filter(n => n.age_min !== null && n.age_min !== undefined).sort((a, b) => a.age_min - b.age_min);
    return withData[0] || nodes[0] || null;
}
function curDesa() { return desaList().find(d => d.name === selDesa) || null; }

function renderDesaBar() {
    const bar = document.getElementById('desaBar');
    if (!bar) return;
    bar.innerHTML = desaList().map(d => {
        const on = d.name === selDesa, ui = ST_UI[d.status];
        return '<button type="button" role="tab" data-desa="' + esc(d.name) + '" aria-selected="' + on + '" class="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[12.5px] font-semibold transition '
            + (on ? 'bg-teal-500 border-teal-500 text-white' : 'bg-white border-air-300 text-deep-700 hover:border-teal-500') + '">'
            + '<span class="w-2.5 h-2.5 rounded-full ' + ui[1] + (on ? ' ring-2 ring-white' : '') + '"></span>'
            + (d.name === 'Lainnya' ? 'Tanpa desa' : esc(d.name))
            + '<span class="' + (on ? 'text-teal-50' : 'text-deep-400') + ' font-normal">' + esc(ui[0]) + ' · ' + d.nodes.length + ' titik</span></button>';
    }).join('') || '<span class="text-[12.5px] text-deep-500 py-1">Belum ada titik pantau terdaftar.</span>';
}
function renderNodeList() {
    const d = curDesa(), ul = document.getElementById('wNodeList');
    if (!ul) return;
    document.getElementById('wDesaName').textContent = d ? (d.name === 'Lainnya' ? 'titik tanpa desa' : 'Desa ' + d.name) : 'desa ini';
    ul.innerHTML = (d ? d.nodes : []).map(n => {
        const ui = ST_UI[nodeState(n)];
        return '<li class="py-1.5 flex items-center justify-between gap-2"><span class="min-w-0"><span class="block text-[12.5px] font-semibold text-deep-900 truncate">' + esc(nodeName(n)) + '</span>'
            + (n.last_at ? '<span class="block text-[11px] text-deep-400">data ' + esc(n.last_at) + '</span>' : '') + '</span>'
            + '<span class="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold ' + ui[2] + '">' + esc(ui[0]) + '</span></li>';
    }).join('');
}
function renderNodeBar() {
    const d = curDesa(), bar = document.getElementById('nodeBar');
    if (!bar) return;
    bar.innerHTML = (d ? d.nodes : []).map(n => {
        const on = sameId(n.id, selNode), ui = ST_UI[nodeState(n)];
        return '<button type="button" role="tab" data-node="' + esc(n.id) + '" aria-selected="' + on + '" title="' + esc(nodeName(n)) + '" class="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[12px] font-semibold transition '
            + (on ? 'bg-deep-900 border-deep-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400') + '">'
            + '<span class="w-2 h-2 rounded-full ' + ui[1] + '"></span>' + esc(n.node_code || nodeName(n))
            + (battPct(LATEST[n.id]) === null ? '' : '<span class="font-normal ' + (on ? 'text-slate-300' : (battPct(LATEST[n.id]) < 20 ? 'text-rose-600' : 'text-slate-400')) + '">· ' + battPct(LATEST[n.id]) + '%</span>')
            + '</button>';
    }).join('');
}
function renderLogTable() {
    const body = document.getElementById('logBody');
    if (!body) return;
    const rows = nodeLogs.slice(-50).reverse();
    body.innerHTML = rows.length ? rows.map(l => {
        const ls = String(l.status_ai || l.status || 'UNKNOWN').toUpperCase();
        const bg = ls === 'BAHAYA' ? 'bg-rose-100 text-rose-700' : ls === 'WASPADA' ? 'bg-yellow-100 text-yellow-700' : ls === 'AMAN' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500';
        return '<tr class="hover:bg-slate-50/50"><td class="px-3 py-1.5 font-mono text-slate-500 text-[10.5px]">' + esc(fmtLabel(l.timestamp)) + '</td>'
            + '<td class="px-2 py-1.5 text-right font-mono text-slate-700">' + (parseFloat(l.soil_moisture ?? l.moisture_percent) || 0).toFixed(1) + '</td>'
            + '<td class="px-2 py-1.5 text-right font-mono text-slate-700">' + (parseFloat(l.vibration) || 0).toFixed(3) + '</td>'
            + '<td class="px-2 py-1.5 text-right font-mono ' + pwrLevel(battPct(l))[2] + '">' + (battPct(l) === null ? '–' : battPct(l)) + '</td>'
            + '<td class="px-2 py-1.5 text-center"><span class="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold ' + bg + '">' + esc(ls) + '</span></td></tr>';
    }).join('') : '<tr><td colspan="5" class="px-3 py-6 text-center text-slate-400">Belum ada data dari titik ini.</td></tr>';
}

// ---------- Daya node (INA219): persen & tegangan baterai ----------
let batteryChart = null;
function battPct(l) { const v = parseFloat(l?.battery_percent); return Number.isFinite(v) ? Math.round(v) : null; }
function battVolt(l) { const v = parseFloat(l?.battery_voltage); return Number.isFinite(v) ? v : null; }
// [label, kelas chip, kelas teks, warna bar]: Baik >= 50%, Sedang 20-49%, Lemah < 20%
function pwrLevel(p) {
    if (p === null) return ['Tidak terbaca', 'bg-slate-100 text-slate-500', 'text-slate-400', 'bg-slate-300'];
    if (p < 20) return ['Lemah', 'bg-rose-100 text-rose-700', 'text-rose-600', 'bg-rose-500'];
    if (p < 50) return ['Sedang', 'bg-yellow-100 text-yellow-700', 'text-yellow-700', 'bg-yellow-500'];
    return ['Baik', 'bg-emerald-100 text-emerald-700', 'text-slate-700', 'bg-emerald-500'];
}
function renderPower(row) {
    const setEl = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const p = battPct(row), v = battVolt(row), lv = pwrLevel(p);
    setEl('pwrPct', p === null ? '–' : p);
    setEl('pwrVolt', v === null ? '–' : v.toFixed(2));
    const chip = document.getElementById('pwrChip');
    if (chip) { chip.textContent = lv[0]; chip.className = 'px-2 py-0.5 rounded-full text-[11px] font-bold ' + lv[1]; }
    const bar = document.getElementById('pwrBar');
    if (bar) { bar.style.width = (p === null ? 0 : Math.min(100, Math.max(0, p))) + '%'; bar.className = 'h-1.5 rounded-full transition-all duration-300 ' + lv[3]; }

    // perubahan tegangan dibanding data ~1 jam sebelumnya (atau data terlama, minimal 10 menit)
    const ms = l => new Date(String(l.timestamp).replace(' ', 'T')).getTime();
    const withV = nodeLogs.filter(l => battVolt(l) !== null);
    let trend = '–', txt = 'Belum cukup data', cls = 'text-slate-400';
    if (v !== null && row && withV.length) {
        const tNow = ms(row);
        const old = withV.filter(l => tNow - ms(l) >= 60 * 60000).pop()
            || withV.find(l => tNow - ms(l) >= 10 * 60000);
        if (old) {
            const dv = v - battVolt(old), mnt = Math.round((tNow - ms(old)) / 60000);
            const rentang = mnt >= 60 ? '1 jam' : mnt + ' mnt';
            trend = (dv >= 0 ? '+' : '') + dv.toFixed(2) + ' V';
            if (dv > 0.02) { txt = 'Naik dalam ' + rentang + ', kemungkinan diisi'; cls = 'text-emerald-600'; }
            else if (dv < -0.02) { txt = 'Turun dalam ' + rentang; cls = 'text-amber-600'; }
            else { txt = 'Stabil dalam ' + rentang; cls = 'text-slate-500'; }
        }
    }
    setEl('pwrTrend', trend);
    const tt = document.getElementById('pwrTrendTxt');
    if (tt) { tt.textContent = txt; tt.className = 'text-[11.5px] font-semibold ' + cls; }

    const canvas = document.getElementById('batteryChart');
    if (!canvas || typeof Chart === 'undefined') return;
    const slice = nodeLogs.slice(-100);
    if (batteryChart) batteryChart.destroy();
    batteryChart = new Chart(canvas, {
        type: 'line',
        data: {
            labels: slice.map(d => fmtLabel(d.timestamp)),
            datasets: [
                { label: 'Baterai (%)', data: slice.map(battPct), borderColor: '#0d9488', backgroundColor: 'rgba(13,148,136,0.08)', fill: true, tension: 0.3, pointRadius: 0, borderWidth: 2, yAxisID: 'y', spanGaps: true },
                { label: 'Tegangan (V)', data: slice.map(battVolt), borderColor: '#6366f1', borderDash: [5, 4], tension: 0.3, pointRadius: 0, borderWidth: 1.5, yAxisID: 'y1', spanGaps: true },
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false, animation: false, interaction: { mode: 'index', intersect: false },
            plugins: { legend: { display: true, position: 'top', align: 'end' } },
            scales: {
                y: { min: 0, max: 100, grid: { color: '#f1f5f9' }, title: { display: true, text: '%' } },
                y1: { position: 'right', suggestedMin: 3.3, suggestedMax: 4.2, grid: { display: false }, title: { display: true, text: 'V' } },
                x: { grid: { color: '#f1f5f9' } }
            }
        }
    });
}

// Tampilan warga: status desa + kartu sensor dari titik paling berisiko
function refreshWarga() {
    const d = curDesa();
    const rep = d ? repNode(d.nodes) : null;
    const st = d ? desaStatus(d.nodes) : 'UNKNOWN';
    document.getElementById('wFromNode').textContent = nodeName(rep);
    wHist.length = 0;
    if (rep) phpLogs.filter(l => sameId(l.node_id, rep.id)).forEach(wPushHist);
    const row = rep ? LATEST[rep.id] : null;
    updateWarga(row ? Object.assign({}, row, { status_ai: st }) : { status_ai: 'UNKNOWN', timestamp: null });
}

// Data Teknis: kartu status & bacaan sensor titik terpilih
function refreshTeknis() {
    const n = NODES.find(x => sameId(x.id, selNode));
    document.getElementById('statusNodeCode').textContent = n ? '· ' + (n.node_code || '') : '';
    const row = selNode !== null ? LATEST[selNode] : null;
    if (row) updateDOMWithLatest(row);
    renderPower(row);
    const state = n ? nodeState(n) : 'NODATA';
    if (!row || state === 'OFFLINE' || state === 'NODATA') {
        document.getElementById('statusCard').className = 'transition-all duration-300 rounded-xl border-l-4 border p-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50 border-slate-400';
        const t = document.getElementById('statusText');
        t.className = 'text-[1.15rem] font-extrabold tracking-tight text-slate-600';
        t.textContent = state === 'OFFLINE' ? 'TIDAK MENGIRIM DATA' : 'BELUM ADA DATA';
        if (!row) document.getElementById('lastUpdate').textContent = '—';
    }
}

function selectNode(id, opts = {}) {
    selNode = id;
    nodeLogs = phpLogs.filter(l => sameId(l.node_id, id));
    renderNodeBar();
    refreshTeknis();
    renderLogTable();
    if (chartsReady && !opts.noCharts) initCharts();
}

function selectDesa(name) {
    const d = desaList().find(x => x.name === name) || desaList()[0];
    selDesa = d ? d.name : null;
    try { if (selDesa) localStorage.setItem('larasDesa', selDesa); } catch (e) {}
    document.getElementById('lvTitle').textContent = !d ? 'Belum ada titik pantau' : d.name === 'Lainnya' ? 'Titik tanpa desa' : 'Desa ' + d.name;
    renderDesaBar();
    renderNodeList();
    refreshWarga();
    const rep = d ? repNode(d.nodes) : null;
    selectNode(rep ? rep.id : null);
}

function defaultDesa() {
    const list = desaList();
    const q = new URLSearchParams(location.search).get('desa');
    let saved = null;
    try { saved = localStorage.getItem('larasDesa'); } catch (e) {}
    for (const c of [q, saved]) {
        const hit = c && list.find(d => d.name.toLowerCase() === c.toLowerCase());
        if (hit) return hit.name;
    }
    // belum pernah memilih: desa paling berisiko, lalu desa utama LARAS
    const worst = list.slice().sort((a, b) => (RANK[b.status] || 0) - (RANK[a.status] || 0))[0];
    if (worst && RANK[worst.status]) return worst.name;
    const utama = list.find(d => d.name.toLowerCase() === @json(strtolower((string) config('laras.desa'))));
    return (utama || list[0] || {}).name || null;
}

// Data terbaru semua titik (tiap 10 detik)
function applyNodesNow(data) {
    if (!data || !Array.isArray(data.nodes)) return;
    NODES = data.nodes;
    let baru = false;
    Object.values(data.latest || {}).forEach(r => {
        const prev = LATEST[r.node_id];
        LATEST[r.node_id] = r;
        if (!prev || prev.id !== r.id) {
            phpLogs.push(r);
            if (sameId(r.node_id, selNode)) { nodeLogs.push(r); baru = true; }
        }
    });
    if (!curDesa()) { selectDesa(defaultDesa()); return; }
    renderDesaBar();
    renderNodeList();
    renderNodeBar();
    refreshWarga();
    refreshTeknis();
    if (baru) renderLogTable();
}

document.addEventListener('click', e => {
    const db = e.target.closest('[data-desa]');
    if (db) { selectDesa(db.dataset.desa); return; }
    const nb = e.target.closest('[data-node]');
    if (nb) selectNode(nb.dataset.node);
});

// ---- pilih tampilan: Warga / Data Teknis ----
function setLiveView(v) {
    const teknis = v === 'teknis';
    if (!teknis && selDesa !== null) {
        const rep = repNode((curDesa() || { nodes: [] }).nodes);
        if (rep && !sameId(rep.id, selNode)) selectNode(rep.id);
    }
    document.getElementById('wargaMain').classList.toggle('hidden', teknis);
    document.getElementById('teknisMain').classList.toggle('hidden', !teknis);
    document.querySelectorAll('.teknis-only').forEach(e => e.classList.toggle('hidden', !teknis));
    document.querySelectorAll('.warga-only').forEach(e => e.classList.toggle('hidden', teknis));
    document.querySelectorAll('[data-view-btn]').forEach(b => {
        const on = b.dataset.viewBtn === v;
        b.classList.toggle('bg-white', on); b.classList.toggle('text-teal-700', on); b.classList.toggle('shadow-sm', on);
        b.classList.toggle('text-deep-500', !on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (teknis) setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
}

(function initLive() {
    phpLogs.forEach(r => { const p = LATEST[r.node_id]; if (!p || r.id > p.id) LATEST[r.node_id] = r; });
    selectDesa(defaultDesa());
    setLiveView('teknis');
    setInterval(wRenderUpdated, 30000);
})();

// Halaman khusus petugas: grafik & pembaruan otomatis langsung berjalan
setTimeout(() => { initCharts(); startAutoRefresh(); }, 50);
</script>

</body>
</html>
