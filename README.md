# StatComm Overview
StatComm is a webapp that streamlines communication between laboratories and clinicians, focusing on alerting critical conditions in a timely fashion.
## Selected Challenge 
Our group selected the Global Health challenge, which focuses on developing solutions that address healthcare-related issues and improve people's quality of life.

## Selected Route
Our group selected Route C – Implementation Led.

We chose this route because our primary objective was to develop an almost fully functional application rather than concentrating mainly on interaction design or developing a novel computational solution. The project required several interconnected features, including staff management, bed allocation, sample requests, laboratory result submission and alert notifications. We focused on implementing these features using established development frameworks and technologies.

# Developer Setup Guide

### Required tools
Make sure you have the following installed before starting:
* Node.js 24+ https://nodejs.org 
* Python v3.10+ https://python.org 
* Git https://git-scm.com
  
### Cloning 

1. Create the folder you wish to clone the repository to.
   
2. Clone the repo inside by running ```git clone https://github.com/Joodeh/StatComm.git``` or through the GUI in your preferred IDE (PyCharm, VScode, etc.)

### Backend setup
3. Using the terminal, navigate to the ```/backend``` folder and run ```python -m venv .venv``` or create a virtual environment through your IDE (VScode can generate a venv and auto download needed dependencies, skipping the rest of the steps)
   
***NOTE: make sure to set project's ```python.exe``` interpreter to the one in the venv (Not the global interpreter!)***

4. Once created, in ```/backend``` activate python's virtual environment :
   * For Windows: run ```.\.venv\Scripts\activate```
   * For Linux/Mac: run ```source venv/bin/activate```
     
5. Install all python libraries needed by running ```pip install -r requirements.txt```

### Start the backend localhost
6. place key.pem in ```/certs```
7. Once everything is setup, just run ```python run_https.py``` in ```/backend``` to start the localhost!


### Frontend setup 
1. Leaving the backend terminal running, open a new terminal
2. navigate to the ```/frontend``` folder
3. run ```npm install``` which should install all dependencies to run react + vite

### Start the frontend localhost
4. run ```npm run dev``` to start the vite localhost


### Github flow
* make sure to always pull latest changes before working
* when implementing a new feature, create a branch and create a pull request for it once done
* a review by us can be done when merging to main

### Database setup

The application uses SQLAlchemy to manage database tables and interactions.

To initialise the database with the demonstration staff accounts and bed assignments:

1. create a .env file in ```/backend``` with ```AES_ENCRYPTION_KEY``` set to the key provided in submission

2. run the database seed script ```python seed.py``` from the backend directory:

### System Access Details

The following demonstration accounts are created by the seed script.

All demonstration accounts use the same initial password:

**Password:** `password123`

| Role | Username (Email) |
|---|---|
| Doctor | `harry@statcomm.test` |
| Doctor | `susie@statcomm.test` |
| Doctor | `theo@statcomm.test` |
| Doctor | `raiden@statcomm.test` |
| Doctor | `mario@statcomm.test` |
| Doctor | `g-man@statcomm.test` |
| Nurse | `kim.kitsuragi@statcomm.test` |
| Nurse | `ralsei@statcomm.test` |
| Nurse | `madeline@statcomm.test` |
| Nurse | `liu.kang@statcomm.test` |
| Nurse | `luigi@statcomm.test` |
| Nurse | `chell@statcomm.test` |
| Lab Staff | `lab.technician@statcomm.test` |
| Administrator | `admin@statcomm.test` |

These accounts are intended for demonstration and local testing.


## Architecture

StatComm follows a three-tier architecture:

| Layer | Technology |
|---|---|
| Presentation layer | React, TypeScript, Tailwind CSS and Vite |
| Application layer | Python, FastAPI and SQLAlchemy |
| Data layer | SQLite |

The frontend communicates with the backend through fetch requests. The backend handles application logic and database operations.

## Additional Notes

- The frontend and backend must both be running for the application to function correctly.
- It is recommended to use two different browsers and have one logged in to a doctor/nurse role while the other logged in as lab staff so to not clash the roles as there is protective routes set in place.
- The seed script recreates the database tables and deletes existing data. It should only be used when setting up or resetting a development environment.
- Environment variables and database configuration must be set up, create a ```.env``` and attach the AES encryption key to ```AES_ENCRYPTION_KEY=```. Will be provided in submission
- Similarly for TLS, a key.pem file will be provided in submission which needs to be placed in ```/certs```

 
