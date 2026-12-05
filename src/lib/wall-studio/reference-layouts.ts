import type { WallLayoutData } from './types';

// Geometry reference: Posterized public wall builder, inspected 2026-11-05.
// Includes legacy arrangements. Prices are temporary Fregoro prices approved by the owner.
// These templates use our own room asset, catalog, rendering, and order system.
export const REFERENCE_LAYOUTS: WallLayoutData[] = [
  {
    "id": "wall-large",
    "slug": "wall-large",
    "name": "Large Wall",
    "category": "hybrid",
    "description": "Fixed 17-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1451,
    "wallHeightMm": 980,
    "coverageLabel": "137 × 90 cm",
    "physicalPrintCount": 17,
    "logicalArtworkCount": 15,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1399,
    "compareAtPrice": 1699,
    "slots": [
      {
        "id": "wall-large-spot-1",
        "slotType": "portrait",
        "x": 0.0275672,
        "y": 0.1816327,
        "width": 0.1447278,
        "height": 0.3030612,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-large-spot-2",
        "slotType": "portrait",
        "x": 0.0275672,
        "y": 0.5153061,
        "width": 0.1447278,
        "height": 0.3030612,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-large-spot-3",
        "slotType": "portrait",
        "x": 0.2036527,
        "y": 0.0408163,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-large-spot-4",
        "slotType": "portrait",
        "x": 0.3263267,
        "y": 0.0408163,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-large-spot-5",
        "slotType": "portrait",
        "x": 0.4490007,
        "y": 0.0408163,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-large-spot-6",
        "slotType": "portrait",
        "x": 0.5716747,
        "y": 0.0408163,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-large-spot-7-panel-1",
        "slotType": "hero-panel",
        "x": 0.1929704,
        "y": 0.2857143,
        "width": 0.2046864,
        "height": 0.4285714,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-large-group-7",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-large-spot-7-panel-2",
        "slotType": "hero-panel",
        "x": 0.3976568,
        "y": 0.2857143,
        "width": 0.2046864,
        "height": 0.4285714,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-large-group-7",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-large-spot-7-panel-3",
        "slotType": "hero-panel",
        "x": 0.6023432,
        "y": 0.2857143,
        "width": 0.2046864,
        "height": 0.4285714,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-large-group-7",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-large-spot-8",
        "slotType": "portrait",
        "x": 0.2036527,
        "y": 0.744898,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-large-spot-9",
        "slotType": "portrait",
        "x": 0.3263267,
        "y": 0.744898,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-large-spot-10",
        "slotType": "portrait",
        "x": 0.4490007,
        "y": 0.744898,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-large-spot-11",
        "slotType": "portrait",
        "x": 0.5716747,
        "y": 0.744898,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-large-spot-12",
        "slotType": "portrait",
        "x": 0.827705,
        "y": 0.1816327,
        "width": 0.1447278,
        "height": 0.3030612,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-large-spot-13",
        "slotType": "portrait",
        "x": 0.827705,
        "y": 0.5153061,
        "width": 0.1447278,
        "height": 0.3030612,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-large-spot-14",
        "slotType": "portrait",
        "x": 0.6943487,
        "y": 0.0408163,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-large-spot-15",
        "slotType": "portrait",
        "x": 0.6943487,
        "y": 0.744898,
        "width": 0.1019986,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-large-group-7",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-large-spot-7-panel-1",
          "wall-large-spot-7-panel-2",
          "wall-large-spot-7-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-track",
    "slug": "wall-track",
    "name": "Track Wall",
    "category": "hybrid",
    "description": "Fixed 17-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1565,
    "wallHeightMm": 1134,
    "coverageLabel": "148 × 105 cm",
    "physicalPrintCount": 17,
    "logicalArtworkCount": 7,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1399,
    "compareAtPrice": 1699,
    "slots": [
      {
        "id": "wall-track-spot-1",
        "slotType": "portrait",
        "x": 0.0894569,
        "y": 0.1119929,
        "width": 0.0945687,
        "height": 0.1851852,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-track-spot-2",
        "slotType": "portrait",
        "x": 0.1980831,
        "y": 0.1119929,
        "width": 0.0945687,
        "height": 0.1851852,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-track-spot-3-panel-1",
        "slotType": "hero-panel",
        "x": 0.3035144,
        "y": 0.0352734,
        "width": 0.1341853,
        "height": 0.2619048,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-3",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-track-spot-3-panel-2",
        "slotType": "hero-panel",
        "x": 0.4376997,
        "y": 0.0352734,
        "width": 0.1341853,
        "height": 0.2619048,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-3",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-track-spot-3-panel-3",
        "slotType": "hero-panel",
        "x": 0.571885,
        "y": 0.0352734,
        "width": 0.1341853,
        "height": 0.2619048,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-3",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-track-spot-3-panel-4",
        "slotType": "hero-panel",
        "x": 0.7060703,
        "y": 0.0352734,
        "width": 0.1341853,
        "height": 0.2619048,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-3",
        "panelIndex": 3,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 4"
      },
      {
        "id": "wall-track-spot-3-panel-5",
        "slotType": "hero-panel",
        "x": 0.8402556,
        "y": 0.0352734,
        "width": 0.1341853,
        "height": 0.2619048,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-3",
        "panelIndex": 4,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 5"
      },
      {
        "id": "wall-track-spot-4-panel-1",
        "slotType": "hero-panel",
        "x": 0.0255591,
        "y": 0.3148148,
        "width": 0.1897764,
        "height": 0.3703704,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-4",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-track-spot-4-panel-2",
        "slotType": "hero-panel",
        "x": 0.2153355,
        "y": 0.3148148,
        "width": 0.1897764,
        "height": 0.3703704,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-4",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-track-spot-4-panel-3",
        "slotType": "hero-panel",
        "x": 0.4051118,
        "y": 0.3148148,
        "width": 0.1897764,
        "height": 0.3703704,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-4",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-track-spot-4-panel-4",
        "slotType": "hero-panel",
        "x": 0.5948882,
        "y": 0.3148148,
        "width": 0.1897764,
        "height": 0.3703704,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-4",
        "panelIndex": 3,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 4"
      },
      {
        "id": "wall-track-spot-4-panel-5",
        "slotType": "hero-panel",
        "x": 0.7846645,
        "y": 0.3148148,
        "width": 0.1897764,
        "height": 0.3703704,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-4",
        "panelIndex": 4,
        "required": true,
        "allowCustomUpload": true,
        "label": "5 × 1 centerpiece · panel 5"
      },
      {
        "id": "wall-track-spot-5",
        "slotType": "portrait",
        "x": 0.0255591,
        "y": 0.7028219,
        "width": 0.0945687,
        "height": 0.1851852,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-track-spot-6",
        "slotType": "portrait",
        "x": 0.1329073,
        "y": 0.7028219,
        "width": 0.0945687,
        "height": 0.1851852,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-track-spot-7-panel-1",
        "slotType": "hero-panel",
        "x": 0.2447284,
        "y": 0.7028219,
        "width": 0.1341853,
        "height": 0.2619048,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-7",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-track-spot-7-panel-2",
        "slotType": "hero-panel",
        "x": 0.3789137,
        "y": 0.7028219,
        "width": 0.1341853,
        "height": 0.2619048,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-7",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-track-spot-7-panel-3",
        "slotType": "hero-panel",
        "x": 0.513099,
        "y": 0.7028219,
        "width": 0.1341853,
        "height": 0.2619048,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "splitGroupId": "wall-track-group-7",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-track-group-3",
        "name": "5 × 1 Classic Horizontal Split",
        "panelCount": 5,
        "orientation": "portrait",
        "physicalSize": "A4",
        "slotIds": [
          "wall-track-spot-3-panel-1",
          "wall-track-spot-3-panel-2",
          "wall-track-spot-3-panel-3",
          "wall-track-spot-3-panel-4",
          "wall-track-spot-3-panel-5"
        ]
      },
      {
        "splitGroupId": "wall-track-group-4",
        "name": "5 × 1 Classic Horizontal Split",
        "panelCount": 5,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-track-spot-4-panel-1",
          "wall-track-spot-4-panel-2",
          "wall-track-spot-4-panel-3",
          "wall-track-spot-4-panel-4",
          "wall-track-spot-4-panel-5"
        ]
      },
      {
        "splitGroupId": "wall-track-group-7",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "A4",
        "slotIds": [
          "wall-track-spot-7-panel-1",
          "wall-track-spot-7-panel-2",
          "wall-track-spot-7-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-garage",
    "slug": "wall-garage",
    "name": "Garage Wall",
    "category": "hybrid",
    "description": "Fixed 23-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1404,
    "wallHeightMm": 980,
    "coverageLabel": "132 × 90 cm",
    "physicalPrintCount": 23,
    "logicalArtworkCount": 21,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1799,
    "compareAtPrice": 2099,
    "slots": [
      {
        "id": "wall-garage-spot-1",
        "slotType": "portrait",
        "x": 0.02849,
        "y": 0.0408163,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-2",
        "slotType": "portrait",
        "x": 0.1481481,
        "y": 0.0408163,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-3",
        "slotType": "portrait",
        "x": 0.2678063,
        "y": 0.0408163,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-4",
        "slotType": "portrait",
        "x": 0.3874644,
        "y": 0.0408163,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-5",
        "slotType": "portrait",
        "x": 0.5071225,
        "y": 0.0408163,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-6",
        "slotType": "portrait",
        "x": 0.6267806,
        "y": 0.0408163,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-7",
        "slotType": "portrait",
        "x": 0.7464387,
        "y": 0.0408163,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-8",
        "slotType": "portrait",
        "x": 0.8660969,
        "y": 0.0408163,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-9",
        "slotType": "portrait",
        "x": 0.0633903,
        "y": 0.2755102,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-10",
        "slotType": "portrait",
        "x": 0.0633903,
        "y": 0.5102041,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-11-panel-1",
        "slotType": "hero-panel",
        "x": 0.1830484,
        "y": 0.2857143,
        "width": 0.2115385,
        "height": 0.4285714,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-garage-group-11",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-garage-spot-11-panel-2",
        "slotType": "hero-panel",
        "x": 0.3945869,
        "y": 0.2857143,
        "width": 0.2115385,
        "height": 0.4285714,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-garage-group-11",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-garage-spot-11-panel-3",
        "slotType": "hero-panel",
        "x": 0.6061254,
        "y": 0.2857143,
        "width": 0.2115385,
        "height": 0.4285714,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-garage-group-11",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-garage-spot-12",
        "slotType": "portrait",
        "x": 0.8319088,
        "y": 0.2755102,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-13",
        "slotType": "portrait",
        "x": 0.8319088,
        "y": 0.5102041,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-14",
        "slotType": "portrait",
        "x": 0.02849,
        "y": 0.744898,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-15",
        "slotType": "portrait",
        "x": 0.1481481,
        "y": 0.744898,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-16",
        "slotType": "portrait",
        "x": 0.2678063,
        "y": 0.744898,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-17",
        "slotType": "portrait",
        "x": 0.3874644,
        "y": 0.744898,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-18",
        "slotType": "portrait",
        "x": 0.5071225,
        "y": 0.744898,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-19",
        "slotType": "portrait",
        "x": 0.6267806,
        "y": 0.744898,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-20",
        "slotType": "portrait",
        "x": 0.7464387,
        "y": 0.744898,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-garage-spot-21",
        "slotType": "portrait",
        "x": 0.8660969,
        "y": 0.744898,
        "width": 0.1054131,
        "height": 0.2142857,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-garage-group-11",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-garage-spot-11-panel-1",
          "wall-garage-spot-11-panel-2",
          "wall-garage-spot-11-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-classic",
    "slug": "wall-classic",
    "name": "Classic Wall",
    "category": "gallery",
    "description": "Fixed 8-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1010,
    "wallHeightMm": 789,
    "coverageLabel": "93 × 71 cm",
    "physicalPrintCount": 8,
    "logicalArtworkCount": 8,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 899,
    "compareAtPrice": 1199,
    "slots": [
      {
        "id": "wall-classic-spot-1",
        "slotType": "portrait",
        "x": 0.039604,
        "y": 0.0506971,
        "width": 0.2079208,
        "height": 0.3764259,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-classic-spot-2",
        "slotType": "portrait",
        "x": 0.039604,
        "y": 0.4651458,
        "width": 0.2079208,
        "height": 0.3764259,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-classic-spot-3",
        "slotType": "portrait",
        "x": 0.2772277,
        "y": 0.1584284,
        "width": 0.2079208,
        "height": 0.3764259,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-classic-spot-4",
        "slotType": "portrait",
        "x": 0.2772277,
        "y": 0.5728771,
        "width": 0.2079208,
        "height": 0.3764259,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-classic-spot-5",
        "slotType": "portrait",
        "x": 0.5148515,
        "y": 0.0506971,
        "width": 0.2079208,
        "height": 0.3764259,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-classic-spot-6",
        "slotType": "portrait",
        "x": 0.5148515,
        "y": 0.4651458,
        "width": 0.2079208,
        "height": 0.3764259,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-classic-spot-7",
        "slotType": "portrait",
        "x": 0.7524752,
        "y": 0.1584284,
        "width": 0.2079208,
        "height": 0.3764259,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-classic-spot-8",
        "slotType": "portrait",
        "x": 0.7524752,
        "y": 0.5728771,
        "width": 0.2079208,
        "height": 0.3764259,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      }
    ],
    "splitGroups": [],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-studio",
    "slug": "wall-studio",
    "name": "Studio Wall",
    "category": "gallery",
    "description": "Fixed 10-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1190,
    "wallHeightMm": 799,
    "coverageLabel": "111 × 72 cm",
    "physicalPrintCount": 10,
    "logicalArtworkCount": 10,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 999,
    "compareAtPrice": 1299,
    "slots": [
      {
        "id": "wall-studio-spot-1",
        "slotType": "portrait",
        "x": 0.0336134,
        "y": 0.0500626,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-studio-spot-2",
        "slotType": "portrait",
        "x": 0.0336134,
        "y": 0.4405507,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-studio-spot-3",
        "slotType": "portrait",
        "x": 0.2226891,
        "y": 0.1877347,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-studio-spot-4",
        "slotType": "portrait",
        "x": 0.2226891,
        "y": 0.5782228,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-studio-spot-5",
        "slotType": "portrait",
        "x": 0.4117647,
        "y": 0.0500626,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-studio-spot-6",
        "slotType": "portrait",
        "x": 0.4117647,
        "y": 0.4405507,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-studio-spot-7",
        "slotType": "portrait",
        "x": 0.6008403,
        "y": 0.1877347,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-studio-spot-8",
        "slotType": "portrait",
        "x": 0.6008403,
        "y": 0.5782228,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-studio-spot-9",
        "slotType": "portrait",
        "x": 0.789916,
        "y": 0.0500626,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-studio-spot-10",
        "slotType": "portrait",
        "x": 0.789916,
        "y": 0.4405507,
        "width": 0.1764706,
        "height": 0.3717146,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      }
    ],
    "splitGroups": [],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-compact",
    "slug": "wall-compact",
    "name": "Compact Wall",
    "category": "gallery",
    "description": "Fixed 5-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 827,
    "wallHeightMm": 689,
    "coverageLabel": "75 × 61 cm",
    "physicalPrintCount": 5,
    "logicalArtworkCount": 5,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 699,
    "compareAtPrice": 999,
    "slots": [
      {
        "id": "wall-compact-spot-1",
        "slotType": "portrait",
        "x": 0.0483676,
        "y": 0.0580552,
        "width": 0.2539299,
        "height": 0.4310595,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-compact-spot-2",
        "slotType": "portrait",
        "x": 0.0483676,
        "y": 0.5108853,
        "width": 0.2539299,
        "height": 0.4310595,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-compact-spot-3",
        "slotType": "portrait",
        "x": 0.3204353,
        "y": 0.1952104,
        "width": 0.3591294,
        "height": 0.6095791,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-compact-spot-4",
        "slotType": "portrait",
        "x": 0.6977025,
        "y": 0.0580552,
        "width": 0.2539299,
        "height": 0.4310595,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-compact-spot-5",
        "slotType": "portrait",
        "x": 0.6977025,
        "y": 0.5108853,
        "width": 0.2539299,
        "height": 0.4310595,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      }
    ],
    "splitGroups": [],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-full",
    "slug": "wall-full",
    "name": "Full Wall",
    "category": "hybrid",
    "description": "Fixed 23-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1906,
    "wallHeightMm": 1043,
    "coverageLabel": "183 × 96 cm",
    "physicalPrintCount": 23,
    "logicalArtworkCount": 21,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1799,
    "compareAtPrice": 2099,
    "slots": [
      {
        "id": "wall-full-spot-1",
        "slotType": "portrait",
        "x": 0.0209864,
        "y": 0.2842761,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-2",
        "slotType": "portrait",
        "x": 0.0209864,
        "y": 0.5143816,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-3",
        "slotType": "portrait",
        "x": 0.1143757,
        "y": 0.0441035,
        "width": 0.1101784,
        "height": 0.2847555,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-full-spot-4",
        "slotType": "portrait",
        "x": 0.1143757,
        "y": 0.3576222,
        "width": 0.1101784,
        "height": 0.2847555,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-full-spot-5",
        "slotType": "portrait",
        "x": 0.1143757,
        "y": 0.6711409,
        "width": 0.1101784,
        "height": 0.2847555,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-full-spot-6",
        "slotType": "portrait",
        "x": 0.2743966,
        "y": 0.0383509,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-7",
        "slotType": "portrait",
        "x": 0.3677859,
        "y": 0.0383509,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-8",
        "slotType": "portrait",
        "x": 0.4611752,
        "y": 0.0383509,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-9",
        "slotType": "portrait",
        "x": 0.5545645,
        "y": 0.0383509,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-10",
        "slotType": "portrait",
        "x": 0.6479538,
        "y": 0.0383509,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-11-panel-1",
        "slotType": "hero-panel",
        "x": 0.2402938,
        "y": 0.2684564,
        "width": 0.1731375,
        "height": 0.4630872,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-full-group-11",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-full-spot-11-panel-2",
        "slotType": "hero-panel",
        "x": 0.4134313,
        "y": 0.2684564,
        "width": 0.1731375,
        "height": 0.4630872,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-full-group-11",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-full-spot-11-panel-3",
        "slotType": "hero-panel",
        "x": 0.5865687,
        "y": 0.2684564,
        "width": 0.1731375,
        "height": 0.4630872,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-full-group-11",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-full-spot-12",
        "slotType": "portrait",
        "x": 0.2743966,
        "y": 0.7603068,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-13",
        "slotType": "portrait",
        "x": 0.3677859,
        "y": 0.7603068,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-14",
        "slotType": "portrait",
        "x": 0.4611752,
        "y": 0.7603068,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-15",
        "slotType": "portrait",
        "x": 0.5545645,
        "y": 0.7603068,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-16",
        "slotType": "portrait",
        "x": 0.6479538,
        "y": 0.7603068,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-17",
        "slotType": "portrait",
        "x": 0.775446,
        "y": 0.0441035,
        "width": 0.1101784,
        "height": 0.2847555,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-full-spot-18",
        "slotType": "portrait",
        "x": 0.775446,
        "y": 0.3576222,
        "width": 0.1101784,
        "height": 0.2847555,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-full-spot-19",
        "slotType": "portrait",
        "x": 0.775446,
        "y": 0.6711409,
        "width": 0.1101784,
        "height": 0.2847555,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-full-spot-20",
        "slotType": "portrait",
        "x": 0.9013641,
        "y": 0.2842761,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-full-spot-21",
        "slotType": "portrait",
        "x": 0.9013641,
        "y": 0.5143816,
        "width": 0.0776495,
        "height": 0.2013423,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-full-group-11",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "13x19",
        "slotIds": [
          "wall-full-spot-11-panel-1",
          "wall-full-spot-11-panel-2",
          "wall-full-spot-11-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-gallery",
    "slug": "wall-gallery",
    "name": "Gallery Wall",
    "category": "gallery",
    "description": "Fixed 9-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1326,
    "wallHeightMm": 1316,
    "coverageLabel": "125 × 124 cm",
    "physicalPrintCount": 9,
    "logicalArtworkCount": 9,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 899,
    "compareAtPrice": 1199,
    "slots": [
      {
        "id": "wall-gallery-spot-1",
        "slotType": "portrait",
        "x": 0.0301659,
        "y": 0.0303951,
        "width": 0.2488688,
        "height": 0.3670213,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      },
      {
        "id": "wall-gallery-spot-2",
        "slotType": "portrait",
        "x": 0.4720965,
        "y": 0.1717325,
        "width": 0.158371,
        "height": 0.2256839,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-gallery-spot-3",
        "slotType": "landscape",
        "x": 0.653092,
        "y": 0.1717325,
        "width": 0.3167421,
        "height": 0.2256839,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-gallery-spot-4",
        "slotType": "portrait",
        "x": 0.13273,
        "y": 0.4202128,
        "width": 0.158371,
        "height": 0.2256839,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-gallery-spot-5",
        "slotType": "landscape",
        "x": 0.3137255,
        "y": 0.4202128,
        "width": 0.3167421,
        "height": 0.2256839,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-gallery-spot-6",
        "slotType": "landscape",
        "x": 0.653092,
        "y": 0.4202128,
        "width": 0.2239819,
        "height": 0.1595745,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-gallery-spot-7",
        "slotType": "landscape",
        "x": 0.0301659,
        "y": 0.668693,
        "width": 0.3167421,
        "height": 0.2256839,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-gallery-spot-8",
        "slotType": "portrait",
        "x": 0.3695324,
        "y": 0.668693,
        "width": 0.158371,
        "height": 0.2256839,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-gallery-spot-9",
        "slotType": "portrait",
        "x": 0.653092,
        "y": 0.6025836,
        "width": 0.2488688,
        "height": 0.3670213,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      }
    ],
    "splitGroups": [],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-centre",
    "slug": "wall-centre",
    "name": "Centre Wall",
    "category": "gallery",
    "description": "Fixed 11-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1790,
    "wallHeightMm": 1517,
    "coverageLabel": "171 × 144 cm",
    "physicalPrintCount": 11,
    "logicalArtworkCount": 11,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1099,
    "compareAtPrice": 1399,
    "slots": [
      {
        "id": "wall-centre-spot-1",
        "slotType": "landscape",
        "x": 0.2849162,
        "y": 0.1074489,
        "width": 0.2346369,
        "height": 0.1957811,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-centre-spot-2",
        "slotType": "portrait",
        "x": 0.5363128,
        "y": 0.0263678,
        "width": 0.1659218,
        "height": 0.2768622,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-centre-spot-3",
        "slotType": "landscape",
        "x": 0.0223464,
        "y": 0.3230059,
        "width": 0.2346369,
        "height": 0.1957811,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-centre-spot-4",
        "slotType": "portrait",
        "x": 0.273743,
        "y": 0.3230059,
        "width": 0.1173184,
        "height": 0.1957811,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-centre-spot-5",
        "slotType": "portrait",
        "x": 0.4078212,
        "y": 0.3230059,
        "width": 0.1843575,
        "height": 0.3183916,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      },
      {
        "id": "wall-centre-spot-6",
        "slotType": "portrait",
        "x": 0.6089385,
        "y": 0.3230059,
        "width": 0.1173184,
        "height": 0.1957811,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-centre-spot-7",
        "slotType": "landscape",
        "x": 0.7430168,
        "y": 0.3230059,
        "width": 0.2346369,
        "height": 0.1957811,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-centre-spot-8",
        "slotType": "landscape",
        "x": 0.2234637,
        "y": 0.538563,
        "width": 0.1659218,
        "height": 0.1384311,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-centre-spot-9",
        "slotType": "landscape",
        "x": 0.6089385,
        "y": 0.538563,
        "width": 0.1659218,
        "height": 0.1384311,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-centre-spot-10",
        "slotType": "portrait",
        "x": 0.2849162,
        "y": 0.6967699,
        "width": 0.1659218,
        "height": 0.2768622,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-centre-spot-11",
        "slotType": "landscape",
        "x": 0.4675978,
        "y": 0.6967699,
        "width": 0.2346369,
        "height": 0.1957811,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      }
    ],
    "splitGroups": [],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-mosaic",
    "slug": "wall-mosaic",
    "name": "Mosaic Wall",
    "category": "hybrid",
    "description": "Fixed 19-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1931,
    "wallHeightMm": 1390,
    "coverageLabel": "185 × 131 cm",
    "physicalPrintCount": 19,
    "logicalArtworkCount": 17,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1499,
    "compareAtPrice": 1799,
    "slots": [
      {
        "id": "wall-mosaic-spot-1",
        "slotType": "portrait",
        "x": 0.0207147,
        "y": 0.423741,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-2",
        "slotType": "portrait",
        "x": 0.0207147,
        "y": 0.6589928,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-3",
        "slotType": "portrait",
        "x": 0.1450026,
        "y": 0.2870504,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-4",
        "slotType": "portrait",
        "x": 0.1450026,
        "y": 0.5223022,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-5",
        "slotType": "portrait",
        "x": 0.1450026,
        "y": 0.757554,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-6",
        "slotType": "portrait",
        "x": 0.3283273,
        "y": 0.0517986,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-7",
        "slotType": "portrait",
        "x": 0.4526152,
        "y": 0.0517986,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-8",
        "slotType": "landscape",
        "x": 0.5769032,
        "y": 0.1143885,
        "width": 0.1538063,
        "height": 0.1510791,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-mosaic-spot-9-panel-1",
        "slotType": "hero-panel",
        "x": 0.2692905,
        "y": 0.2870504,
        "width": 0.1538063,
        "height": 0.3021583,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-mosaic-group-9",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-mosaic-spot-9-panel-2",
        "slotType": "hero-panel",
        "x": 0.4230968,
        "y": 0.2870504,
        "width": 0.1538063,
        "height": 0.3021583,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-mosaic-group-9",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-mosaic-spot-9-panel-3",
        "slotType": "hero-panel",
        "x": 0.5769032,
        "y": 0.2870504,
        "width": 0.1538063,
        "height": 0.3021583,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-mosaic-group-9",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-mosaic-spot-10",
        "slotType": "landscape",
        "x": 0.2900052,
        "y": 0.6107914,
        "width": 0.1538063,
        "height": 0.1510791,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-mosaic-spot-11",
        "slotType": "portrait",
        "x": 0.4593475,
        "y": 0.6107914,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-12",
        "slotType": "portrait",
        "x": 0.5836354,
        "y": 0.6107914,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-13",
        "slotType": "portrait",
        "x": 0.7462455,
        "y": 0.028777,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-14",
        "slotType": "portrait",
        "x": 0.7462455,
        "y": 0.2640288,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-15",
        "slotType": "portrait",
        "x": 0.7462455,
        "y": 0.4992806,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-16",
        "slotType": "portrait",
        "x": 0.8705334,
        "y": 0.1028777,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mosaic-spot-17",
        "slotType": "portrait",
        "x": 0.8705334,
        "y": 0.3381295,
        "width": 0.1087519,
        "height": 0.2136691,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-mosaic-group-9",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-mosaic-spot-9-panel-1",
          "wall-mosaic-spot-9-panel-2",
          "wall-mosaic-spot-9-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-mix",
    "slug": "wall-mix",
    "name": "Mix Wall",
    "category": "hybrid",
    "description": "Fixed 27-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1623,
    "wallHeightMm": 1139,
    "coverageLabel": "154 × 106 cm",
    "physicalPrintCount": 27,
    "logicalArtworkCount": 25,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1999,
    "compareAtPrice": 2299,
    "slots": [
      {
        "id": "wall-mix-spot-1",
        "slotType": "portrait",
        "x": 0.0264941,
        "y": 0.1115013,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-2",
        "slotType": "portrait",
        "x": 0.1269254,
        "y": 0.0351185,
        "width": 0.12939,
        "height": 0.260755,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mix-spot-3",
        "slotType": "portrait",
        "x": 0.2655576,
        "y": 0.1115013,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-4",
        "slotType": "portrait",
        "x": 0.3659889,
        "y": 0.0351185,
        "width": 0.12939,
        "height": 0.260755,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mix-spot-5",
        "slotType": "portrait",
        "x": 0.5046211,
        "y": 0.0351185,
        "width": 0.12939,
        "height": 0.260755,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mix-spot-6",
        "slotType": "portrait",
        "x": 0.6432532,
        "y": 0.1115013,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-7",
        "slotType": "portrait",
        "x": 0.7436845,
        "y": 0.0351185,
        "width": 0.12939,
        "height": 0.260755,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mix-spot-8",
        "slotType": "portrait",
        "x": 0.8823167,
        "y": 0.1115013,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-9",
        "slotType": "portrait",
        "x": 0.0246457,
        "y": 0.309043,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-10",
        "slotType": "portrait",
        "x": 0.0246457,
        "y": 0.5065847,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-11",
        "slotType": "portrait",
        "x": 0.125077,
        "y": 0.309043,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-12",
        "slotType": "portrait",
        "x": 0.125077,
        "y": 0.5065847,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-13-panel-1",
        "slotType": "hero-panel",
        "x": 0.2255083,
        "y": 0.3156277,
        "width": 0.1829945,
        "height": 0.3687445,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-mix-group-13",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-mix-spot-13-panel-2",
        "slotType": "hero-panel",
        "x": 0.4085028,
        "y": 0.3156277,
        "width": 0.1829945,
        "height": 0.3687445,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-mix-group-13",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-mix-spot-13-panel-3",
        "slotType": "hero-panel",
        "x": 0.5914972,
        "y": 0.3156277,
        "width": 0.1829945,
        "height": 0.3687445,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-mix-group-13",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-mix-spot-14",
        "slotType": "portrait",
        "x": 0.7837338,
        "y": 0.309043,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-15",
        "slotType": "portrait",
        "x": 0.7837338,
        "y": 0.5065847,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-16",
        "slotType": "portrait",
        "x": 0.8841651,
        "y": 0.309043,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-17",
        "slotType": "portrait",
        "x": 0.8841651,
        "y": 0.5065847,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-18",
        "slotType": "portrait",
        "x": 0.0264941,
        "y": 0.7041264,
        "width": 0.12939,
        "height": 0.260755,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mix-spot-19",
        "slotType": "portrait",
        "x": 0.1651263,
        "y": 0.7041264,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-20",
        "slotType": "portrait",
        "x": 0.2655576,
        "y": 0.7041264,
        "width": 0.12939,
        "height": 0.260755,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mix-spot-21",
        "slotType": "portrait",
        "x": 0.4041898,
        "y": 0.7041264,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-22",
        "slotType": "portrait",
        "x": 0.5046211,
        "y": 0.7041264,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-23",
        "slotType": "portrait",
        "x": 0.6050524,
        "y": 0.7041264,
        "width": 0.12939,
        "height": 0.260755,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mix-spot-24",
        "slotType": "portrait",
        "x": 0.7436845,
        "y": 0.7041264,
        "width": 0.0911892,
        "height": 0.1843723,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-mix-spot-25",
        "slotType": "portrait",
        "x": 0.8441158,
        "y": 0.7041264,
        "width": 0.12939,
        "height": 0.260755,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-mix-group-13",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-mix-spot-13-panel-1",
          "wall-mix-spot-13-panel-2",
          "wall-mix-spot-13-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-cinema2",
    "slug": "wall-cinema2",
    "name": "Cinema XL Wall",
    "category": "hybrid",
    "description": "Fixed 35-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 2380,
    "wallHeightMm": 1184,
    "coverageLabel": "230 × 110 cm",
    "physicalPrintCount": 35,
    "logicalArtworkCount": 33,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 2499,
    "compareAtPrice": 2799,
    "slots": [
      {
        "id": "wall-cinema2-spot-1",
        "slotType": "portrait",
        "x": 0.0298319,
        "y": 0.1072635,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-2",
        "slotType": "portrait",
        "x": 0.1046218,
        "y": 0.0337838,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-3",
        "slotType": "portrait",
        "x": 0.2054622,
        "y": 0.1072635,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-4",
        "slotType": "portrait",
        "x": 0.2802521,
        "y": 0.0337838,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-5",
        "slotType": "portrait",
        "x": 0.3810924,
        "y": 0.1072635,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-6",
        "slotType": "portrait",
        "x": 0.4558824,
        "y": 0.0337838,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-7",
        "slotType": "portrait",
        "x": 0.5567227,
        "y": 0.1072635,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-8",
        "slotType": "portrait",
        "x": 0.6315126,
        "y": 0.0337838,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-9",
        "slotType": "portrait",
        "x": 0.7323529,
        "y": 0.1072635,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-10",
        "slotType": "portrait",
        "x": 0.8071429,
        "y": 0.0337838,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-11",
        "slotType": "portrait",
        "x": 0.9079832,
        "y": 0.1072635,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-12",
        "slotType": "portrait",
        "x": 0.0256303,
        "y": 0.3099662,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-13",
        "slotType": "portrait",
        "x": 0.0256303,
        "y": 0.5126689,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-14",
        "slotType": "portrait",
        "x": 0.1004202,
        "y": 0.3099662,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-15",
        "slotType": "portrait",
        "x": 0.1004202,
        "y": 0.5126689,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-16",
        "slotType": "portrait",
        "x": 0.1752101,
        "y": 0.3226351,
        "width": 0.1247899,
        "height": 0.3547297,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-cinema2-spot-17-panel-1",
        "slotType": "hero-panel",
        "x": 0.312605,
        "y": 0.3226351,
        "width": 0.1247899,
        "height": 0.3547297,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-cinema2-group-17",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-cinema2-spot-17-panel-2",
        "slotType": "hero-panel",
        "x": 0.437395,
        "y": 0.3226351,
        "width": 0.1247899,
        "height": 0.3547297,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-cinema2-group-17",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-cinema2-spot-17-panel-3",
        "slotType": "hero-panel",
        "x": 0.5621849,
        "y": 0.3226351,
        "width": 0.1247899,
        "height": 0.3547297,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-cinema2-group-17",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-cinema2-spot-18",
        "slotType": "portrait",
        "x": 0.6995798,
        "y": 0.3226351,
        "width": 0.1247899,
        "height": 0.3547297,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-cinema2-spot-19",
        "slotType": "portrait",
        "x": 0.8369748,
        "y": 0.3099662,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-20",
        "slotType": "portrait",
        "x": 0.8369748,
        "y": 0.5126689,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-21",
        "slotType": "portrait",
        "x": 0.9117647,
        "y": 0.3099662,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-22",
        "slotType": "portrait",
        "x": 0.9117647,
        "y": 0.5126689,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-23",
        "slotType": "portrait",
        "x": 0.0168067,
        "y": 0.7153716,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-24",
        "slotType": "portrait",
        "x": 0.1176471,
        "y": 0.7153716,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-25",
        "slotType": "portrait",
        "x": 0.192437,
        "y": 0.7153716,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-26",
        "slotType": "portrait",
        "x": 0.2932773,
        "y": 0.7153716,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-27",
        "slotType": "portrait",
        "x": 0.3680672,
        "y": 0.7153716,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-28",
        "slotType": "portrait",
        "x": 0.4689076,
        "y": 0.7153716,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-29",
        "slotType": "portrait",
        "x": 0.5436975,
        "y": 0.7153716,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-30",
        "slotType": "portrait",
        "x": 0.6445378,
        "y": 0.7153716,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-31",
        "slotType": "portrait",
        "x": 0.7193277,
        "y": 0.7153716,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema2-spot-32",
        "slotType": "portrait",
        "x": 0.8201681,
        "y": 0.7153716,
        "width": 0.0621849,
        "height": 0.1773649,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-cinema2-spot-33",
        "slotType": "portrait",
        "x": 0.894958,
        "y": 0.7153716,
        "width": 0.0882353,
        "height": 0.2508446,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-cinema2-group-17",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-cinema2-spot-17-panel-1",
          "wall-cinema2-spot-17-panel-2",
          "wall-cinema2-spot-17-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-collector",
    "slug": "wall-collector",
    "name": "Collector Wall",
    "category": "hybrid",
    "description": "Fixed 44-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 2364,
    "wallHeightMm": 1250,
    "coverageLabel": "228 × 117 cm",
    "physicalPrintCount": 44,
    "logicalArtworkCount": 42,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 2999,
    "compareAtPrice": 3299,
    "slots": [
      {
        "id": "wall-collector-spot-1",
        "slotType": "portrait",
        "x": 0.0169205,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-2",
        "slotType": "portrait",
        "x": 0.0922166,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-3",
        "slotType": "portrait",
        "x": 0.1675127,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-4",
        "slotType": "portrait",
        "x": 0.2428088,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-5",
        "slotType": "portrait",
        "x": 0.3181049,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-6",
        "slotType": "portrait",
        "x": 0.393401,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-7",
        "slotType": "portrait",
        "x": 0.4686971,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-8",
        "slotType": "portrait",
        "x": 0.5439932,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-9",
        "slotType": "portrait",
        "x": 0.6192893,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-10",
        "slotType": "portrait",
        "x": 0.6945854,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-11",
        "slotType": "portrait",
        "x": 0.7698816,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-12",
        "slotType": "portrait",
        "x": 0.8451777,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-13",
        "slotType": "portrait",
        "x": 0.9204738,
        "y": 0.032,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-14",
        "slotType": "portrait",
        "x": 0.0376481,
        "y": 0.2504,
        "width": 0.0888325,
        "height": 0.2376,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-collector-spot-15",
        "slotType": "portrait",
        "x": 0.0376481,
        "y": 0.512,
        "width": 0.0888325,
        "height": 0.2376,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-collector-spot-16",
        "slotType": "portrait",
        "x": 0.1391709,
        "y": 0.224,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-17",
        "slotType": "portrait",
        "x": 0.1391709,
        "y": 0.416,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-18",
        "slotType": "portrait",
        "x": 0.1391709,
        "y": 0.608,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-19",
        "slotType": "portrait",
        "x": 0.214467,
        "y": 0.2504,
        "width": 0.0888325,
        "height": 0.2376,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-collector-spot-20",
        "slotType": "portrait",
        "x": 0.214467,
        "y": 0.512,
        "width": 0.0888325,
        "height": 0.2376,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-collector-spot-21-panel-1",
        "slotType": "hero-panel",
        "x": 0.3159898,
        "y": 0.2624,
        "width": 0.177665,
        "height": 0.2376,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "splitGroupId": "wall-collector-group-21",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "1 × 2 centerpiece · panel 1"
      },
      {
        "id": "wall-collector-spot-21-panel-2",
        "slotType": "hero-panel",
        "x": 0.3159898,
        "y": 0.5,
        "width": 0.177665,
        "height": 0.2376,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "splitGroupId": "wall-collector-group-21",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "1 × 2 centerpiece · panel 2"
      },
      {
        "id": "wall-collector-spot-22-panel-1",
        "slotType": "hero-panel",
        "x": 0.5063452,
        "y": 0.2624,
        "width": 0.177665,
        "height": 0.2376,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "splitGroupId": "wall-collector-group-22",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "1 × 2 centerpiece · panel 1"
      },
      {
        "id": "wall-collector-spot-22-panel-2",
        "slotType": "hero-panel",
        "x": 0.5063452,
        "y": 0.5,
        "width": 0.177665,
        "height": 0.2376,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "splitGroupId": "wall-collector-group-22",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "1 × 2 centerpiece · panel 2"
      },
      {
        "id": "wall-collector-spot-23",
        "slotType": "portrait",
        "x": 0.6967005,
        "y": 0.2504,
        "width": 0.0888325,
        "height": 0.2376,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-collector-spot-24",
        "slotType": "portrait",
        "x": 0.6967005,
        "y": 0.512,
        "width": 0.0888325,
        "height": 0.2376,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-collector-spot-25",
        "slotType": "portrait",
        "x": 0.7982234,
        "y": 0.224,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-26",
        "slotType": "portrait",
        "x": 0.7982234,
        "y": 0.416,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-27",
        "slotType": "portrait",
        "x": 0.7982234,
        "y": 0.608,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-28",
        "slotType": "portrait",
        "x": 0.8735195,
        "y": 0.2504,
        "width": 0.0888325,
        "height": 0.2376,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-collector-spot-29",
        "slotType": "portrait",
        "x": 0.8735195,
        "y": 0.512,
        "width": 0.0888325,
        "height": 0.2376,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-collector-spot-30",
        "slotType": "portrait",
        "x": 0.0169205,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-31",
        "slotType": "portrait",
        "x": 0.0922166,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-32",
        "slotType": "portrait",
        "x": 0.1675127,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-33",
        "slotType": "portrait",
        "x": 0.2428088,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-34",
        "slotType": "portrait",
        "x": 0.3181049,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-35",
        "slotType": "portrait",
        "x": 0.393401,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-36",
        "slotType": "portrait",
        "x": 0.4686971,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-37",
        "slotType": "portrait",
        "x": 0.5439932,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-38",
        "slotType": "portrait",
        "x": 0.6192893,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-39",
        "slotType": "portrait",
        "x": 0.6945854,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-40",
        "slotType": "portrait",
        "x": 0.7698816,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-41",
        "slotType": "portrait",
        "x": 0.8451777,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-collector-spot-42",
        "slotType": "portrait",
        "x": 0.9204738,
        "y": 0.8,
        "width": 0.0626058,
        "height": 0.168,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-collector-group-21",
        "name": "1 × 2 Grid Split",
        "panelCount": 2,
        "orientation": "landscape",
        "physicalSize": "A3",
        "slotIds": [
          "wall-collector-spot-21-panel-1",
          "wall-collector-spot-21-panel-2"
        ]
      },
      {
        "splitGroupId": "wall-collector-group-22",
        "name": "1 × 2 Grid Split",
        "panelCount": 2,
        "orientation": "landscape",
        "physicalSize": "A3",
        "slotIds": [
          "wall-collector-spot-22-panel-1",
          "wall-collector-spot-22-panel-2"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-hero",
    "slug": "wall-hero",
    "name": "Hero Wall",
    "category": "hybrid",
    "description": "Fixed 20-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1450,
    "wallHeightMm": 1544,
    "coverageLabel": "137 × 146 cm",
    "physicalPrintCount": 20,
    "logicalArtworkCount": 17,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1599,
    "compareAtPrice": 1899,
    "slots": [
      {
        "id": "wall-hero-spot-1-panel-1",
        "slotType": "hero-panel",
        "x": 0.2917241,
        "y": 0.2247409,
        "width": 0.2082759,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-hero-group-1",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 1"
      },
      {
        "id": "wall-hero-spot-1-panel-2",
        "slotType": "hero-panel",
        "x": 0.5,
        "y": 0.2247409,
        "width": 0.2082759,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-hero-group-1",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 2"
      },
      {
        "id": "wall-hero-spot-1-panel-3",
        "slotType": "hero-panel",
        "x": 0.2917241,
        "y": 0.5,
        "width": 0.2082759,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-hero-group-1",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 3"
      },
      {
        "id": "wall-hero-spot-1-panel-4",
        "slotType": "hero-panel",
        "x": 0.5,
        "y": 0.5,
        "width": 0.2082759,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-hero-group-1",
        "panelIndex": 3,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 4"
      },
      {
        "id": "wall-hero-spot-2",
        "slotType": "portrait",
        "x": 0.3151724,
        "y": 0.0822539,
        "width": 0.102069,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-hero-spot-3",
        "slotType": "portrait",
        "x": 0.4275862,
        "y": 0.0259067,
        "width": 0.1448276,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-hero-spot-4",
        "slotType": "portrait",
        "x": 0.5827586,
        "y": 0.0822539,
        "width": 0.102069,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-hero-spot-5",
        "slotType": "portrait",
        "x": 0.14,
        "y": 0.2017487,
        "width": 0.1448276,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-hero-spot-6",
        "slotType": "portrait",
        "x": 0.14,
        "y": 0.4038212,
        "width": 0.1448276,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-hero-spot-7",
        "slotType": "portrait",
        "x": 0.14,
        "y": 0.6058938,
        "width": 0.1448276,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-hero-spot-8",
        "slotType": "portrait",
        "x": 0.7151724,
        "y": 0.2017487,
        "width": 0.1448276,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-hero-spot-9",
        "slotType": "portrait",
        "x": 0.7151724,
        "y": 0.4038212,
        "width": 0.1448276,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-hero-spot-10",
        "slotType": "portrait",
        "x": 0.7151724,
        "y": 0.6058938,
        "width": 0.1448276,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-hero-spot-11",
        "slotType": "portrait",
        "x": 0.0275862,
        "y": 0.3591321,
        "width": 0.102069,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-hero-spot-12",
        "slotType": "portrait",
        "x": 0.0275862,
        "y": 0.5048575,
        "width": 0.102069,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-hero-spot-13",
        "slotType": "portrait",
        "x": 0.8703448,
        "y": 0.3591321,
        "width": 0.102069,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-hero-spot-14",
        "slotType": "portrait",
        "x": 0.8703448,
        "y": 0.5048575,
        "width": 0.102069,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-hero-spot-15",
        "slotType": "portrait",
        "x": 0.3151724,
        "y": 0.7817358,
        "width": 0.102069,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-hero-spot-16",
        "slotType": "portrait",
        "x": 0.4275862,
        "y": 0.7817358,
        "width": 0.1448276,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-hero-spot-17",
        "slotType": "portrait",
        "x": 0.5827586,
        "y": 0.7817358,
        "width": 0.102069,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-hero-group-1",
        "name": "2 × 2 Grid Split",
        "panelCount": 4,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-hero-spot-1-panel-1",
          "wall-hero-spot-1-panel-2",
          "wall-hero-spot-1-panel-3",
          "wall-hero-spot-1-panel-4"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-showcase",
    "slug": "wall-showcase",
    "name": "Showcase Wall",
    "category": "hybrid",
    "description": "Fixed 20-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1747,
    "wallHeightMm": 1001,
    "coverageLabel": "167 × 92 cm",
    "physicalPrintCount": 20,
    "logicalArtworkCount": 15,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1599,
    "compareAtPrice": 1899,
    "slots": [
      {
        "id": "wall-showcase-spot-1-panel-1",
        "slotType": "hero-panel",
        "x": 0.2449914,
        "y": 0.0804196,
        "width": 0.1700057,
        "height": 0.4195804,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-showcase-group-1",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 2 centerpiece · panel 1"
      },
      {
        "id": "wall-showcase-spot-1-panel-2",
        "slotType": "hero-panel",
        "x": 0.4149971,
        "y": 0.0804196,
        "width": 0.1700057,
        "height": 0.4195804,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-showcase-group-1",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 2 centerpiece · panel 2"
      },
      {
        "id": "wall-showcase-spot-1-panel-3",
        "slotType": "hero-panel",
        "x": 0.5850029,
        "y": 0.0804196,
        "width": 0.1700057,
        "height": 0.4195804,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-showcase-group-1",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 2 centerpiece · panel 3"
      },
      {
        "id": "wall-showcase-spot-1-panel-4",
        "slotType": "hero-panel",
        "x": 0.2449914,
        "y": 0.5,
        "width": 0.1700057,
        "height": 0.4195804,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-showcase-group-1",
        "panelIndex": 3,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 2 centerpiece · panel 4"
      },
      {
        "id": "wall-showcase-spot-1-panel-5",
        "slotType": "hero-panel",
        "x": 0.4149971,
        "y": 0.5,
        "width": 0.1700057,
        "height": 0.4195804,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-showcase-group-1",
        "panelIndex": 4,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 2 centerpiece · panel 5"
      },
      {
        "id": "wall-showcase-spot-1-panel-6",
        "slotType": "hero-panel",
        "x": 0.5850029,
        "y": 0.5,
        "width": 0.1700057,
        "height": 0.4195804,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-showcase-group-1",
        "panelIndex": 5,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 2 centerpiece · panel 6"
      },
      {
        "id": "wall-showcase-spot-2",
        "slotType": "portrait",
        "x": 0.1161992,
        "y": 0.03996,
        "width": 0.1202061,
        "height": 0.2967033,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-showcase-spot-3",
        "slotType": "portrait",
        "x": 0.1161992,
        "y": 0.3516484,
        "width": 0.1202061,
        "height": 0.2967033,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-showcase-spot-4",
        "slotType": "portrait",
        "x": 0.1161992,
        "y": 0.6633367,
        "width": 0.1202061,
        "height": 0.2967033,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-showcase-spot-5",
        "slotType": "portrait",
        "x": 0.7635947,
        "y": 0.03996,
        "width": 0.1202061,
        "height": 0.2967033,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-showcase-spot-6",
        "slotType": "portrait",
        "x": 0.7635947,
        "y": 0.3516484,
        "width": 0.1202061,
        "height": 0.2967033,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-showcase-spot-7",
        "slotType": "portrait",
        "x": 0.7635947,
        "y": 0.6633367,
        "width": 0.1202061,
        "height": 0.2967033,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-showcase-spot-8",
        "slotType": "portrait",
        "x": 0.0228964,
        "y": 0.0579421,
        "width": 0.0847167,
        "height": 0.2097902,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-showcase-spot-9",
        "slotType": "portrait",
        "x": 0.0228964,
        "y": 0.2827173,
        "width": 0.0847167,
        "height": 0.2097902,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-showcase-spot-10",
        "slotType": "portrait",
        "x": 0.0228964,
        "y": 0.5074925,
        "width": 0.0847167,
        "height": 0.2097902,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-showcase-spot-11",
        "slotType": "portrait",
        "x": 0.0228964,
        "y": 0.7322677,
        "width": 0.0847167,
        "height": 0.2097902,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-showcase-spot-12",
        "slotType": "portrait",
        "x": 0.8923869,
        "y": 0.0579421,
        "width": 0.0847167,
        "height": 0.2097902,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-showcase-spot-13",
        "slotType": "portrait",
        "x": 0.8923869,
        "y": 0.2827173,
        "width": 0.0847167,
        "height": 0.2097902,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-showcase-spot-14",
        "slotType": "portrait",
        "x": 0.8923869,
        "y": 0.5074925,
        "width": 0.0847167,
        "height": 0.2097902,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-showcase-spot-15",
        "slotType": "portrait",
        "x": 0.8923869,
        "y": 0.7322677,
        "width": 0.0847167,
        "height": 0.2097902,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-showcase-group-1",
        "name": "3 × 2 Grid Split",
        "panelCount": 6,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-showcase-spot-1-panel-1",
          "wall-showcase-spot-1-panel-2",
          "wall-showcase-spot-1-panel-3",
          "wall-showcase-spot-1-panel-4",
          "wall-showcase-spot-1-panel-5",
          "wall-showcase-spot-1-panel-6"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-trio",
    "slug": "wall-trio",
    "name": "Trio XL Wall",
    "category": "hybrid",
    "description": "Fixed 40-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 2392,
    "wallHeightMm": 1544,
    "coverageLabel": "231 × 146 cm",
    "physicalPrintCount": 40,
    "logicalArtworkCount": 31,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 2799,
    "compareAtPrice": 3099,
    "slots": [
      {
        "id": "wall-trio-spot-1-panel-1",
        "slotType": "hero-panel",
        "x": 0.1086957,
        "y": 0.2247409,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-1",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 1"
      },
      {
        "id": "wall-trio-spot-1-panel-2",
        "slotType": "hero-panel",
        "x": 0.2349498,
        "y": 0.2247409,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-1",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 2"
      },
      {
        "id": "wall-trio-spot-1-panel-3",
        "slotType": "hero-panel",
        "x": 0.1086957,
        "y": 0.5,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-1",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 3"
      },
      {
        "id": "wall-trio-spot-1-panel-4",
        "slotType": "hero-panel",
        "x": 0.2349498,
        "y": 0.5,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-1",
        "panelIndex": 3,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 4"
      },
      {
        "id": "wall-trio-spot-2-panel-1",
        "slotType": "hero-panel",
        "x": 0.3737458,
        "y": 0.2247409,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-2",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 1"
      },
      {
        "id": "wall-trio-spot-2-panel-2",
        "slotType": "hero-panel",
        "x": 0.5,
        "y": 0.2247409,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-2",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 2"
      },
      {
        "id": "wall-trio-spot-2-panel-3",
        "slotType": "hero-panel",
        "x": 0.3737458,
        "y": 0.5,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-2",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 3"
      },
      {
        "id": "wall-trio-spot-2-panel-4",
        "slotType": "hero-panel",
        "x": 0.5,
        "y": 0.5,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-2",
        "panelIndex": 3,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 4"
      },
      {
        "id": "wall-trio-spot-3-panel-1",
        "slotType": "hero-panel",
        "x": 0.638796,
        "y": 0.2247409,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-3",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 1"
      },
      {
        "id": "wall-trio-spot-3-panel-2",
        "slotType": "hero-panel",
        "x": 0.7650502,
        "y": 0.2247409,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-3",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 2"
      },
      {
        "id": "wall-trio-spot-3-panel-3",
        "slotType": "hero-panel",
        "x": 0.638796,
        "y": 0.5,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-3",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 3"
      },
      {
        "id": "wall-trio-spot-3-panel-4",
        "slotType": "hero-panel",
        "x": 0.7650502,
        "y": 0.5,
        "width": 0.1262542,
        "height": 0.2752591,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-trio-group-3",
        "panelIndex": 3,
        "required": true,
        "allowCustomUpload": true,
        "label": "2 × 2 centerpiece · panel 4"
      },
      {
        "id": "wall-trio-spot-4",
        "slotType": "portrait",
        "x": 0.0296823,
        "y": 0.0822539,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-5",
        "slotType": "portrait",
        "x": 0.1229097,
        "y": 0.0822539,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-6",
        "slotType": "portrait",
        "x": 0.1910535,
        "y": 0.0259067,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-7",
        "slotType": "portrait",
        "x": 0.2851171,
        "y": 0.0822539,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-8",
        "slotType": "portrait",
        "x": 0.3879599,
        "y": 0.0822539,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-9",
        "slotType": "portrait",
        "x": 0.4561037,
        "y": 0.0259067,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-10",
        "slotType": "portrait",
        "x": 0.5501672,
        "y": 0.0822539,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-11",
        "slotType": "portrait",
        "x": 0.65301,
        "y": 0.0822539,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-12",
        "slotType": "portrait",
        "x": 0.7211538,
        "y": 0.0259067,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-13",
        "slotType": "portrait",
        "x": 0.8152174,
        "y": 0.0822539,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-14",
        "slotType": "portrait",
        "x": 0.9084448,
        "y": 0.0822539,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-15",
        "slotType": "portrait",
        "x": 0.0167224,
        "y": 0.2279793,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-16",
        "slotType": "portrait",
        "x": 0.0296823,
        "y": 0.4319948,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-17",
        "slotType": "portrait",
        "x": 0.0167224,
        "y": 0.5796632,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-18",
        "slotType": "portrait",
        "x": 0.8954849,
        "y": 0.2279793,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-19",
        "slotType": "portrait",
        "x": 0.9084448,
        "y": 0.4319948,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-20",
        "slotType": "portrait",
        "x": 0.8954849,
        "y": 0.5796632,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-21",
        "slotType": "portrait",
        "x": 0.0296823,
        "y": 0.7817358,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-22",
        "slotType": "portrait",
        "x": 0.1229097,
        "y": 0.7817358,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-23",
        "slotType": "portrait",
        "x": 0.1910535,
        "y": 0.7817358,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-24",
        "slotType": "portrait",
        "x": 0.2851171,
        "y": 0.7817358,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-25",
        "slotType": "portrait",
        "x": 0.3879599,
        "y": 0.7817358,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-26",
        "slotType": "portrait",
        "x": 0.4561037,
        "y": 0.7817358,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-27",
        "slotType": "portrait",
        "x": 0.5501672,
        "y": 0.7817358,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-28",
        "slotType": "portrait",
        "x": 0.65301,
        "y": 0.7817358,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-29",
        "slotType": "portrait",
        "x": 0.7211538,
        "y": 0.7817358,
        "width": 0.0877926,
        "height": 0.1923575,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-trio-spot-30",
        "slotType": "portrait",
        "x": 0.8152174,
        "y": 0.7817358,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-trio-spot-31",
        "slotType": "portrait",
        "x": 0.9084448,
        "y": 0.7817358,
        "width": 0.0618729,
        "height": 0.1360104,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-trio-group-1",
        "name": "2 × 2 Grid Split",
        "panelCount": 4,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-trio-spot-1-panel-1",
          "wall-trio-spot-1-panel-2",
          "wall-trio-spot-1-panel-3",
          "wall-trio-spot-1-panel-4"
        ]
      },
      {
        "splitGroupId": "wall-trio-group-2",
        "name": "2 × 2 Grid Split",
        "panelCount": 4,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-trio-spot-2-panel-1",
          "wall-trio-spot-2-panel-2",
          "wall-trio-spot-2-panel-3",
          "wall-trio-spot-2-panel-4"
        ]
      },
      {
        "splitGroupId": "wall-trio-group-3",
        "name": "2 × 2 Grid Split",
        "panelCount": 4,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-trio-spot-3-panel-1",
          "wall-trio-spot-3-panel-2",
          "wall-trio-spot-3-panel-3",
          "wall-trio-spot-3-panel-4"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-duo",
    "slug": "wall-duo",
    "name": "Duo Wall",
    "category": "hybrid",
    "description": "Fixed 20-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1385,
    "wallHeightMm": 1313,
    "coverageLabel": "130 × 123 cm",
    "physicalPrintCount": 20,
    "logicalArtworkCount": 18,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1599,
    "compareAtPrice": 1899,
    "slots": [
      {
        "id": "wall-duo-spot-1",
        "slotType": "portrait",
        "x": 0.1075812,
        "y": 0.0967251,
        "width": 0.1068592,
        "height": 0.1599391,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-duo-spot-2",
        "slotType": "portrait",
        "x": 0.2252708,
        "y": 0.0304646,
        "width": 0.1516245,
        "height": 0.2261995,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-duo-spot-3",
        "slotType": "portrait",
        "x": 0.3877256,
        "y": 0.0967251,
        "width": 0.1068592,
        "height": 0.1599391,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-duo-spot-4",
        "slotType": "portrait",
        "x": 0.5054152,
        "y": 0.0967251,
        "width": 0.1068592,
        "height": 0.1599391,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-duo-spot-5",
        "slotType": "portrait",
        "x": 0.6231047,
        "y": 0.0304646,
        "width": 0.1516245,
        "height": 0.2261995,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-duo-spot-6",
        "slotType": "portrait",
        "x": 0.7855596,
        "y": 0.0967251,
        "width": 0.1068592,
        "height": 0.1599391,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-duo-spot-7",
        "slotType": "portrait",
        "x": 0.0288809,
        "y": 0.2680883,
        "width": 0.1516245,
        "height": 0.2261995,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-duo-spot-8",
        "slotType": "portrait",
        "x": 0.0288809,
        "y": 0.5057121,
        "width": 0.1516245,
        "height": 0.2261995,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-duo-spot-9-panel-1",
        "slotType": "hero-panel",
        "x": 0.1913357,
        "y": 0.2738005,
        "width": 0.3032491,
        "height": 0.2261995,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "splitGroupId": "wall-duo-group-9",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "1 × 2 centerpiece · panel 1"
      },
      {
        "id": "wall-duo-spot-9-panel-2",
        "slotType": "hero-panel",
        "x": 0.1913357,
        "y": 0.5,
        "width": 0.3032491,
        "height": 0.2261995,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "splitGroupId": "wall-duo-group-9",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "1 × 2 centerpiece · panel 2"
      },
      {
        "id": "wall-duo-spot-10-panel-1",
        "slotType": "hero-panel",
        "x": 0.5054152,
        "y": 0.2738005,
        "width": 0.3032491,
        "height": 0.2261995,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "splitGroupId": "wall-duo-group-10",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "1 × 2 centerpiece · panel 1"
      },
      {
        "id": "wall-duo-spot-10-panel-2",
        "slotType": "hero-panel",
        "x": 0.5054152,
        "y": 0.5,
        "width": 0.3032491,
        "height": 0.2261995,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "splitGroupId": "wall-duo-group-10",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "1 × 2 centerpiece · panel 2"
      },
      {
        "id": "wall-duo-spot-11",
        "slotType": "portrait",
        "x": 0.8194946,
        "y": 0.2680883,
        "width": 0.1516245,
        "height": 0.2261995,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-duo-spot-12",
        "slotType": "portrait",
        "x": 0.8194946,
        "y": 0.5057121,
        "width": 0.1516245,
        "height": 0.2261995,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-duo-spot-13",
        "slotType": "portrait",
        "x": 0.1075812,
        "y": 0.7433359,
        "width": 0.1068592,
        "height": 0.1599391,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-duo-spot-14",
        "slotType": "portrait",
        "x": 0.2252708,
        "y": 0.7433359,
        "width": 0.1516245,
        "height": 0.2261995,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-duo-spot-15",
        "slotType": "portrait",
        "x": 0.3877256,
        "y": 0.7433359,
        "width": 0.1068592,
        "height": 0.1599391,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-duo-spot-16",
        "slotType": "portrait",
        "x": 0.5054152,
        "y": 0.7433359,
        "width": 0.1068592,
        "height": 0.1599391,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-duo-spot-17",
        "slotType": "portrait",
        "x": 0.6231047,
        "y": 0.7433359,
        "width": 0.1516245,
        "height": 0.2261995,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-duo-spot-18",
        "slotType": "portrait",
        "x": 0.7855596,
        "y": 0.7433359,
        "width": 0.1068592,
        "height": 0.1599391,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-duo-group-9",
        "name": "1 × 2 Grid Split",
        "panelCount": 2,
        "orientation": "landscape",
        "physicalSize": "A3",
        "slotIds": [
          "wall-duo-spot-9-panel-1",
          "wall-duo-spot-9-panel-2"
        ]
      },
      {
        "splitGroupId": "wall-duo-group-10",
        "name": "1 × 2 Grid Split",
        "panelCount": 2,
        "orientation": "landscape",
        "physicalSize": "A3",
        "slotIds": [
          "wall-duo-spot-10-panel-1",
          "wall-duo-spot-10-panel-2"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-heart",
    "slug": "wall-heart",
    "name": "Heart Wall",
    "category": "gallery",
    "description": "Fixed 15-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1670,
    "wallHeightMm": 1238,
    "coverageLabel": "159 × 116 cm",
    "physicalPrintCount": 15,
    "logicalArtworkCount": 15,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1299,
    "compareAtPrice": 1599,
    "slots": [
      {
        "id": "wall-heart-spot-1",
        "slotType": "landscape",
        "x": 0.0976048,
        "y": 0.0323102,
        "width": 0.1778443,
        "height": 0.1696284,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-heart-spot-2",
        "slotType": "landscape",
        "x": 0.0239521,
        "y": 0.2261712,
        "width": 0.251497,
        "height": 0.2399031,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-heart-spot-3",
        "slotType": "landscape",
        "x": 0.0976048,
        "y": 0.4903069,
        "width": 0.1778443,
        "height": 0.1696284,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-heart-spot-4",
        "slotType": "portrait",
        "x": 0.2934132,
        "y": 0.1050081,
        "width": 0.1257485,
        "height": 0.2399031,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-heart-spot-5",
        "slotType": "portrait",
        "x": 0.2934132,
        "y": 0.3691438,
        "width": 0.1257485,
        "height": 0.2399031,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-heart-spot-6",
        "slotType": "portrait",
        "x": 0.2934132,
        "y": 0.6332795,
        "width": 0.1257485,
        "height": 0.2399031,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-heart-spot-7",
        "slotType": "portrait",
        "x": 0.4371257,
        "y": 0.1995153,
        "width": 0.1257485,
        "height": 0.2399031,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-heart-spot-8",
        "slotType": "portrait",
        "x": 0.4371257,
        "y": 0.4636511,
        "width": 0.1257485,
        "height": 0.2399031,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-heart-spot-9",
        "slotType": "portrait",
        "x": 0.4371257,
        "y": 0.7277868,
        "width": 0.1257485,
        "height": 0.2399031,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-heart-spot-10",
        "slotType": "portrait",
        "x": 0.5808383,
        "y": 0.1050081,
        "width": 0.1257485,
        "height": 0.2399031,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-heart-spot-11",
        "slotType": "portrait",
        "x": 0.5808383,
        "y": 0.3691438,
        "width": 0.1257485,
        "height": 0.2399031,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-heart-spot-12",
        "slotType": "portrait",
        "x": 0.5808383,
        "y": 0.6332795,
        "width": 0.1257485,
        "height": 0.2399031,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-heart-spot-13",
        "slotType": "landscape",
        "x": 0.7245509,
        "y": 0.0323102,
        "width": 0.1778443,
        "height": 0.1696284,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-heart-spot-14",
        "slotType": "landscape",
        "x": 0.7245509,
        "y": 0.2261712,
        "width": 0.251497,
        "height": 0.2399031,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-heart-spot-15",
        "slotType": "landscape",
        "x": 0.7245509,
        "y": 0.4903069,
        "width": 0.1778443,
        "height": 0.1696284,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      }
    ],
    "splitGroups": [],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-panorama",
    "slug": "wall-panorama",
    "name": "Panorama Wall",
    "category": "gallery",
    "description": "Fixed 17-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 2554,
    "wallHeightMm": 857,
    "coverageLabel": "247 × 78 cm",
    "physicalPrintCount": 17,
    "logicalArtworkCount": 17,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1399,
    "compareAtPrice": 1699,
    "slots": [
      {
        "id": "wall-panorama-spot-1",
        "slotType": "portrait",
        "x": 0.0156617,
        "y": 0.3768961,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-panorama-spot-2",
        "slotType": "portrait",
        "x": 0.0853563,
        "y": 0.3267211,
        "width": 0.082224,
        "height": 0.3465578,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-panorama-spot-3",
        "slotType": "portrait",
        "x": 0.1793265,
        "y": 0.2543757,
        "width": 0.1162882,
        "height": 0.4900817,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-panorama-spot-4",
        "slotType": "landscape",
        "x": 0.307361,
        "y": 0.3768961,
        "width": 0.1162882,
        "height": 0.2450408,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-panorama-spot-5",
        "slotType": "portrait",
        "x": 0.4353955,
        "y": 0.218203,
        "width": 0.1292091,
        "height": 0.5635939,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      },
      {
        "id": "wall-panorama-spot-6",
        "slotType": "landscape",
        "x": 0.5763508,
        "y": 0.3768961,
        "width": 0.1162882,
        "height": 0.2450408,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-panorama-spot-7",
        "slotType": "portrait",
        "x": 0.7043853,
        "y": 0.2543757,
        "width": 0.1162882,
        "height": 0.4900817,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-panorama-spot-8",
        "slotType": "portrait",
        "x": 0.8324197,
        "y": 0.3267211,
        "width": 0.082224,
        "height": 0.3465578,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-panorama-spot-9",
        "slotType": "portrait",
        "x": 0.92639,
        "y": 0.3768961,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-panorama-spot-10",
        "slotType": "portrait",
        "x": 0.0974941,
        "y": 0.0466744,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-panorama-spot-11",
        "slotType": "portrait",
        "x": 0.0974941,
        "y": 0.7082847,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-panorama-spot-12",
        "slotType": "portrait",
        "x": 0.3367267,
        "y": 0.0968495,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-panorama-spot-13",
        "slotType": "portrait",
        "x": 0.3367267,
        "y": 0.6569428,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-panorama-spot-14",
        "slotType": "portrait",
        "x": 0.605325,
        "y": 0.0968495,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-panorama-spot-15",
        "slotType": "portrait",
        "x": 0.605325,
        "y": 0.6569428,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-panorama-spot-16",
        "slotType": "portrait",
        "x": 0.8445576,
        "y": 0.0466744,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-panorama-spot-17",
        "slotType": "portrait",
        "x": 0.8445576,
        "y": 0.7082847,
        "width": 0.0579483,
        "height": 0.2450408,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-cinema",
    "slug": "wall-cinema",
    "name": "Cinema Wall",
    "category": "hybrid",
    "description": "Fixed 17-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 2197,
    "wallHeightMm": 1042,
    "coverageLabel": "212 × 96 cm",
    "physicalPrintCount": 17,
    "logicalArtworkCount": 15,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1399,
    "compareAtPrice": 1699,
    "slots": [
      {
        "id": "wall-cinema-spot-1-panel-1",
        "slotType": "hero-panel",
        "x": 0.2730997,
        "y": 0.2677543,
        "width": 0.1502048,
        "height": 0.4635317,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-cinema-group-1",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-cinema-spot-1-panel-2",
        "slotType": "hero-panel",
        "x": 0.4233045,
        "y": 0.2677543,
        "width": 0.1502048,
        "height": 0.4635317,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-cinema-group-1",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-cinema-spot-1-panel-3",
        "slotType": "hero-panel",
        "x": 0.5735093,
        "y": 0.2677543,
        "width": 0.1502048,
        "height": 0.4635317,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-cinema-group-1",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-cinema-spot-2",
        "slotType": "landscape",
        "x": 0.2730997,
        "y": 0.0383877,
        "width": 0.1351843,
        "height": 0.2015355,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-cinema-spot-3",
        "slotType": "landscape",
        "x": 0.421939,
        "y": 0.0383877,
        "width": 0.1351843,
        "height": 0.2015355,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-cinema-spot-4",
        "slotType": "landscape",
        "x": 0.5707783,
        "y": 0.0383877,
        "width": 0.1351843,
        "height": 0.2015355,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-cinema-spot-5",
        "slotType": "landscape",
        "x": 0.2730997,
        "y": 0.7600768,
        "width": 0.1351843,
        "height": 0.2015355,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-cinema-spot-6",
        "slotType": "landscape",
        "x": 0.421939,
        "y": 0.7600768,
        "width": 0.1351843,
        "height": 0.2015355,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-cinema-spot-7",
        "slotType": "landscape",
        "x": 0.5707783,
        "y": 0.7600768,
        "width": 0.1351843,
        "height": 0.2015355,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-cinema-spot-8",
        "slotType": "portrait",
        "x": 0.1638598,
        "y": 0.0441459,
        "width": 0.0955849,
        "height": 0.2850288,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema-spot-9",
        "slotType": "portrait",
        "x": 0.1638598,
        "y": 0.3579655,
        "width": 0.0955849,
        "height": 0.2850288,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema-spot-10",
        "slotType": "portrait",
        "x": 0.1638598,
        "y": 0.671785,
        "width": 0.0955849,
        "height": 0.2850288,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema-spot-11",
        "slotType": "portrait",
        "x": 0.7373691,
        "y": 0.0441459,
        "width": 0.0955849,
        "height": 0.2850288,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema-spot-12",
        "slotType": "portrait",
        "x": 0.7373691,
        "y": 0.3579655,
        "width": 0.0955849,
        "height": 0.2850288,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema-spot-13",
        "slotType": "portrait",
        "x": 0.7373691,
        "y": 0.671785,
        "width": 0.0955849,
        "height": 0.2850288,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-cinema-spot-14",
        "slotType": "portrait",
        "x": 0.0182066,
        "y": 0.2984645,
        "width": 0.1351843,
        "height": 0.403071,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-cinema-spot-15",
        "slotType": "portrait",
        "x": 0.846609,
        "y": 0.2984645,
        "width": 0.1351843,
        "height": 0.403071,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-cinema-group-1",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "13x19",
        "slotIds": [
          "wall-cinema-spot-1-panel-1",
          "wall-cinema-spot-1-panel-2",
          "wall-cinema-spot-1-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-grand",
    "slug": "wall-grand",
    "name": "Grand Wall",
    "category": "hybrid",
    "description": "Fixed 29-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 2560,
    "wallHeightMm": 1217,
    "coverageLabel": "248 × 114 cm",
    "physicalPrintCount": 29,
    "logicalArtworkCount": 27,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 2099,
    "compareAtPrice": 2399,
    "slots": [
      {
        "id": "wall-grand-spot-1",
        "slotType": "portrait",
        "x": 0.015625,
        "y": 0.1183237,
        "width": 0.0578125,
        "height": 0.1725555,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-grand-spot-2",
        "slotType": "portrait",
        "x": 0.015625,
        "y": 0.31553,
        "width": 0.0578125,
        "height": 0.1725555,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-grand-spot-3",
        "slotType": "portrait",
        "x": 0.015625,
        "y": 0.5127362,
        "width": 0.0578125,
        "height": 0.1725555,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-grand-spot-4",
        "slotType": "portrait",
        "x": 0.015625,
        "y": 0.7099425,
        "width": 0.0578125,
        "height": 0.1725555,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-grand-spot-5",
        "slotType": "portrait",
        "x": 0.0851563,
        "y": 0.1101068,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-6",
        "slotType": "portrait",
        "x": 0.0851563,
        "y": 0.3788003,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-7",
        "slotType": "portrait",
        "x": 0.0851563,
        "y": 0.6474938,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-8",
        "slotType": "portrait",
        "x": 0.1789062,
        "y": 0.1429745,
        "width": 0.1160156,
        "height": 0.3451109,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-grand-spot-9",
        "slotType": "portrait",
        "x": 0.1789062,
        "y": 0.5127362,
        "width": 0.1160156,
        "height": 0.3451109,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-grand-spot-10-panel-1",
        "slotType": "hero-panel",
        "x": 0.3066406,
        "y": 0.3015612,
        "width": 0.1289062,
        "height": 0.3968776,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-grand-group-10",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-grand-spot-10-panel-2",
        "slotType": "hero-panel",
        "x": 0.4355469,
        "y": 0.3015612,
        "width": 0.1289062,
        "height": 0.3968776,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-grand-group-10",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-grand-spot-10-panel-3",
        "slotType": "hero-panel",
        "x": 0.5644531,
        "y": 0.3015612,
        "width": 0.1289062,
        "height": 0.3968776,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-grand-group-10",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-grand-spot-11",
        "slotType": "portrait",
        "x": 0.3066406,
        "y": 0.0328677,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-12",
        "slotType": "portrait",
        "x": 0.4003906,
        "y": 0.0328677,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-13",
        "slotType": "portrait",
        "x": 0.4941406,
        "y": 0.0328677,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-14",
        "slotType": "portrait",
        "x": 0.5878906,
        "y": 0.0328677,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-15",
        "slotType": "portrait",
        "x": 0.3066406,
        "y": 0.7230896,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-16",
        "slotType": "portrait",
        "x": 0.4003906,
        "y": 0.7230896,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-17",
        "slotType": "portrait",
        "x": 0.4941406,
        "y": 0.7230896,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-18",
        "slotType": "portrait",
        "x": 0.5878906,
        "y": 0.7230896,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-19",
        "slotType": "portrait",
        "x": 0.7050781,
        "y": 0.1429745,
        "width": 0.1160156,
        "height": 0.3451109,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-grand-spot-20",
        "slotType": "portrait",
        "x": 0.7050781,
        "y": 0.5127362,
        "width": 0.1160156,
        "height": 0.3451109,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-grand-spot-21",
        "slotType": "portrait",
        "x": 0.8328125,
        "y": 0.1101068,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-22",
        "slotType": "portrait",
        "x": 0.8328125,
        "y": 0.3788003,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-23",
        "slotType": "portrait",
        "x": 0.8328125,
        "y": 0.6474938,
        "width": 0.0820312,
        "height": 0.2440427,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-grand-spot-24",
        "slotType": "portrait",
        "x": 0.9265625,
        "y": 0.1183237,
        "width": 0.0578125,
        "height": 0.1725555,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-grand-spot-25",
        "slotType": "portrait",
        "x": 0.9265625,
        "y": 0.31553,
        "width": 0.0578125,
        "height": 0.1725555,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-grand-spot-26",
        "slotType": "portrait",
        "x": 0.9265625,
        "y": 0.5127362,
        "width": 0.0578125,
        "height": 0.1725555,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-grand-spot-27",
        "slotType": "portrait",
        "x": 0.9265625,
        "y": 0.7099425,
        "width": 0.0578125,
        "height": 0.1725555,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-grand-group-10",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "13x19",
        "slotIds": [
          "wall-grand-spot-10-panel-1",
          "wall-grand-spot-10-panel-2",
          "wall-grand-spot-10-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-museum",
    "slug": "wall-museum",
    "name": "Museum Wall",
    "category": "hybrid",
    "description": "Fixed 19-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 2684,
    "wallHeightMm": 1588,
    "coverageLabel": "260 × 151 cm",
    "physicalPrintCount": 19,
    "logicalArtworkCount": 17,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1499,
    "compareAtPrice": 1799,
    "slots": [
      {
        "id": "wall-museum-spot-1-panel-1",
        "slotType": "hero-panel",
        "x": 0.3155738,
        "y": 0.3482368,
        "width": 0.1229508,
        "height": 0.3041562,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-museum-group-1",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-museum-spot-1-panel-2",
        "slotType": "hero-panel",
        "x": 0.4385246,
        "y": 0.3482368,
        "width": 0.1229508,
        "height": 0.3041562,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-museum-group-1",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-museum-spot-1-panel-3",
        "slotType": "hero-panel",
        "x": 0.5614754,
        "y": 0.3482368,
        "width": 0.1229508,
        "height": 0.3041562,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-museum-group-1",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-museum-spot-2",
        "slotType": "portrait",
        "x": 0.3043964,
        "y": 0.0251889,
        "width": 0.1229508,
        "height": 0.3041562,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      },
      {
        "id": "wall-museum-spot-3",
        "slotType": "portrait",
        "x": 0.4385246,
        "y": 0.0251889,
        "width": 0.1229508,
        "height": 0.3041562,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      },
      {
        "id": "wall-museum-spot-4",
        "slotType": "portrait",
        "x": 0.5726528,
        "y": 0.0251889,
        "width": 0.1229508,
        "height": 0.3041562,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      },
      {
        "id": "wall-museum-spot-5",
        "slotType": "portrait",
        "x": 0.3043964,
        "y": 0.6706549,
        "width": 0.1229508,
        "height": 0.3041562,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      },
      {
        "id": "wall-museum-spot-6",
        "slotType": "portrait",
        "x": 0.4385246,
        "y": 0.6706549,
        "width": 0.1229508,
        "height": 0.3041562,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      },
      {
        "id": "wall-museum-spot-7",
        "slotType": "portrait",
        "x": 0.5726528,
        "y": 0.6706549,
        "width": 0.1229508,
        "height": 0.3041562,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "13x19 portrait"
      },
      {
        "id": "wall-museum-spot-8",
        "slotType": "portrait",
        "x": 0.1825633,
        "y": 0.2260705,
        "width": 0.1106557,
        "height": 0.2644836,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-museum-spot-9",
        "slotType": "portrait",
        "x": 0.1825633,
        "y": 0.5094458,
        "width": 0.1106557,
        "height": 0.2644836,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-museum-spot-10",
        "slotType": "landscape",
        "x": 0.0149031,
        "y": 0.2008816,
        "width": 0.1564829,
        "height": 0.1870277,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-museum-spot-11",
        "slotType": "landscape",
        "x": 0.0149031,
        "y": 0.406801,
        "width": 0.1564829,
        "height": 0.1870277,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-museum-spot-12",
        "slotType": "landscape",
        "x": 0.0149031,
        "y": 0.6127204,
        "width": 0.1564829,
        "height": 0.1870277,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-museum-spot-13",
        "slotType": "portrait",
        "x": 0.7067809,
        "y": 0.2260705,
        "width": 0.1106557,
        "height": 0.2644836,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-museum-spot-14",
        "slotType": "portrait",
        "x": 0.7067809,
        "y": 0.5094458,
        "width": 0.1106557,
        "height": 0.2644836,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-museum-spot-15",
        "slotType": "landscape",
        "x": 0.828614,
        "y": 0.2008816,
        "width": 0.1564829,
        "height": 0.1870277,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-museum-spot-16",
        "slotType": "landscape",
        "x": 0.828614,
        "y": 0.406801,
        "width": 0.1564829,
        "height": 0.1870277,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      },
      {
        "id": "wall-museum-spot-17",
        "slotType": "landscape",
        "x": 0.828614,
        "y": 0.6127204,
        "width": 0.1564829,
        "height": 0.1870277,
        "size": "A3",
        "physicalWidthMm": 420,
        "physicalHeightMm": 297,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 landscape"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-museum-group-1",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "13x19",
        "slotIds": [
          "wall-museum-spot-1-panel-1",
          "wall-museum-spot-1-panel-2",
          "wall-museum-spot-1-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-statement",
    "slug": "wall-statement",
    "name": "Statement Wall",
    "category": "hybrid",
    "description": "Fixed 38-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 2650,
    "wallHeightMm": 1667,
    "coverageLabel": "257 × 159 cm",
    "physicalPrintCount": 38,
    "logicalArtworkCount": 34,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 2699,
    "compareAtPrice": 2999,
    "slots": [
      {
        "id": "wall-statement-spot-1-panel-1",
        "slotType": "hero-panel",
        "x": 0.3301887,
        "y": 0.220156,
        "width": 0.1245283,
        "height": 0.2897421,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-statement-group-1",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-statement-spot-1-panel-2",
        "slotType": "hero-panel",
        "x": 0.454717,
        "y": 0.220156,
        "width": 0.1245283,
        "height": 0.2897421,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-statement-group-1",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-statement-spot-1-panel-3",
        "slotType": "hero-panel",
        "x": 0.5792453,
        "y": 0.220156,
        "width": 0.1245283,
        "height": 0.2897421,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-statement-group-1",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-statement-spot-2-panel-1",
        "slotType": "hero-panel",
        "x": 0.3490566,
        "y": 0.5278944,
        "width": 0.1120755,
        "height": 0.2519496,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-statement-group-2",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-statement-spot-2-panel-2",
        "slotType": "hero-panel",
        "x": 0.4611321,
        "y": 0.5278944,
        "width": 0.1120755,
        "height": 0.2519496,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-statement-group-2",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-statement-spot-2-panel-3",
        "slotType": "hero-panel",
        "x": 0.5732075,
        "y": 0.5278944,
        "width": 0.1120755,
        "height": 0.2519496,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "splitGroupId": "wall-statement-group-2",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-statement-spot-3",
        "slotType": "portrait",
        "x": 0.3301887,
        "y": 0.0239952,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-4",
        "slotType": "portrait",
        "x": 0.4207547,
        "y": 0.0239952,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-5",
        "slotType": "portrait",
        "x": 0.5113208,
        "y": 0.0239952,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-6",
        "slotType": "portrait",
        "x": 0.6018868,
        "y": 0.0239952,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-7",
        "slotType": "portrait",
        "x": 0.3301887,
        "y": 0.7978404,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-8",
        "slotType": "portrait",
        "x": 0.4207547,
        "y": 0.7978404,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-9",
        "slotType": "portrait",
        "x": 0.5113208,
        "y": 0.7978404,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-10",
        "slotType": "portrait",
        "x": 0.6018868,
        "y": 0.7978404,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-11",
        "slotType": "portrait",
        "x": 0.0150943,
        "y": 0.1679664,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-statement-spot-12",
        "slotType": "portrait",
        "x": 0.0150943,
        "y": 0.3119376,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-statement-spot-13",
        "slotType": "portrait",
        "x": 0.0150943,
        "y": 0.4559088,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-statement-spot-14",
        "slotType": "portrait",
        "x": 0.0150943,
        "y": 0.59988,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-statement-spot-15",
        "slotType": "portrait",
        "x": 0.0150943,
        "y": 0.7438512,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-statement-spot-16",
        "slotType": "portrait",
        "x": 0.0822642,
        "y": 0.1355729,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-17",
        "slotType": "portrait",
        "x": 0.0822642,
        "y": 0.3317337,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-18",
        "slotType": "portrait",
        "x": 0.0822642,
        "y": 0.5278944,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-19",
        "slotType": "portrait",
        "x": 0.0822642,
        "y": 0.7240552,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-20",
        "slotType": "portrait",
        "x": 0.1728302,
        "y": 0.1229754,
        "width": 0.1120755,
        "height": 0.2519496,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-statement-spot-21",
        "slotType": "portrait",
        "x": 0.1728302,
        "y": 0.3929214,
        "width": 0.1120755,
        "height": 0.2519496,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-statement-spot-22",
        "slotType": "portrait",
        "x": 0.1728302,
        "y": 0.6628674,
        "width": 0.1120755,
        "height": 0.2519496,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-statement-spot-23",
        "slotType": "portrait",
        "x": 0.7150943,
        "y": 0.1229754,
        "width": 0.1120755,
        "height": 0.2519496,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-statement-spot-24",
        "slotType": "portrait",
        "x": 0.7150943,
        "y": 0.3929214,
        "width": 0.1120755,
        "height": 0.2519496,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-statement-spot-25",
        "slotType": "portrait",
        "x": 0.7150943,
        "y": 0.6628674,
        "width": 0.1120755,
        "height": 0.2519496,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-statement-spot-26",
        "slotType": "portrait",
        "x": 0.8384906,
        "y": 0.1355729,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-27",
        "slotType": "portrait",
        "x": 0.8384906,
        "y": 0.3317337,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-28",
        "slotType": "portrait",
        "x": 0.8384906,
        "y": 0.5278944,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-29",
        "slotType": "portrait",
        "x": 0.8384906,
        "y": 0.7240552,
        "width": 0.0792453,
        "height": 0.1781644,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-statement-spot-30",
        "slotType": "portrait",
        "x": 0.9290566,
        "y": 0.1679664,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-statement-spot-31",
        "slotType": "portrait",
        "x": 0.9290566,
        "y": 0.3119376,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-statement-spot-32",
        "slotType": "portrait",
        "x": 0.9290566,
        "y": 0.4559088,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-statement-spot-33",
        "slotType": "portrait",
        "x": 0.9290566,
        "y": 0.59988,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      },
      {
        "id": "wall-statement-spot-34",
        "slotType": "portrait",
        "x": 0.9290566,
        "y": 0.7438512,
        "width": 0.0558491,
        "height": 0.1259748,
        "size": "A5",
        "physicalWidthMm": 148,
        "physicalHeightMm": 210,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A5 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-statement-group-1",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "13x19",
        "slotIds": [
          "wall-statement-spot-1-panel-1",
          "wall-statement-spot-1-panel-2",
          "wall-statement-spot-1-panel-3"
        ]
      },
      {
        "splitGroupId": "wall-statement-group-2",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "A3",
        "slotIds": [
          "wall-statement-spot-2-panel-1",
          "wall-statement-spot-2-panel-2",
          "wall-statement-spot-2-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  },
  {
    "id": "wall-mega",
    "slug": "wall-mega",
    "name": "Mega Wall",
    "category": "hybrid",
    "description": "Fixed 25-print arrangement. Choose artwork for each spot; split centerpieces update as one continuous image.",
    "badge": "Fixed layout",
    "wallWidthMm": 1761,
    "wallHeightMm": 1825,
    "coverageLabel": "168 × 174 cm",
    "physicalPrintCount": 25,
    "logicalArtworkCount": 23,
    "recommendedThemes": [
      "cars",
      "music",
      "anime",
      "dc"
    ],
    "basePrice": 1899,
    "compareAtPrice": 2199,
    "slots": [
      {
        "id": "wall-mega-spot-1",
        "slotType": "portrait",
        "x": 0.2078365,
        "y": 0.0219178,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-2",
        "slotType": "landscape",
        "x": 0.3282226,
        "y": 0.0712329,
        "width": 0.1686542,
        "height": 0.1150685,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-mega-spot-3",
        "slotType": "portrait",
        "x": 0.5042589,
        "y": 0.0712329,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-4",
        "slotType": "portrait",
        "x": 0.6360023,
        "y": 0.1249315,
        "width": 0.1686542,
        "height": 0.230137,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-mega-spot-5",
        "slotType": "portrait",
        "x": 0.8086315,
        "y": 0.1287671,
        "width": 0.1686542,
        "height": 0.230137,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-mega-spot-6",
        "slotType": "portrait",
        "x": 0.0738217,
        "y": 0.1315068,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-7",
        "slotType": "portrait",
        "x": 0.2078365,
        "y": 0.1884932,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-8",
        "slotType": "portrait",
        "x": 0.3293583,
        "y": 0.1884932,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-9",
        "slotType": "landscape",
        "x": 0.4548552,
        "y": 0.2410959,
        "width": 0.1686542,
        "height": 0.1150685,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-mega-spot-10",
        "slotType": "portrait",
        "x": 0.0738217,
        "y": 0.2975342,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-11",
        "slotType": "portrait",
        "x": 0.0738217,
        "y": 0.4663014,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-12-panel-1",
        "slotType": "hero-panel",
        "x": 0.205565,
        "y": 0.3654795,
        "width": 0.1873935,
        "height": 0.2646575,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-mega-group-12",
        "panelIndex": 0,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 1"
      },
      {
        "id": "wall-mega-spot-12-panel-2",
        "slotType": "hero-panel",
        "x": 0.3929585,
        "y": 0.3654795,
        "width": 0.1873935,
        "height": 0.2646575,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-mega-group-12",
        "panelIndex": 1,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 2"
      },
      {
        "id": "wall-mega-spot-12-panel-3",
        "slotType": "hero-panel",
        "x": 0.5803521,
        "y": 0.3654795,
        "width": 0.1873935,
        "height": 0.2646575,
        "size": "13x19",
        "physicalWidthMm": 330,
        "physicalHeightMm": 483,
        "orientation": "portrait",
        "splitGroupId": "wall-mega-group-12",
        "panelIndex": 2,
        "required": true,
        "allowCustomUpload": true,
        "label": "3 × 1 centerpiece · panel 3"
      },
      {
        "id": "wall-mega-spot-13",
        "slotType": "portrait",
        "x": 0.79841,
        "y": 0.3654795,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-14",
        "slotType": "portrait",
        "x": 0.79841,
        "y": 0.5342466,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-15",
        "slotType": "portrait",
        "x": 0.79841,
        "y": 0.7068493,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-16",
        "slotType": "portrait",
        "x": 0.0227144,
        "y": 0.6454795,
        "width": 0.1686542,
        "height": 0.230137,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-mega-spot-17",
        "slotType": "portrait",
        "x": 0.1964793,
        "y": 0.6454795,
        "width": 0.1686542,
        "height": 0.230137,
        "size": "A3",
        "physicalWidthMm": 297,
        "physicalHeightMm": 420,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A3 portrait"
      },
      {
        "id": "wall-mega-spot-18",
        "slotType": "landscape",
        "x": 0.3702442,
        "y": 0.6454795,
        "width": 0.1686542,
        "height": 0.1150685,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-mega-spot-19",
        "slotType": "portrait",
        "x": 0.5434412,
        "y": 0.6454795,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-20",
        "slotType": "portrait",
        "x": 0.6672345,
        "y": 0.6454795,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-21",
        "slotType": "portrait",
        "x": 0.3702442,
        "y": 0.7638356,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      },
      {
        "id": "wall-mega-spot-22",
        "slotType": "landscape",
        "x": 0.4940375,
        "y": 0.8153425,
        "width": 0.1686542,
        "height": 0.1150685,
        "size": "A4",
        "physicalWidthMm": 297,
        "physicalHeightMm": 210,
        "orientation": "landscape",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 landscape"
      },
      {
        "id": "wall-mega-spot-23",
        "slotType": "portrait",
        "x": 0.6672345,
        "y": 0.8153425,
        "width": 0.1192504,
        "height": 0.1627397,
        "size": "A4",
        "physicalWidthMm": 210,
        "physicalHeightMm": 297,
        "orientation": "portrait",
        "required": true,
        "allowCustomUpload": true,
        "label": "A4 portrait"
      }
    ],
    "splitGroups": [
      {
        "splitGroupId": "wall-mega-group-12",
        "name": "3 × 1 Classic Horizontal Split",
        "panelCount": 3,
        "orientation": "portrait",
        "physicalSize": "13x19",
        "slotIds": [
          "wall-mega-spot-12-panel-1",
          "wall-mega-spot-12-panel-2",
          "wall-mega-spot-12-panel-3"
        ]
      }
    ],
    "published": true,
    "version": 1
  }
];
