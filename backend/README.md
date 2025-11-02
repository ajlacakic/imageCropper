Image Cropper – Backend (Node.js + Express + MySQL + Sharp)

REST API for cropping PNG images, generating full-quality crops, and overlaying a logo based on a saved configuration.

## Tech Stack

Runtime: Node.js

Framework: Express

DB: MySQL 

Image Processing: Sharp

Uploads: Multer (memory storage)

CORS: Enabled

Quick Start
1) Prerequisites

Node.js 18+

MySQL running and reachable

2) Environment variables 
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=imagecropper

3) Install & Run
npm install
npm run dev   # uses nodemon
# or
npm start


Server starts at: http://localhost:5000

## Database

Create the database and table:

CREATE DATABASE IF NOT EXISTS imagecropper CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE imagecropper;

CREATE TABLE IF NOT EXISTS configs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  scale_down FLOAT NOT NULL CHECK (scale_down > 0 AND scale_down <= 0.25),
  logo_position ENUM('top-left','top-right','bottom-left','bottom-right','center') NOT NULL,
  logo_image LONGBLOB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);


## APIs
Health Check
GET /api/health

200 OK

{
  "ok": true,
  "db": "connected",
  "env": { "db": "imagecropper", "port": "5000" }
}

Configuration API
POST /api/config

Create a new configuration.

Body (JSON):

{
  "scaleDown": 0.2,
  "logoPosition": "bottom-right",
  "logoImageBase64": "data:image/png;base64,iVBORw0KGgoAAA..."
}


Rules:

scaleDown: number, > 0 and <= 0.25

logoPosition: one of top-left | top-right | bottom-left | bottom-right | center

logoImageBase64: PNG as base64 (with or without data:image/png;base64, prefix)

201 Created

{ "id": 3, "scaleDown": 0.2, "logoPosition": "bottom-right" }


400 Bad Request (example)

{ "error": "scaleDown must be > 0 and ≤ 0.25" }

PUT /api/config/:id

Update an existing configuration (any subset of fields).

Body (JSON) – any of:

{
  "scaleDown": 0.15,
  "logoPosition": "center",
  "logoImageBase64": "data:image/png;base64,iVBORw0KGgoAAA..."
}


200 OK

{ "id": "3", "updated": true }


404 Not Found

{ "error": "Config not found" }


Image API

Common requirements

PNG files only (Content-Type: multipart/form-data, field name: file)

Crop coordinates in points as JSON: at least 3 points:

[{"x":100,"y":100},{"x":800,"y":100},{"x":800,"y":800}]


Backend computes a bounding box from the polygon.

POST /api/image/preview

Return preview of the cropped area at 5% scale.

Form-Data

file: PNG

points: JSON array string (≥3 points)

200 OK

Content-Type: image/png

Body: small PNG (cropped & resized to 5%)

400 Bad Request examples

{ "error": "PNG file is required (field name 'file')" }

{ "error": "Provide at least 3 crop coordinates in 'points'" }

{ "error": "Crop area too small. Please select a larger region." }

POST /api/image/generate

Return full-quality cropped PNG. If a config exists (latest or by configId), the logo is overlayed at the configured position and size (logo width = scaleDown * cropWidth, capped to fit).

Form-Data

file: PNG

points: JSON array string (≥3 points)

(optional) configId: integer – use a specific config; if absent, uses latest

200 OK

Content-Type: image/png

Body: full-quality cropped PNG (logo overlay applied if configured)

400/404 examples

{ "error": "Only PNG images are supported (upload under field name 'file')." }

{ "error": "Invalid crop coordinates." }

{ "error": "Crop area too small. Please select a larger region." }

## Validation & Edge Cases 

PNG-only uploads (400 otherwise)

At least 3 crop points; numeric and sane

Crop clamped to image bounds

Minimum crop size (e.g., 5×5 px) to avoid degenerate previews

#### Validation & Logo Overlay Behavior

**Configuration validation**
`scaleDown` must be a number greater than 0 and less than or equal to 0.25.
`logoPosition` must be one of: `top-left`, `top-right`, `bottom-left`, `bottom-right`, or `center`.
`logoImage` is stored as a PNG in base64 format, converted into a database LONGBLOB.

**Logo overlay (in /generate)**
Preserves PNG transparency.
Logo is resized relative to the crop width (`scaleDown * cropWidth`), but never enlarged beyond the crop.
If the resized logo is too tall, it is automatically adjusted to fit the crop height.
A margin of 10px is applied to keep the logo away from edges.
Position is determined by the chosen `logoPosition` setting.




## Testing

All endpoints have been tested in Postman.  
You can import the provided Postman collection:

1. Open Postman
2. Click **Import**
3. Select `ImageCropper.postman_collection.json` (included in this repo)
4. Run requests directly (health check, config, preview, generate)