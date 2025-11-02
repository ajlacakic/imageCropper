------Image Cropper – Full Stack Application

A web-based image cropping tool with logo overlay, built using React (Vite) for the frontend and Node.js + Express + MySQL for the backend.
Both services run in Docker containers, orchestrated via docker-compose.

-------Build and Run
Prerequisites

Docker Desktop
 installed and running.

--Steps

Clone the repository and open the project root in your terminal.

Build and start all services:

docker compose up -d --build


Open:

Frontend: http://localhost:3000

Backend health check: http://localhost:5000/api/health

To stop all containers
docker compose down

--Services
Service	Description	Port
Frontend	React + Vite app	3000
Backend	Node.js + Express API	5000
Database	MySQL container	3306


----API Testing with Postman

A Postman Collection (ImageCropper.postman_collection.json) is included in the project folder.
It contains ready-to-use requests for all API endpoints:

GET /api/health – health check

POST /api/config – create logo configuration

PUT /api/config/:id – update configuration

POST /api/image/preview – generate cropped preview

POST /api/image/generate – generate full-quality cropped image

To use:

Open Postman.

Click Import → File.

Select ImageCropper.postman_collection.json from the project folder.

Run or test any endpoint directly.

For secured endpoints, add your Auth0 access token under Authorization → Bearer Token.

All deployment requirements are fulfilled: both frontend and backend have Dockerfiles, docker-compose.yml runs all services, ports are exposed, and the backend connects to the MySQL container via the Docker service name.


Deployment (Bonus: Google Cloud + ngrok)

The application is deployed on a Google Cloud VM using Docker containers and exposed publicly via ngrok for secure access.

How to Access
Service	URL	Description
Frontend (Web App)	https://ortho-paronomastic-diana.ngrok-free.dev
	Main interface for uploading and cropping images
Backend (API Health Check)	https://ortho-paronomastic-diana.ngrok-free.dev/api/health
	Returns API + database status JSON
How It’s Hosted

Deployed on Google Cloud Platform (Compute Engine)

Runs three Docker containers managed by docker-compose:

ic_frontend – React + Vite web app (port 3000)

ic_backend – Node.js + Express API (port 5000)

ic_db – MySQL database (port 3306)

Exposed via ngrok tunnel for public HTTPS access

Authentication handled by Auth0 (login and secured API routes)

How to Verify Functionality

Open the frontend link and log in using Auth0.

Upload an image → click Preview → then Generate / Download.

The cropped image with the logo overlay will download.

API health check:

Visit /api/health
 to verify backend and DB connectivity.

 Note:  
The above ngrok link remains active only while the Google Cloud VM and ngrok tunnel are running.  
To reproduce, start the VM, run `ngrok http 3000` in SSH, and use the generated URL to access the application.
