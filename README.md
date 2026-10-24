# StatComm
StatComm is a webapp that streamlines communication between laboratories and clinicians, focusing on alerting critical conditions in a timely fashion.

## Developer Setup Guide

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
6. Once everything is setup, just run ```uvicorn main:app --reload --port 8000``` to start the localhost!





### Frontend setup 
1. Leaving the backend terminal running, open a new terminal
2. navigate to the ```/frontend``` folder
3. run ```npm install``` which should install all dependencies to run react + vite

### Start the frontend localhost
4. run ```npm run dev``` to start the vite localhost


## Github flow
* make sure to always pull latest changes before working
* when implementing a new feature, create a branch and create a pull request for it once done
* a review by us can be done when merging to main



 
