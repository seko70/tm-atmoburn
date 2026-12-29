# AtmoBurn Services - AWACS
This is Tampermonkey (https://www.tampermonkey.net/) script for Atmoburn game (https://www.atmoburn.com/).

## What it does
UI for abs-archivist - display nearest fleets, colonies, rally points, wormholes etc in various contexts; uses data produced by abs-archivist.
> [!NOTE]
> You need **abs-archivist** script to create/collect the data!

## How to install
- You should have Tampermonkey (https://www.tampermonkey.net/) or equivalent
- Open `abs-awacs-v2.user.js` file and go "Raw" in your browser - Tampermonkey should offer you "Install" button - and thats it.

## How to use
- Open colony or fleet screen.
- Click on [AWACS] in the top menu - and select what you want to see. Then all presentable records are ... presented.
  - Note "Reference point" in the top left corner - it's a base (coordinates) for distance and direction info; it can be changed, or changes automatically when appropriate.
- Use filterig buttons - by "Relation" and/or by "Type", for example:
  - Press button to show/hide specific records
  - Press CTRL-button to show ONLY this specific records
- Use header text filters to filter by name, player, ...
- Use sorting arrow in some headers to sort
- Records actions: submenu "dots" contains some relevant actions for the row, like "Open screen", "Open map", "Copy coordinates", "Set as Reference point" etc.
- To export current view to CSV file, press the button "CSV" right of "filter" buttons.
- To reset all filters, press the button "Reset"
- In general, there are tooltips with details and/or explanation what it is or what id does
- Note that column "Path" (displayed for Colony and Wormhole views) shows shortes path using Wormholes. Tooltip (if path uses wormholes) show what wormholes you should use for shortest path.
- More to come... see TODO list.

## Note
> [!WARNING]
> - New `abs-awacs-v2.user.js` uses in-page docked window (draggable, resizable, persists size+position etc).
> - Old `abs-awacs.user.js` uses popup window, but is obsolete now (will not be updated, and eventually will be deleted).

## How it is implemented
- No remote calls, no screen parsing - just UI for data (already) stored in you local (browser) IndexedDB called "AtmoBurnServicesDB".
- Uses 3rd party "Tabulator" library (https://tabulator.info/)

## Status
> [!WARNING]
> This is still under development. Beware!

## TODO list
- Add column "Shortest warp path" with optimal path using known refuel points for your fleet (with know range/maximal range), also using Wormholes.
- Implement "Last updated" info - should be timestamp(s) of your last visit of Rally Points page, Fleet/Colony overview page etc so you get the idea how old are you data.
- Navigate to RP when clicked (RP page, not map - this is different action)
- Minimap! Show small minimap with nearest targets, schematically (metro-like, maybe) for quick orientation "Where the heck am I?"
- Show tags for colonies/fleets (from abs-tag-manager)

## DONE (already) list
- Performance optimization - minimalize processing of records
- Do not open AWACS window multiple times (for one site)
- Add column "Shortest path" with optimal path using Wormholes (pre-calculated, Dijkstra/A-Star algorithm)
- Colorize Distance (background?) by out-of-range (red), in maximal-range (orange), in-range (green)
- Add menu action for "map" (show this row on universe map)

## Screenshots

- Example1 - [AWACS] submenu - predefined filters, shows only what you want to see

![Example screenshot](doc/Screenshot1.png)

- Example2 - all records (colonies, fleets, rally points, wormholes...) - by default, sorted by distance from reference point (in this case, one of my colonies):

![Example screenshot](doc/Screenshot2.png)

- Example3 - only my colonies (note that some columns are hidden automatically):

![Example screenshot](doc/Screenshot3.png)